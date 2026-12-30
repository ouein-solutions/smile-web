import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { encode } from "next-auth/jwt";
import ExcelJS from "exceljs";
import type { NormalizedOpsFilter } from "@/lib/domain/pilot-application";
import { POST } from "@/app/api/ops/applications/export/route";
import { listReportingRowsForRetrieval } from "@/lib/reporting";
import { prisma } from "@/lib/persistence/prisma-client";

const AUTH_SECRET = "us4-export-parity-secret";
const AUTH_SALT = "authjs.session-token";
const BEARER_PREFIX = "Bearer ";
const RECORD_COLUMN_KEYS = [
  "id",
  "submittedAt",
  "status",
  "clinicName",
  "contactName",
  "contactRole",
  "email",
  "volume",
  "website",
  "location",
  "country",
  "notes"
] as const;

type ExportFormat = "csv" | "xlsx";

interface ParsedExportFile {
  metadata: Map<string, string>;
  dataRows: string[][];
  generatedAtHeader: string;
  filterContextHeader: {
    from: string | null;
    to: string | null;
    statuses: string[] | null;
    q: string | null;
    noFiltersApplied: boolean;
  };
}

const seedPilotApplications = async (): Promise<void> => {
  await prisma.pilotApplication.createMany({
    data: [
      {
        clinicName: "Alpha Dental",
        contactName: "Mina Fares",
        contactRole: "Practice Manager",
        email: "mina@alpha.example",
        phone: "1-5",
        city: "Cairo",
        country: "Egypt",
        status: "submitted",
        submittedAt: new Date("2026-01-10T08:00:00.000Z")
      },
      {
        clinicName: "Beta Dental",
        contactName: "Laila Omar",
        contactRole: "Owner",
        email: "laila@beta.example",
        phone: "6-15",
        city: "Alexandria",
        country: "Egypt",
        status: "accepted",
        submittedAt: new Date("2026-01-15T08:00:00.000Z")
      },
      {
        clinicName: "Gamma Clinic",
        contactName: "Youssef Adel",
        contactRole: "Director",
        email: "youssef@gamma.example",
        phone: "30+",
        city: "Dubai",
        country: "UAE",
        status: "submitted",
        submittedAt: new Date("2026-02-01T08:00:00.000Z")
      }
    ]
  });
};

const createRequest = (search: string, authorization: string): NextRequest =>
  new NextRequest(`https://example.test/api/ops/applications/export${search}`, {
    method: "POST",
    headers: {
      authorization
    }
  });

const createAuthHeader = async (): Promise<string> => {
  const token = await encode({
    secret: AUTH_SECRET,
    salt: AUTH_SALT,
    token: {
      sub: "ops-us4-reader",
      roles: ["ops_reader"]
    }
  });

  return `${BEARER_PREFIX}${token}`;
};

const parseCsvLine = (line: string): string[] => {
  const values: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];

    if (character === '"') {
      if (inQuotes && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (character === "," && !inQuotes) {
      values.push(current);
      current = "";
      continue;
    }

    current += character;
  }

  values.push(current);
  return values;
};

const parseCsvExport = async (response: Response): Promise<{ metadata: Map<string, string>; dataRows: string[][] }> => {
  const csv = await response.text();
  const rows = csv
    .split(/\r?\n/)
    .filter((line) => line.length > 0)
    .map((line) => parseCsvLine(line));

  const headerIndex = rows.findIndex((row) => row[0] === "id");
  expect(headerIndex).toBeGreaterThan(0);
  expect(rows[headerIndex]).toEqual([
    ...RECORD_COLUMN_KEYS, "city", "state", "contactPhone", "marketingConsentStatus", "marketingConsentRecordedAt", "marketingUnsubscribedAt"
  ]);

  const metadataRows = rows.slice(1, headerIndex);
  const metadata = new Map<string, string>();
  for (const row of metadataRows) {
    metadata.set(row[0], row[1] ?? "");
  }

  const dataRows = rows.slice(headerIndex + 1);
  return { metadata, dataRows };
};

