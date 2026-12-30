import { NextRequest, NextResponse } from "next/server";
import type { ExportFormat } from "@prisma/client";
import { stringify } from "csv-stringify/sync";
import ExcelJS from "exceljs";
import { getMarketingConsentStatus, type PilotApplicationRecord, type ValidationIssue } from "@/lib/domain/pilot-application";
import { requireOpsApiAccess } from "@/lib/auth";
import { recordExportEvent } from "@/lib/persistence";
import { buildReportGenerationMetadata, listReportingRowsForExport } from "@/lib/reporting";
import { validateOpsFilterPayload } from "@/lib/validation/ops-filter-schema";

interface OpsExportValidationFailureResponse {
  ok: false;
  code: "VALIDATION_FAILED";
  message: string;
  issues: ValidationIssue[];
}

interface OpsExportDependencyFailureResponse {
  ok: false;
  code: "EXPORT_UNAVAILABLE";
  message: string;
}

type OpsExportFailureResponse =
  | OpsExportValidationFailureResponse
  | OpsExportDependencyFailureResponse;

type ExportColumn = {
  key: keyof PilotApplicationRecord;
  label: string;
};

const SUPPORTED_EXPORT_FORMATS: readonly ExportFormat[] = ["csv", "xlsx"];
const VALIDATION_FAILURE_MESSAGE = "Export request failed validation.";
const EXPORT_UNAVAILABLE_MESSAGE = "Temporary export failure.";
const METADATA_HEADER_ROW = ["metadataKey", "value"];

const EXPORT_COLUMNS: readonly ExportColumn[] = [
  { key: "id", label: "id" },
  { key: "submittedAt", label: "submittedAt" },
  { key: "status", label: "status" },
  { key: "clinicName", label: "clinicName" },
  { key: "contactName", label: "contactName" },
  { key: "contactRole", label: "contactRole" },
  { key: "email", label: "email" },
  { key: "volume", label: "volume" },
  { key: "website", label: "website" },
  { key: "location", label: "location" },
  { key: "country", label: "country" },
  { key: "notes", label: "notes" }
];

const PHONE_COLUMN = { key: "contactPhone", label: "contactPhone" } as const satisfies ExportColumn;

const CSV_LOCATION_COLUMNS = [
  { key: "city", label: "city" },
  { key: "state", label: "state" }
] as const satisfies readonly ExportColumn[];

const normalizeCellValue = (value: string | boolean | undefined): string => value === undefined ? "" : String(value);

const buildQueryPayload = (request: NextRequest): Record<string, string | string[]> => {
  const payload: Record<string, string | string[]> = {};
  const processedKeys = new Set<string>();

  for (const key of request.nextUrl.searchParams.keys()) {
    if (processedKeys.has(key) || key === "format") {
      continue;
    }

    const values = request.nextUrl.searchParams.getAll(key);
    payload[key] = values.length === 1 ? values[0] : values;
    processedKeys.add(key);
  }

  return payload;
};

const parseExportFormat = (request: NextRequest): ExportFormat | null => {
  const format = request.nextUrl.searchParams.get("format");
  if (!format) {
    return null;
  }

  return SUPPORTED_EXPORT_FORMATS.includes(format as ExportFormat) ? (format as ExportFormat) : null;
};

const createFormatValidationIssue = (value: string | null): ValidationIssue => {
  if (!value) {
    return {
      field: "format",
      code: "INVALID_FIELD_VALUE",
      message: 'Field "format" is required. Allowed values: csv, xlsx.'
    };
  }

  return {
    field: "format",
    code: "INVALID_FIELD_VALUE",
    message: `Unsupported format "${value}". Allowed values: csv, xlsx.`
  };
};

const buildValidationFailureResponse = (
  issues: ValidationIssue[]
): NextResponse<OpsExportValidationFailureResponse> =>
  NextResponse.json(
    {
      ok: false,
      code: "VALIDATION_FAILED",
      message: VALIDATION_FAILURE_MESSAGE,
      issues
    },
    { status: 422 }
  );

const buildDependencyFailureResponse = (): NextResponse<OpsExportDependencyFailureResponse> =>
  NextResponse.json(
    {
      ok: false,
      code: "EXPORT_UNAVAILABLE",
      message: EXPORT_UNAVAILABLE_MESSAGE
    },
    { status: 503 }
  );

const buildMetadataRows = (metadata: ReturnType<typeof buildReportGenerationMetadata>): string[][] => [
  ["generatedAt", metadata.generatedAt],
  ["filter.from", metadata.filterContext.from ?? "(none)"],
  ["filter.to", metadata.filterContext.to ?? "(none)"],
  ["filter.statuses", metadata.filterContext.statuses?.join("|") ?? "(none)"],
  ["filter.q", metadata.filterContext.q ?? "(none)"],
  ["filter.noFiltersApplied", metadata.filterContext.noFiltersApplied ? "true" : "false"]
];

