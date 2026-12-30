import { expect, test, type APIRequestContext, type Page, type Response as BrowserResponse } from "@playwright/test";
import { encode } from "next-auth/jwt";
import ExcelJS from "exceljs";

const AUTH_SECRET = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? "ops-export-e2e-secret";
const AUTH_SALT = "authjs.session-token";
const SESSION_COOKIE_NAMES = ["authjs.session-token", "next-auth.session-token"] as const;
const EXPORT_ENDPOINT = "/api/ops/applications/export";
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

const CSV_COLUMN_KEYS = [...RECORD_COLUMN_KEYS, "city", "state", "contactPhone", "marketingConsentStatus", "marketingConsentRecordedAt", "marketingUnsubscribedAt"] as const;
const XLSX_COLUMN_KEYS = [...RECORD_COLUMN_KEYS, "contactPhone"] as const;

type ExportFormat = "csv" | "xlsx";

interface OpsRetrievalSuccessResponse {
  ok: true;
  applications: Array<Partial<Record<(typeof CSV_COLUMN_KEYS)[number], string>> & { marketingConsent?: boolean }>;
}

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

const createAuthHeader = async (roles: string[] = ["ops_reader"]): Promise<string> => {
  const token = await encode({
    secret: AUTH_SECRET,
    salt: AUTH_SALT,
    token: {
      sub: "ops-us4-e2e-user",
      roles
    }
  });

  return `Bearer ${token}`;
};

const authorizePage = async (page: Page): Promise<string> => {
  const authorization = await createAuthHeader();
  const token = authorization.replace(/^Bearer\s+/i, "");
  await page.context().addCookies(
    SESSION_COOKIE_NAMES.map((name) => ({
      name,
      value: token,
      domain: "127.0.0.1",
      path: "/"
    }))
  );
  await page.context().setExtraHTTPHeaders({ authorization });
  return authorization;
};

const seedPilotApplication = async (
  request: APIRequestContext,
  input: {
    practice: string;
    name: string;
    role: string;
    email: string;
    volume: string;
    city: string;
    state: string;
    phone?: string;
  }
) => {
  const now = Date.now();
  const response = await request.post("/api/pilot-applications", {
    data: {
      ...input,
      country: "US",
      startedAt: now - 5_000,
      submittedAt: now
    }
  });

  expect(response.status()).toBe(201);
  await expect(response.json()).resolves.toMatchObject({
    ok: true,
    state: "submitted"
  });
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

const readWorksheetRows = (worksheet: ExcelJS.Worksheet, rowIndex: number): string[] =>
  XLSX_COLUMN_KEYS.map((_, columnIndex) => {
    const value = worksheet.getRow(rowIndex).getCell(columnIndex + 1).value;
    return value === null || value === undefined ? "" : String(value);
  });

const parseCsvExport = async (response: BrowserResponse): Promise<{ metadata: Map<string, string>; dataRows: string[][] }> => {
  const csv = await response.text();
  const rows = csv
    .split(/\r?\n/)
    .filter((line) => line.length > 0)
    .map((line) => parseCsvLine(line));

  const headerIndex = rows.findIndex((row) => row[0] === "id");
  expect(headerIndex).toBeGreaterThan(0);
  expect(rows[headerIndex]).toEqual([...CSV_COLUMN_KEYS]);

  const metadata = new Map<string, string>();
  for (const row of rows.slice(1, headerIndex)) {
    metadata.set(row[0], row[1] ?? "");
  }

  return {
    metadata,
    dataRows: rows.slice(headerIndex + 1)
  };
};

const parseXlsxExport = async (response: BrowserResponse): Promise<{ metadata: Map<string, string>; dataRows: string[][] }> => {
  const workbook = new ExcelJS.Workbook();
  const fileBuffer = await response.body();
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
  const phoneColumn = XLSX_COLUMN_KEYS.length;
  expect(worksheet.getRow(headerRowIndex).getCell(phoneColumn).value).toBe("contactPhone");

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

    const phone = worksheet.getRow(rowIndex).getCell(phoneColumn);
    if (phone.value !== null) {
      expect(phone.type).toBe(ExcelJS.ValueType.String);
      expect(phone.numFmt).toBe("@");
    }
    dataRows.push(row);
  }

  return { metadata, dataRows };
};

const parseExportFile = async (response: BrowserResponse, format: ExportFormat): Promise<ParsedExportFile> => {
  const headers = response.headers();
  const generatedAtHeader = headers["x-export-generated-at"];
  const filterContextHeaderRaw = headers["x-export-filter-context"];

  expect(generatedAtHeader).toBeTruthy();
  expect(Number.isNaN(Date.parse(generatedAtHeader ?? ""))).toBe(false);
  expect(filterContextHeaderRaw).toBeTruthy();

  if (!generatedAtHeader || !filterContextHeaderRaw) {
    throw new Error("Missing export metadata headers.");
  }

  const parsedFile = format === "csv" ? await parseCsvExport(response) : await parseXlsxExport(response);

  return {
    ...parsedFile,
    generatedAtHeader,
    filterContextHeader: JSON.parse(filterContextHeaderRaw) as ParsedExportFile["filterContextHeader"]
  };
};

