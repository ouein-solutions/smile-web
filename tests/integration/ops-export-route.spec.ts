import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { encode } from "next-auth/jwt";
import ExcelJS from "exceljs";
import type { NormalizedOpsFilter, ValidationIssue } from "@/lib/domain/pilot-application";
import { POST } from "@/app/api/ops/applications/export/route";
import { listExportEvents } from "@/lib/persistence/export-event-repository";
import { prisma } from "@/lib/persistence/prisma-client";
import { listReportingRowsForRetrieval } from "@/lib/reporting";

const AUTH_SECRET = "ops-export-route-secret";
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

const CSV_COLUMN_KEYS = [...RECORD_COLUMN_KEYS, "city", "state", "contactPhone", "marketingConsentStatus", "marketingConsentRecordedAt", "marketingUnsubscribedAt"];

interface OpsExportValidationFailureResponse {
  ok: false;
  code: "VALIDATION_FAILED";
  message: string;
  issues: ValidationIssue[];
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
        city: "Austin, TX",
        practiceCity: "Austin",
        state: "TX",
        country: "US",
        contactPhone: "+12025550123",
        marketingConsent: true,
        marketingConsentRecordedAt: new Date("2026-01-15T08:00:00.000Z"),
        marketingUnsubscribedAt: new Date("2026-01-16T08:00:00.000Z"),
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

const createRequest = (search = "", authorization?: string): NextRequest => {
  const headers = new Headers();
  if (authorization) {
    headers.set("authorization", authorization);
  }

  return new NextRequest(`https://example.test/api/ops/applications/export${search}`, {
    method: "POST",
    headers
  });
};

const createAuthHeader = async (payload: {
  sub: string;
  roles?: string[];
  role?: string;
}): Promise<string> => {
  const token = await encode({
    secret: AUTH_SECRET,
    salt: "authjs.session-token",
    token: payload
  });

  return `${BEARER_PREFIX}${token}`;
};

const readJson = async <T>(response: Response): Promise<T> => (await response.json()) as T;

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

const buildExpectedRecordRows = async (
  filter: Parameters<typeof listReportingRowsForRetrieval>[0]
): Promise<string[][]> => {
  const rows = await listReportingRowsForRetrieval(filter, prisma);
  return rows.map((row) =>
    RECORD_COLUMN_KEYS.map((key) => {
      const value = row[key];
      return value ?? "";
    })
  );
};

const readWorksheetRows = (worksheet: ExcelJS.Worksheet, rowIndex: number): string[] =>
  RECORD_COLUMN_KEYS.map((_, columnIndex) => {
    const cellValue = worksheet.getRow(rowIndex).getCell(columnIndex + 1).value;
    return cellValue === null || cellValue === undefined ? "" : String(cellValue);
  });

describe("POST /api/ops/applications/export", () => {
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

  it("denies unauthenticated requests", async () => {
    const response = await POST(createRequest("?format=csv"));

    expect(response.status).toBe(401);
    await expect(readJson<{ error: string }>(response)).resolves.toEqual({
      error: "unauthenticated"
    });
  });

  it("denies users without ops roles", async () => {
    const authorization = await createAuthHeader({
      sub: "marketing-viewer",
      roles: ["marketing_viewer"]
    });
    const response = await POST(createRequest("?format=csv", authorization));

    expect(response.status).toBe(403);
    await expect(readJson<{ error: string }>(response)).resolves.toEqual({
      error: "forbidden"
    });
  });

  it("rejects unsupported format", async () => {
    const authorization = await createAuthHeader({
      sub: "ops-reader",
      roles: ["ops_reader"]
    });

    const response = await POST(createRequest("?format=pdf", authorization));
    const json = await readJson<OpsExportValidationFailureResponse>(response);

    expect(response.status).toBe(422);
    expect(json).toMatchObject({
      ok: false,
      code: "VALIDATION_FAILED"
    });
    expect(json.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "format", code: "INVALID_FIELD_VALUE" })
      ])
    );
  });

  it("rejects invalid filters when format is valid", async () => {
    const authorization = await createAuthHeader({
      sub: "ops-reader",
      roles: ["ops_reader"]
    });

    const response = await POST(createRequest("?format=csv&from=2026-13-01", authorization));
    const json = await readJson<OpsExportValidationFailureResponse>(response);

    expect(response.status).toBe(422);
    expect(json).toMatchObject({
      ok: false,
      code: "VALIDATION_FAILED"
    });
    expect(json.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "from", code: "INVALID_FIELD_VALUE" })
      ])
    );
  });

  it("returns metadata-complete CSV export with retrieval parity and audit event", async () => {
    const authorization = await createAuthHeader({
      sub: "ops-admin",
      roles: ["ops_admin"]
    });
    const filter: NormalizedOpsFilter = {
      from: "2026-01-01",
      to: "2026-01-31",
      statuses: ["submitted"],
      q: "alpha"
    };

    const response = await POST(
      createRequest("?format=csv&from=2026-01-01&to=2026-01-31&status=submitted&q=alpha", authorization)
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/csv");
    expect(response.headers.get("content-disposition")).toContain(".csv");

    const csv = await response.text();
    const rows = csv
      .split(/\r?\n/)
      .filter((line) => line.length > 0)
      .map((line) => parseCsvLine(line));
    const headerIndex = rows.findIndex((row) => row[0] === "id");

    expect(rows[0]).toEqual(["metadataKey", "value"]);
    const generatedAtHeader = response.headers.get("x-export-generated-at");
    expect(generatedAtHeader).toBeTruthy();
    expect(rows).toEqual(
      expect.arrayContaining([["generatedAt", generatedAtHeader ?? ""]])
    );
    if (generatedAtHeader) {
      expect(Number.isNaN(Date.parse(generatedAtHeader))).toBe(false);
    }

    expect(rows).toEqual(
      expect.arrayContaining([
        ["filter.from", "2026-01-01"],
        ["filter.to", "2026-01-31"],
        ["filter.statuses", "submitted"],
        ["filter.q", "alpha"],
        ["filter.noFiltersApplied", "false"]
      ])
    );
    expect(headerIndex).toBeGreaterThan(0);
    expect(rows[headerIndex]).toEqual(CSV_COLUMN_KEYS);

    const dataRows = rows.slice(headerIndex + 1);
    const expectedRows = await buildExpectedRecordRows(filter);
    expect(dataRows).toEqual(expectedRows.map((row) => [...row, "", "", "", "not_recorded", "", ""]));

    const events = await listExportEvents({}, prisma);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      format: "csv",
      actorId: "ops-admin",
      recordCount: expectedRows.length,
      filterContext: {
        from: "2026-01-01",
        to: "2026-01-31",
        statuses: ["submitted"],
        q: "alpha",
        noFiltersApplied: false
      }
    });
  });

  it("exports separate contact values as CSV text without changing legacy columns", async () => {
    const authorization = await createAuthHeader({ sub: "ops-reader", roles: ["ops_reader"] });
    const response = await POST(createRequest("?format=csv", authorization));
    expect(response.status).toBe(200);
    const rows = (await response.text()).split(/\r?\n/).map(parseCsvLine);
    const legacy = rows.find((row) => row[3] === "Alpha Dental");
    expect(legacy?.[7]).toBe("1-5");
    expect(legacy?.[9]).toBe("Cairo");
    expect(legacy?.slice(-6)).toEqual(["", "", "", "not_recorded", "", ""]);
    const current = rows.find((row) => row[3] === "Beta Dental");
    expect(current?.[7]).toBe("6-15");
    expect(current?.[9]).toBe("Austin, TX");
    expect(current?.[10]).toBe("US");
    expect(current?.slice(-6)).toEqual(["Austin", "TX", "'+12025550123", "withdrawn", "2026-01-15T08:00:00.000Z", "2026-01-16T08:00:00.000Z"]);
  });

  it("returns metadata-complete XLSX export with retrieval parity and audit event", async () => {
    const authorization = await createAuthHeader({
      sub: "ops-reader",
      roles: ["ops_reader"]
    });
    const response = await POST(createRequest("?format=xlsx", authorization));

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    expect(response.headers.get("content-disposition")).toContain(".xlsx");

    const workbook = new ExcelJS.Workbook();
    const fileBuffer = Buffer.from(await response.arrayBuffer());
    await workbook.xlsx.load(fileBuffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);

    const worksheet = workbook.getWorksheet("Applications");
    expect(worksheet).toBeDefined();

    if (!worksheet) {
      throw new Error("Expected worksheet to be present.");
    }

    expect(worksheet.getCell("A1").value).toBe("metadataKey");
    expect(worksheet.getCell("B1").value).toBe("value");
    expect(worksheet.getCell("A2").value).toBe("generatedAt");
    expect(worksheet.getCell("A3").value).toBe("filter.from");
    expect(worksheet.getCell("B3").value).toBe("(none)");
    expect(worksheet.getCell("A7").value).toBe("filter.noFiltersApplied");
    expect(worksheet.getCell("B7").value).toBe("true");

    let headerRowIndex = 0;
    for (let rowIndex = 1; rowIndex <= worksheet.rowCount; rowIndex += 1) {
      if (worksheet.getCell(`A${rowIndex}`).value === "id") {
        headerRowIndex = rowIndex;
        break;
      }
    }
    expect(headerRowIndex).toBeGreaterThan(0);
    const phoneColumn = RECORD_COLUMN_KEYS.length + 1;
    expect(worksheet.getRow(headerRowIndex).getCell(phoneColumn).value).toBe("contactPhone");

    const actualRows: string[][] = [];
    for (let rowIndex = headerRowIndex + 1; rowIndex <= worksheet.rowCount; rowIndex += 1) {
      const rowValues = readWorksheetRows(worksheet, rowIndex);
      if (rowValues.every((value) => value === "")) {
        continue;
      }

      const phone = worksheet.getRow(rowIndex).getCell(phoneColumn);
      if (rowValues[3] === "Beta Dental") {
        expect(phone.value).toBe("+12025550123");
        expect(phone.type).toBe(ExcelJS.ValueType.String);
        expect(phone.numFmt).toBe("@");
      } else {
        expect(phone.value).toBeNull();
      }
      actualRows.push(rowValues);
    }

    const expectedRows = await buildExpectedRecordRows({});
    expect(actualRows).toEqual(expectedRows);

    const events = await listExportEvents({}, prisma);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      format: "xlsx",
      actorId: "ops-reader",
      recordCount: expectedRows.length,
      filterContext: {
        from: null,
        to: null,
        statuses: null,
        q: null,
        noFiltersApplied: true
      }
    });
  });

  it("does not persist export event when XLSX generation fails", async () => {
    const authorization = await createAuthHeader({
      sub: "ops-reader",
      roles: ["ops_reader"]
    });
    const addWorksheetSpy = vi
      .spyOn(ExcelJS.Workbook.prototype, "addWorksheet")
      .mockImplementationOnce(() => {
        throw new Error("xlsx generation failure");
      });

    const response = await POST(createRequest("?format=xlsx", authorization));
    const json = await readJson<{ ok: false; code: "EXPORT_UNAVAILABLE"; message: string }>(response);

    expect(response.status).toBe(503);
    expect(json).toMatchObject({
      ok: false,
      code: "EXPORT_UNAVAILABLE"
    });

    const events = await listExportEvents({}, prisma);
    expect(events).toHaveLength(0);

    addWorksheetSpy.mockRestore();
  });
});
