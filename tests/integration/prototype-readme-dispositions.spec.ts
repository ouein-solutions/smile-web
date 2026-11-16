import { readFile } from "node:fs/promises";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

type ParityStatus = "MATCHED" | "APPROVED_DEVIATION" | "DEFERRED_BY_SPEC";

type ParityRow = Readonly<{
  id: string;
  baselineItem: string;
  implementationEvidence: string;
  status: ParityStatus;
  dispositionReference: string;
}>;

type DeviationRow = Readonly<{
  id: string;
  status: ParityStatus;
  matrixItems: string[];
  explicitApprovalReference: string;
}>;

type PackageManifest = Readonly<{
  scripts?: Record<string, string>;
}>;

const ALLOWED_STATUSES: readonly ParityStatus[] = ["MATCHED", "APPROVED_DEVIATION", "DEFERRED_BY_SPEC"];
const EXPECTED_PARITY_IDS = Array.from({ length: 23 }, (_, index) => `PM-${String(index + 1).padStart(3, "0")}`);
const REQUIRED_PARITY_PROJECTS = ["parity-desktop", "parity-mobile"] as const;
const REQUIRED_VISUAL_ACCEPTANCE_PHRASE = "ACCEPT VISUAL 001-ouein-marketing-website";
const REQUIRED_VISUAL_ACCEPTANCE_ENV = "VISUAL_ACCEPTANCE_PHRASE";

const PARITY_MATRIX_PATH = path.resolve(process.cwd(), "docs/design/prototype-parity-matrix.md");
const DEVIATION_REGISTER_PATH = path.resolve(process.cwd(), "docs/design/prototype-deviations.md");
const PACKAGE_MANIFEST_PATH = path.resolve(process.cwd(), "package.json");
const PLAYWRIGHT_CONFIG_PATH = path.resolve(process.cwd(), "playwright.config.ts");
const QUICKSTART_PATH = path.resolve(process.cwd(), "specs/001-ouein-marketing-website/quickstart.md");