const toExpectedRows = (
  applications: OpsRetrievalSuccessResponse["applications"], format: ExportFormat = "xlsx"
): string[][] =>
  applications.map((application) =>
    (format === "csv" ? CSV_COLUMN_KEYS : XLSX_COLUMN_KEYS).map((key) => {
      if (key === "marketingConsentStatus") {
        if (application.marketingUnsubscribedAt) return "withdrawn";
        if (application.marketingConsent) return "opted_in";
        return application.marketingConsentRecordedAt ? "not_opted_in" : "not_recorded";
      }
      return format === "csv" && key === "contactPhone" && application[key] ? `'${application[key]}` : application[key] ?? "";
    })
  );

const EMAIL_COLUMN_INDEX = RECORD_COLUMN_KEYS.indexOf("email");

const selectRowsByEmails = (rows: string[][], emails: string[]): string[][] => {
  const emailSet = new Set(emails);
  return rows.filter((row) => emailSet.has(row[EMAIL_COLUMN_INDEX] ?? ""));
};

const fetchRetrievalRows = async (
  request: APIRequestContext,
  authorization: string,
  query: string
): Promise<OpsRetrievalSuccessResponse["applications"]> => {
  const response = await request.get(`/api/ops/applications${query}`, {
    headers: { authorization }
  });

  expect(response.status()).toBe(200);
  const payload = (await response.json()) as OpsRetrievalSuccessResponse;
  expect(payload.ok).toBe(true);
  return payload.applications;
};

const captureExportResponse = async (page: Page, format: ExportFormat): Promise<BrowserResponse> => {
  const responsePromise = page.waitForResponse((response) => {
    if (response.request().method() !== "POST") {
      return false;
    }

    const url = response.url();
    return url.includes(EXPORT_ENDPOINT) && url.includes(`format=${format}`);
  });

  await page.getByRole("button", { name: format === "csv" ? /export csv/i : /export xlsx/i }).click();
  const response = await responsePromise;
  expect(response.status()).toBe(200);

  return response;
};

const expectExportMetadata = (
  parsed: ParsedExportFile,
  expectedFilterContext: ParsedExportFile["filterContextHeader"]
): void => {
  expect(parsed.filterContextHeader).toEqual(expectedFilterContext);
  expect(parsed.metadata.get("generatedAt")).toBe(parsed.generatedAtHeader);
  expect(parsed.metadata.get("filter.from")).toBe(expectedFilterContext.from ?? "(none)");
  expect(parsed.metadata.get("filter.to")).toBe(expectedFilterContext.to ?? "(none)");
  expect(parsed.metadata.get("filter.statuses")).toBe(expectedFilterContext.statuses?.join("|") ?? "(none)");
  expect(parsed.metadata.get("filter.q")).toBe(expectedFilterContext.q ?? "(none)");
  expect(parsed.metadata.get("filter.noFiltersApplied")).toBe(expectedFilterContext.noFiltersApplied ? "true" : "false");
};