const buildRecordRow = (application: PilotApplicationRecord): string[] =>
  EXPORT_COLUMNS.map((column) => normalizeCellValue(application[column.key]));

const toCsvContactCell = (value: string | undefined): string => {
  const cell = normalizeCellValue(value);
  return /^[=+\-@\t\r\n\uFF1D\uFF0B\uFF0D\uFF20]/u.test(cell) ? `'${cell}` : cell;
};

const buildCsvExport = (
  applications: PilotApplicationRecord[],
  metadata: ReturnType<typeof buildReportGenerationMetadata>
): string => {
  const rows: string[][] = [
    METADATA_HEADER_ROW,
    ...buildMetadataRows(metadata),
    [],
    [
      ...[...EXPORT_COLUMNS, ...CSV_LOCATION_COLUMNS, PHONE_COLUMN].map((column) => column.label),
      "marketingConsentStatus", "marketingConsentRecordedAt", "marketingUnsubscribedAt"
    ],
    ...applications.map((application) => [
      ...buildRecordRow(application),
      ...CSV_LOCATION_COLUMNS.map(({ key }) => toCsvContactCell(application[key])),
      application.contactPhone ? `'${application.contactPhone}` : "",
      getMarketingConsentStatus(application),
      normalizeCellValue(application.marketingConsentRecordedAt),
      normalizeCellValue(application.marketingUnsubscribedAt)
    ])
  ];

  return stringify(rows, { record_delimiter: "\r\n" });
};

const buildXlsxExport = async (
  applications: PilotApplicationRecord[],
  metadata: ReturnType<typeof buildReportGenerationMetadata>
): Promise<ArrayBuffer> => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Applications");

  worksheet.addRow(METADATA_HEADER_ROW);
  for (const row of buildMetadataRows(metadata)) {
    worksheet.addRow(row);
  }

  worksheet.addRow([]);
  worksheet.addRow([...EXPORT_COLUMNS.map((column) => column.label), PHONE_COLUMN.label]);
  worksheet.getColumn(EXPORT_COLUMNS.length + 1).numFmt = "@";

  for (const application of applications) {
    worksheet.addRow([...buildRecordRow(application), application.contactPhone ?? null]);
  }

  const buffer = await workbook.xlsx.writeBuffer();
  if (buffer instanceof ArrayBuffer) {
    return buffer;
  }

  const view = buffer as Uint8Array;
  return Uint8Array.from(view).buffer;
};

const buildFilename = (format: ExportFormat, generatedAt: string): string => {
  const timestamp = generatedAt.replace(/[:.]/g, "-");
  return `pilot-applications-export-${timestamp}.${format}`;
};

const buildSuccessHeaders = (
  format: ExportFormat,
  generatedAt: string,
  filterContext: ReturnType<typeof buildReportGenerationMetadata>["filterContext"]
): HeadersInit => ({
  "content-disposition": `attachment; filename="${buildFilename(format, generatedAt)}"`,
  "x-export-generated-at": generatedAt,
  "x-export-filter-context": JSON.stringify(filterContext)
});

export async function POST(
  request: NextRequest
): Promise<NextResponse<OpsExportFailureResponse | string | ArrayBuffer>> {
  const access = await requireOpsApiAccess(request);
  if (!access.allowed) {
    return access.response as NextResponse<OpsExportFailureResponse>;
  }

  const format = parseExportFormat(request);
  if (!format) {
    const requestedFormat = request.nextUrl.searchParams.get("format");
    return buildValidationFailureResponse([createFormatValidationIssue(requestedFormat)]);
  }

  const validation = validateOpsFilterPayload(buildQueryPayload(request));
  if (!validation.ok || !validation.data) {
    return buildValidationFailureResponse(validation.issues);
  }

  try {
    const applications = await listReportingRowsForExport(validation.data);
    const metadata = buildReportGenerationMetadata(validation.data);
    const headers = buildSuccessHeaders(format, metadata.generatedAt, metadata.filterContext);
    const exportEventInput = {
      format,
      filterContext: metadata.filterContext,
      recordCount: applications.length,
      actorId: access.session.userId
    };

    if (format === "csv") {
      const csv = buildCsvExport(applications, metadata);
      await recordExportEvent(exportEventInput);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          ...headers,
          "content-type": "text/csv; charset=utf-8"
        }
      });
    }

    const xlsx = await buildXlsxExport(applications, metadata);
    await recordExportEvent(exportEventInput);
    return new NextResponse(xlsx, {
      status: 200,
      headers: {
        ...headers,
        "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      }
    });
  } catch {
    return buildDependencyFailureResponse();
  }
}
