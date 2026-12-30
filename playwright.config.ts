import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 3000);
const prototypePort = Number(process.env.PARITY_PROTOTYPE_PORT ?? 4173);
const prototypeBaseUrl = process.env.PARITY_PROTOTYPE_BASE_URL ?? `http://127.0.0.1:${prototypePort}`;
const authSecret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? "ops-retrieval-e2e-secret";
const REQUIRED_PARITY_PROJECTS = ["parity-desktop", "parity-mobile"] as const;
const prototypeServerScript = [
  "const http=require('http')",
  "const fs=require('fs')",
  "const path=require('path')",
  "const root=path.resolve('ouein-landing-page-prototype')",
  "const mime={'.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.m4a':'audio/mp4','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8'}",
  "http.createServer((req,res)=>{const requestPath=((req.url||'/').split('?')[0]);const normalized=decodeURIComponent(requestPath==='/'?'/index.html':requestPath);const filePath=path.resolve(root,'.'+normalized);if(!filePath.startsWith(root)){res.statusCode=403;res.end('forbidden');return;}fs.readFile(filePath,(error,data)=>{if(error){res.statusCode=404;res.end('not found');return;}const extension=path.extname(filePath).toLowerCase();res.setHeader('Content-Type',mime[extension]||'application/octet-stream');res.end(data);});}).listen(" +
    prototypePort +
    ",'127.0.0.1')"
].join(";");
const prototypeServerCommand = `node -e "${prototypeServerScript.replace(/"/g, '\\"')}"`;
const databaseShell = process.platform === "win32" ? "powershell" : "pwsh";

process.env.AUTH_SECRET = authSecret;
process.env.NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET ?? authSecret;
process.env.PARITY_PROTOTYPE_BASE_URL = prototypeBaseUrl;

const projects = [
  {
    name: "chromium",
    testIgnore: /us1-prototype-parity\.spec\.ts/,
    outputDir: ".tmp/marketing-preview/playwright",
    use: {
      ...devices["Desktop Chrome"]
    }
  },
  {
    name: "parity-desktop",
    testMatch: /us(1-marketing-navigation|1-prototype-parity|2-pilot-submit)\.spec\.ts/,
    outputDir: "test-results/parity-desktop",
    use: {
      ...devices["Desktop Chrome"],
      viewport: { width: 1366, height: 768 },
      trace: "on",
      video: "on",
      screenshot: "on"
    }
  },
  {
    name: "parity-mobile",
    testMatch: /us(1-marketing-navigation|1-prototype-parity|2-pilot-submit)\.spec\.ts/,
    outputDir: "test-results/parity-mobile",
    use: {
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      trace: "on",
      video: "on",
      screenshot: "on"
    }
  }
] as const;

const configuredProjectNames = new Set(projects.map((project) => project.name));
for (const requiredProject of REQUIRED_PARITY_PROJECTS) {
  if (!configuredProjectNames.has(requiredProject)) {
    throw new Error(`Missing required parity project "${requiredProject}" in playwright.config.ts.`);
  }
}

export default defineConfig({
  testDir: "./tests/e2e",
  globalTeardown: "./scripts/test-db/playwright.global-teardown.ts",
  timeout: 30_000,
  expect: {
    timeout: 5_000
  },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "list",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "on-first-retry"
  },
  webServer: [
    {
      command: `${databaseShell} -ExecutionPolicy Bypass -File scripts/test-db/disposable-db.ps1 serve -StateFile .tmp/playwright-test-db-state.json -Port ${port}`,
      url: `http://127.0.0.1:${port}`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        ...process.env,
        AUTH_SECRET: authSecret,
        NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET ?? authSecret,
        MARKETING_UNSUBSCRIBE_SECRET: process.env.MARKETING_UNSUBSCRIBE_SECRET ?? "local-playwright-test-only-marketing-unsubscribe-key"
      }
    },
    {
      command: prototypeServerCommand,
      url: prototypeBaseUrl,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000
    }
  ],
  projects: [...projects]
});