test.describe("US4 ops export flow", () => {
  test("exports full and filtered records in CSV/XLSX with metadata and retrieval parity", async ({ page, request }) => {
    const authorization = await authorizePage(page);
    const uniqueSuffix = `${Date.now()}`;
    const filterNeedle = `needle-${uniqueSuffix}`;
    const alphaEmail = `alpha-${uniqueSuffix}@clinic.example`;
    const betaEmail = `beta-${uniqueSuffix}@clinic.example`;
    const seededEmails = [alphaEmail, betaEmail];

    await seedPilotApplication(request, {
      practice: `Alpha ${filterNeedle}`,
      name: "Mina Fares",
      role: "manager",
      email: alphaEmail,
      volume: "1-5",
      city: "Austin",
      state: "TX",
      phone: "(202) 555-0123"
    });
    await seedPilotApplication(request, {
      practice: `Beta ${uniqueSuffix}`,
      name: "Laila Omar",
      role: "owner",
      email: betaEmail,
      volume: "6-15",
      city: "Albany",
      state: "NY"
    });

    await page.goto("/ops/applications");
    await expect(page.getByRole("table")).toBeVisible();

    const fullApplications = await fetchRetrievalRows(request, authorization, "");
    const fullExpectedSeededRows = selectRowsByEmails(toExpectedRows(fullApplications), seededEmails);
    expect(fullExpectedSeededRows).toHaveLength(2);

    const fullCsvResponse = await captureExportResponse(page, "csv");
    const fullCsvParsed = await parseExportFile(fullCsvResponse, "csv");
    expectExportMetadata(fullCsvParsed, {
      from: null,
      to: null,
      statuses: null,
      q: null,
      noFiltersApplied: true
    });
    expect(selectRowsByEmails(fullCsvParsed.dataRows, seededEmails)).toEqual(
      selectRowsByEmails(toExpectedRows(fullApplications, "csv"), seededEmails)
    );
    await expect(page.getByRole("status")).toHaveText(/csv export is ready/i);

    const fullXlsxResponse = await captureExportResponse(page, "xlsx");
    const fullXlsxParsed = await parseExportFile(fullXlsxResponse, "xlsx");
    expectExportMetadata(fullXlsxParsed, {
      from: null,
      to: null,
      statuses: null,
      q: null,
      noFiltersApplied: true
    });
    expect(selectRowsByEmails(fullXlsxParsed.dataRows, seededEmails)).toEqual(fullExpectedSeededRows);
    await expect(page.getByText(/xlsx export is ready/i)).toBeVisible();

    const filteredQuery = `?status=submitted&q=${encodeURIComponent(filterNeedle)}`;
    await page.goto(`/ops/applications${filteredQuery}`);
    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.getByText(`Alpha ${filterNeedle}`)).toBeVisible();
    await expect(page.getByText(`Beta ${uniqueSuffix}`)).toHaveCount(0);

    const filteredApplications = await fetchRetrievalRows(request, authorization, filteredQuery);
    const filteredExpectedRows = toExpectedRows(filteredApplications);

    const filteredCsvResponse = await captureExportResponse(page, "csv");
    const filteredCsvParsed = await parseExportFile(filteredCsvResponse, "csv");
    expectExportMetadata(filteredCsvParsed, {
      from: null,
      to: null,
      statuses: ["submitted"],
      q: filterNeedle,
      noFiltersApplied: false
    });
    expect(filteredCsvParsed.dataRows).toEqual(toExpectedRows(filteredApplications, "csv"));
    await expect(page.getByRole("status")).toHaveText(/csv export is ready/i);

    const filteredXlsxResponse = await captureExportResponse(page, "xlsx");
    const filteredXlsxParsed = await parseExportFile(filteredXlsxResponse, "xlsx");
    expectExportMetadata(filteredXlsxParsed, {
      from: null,
      to: null,
      statuses: ["submitted"],
      q: filterNeedle,
      noFiltersApplied: false
    });
    expect(filteredXlsxParsed.dataRows).toEqual(filteredExpectedRows);
    await expect(page.getByText(/xlsx export is ready/i)).toBeVisible();
  });

  test("supports zero-result exports in CSV and XLSX", async ({ page, request }) => {
    const authorization = await authorizePage(page);
    const uniqueSuffix = `${Date.now()}`;
    const query = `?status=accepted&q=no-match-${uniqueSuffix}`;

    await page.goto(`/ops/applications${query}`);
    await expect(page.getByText(/no pilot applications found yet/i)).toBeVisible();

    const expectedRows = toExpectedRows(await fetchRetrievalRows(request, authorization, query));
    expect(expectedRows).toHaveLength(0);

    const csvResponse = await captureExportResponse(page, "csv");
    const csvParsed = await parseExportFile(csvResponse, "csv");
    expectExportMetadata(csvParsed, {
      from: null,
      to: null,
      statuses: ["accepted"],
      q: `no-match-${uniqueSuffix}`,
      noFiltersApplied: false
    });
    expect(csvParsed.dataRows).toEqual(expectedRows);

    const xlsxResponse = await captureExportResponse(page, "xlsx");
    const xlsxParsed = await parseExportFile(xlsxResponse, "xlsx");
    expectExportMetadata(xlsxParsed, {
      from: null,
      to: null,
      statuses: ["accepted"],
      q: `no-match-${uniqueSuffix}`,
      noFiltersApplied: false
    });
    expect(xlsxParsed.dataRows).toEqual(expectedRows);
  });

  test("allows retry after a transient export failure", async ({ page }) => {
    await authorizePage(page);

    let attempt = 0;
    await page.route("**/api/ops/applications/export**", async (route) => {
      attempt += 1;

      if (attempt === 1) {
        await route.fulfill({
          status: 503,
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            message: "Temporary export failure."
          })
        });
        return;
      }

      await route.fallback();
    });

    await page.goto("/ops/applications");
    await page.getByRole("button", { name: /export xlsx/i }).click();

    await expect(page.locator("p[role='alert']")).toHaveText(/temporary export failure/i);
    await page.getByRole("button", { name: /retry export/i }).click();

    await expect(page.getByText(/xlsx export is ready/i)).toBeVisible();
    expect(attempt).toBeGreaterThanOrEqual(2);
  });
});