const cleanCell = (value: string): string => value.replace(/`/g, "").replace(/\*\*/g, "").trim();

const normalizeStatus = (value: string): ParityStatus => {
  const normalized = cleanCell(value).toUpperCase();
  if (!ALLOWED_STATUSES.includes(normalized as ParityStatus)) {
    throw new Error(`Unexpected parity status: ${value}`);
  }
  return normalized as ParityStatus;
};

const findSectionLines = (markdown: string, heading: string): string[] => {
  const lines = markdown.split(/\r?\n/);
  const headingIndex = lines.findIndex((line) => line.trim() === heading);
  if (headingIndex === -1) {
    throw new Error(`Missing section heading: ${heading}`);
  }

  const sectionLines: string[] = [];
  for (let index = headingIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.trim().startsWith("## ")) {
      break;
    }
    sectionLines.push(line);
  }

  return sectionLines;
};

const parseMarkdownTable = (lines: string[], headerToken: string): string[][] => {
  const headerIndex = lines.findIndex((line) => line.trim().startsWith("|") && line.includes(headerToken));
  if (headerIndex === -1) {
    throw new Error(`Table header not found for token: ${headerToken}`);
  }

  const rows: string[][] = [];
  for (let index = headerIndex + 2; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line.startsWith("|")) {
      break;
    }

    const columns = line.split("|").slice(1, -1).map((column) => column.trim());
    if (columns.length > 0) {
      rows.push(columns);
    }
  }

  return rows;
};

const parseParityRows = (markdown: string): ParityRow[] => {
  const sectionLines = findSectionLines(markdown, "## Parity Matrix");
  const rows = parseMarkdownTable(sectionLines, "Baseline source");

  return rows.map((columns) => {
    if (columns.length < 6) {
      throw new Error(`Invalid parity matrix row: ${columns.join(" | ")}`);
    }

    return {
      id: cleanCell(columns[0]),
      baselineItem: cleanCell(columns[2]),
      implementationEvidence: cleanCell(columns[3]),
      status: normalizeStatus(columns[4]),
      dispositionReference: cleanCell(columns[5])
    };
  });
};

const parseDeviationRows = (markdown: string): DeviationRow[] => {
  const sectionLines = findSectionLines(markdown, "## Deviation Entries");
  const rows = parseMarkdownTable(sectionLines, "Deviation ID");

  return rows.map((columns) => {
    if (columns.length < 7) {
      throw new Error(`Invalid deviation register row: ${columns.join(" | ")}`);
    }

    return {
      id: cleanCell(columns[0]),
      matrixItems: cleanCell(columns[1])
        .split(",")
        .map((value) => value.trim())
        .filter((value) => value.length > 0),
      status: normalizeStatus(columns[2]),
      explicitApprovalReference: cleanCell(columns[4])
    };
  });
};

const hasExplicitApprovalReference = (value: string): boolean => {
  const normalized = value.trim().toUpperCase();
  return normalized.length > 0 && !["N/A", "NONE", "TBD", "-", "TRACKED"].includes(normalized);
};

const hasImageComparisonEvidence = (value: string): boolean =>
  /visual-diff|diff image|baseline\/implementation|image comparison|quantitative diff|artifact/i.test(value);

const isDomCountOnlyEvidence = (value: string): boolean => {
  const normalized = value.trim();
  if (normalized.length === 0) {
    return false;
  }

  const referencesDomCounts = /dom presence|element counts?/i.test(normalized);
  if (!referencesDomCounts) {
    return false;
  }

  return !hasImageComparisonEvidence(normalized);
};

const evaluateGovernance = (parityRows: ParityRow[], deviationRows: Map<string, DeviationRow>): string[] => {
  const issues: string[] = [];

  for (const row of parityRows) {
    if (isDomCountOnlyEvidence(row.implementationEvidence)) {
      issues.push(
        `${row.id}: DOM presence/element counts are insufficient parity evidence without linked image-comparison artifacts.`
      );
    }

    if (row.status === "DEFERRED_BY_SPEC") {
      issues.push(
        `${row.id}: status DEFERRED_BY_SPEC is merge-blocking and must be resolved to MATCHED or APPROVED_DEVIATION.`
      );
      continue;
    }

    if (row.status === "MATCHED") {
      continue;
    }

    if (row.dispositionReference === "" || row.dispositionReference.toUpperCase() === "N/A") {
      issues.push(`${row.id}: non-matched item is missing a disposition reference.`);
      continue;
    }

    const deviation = deviationRows.get(row.dispositionReference);
    if (!deviation) {
      issues.push(`${row.id}: disposition ${row.dispositionReference} is not in the deviation register.`);
      continue;
    }

    if (!deviation.matrixItems.includes(row.id)) {
      issues.push(`${row.id}: deviation ${deviation.id} does not reference the matrix item.`);
    }

    if (deviation.status !== row.status) {
      issues.push(`${row.id}: matrix status ${row.status} does not match deviation status ${deviation.status}.`);
    }

    if (row.status === "APPROVED_DEVIATION" && !hasExplicitApprovalReference(deviation.explicitApprovalReference)) {
      issues.push(`${row.id}: approved deviation ${deviation.id} is missing explicit human approval reference.`);
    }
  }

  return issues;
};

const evaluateReadinessGateCommand = (command: string | undefined): string[] => {
  if (!command) {
    return ["Missing test:readiness:prototype script in package.json."];
  }

  const issues: string[] = [];

  if (!command.includes("tests/integration/prototype-readme-dispositions.spec.ts")) {
    issues.push("Readiness command must execute prototype parity disposition governance integration tests.");
  }

  if (!command.includes("test:e2e:parity-gate")) {
    issues.push("Readiness command must execute parity E2E gate checks.");
  }

  if (!command.includes(REQUIRED_VISUAL_ACCEPTANCE_ENV)) {
    issues.push(`Readiness command must require ${REQUIRED_VISUAL_ACCEPTANCE_ENV} before continuing.`);
  }

  if (!command.includes(REQUIRED_VISUAL_ACCEPTANCE_PHRASE)) {
    issues.push(
      `Readiness command must require exact human visual acceptance phrase: ${REQUIRED_VISUAL_ACCEPTANCE_PHRASE}.`
    );
  }

  return issues;
};

describe("prototype README parity dispositions governance", () => {
  let parityRows: ParityRow[] = [];
  let deviationRows = new Map<string, DeviationRow>();
  let packageManifest: PackageManifest = {};
  let playwrightConfigSource = "";
  let parityMatrixSource = "";
  let quickstartSource = "";

  beforeAll(async () => {
    const [parityMatrixMarkdown, deviationRegisterMarkdown, packageManifestSource, playwrightConfig, quickstartMarkdown] =
      await Promise.all([
        readFile(PARITY_MATRIX_PATH, "utf8"),
        readFile(DEVIATION_REGISTER_PATH, "utf8"),
        readFile(PACKAGE_MANIFEST_PATH, "utf8"),
        readFile(PLAYWRIGHT_CONFIG_PATH, "utf8"),
        readFile(QUICKSTART_PATH, "utf8")
      ]);

    parityMatrixSource = parityMatrixMarkdown;
    parityRows = parseParityRows(parityMatrixMarkdown);
    deviationRows = new Map(parseDeviationRows(deviationRegisterMarkdown).map((row) => [row.id, row]));
    packageManifest = JSON.parse(packageManifestSource) as PackageManifest;
    playwrightConfigSource = playwrightConfig;
    quickstartSource = quickstartMarkdown;
  });

  it("enforces strict baseline inventory completeness for parity IDs", () => {
    const actualIds = parityRows.map((row) => row.id);
    const actualIdSet = new Set(actualIds);
    const expectedIdSet = new Set(EXPECTED_PARITY_IDS);

    const missingIds = EXPECTED_PARITY_IDS.filter((id) => !actualIdSet.has(id));
    const unexpectedIds = actualIds.filter((id) => !expectedIdSet.has(id));
    const duplicateIds = actualIds.filter((id, index) => actualIds.indexOf(id) !== index);

    expect(missingIds, `Missing expected parity IDs: ${missingIds.join(", ")}`).toEqual([]);
    expect(unexpectedIds, `Unexpected parity IDs present: ${unexpectedIds.join(", ")}`).toEqual([]);
    expect(duplicateIds, `Duplicate parity IDs present: ${duplicateIds.join(", ")}`).toEqual([]);
    expect(actualIds).toHaveLength(EXPECTED_PARITY_IDS.length);
  });

  it("covers required section/navigation/apply behavior parity and required asset dispositions", () => {
    const rowsById = new Map(parityRows.map((row) => [row.id, row]));

    const requiredSectionAndNavigationItems = ["PM-002", "PM-003", "PM-005"];
    for (const itemId of requiredSectionAndNavigationItems) {
      const row = rowsById.get(itemId);
      expect(row, `Missing parity matrix row ${itemId}`).toBeDefined();
      expect(row?.status).toBe("MATCHED");
    }

    const requiredBehaviorItems = ["PM-006", "PM-008", "PM-010", "PM-011", "PM-017", "PM-018"];
    for (const itemId of requiredBehaviorItems) {
      const row = rowsById.get(itemId);
      expect(row, `Missing parity behavior row ${itemId}`).toBeDefined();
      expect(row?.status, `${itemId} must not remain deferred`).not.toBe("DEFERRED_BY_SPEC");
    }

    const accessibilityRow = rowsById.get("PM-020");
    expect(accessibilityRow, "Missing PM-020 accessibility parity row").toBeDefined();
    expect(accessibilityRow?.status, "PM-020 must be terminal and non-deferred").not.toBe("DEFERRED_BY_SPEC");
    expect(accessibilityRow?.baselineItem.toLowerCase()).toContain("keyboard");
    expect(accessibilityRow?.baselineItem.toLowerCase()).toContain("reduced-motion");

    const audioRow = rowsById.get("PM-011");
    expect(audioRow, "Missing PM-011 optional user-triggered background audio intent row").toBeDefined();
    expect(audioRow?.baselineItem.toLowerCase()).toContain("audio");
    expect(audioRow?.dispositionReference).not.toBe("N/A");

    const faviconRow = rowsById.get("PM-012");
    expect(faviconRow, "Missing PM-012 favicon parity row").toBeDefined();
    expect(faviconRow?.baselineItem.toLowerCase()).toContain("favicon");
    expect(faviconRow?.dispositionReference).not.toBe("N/A");

    const requiredLaunchDispositionItems = ["PM-013", "PM-014", "PM-015", "PM-023"];
    for (const itemId of requiredLaunchDispositionItems) {
      const row = rowsById.get(itemId);
      expect(row, `Missing parity disposition row ${itemId}`).toBeDefined();
      expect(row?.dispositionReference).not.toBe("N/A");
    }

    const dev005ClosureItems = ["PM-013", "PM-014", "PM-015"];
    for (const itemId of dev005ClosureItems) {
      const row = rowsById.get(itemId);
      expect(row, `Missing DEV-005 closure row ${itemId}`).toBeDefined();
      expect(row?.status, `${itemId} must be terminal and non-deferred`).not.toBe("DEFERRED_BY_SPEC");
    }
  });

  it("enforces parity-matrix and deviation-register governance rules", () => {
    const governanceIssues = evaluateGovernance(parityRows, deviationRows);
    expect(governanceIssues).toEqual([]);
  });

  it("requires explicit behavior checkpoints and defect-containment policy in parity matrix evidence", () => {
    expect(parityMatrixSource).toMatch(/0s\/5s\/10s\/15s\/20s\/25s/i);
    expect(parityMatrixSource).toMatch(/pause\/play/i);
    expect(parityMatrixSource).toMatch(/sound toggle/i);
    expect(parityMatrixSource).toMatch(/audio sync/i);
    expect(parityMatrixSource).toMatch(/reduced-motion/i);
    expect(parityMatrixSource).toMatch(/FAQ open\/close/i);
    expect(parityMatrixSource).toMatch(/form error\/success\/reset/i);
    expect(parityMatrixSource).toMatch(/bounded equivalent-instance search/i);
  });

  it("fails governance when parity evidence relies on DOM presence/counts alone", () => {
    const simulatedRows = parityRows.map((row) =>
      row.id === "PM-002"
        ? {
            ...row,
            implementationEvidence: "DOM presence and element counts verified."
          }
        : row
    );

    const governanceIssues = evaluateGovernance(simulatedRows, deviationRows);
    expect(governanceIssues.join("\n")).toMatch(
      /DOM presence\/element counts are insufficient parity evidence without linked image-comparison artifacts/i
    );
  });

  it("fails governance when any deferred status is present at merge readiness", () => {
    const simulatedRows = parityRows.map((row) =>
      row.id === "PM-002"
        ? {
            ...row,
            status: "DEFERRED_BY_SPEC" as const,
            dispositionReference: "DEV-DEFERRED"
          }
        : row
    );

    const simulatedDeviations = new Map(deviationRows);
    simulatedDeviations.set("DEV-DEFERRED", {
      id: "DEV-DEFERRED",
      matrixItems: ["PM-002"],
      status: "DEFERRED_BY_SPEC",
      explicitApprovalReference: "N/A"
    });

    const governanceIssues = evaluateGovernance(simulatedRows, simulatedDeviations);
    expect(governanceIssues.join("\n")).toMatch(/DEFERRED_BY_SPEC is merge-blocking/i);
  });

  it("fails governance when an unapproved deviation is present", () => {
    const simulatedRows = parityRows.map((row) =>
      row.id === "PM-002"
        ? {
            ...row,
            status: "APPROVED_DEVIATION" as const,
            dispositionReference: "DEV-UNAPPROVED"
          }
        : row
    );

    const simulatedDeviations = new Map(deviationRows);
    simulatedDeviations.set("DEV-UNAPPROVED", {
      id: "DEV-UNAPPROVED",
      matrixItems: ["PM-002"],
      status: "APPROVED_DEVIATION",
      explicitApprovalReference: "N/A"
    });

    const governanceIssues = evaluateGovernance(simulatedRows, simulatedDeviations);
    expect(governanceIssues.join("\n")).toMatch(/missing explicit human approval reference/i);
  });

  it("enforces parity-gate command wiring for desktop/mobile projects", () => {
    const parityGateCommand = packageManifest.scripts?.["test:e2e:parity-gate"];
    expect(parityGateCommand, "Missing test:e2e:parity-gate script in package.json").toBeDefined();
    expect(parityGateCommand).toContain("tests/e2e/us1-prototype-parity.spec.ts");

    for (const projectName of REQUIRED_PARITY_PROJECTS) {
      expect(
        parityGateCommand,
        `Parity gate command must include --project=${projectName} to enforce desktop/mobile coverage`
      ).toContain(`--project=${projectName}`);
      expect(playwrightConfigSource, `Playwright config must define ${projectName} project`).toContain(
        `name: "${projectName}"`
      );
    }

    const readinessGateCommand = packageManifest.scripts?.["test:readiness:prototype"];
    const readinessIssues = evaluateReadinessGateCommand(readinessGateCommand);
    expect(readinessIssues).toEqual([]);
  });

  it("fails readiness gate wiring when exact human acceptance phrase is removed", () => {
    const readinessGateCommand = packageManifest.scripts?.["test:readiness:prototype"];
    const simulatedCommand = readinessGateCommand?.replace(REQUIRED_VISUAL_ACCEPTANCE_PHRASE, "ACCEPT VISUAL");

    const readinessIssues = evaluateReadinessGateCommand(simulatedCommand);
    expect(readinessIssues.join("\n")).toMatch(/exact human visual acceptance phrase/i);
  });

  it("documents non-bypassable pre-AWAITING_MERGE visual acceptance gate", () => {
    expect(quickstartSource).toContain(REQUIRED_VISUAL_ACCEPTANCE_PHRASE);
    expect(quickstartSource).toMatch(/non-bypassable/i);
    expect(quickstartSource).toMatch(/pre-`AWAITING_MERGE`|before `AWAITING_MERGE`/i);
  });
});