const readWorksheetRows = (worksheet: ExcelJS.Worksheet, rowIndex: number): string[] =>
  RECORD_COLUMN_KEYS.map((_, columnIndex) => {
    const value = worksheet.getRow(rowIndex).getCell(columnIndex + 1).value;
    return value === null || value === undefined ? "" : String(value);
  });

const parseXlsxExport = async (response: Response): Promise<{ metadata: Map<string, string>; dataRows: string[][] }> => {
  const workbook = new ExcelJS.Workbook();
  const fileBuffer = Buffer.from(await response.arrayBuffer());
  await workbook.xlsx.load(fileBuffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);

  const worksheet = workbook.getWorksheet("Applications");
  expect(worksheet).toBeDefined();

  if (!worksheet) {
    throw new Error("Expected worksheet to exist.");
  }

  let headerRowIndex = 0;
  for (let rowIndex = 1; rowIndex <= worksheet.rowCount; rowIndex += 1) {
    if (worksheet.getCell(`A${rowIndex}`).value === "id") {
      headerRowIndex = rowIndex;
      break;
    }
  }
  expect(headerRowIndex).toBeGreaterThan(0);
  expect(worksheet.getRow(headerRowIndex).getCell(RECORD_COLUMN_KEYS.length + 1).value).toBe("contactPhone");

  const metadata = new Map<string, string>();
  for (let rowIndex = 2; rowIndex < headerRowIndex; rowIndex += 1) {
    const key = worksheet.getCell(`A${rowIndex}`).value;
    if (typeof key !== "string" || key.length === 0) {
      continue;
    }

    const value = worksheet.getCell(`B${rowIndex}`).value;
    metadata.set(key, value === null || value === undefined ? "" : String(value));
  }

  const dataRows: string[][] = [];
  for (let rowIndex = headerRowIndex + 1; rowIndex <= worksheet.rowCount; rowIndex += 1) {
    const row = readWorksheetRows(worksheet, rowIndex);
    if (row.every((value) => value === "")) {
      continue;
    }

    dataRows.push(row);
  }

  return { metadata, dataRows };
};

const toExpectedFilterContext = (filter: NormalizedOpsFilter) => ({
  from: filter.from ?? null,
  to: filter.to ?? null,
  statuses: filter.statuses && filter.statuses.length > 0 ? [...filter.statuses] : null,
  q: filter.q ?? null,
  noFiltersApplied: !filter.from && !filter.to && (!filter.statuses || filter.statuses.length === 0) && !filter.q
});

const toExpectedMetadataRows = (filter: NormalizedOpsFilter) => {
  const expectedFilterContext = toExpectedFilterContext(filter);
  return {
    "filter.from": expectedFilterContext.from ?? "(none)",
    "filter.to": expectedFilterContext.to ?? "(none)",
    "filter.statuses": expectedFilterContext.statuses?.join("|") ?? "(none)",
    "filter.q": expectedFilterContext.q ?? "(none)",
    "filter.noFiltersApplied": expectedFilterContext.noFiltersApplied ? "true" : "false"
  };
};

const buildExpectedRows = async (filter: NormalizedOpsFilter): Promise<string[][]> => {
  const rows = await listReportingRowsForRetrieval(filter, prisma);
  return rows.map((row) =>
    RECORD_COLUMN_KEYS.map((key) => {
      const value = row[key];
      return value ?? "";
    })
  );
};

const parseFilterContextHeader = (response: Response): ParsedExportFile["filterContextHeader"] => {
  const header = response.headers.get("x-export-filter-context");
  expect(header).toBeTruthy();

  const parsed = JSON.parse(header ?? "{}") as ParsedExportFile["filterContextHeader"];
  return parsed;
};

const parseExportFile = async (response: Response, format: ExportFormat): Promise<ParsedExportFile> => {
  const generatedAtHeader = response.headers.get("x-export-generated-at");
  expect(generatedAtHeader).toBeTruthy();

  if (!generatedAtHeader) {
    throw new Error("Expected x-export-generated-at header.");
  }

  expect(Number.isNaN(Date.parse(generatedAtHeader))).toBe(false);

  const parsedFile = format === "csv" ? await parseCsvExport(response) : await parseXlsxExport(response);

  return {
    ...parsedFile,
    generatedAtHeader,
    filterContextHeader: parseFilterContextHeader(response)
  };
};

