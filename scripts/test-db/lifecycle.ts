import path from "node:path";
import { spawnSync } from "node:child_process";
import fs from "node:fs";

const scriptPath = path.resolve(process.cwd(), "scripts/test-db/disposable-db.ps1");

export type TestDbSession = {
  stateFile: string;
  databaseUrl: string;
};

const pickPowerShell = () => {
  if (process.platform === "win32") {
    return "powershell";
  }

  return "pwsh";
};

const runLifecycle = (
  action: "start" | "stop" | "reset",
  stateFile: string,
): Record<string, unknown> => {
  const shell = pickPowerShell();
  const args = [
    "-ExecutionPolicy",
    "Bypass",
    "-File",
    scriptPath,
    action,
    "-StateFile",
    stateFile,
    "-Json",
  ];

  const result = spawnSync(shell, args, {
    cwd: process.cwd(),
    encoding: "utf8",
    env: process.env,
  });

  if (result.error) {
    throw result.error;
  }

  const stdout = result.stdout?.trim() ?? "";
  if (result.status !== 0) {
    const stderr = result.stderr?.trim() ?? "";
    throw new Error(
      `Disposable test DB lifecycle failed (${action})` +
        `${stderr ? `: ${stderr}` : stdout ? `: ${stdout}` : ""}`,
    );
  }

  try {
    return stdout ? (JSON.parse(stdout) as Record<string, unknown>) : {};
  } catch {
    throw new Error(`Failed to parse disposable DB lifecycle output for "${action}".`);
  }
};

export const assertIsolatedTestDatabaseUrl = (databaseUrl: string): void => {
  let parsed: URL;
  try {
    parsed = new URL(databaseUrl);
  } catch {
    throw new Error("Disposable test DB URL is invalid.");
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== "postgresql:" && protocol !== "postgres:") {
    throw new Error("Disposable test DB URL must use PostgreSQL protocol.");
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== "127.0.0.1" && host !== "localhost") {
    throw new Error("Disposable test DB URL must target localhost.");
  }

  const dbName = parsed.pathname.replace(/^\//, "").toLowerCase();
  if (!dbName.includes("test")) {
    throw new Error("Disposable test DB URL must target a test database.");
  }
};

const applyDisposableDatabaseSchema = (databaseUrl: string): void => {
  const prismaSchemaPath = path.resolve(process.cwd(), "prisma/schema.prisma");
  if (!fs.existsSync(prismaSchemaPath)) {
    return;
  }

  const prismaCliPath = path.resolve(process.cwd(), "node_modules/prisma/build/index.js");
  if (!fs.existsSync(prismaCliPath)) {
    throw new Error("Prisma CLI is unavailable. Install dependencies before running tests.");
  }

  const prismaMigrationsPath = path.resolve(process.cwd(), "prisma/migrations");
  const hasMigrations =
    fs.existsSync(prismaMigrationsPath) &&
    fs.readdirSync(prismaMigrationsPath, { withFileTypes: true }).some((entry) => entry.isDirectory());

  const args = hasMigrations
    ? ["migrate", "deploy", "--schema", prismaSchemaPath]
    : ["db", "push", "--skip-generate", "--schema", prismaSchemaPath];

  const result = spawnSync(process.execPath, [prismaCliPath, ...args], {
    cwd: process.cwd(),
    encoding: "utf8",
    env: {
      ...process.env,
      APP_ENV: "test",
      NODE_ENV: "test",
      TEST_DATABASE_URL: databaseUrl,
      DATABASE_URL: databaseUrl,
      DIRECT_URL: databaseUrl,
    },
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    const stderr = result.stderr?.trim() ?? "";
    const stdout = result.stdout?.trim() ?? "";
    throw new Error(
      `Disposable test DB schema apply failed` +
        `${stderr ? `: ${stderr}` : stdout ? `: ${stdout}` : ""}`,
    );
  }
};

const ensureNotReusingNonTestDatabase = (databaseUrl: string): void => {
  const currentDatabaseUrl = process.env.DATABASE_URL;
  if (!currentDatabaseUrl) {
    return;
  }

  if (currentDatabaseUrl === databaseUrl) {
    return;
  }

  const currentHost = (() => {
    try {
      return new URL(currentDatabaseUrl).hostname.toLowerCase();
    } catch {
      return "";
    }
  })();

  const currentDbName = (() => {
    try {
      return new URL(currentDatabaseUrl).pathname.replace(/^\//, "").toLowerCase();
    } catch {
      return "";
    }
  })();

  if (
    currentHost &&
    currentHost !== "127.0.0.1" &&
    currentHost !== "localhost" &&
    !currentDbName.includes("test")
  ) {
    throw new Error(
      "Refusing test run: existing DATABASE_URL points to a non-local, non-test database.",
    );
  }
};

export const startDisposableTestDatabase = (stateFile: string): TestDbSession => {
  const payload = runLifecycle("start", stateFile);
  const databaseUrl = String(payload.databaseUrl ?? "");

  if (!databaseUrl) {
    throw new Error("Disposable test DB lifecycle did not return a database URL.");
  }

  assertIsolatedTestDatabaseUrl(databaseUrl);
  ensureNotReusingNonTestDatabase(databaseUrl);
  applyDisposableDatabaseSchema(databaseUrl);

  process.env.APP_ENV = "test";
  process.env.TEST_DATABASE_URL = databaseUrl;
  process.env.DATABASE_URL = databaseUrl;

  return {
    stateFile: String(payload.stateFile ?? stateFile),
    databaseUrl,
  };
};

export const stopDisposableTestDatabase = (stateFile: string): void => {
  runLifecycle("stop", stateFile);
};