async function expectExportParity(
  format: ExportFormat,
  search: string,
  filter: NormalizedOpsFilter,
  authorization: string
): Promise<void> {
  const response = await POST(createRequest(search, authorization));
  expect(response.status).toBe(200);

  const parsed = await parseExportFile(response, format);
  const legacyRows = await buildExpectedRows(filter);
  const expectedRows = format === "csv" ? legacyRows.map((row) => [...row, "", "", "", "not_recorded", "", ""]) : legacyRows;
  const expectedFilterContext = toExpectedFilterContext(filter);
  const expectedMetadataRows = toExpectedMetadataRows(filter);

  expect(parsed.dataRows).toEqual(expectedRows);
  expect(parsed.filterContextHeader).toEqual(expectedFilterContext);
  expect(parsed.metadata.get("generatedAt")).toBe(parsed.generatedAtHeader);
  expect(parsed.metadata.get("filter.from")).toBe(expectedMetadataRows["filter.from"]);
  expect(parsed.metadata.get("filter.to")).toBe(expectedMetadataRows["filter.to"]);
  expect(parsed.metadata.get("filter.statuses")).toBe(expectedMetadataRows["filter.statuses"]);
  expect(parsed.metadata.get("filter.q")).toBe(expectedMetadataRows["filter.q"]);
  expect(parsed.metadata.get("filter.noFiltersApplied")).toBe(expectedMetadataRows["filter.noFiltersApplied"]);
}

describe("US4 export parity and metadata verification", () => {
  beforeAll(async () => {
    process.env.AUTH_SECRET = AUTH_SECRET;
    await prisma.$connect();
  });

  beforeEach(async () => {
    await prisma.exportEvent.deleteMany();
    await prisma.pilotApplication.deleteMany();
    await seedPilotApplications();
  });

  afterAll(async () => {
    await prisma.$disconnect();
    delete process.env.AUTH_SECRET;
  });

  it("validates full export parity and metadata in CSV/XLSX", async () => {
    const authorization = await createAuthHeader();

    for (const format of ["csv", "xlsx"] as const) {
      await expectExportParity(format, `?format=${format}`, {}, authorization);
    }
  });

  it("validates filtered export parity and metadata in CSV/XLSX", async () => {
    const authorization = await createAuthHeader();
    const filter: NormalizedOpsFilter = {
      from: "2026-01-01",
      to: "2026-01-31",
      statuses: ["submitted"],
      q: "alpha"
    };
    const search = "?format=%FORMAT%&from=2026-01-01&to=2026-01-31&status=submitted&q=alpha";

    for (const format of ["csv", "xlsx"] as const) {
      await expectExportParity(format, search.replace("%FORMAT%", format), filter, authorization);
    }
  });

  it("validates zero-result export parity and metadata in CSV/XLSX", async () => {
    const authorization = await createAuthHeader();
    const filter: NormalizedOpsFilter = {
      statuses: ["rejected"],
      q: "not-found"
    };
    const search = "?format=%FORMAT%&status=rejected&q=not-found";

    for (const format of ["csv", "xlsx"] as const) {
      await expectExportParity(format, search.replace("%FORMAT%", format), filter, authorization);
    }
  });

  it("supports retrying after a transient XLSX export failure", async () => {
    const authorization = await createAuthHeader();
    const addWorksheetSpy = vi
      .spyOn(ExcelJS.Workbook.prototype, "addWorksheet")
      .mockImplementationOnce(() => {
        throw new Error("temporary xlsx generation failure");
      });

    const firstResponse = await POST(createRequest("?format=xlsx", authorization));
    expect(firstResponse.status).toBe(503);
    await expect(firstResponse.json()).resolves.toMatchObject({
      ok: false,
      code: "EXPORT_UNAVAILABLE"
    });

    const retryResponse = await POST(createRequest("?format=xlsx", authorization));
    expect(retryResponse.status).toBe(200);

    const parsed = await parseExportFile(retryResponse, "xlsx");
    const expectedRows = await buildExpectedRows({});

    expect(parsed.dataRows).toEqual(expectedRows);

    addWorksheetSpy.mockRestore();
  });
});
