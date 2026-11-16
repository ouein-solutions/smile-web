# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: us3-ops-retrieval.spec.ts >> US3 ops retrieval flow >> shows filtered retrieval rows through the ops retrieval view
- Location: tests\e2e\us3-ops-retrieval.spec.ts:74:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('table')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('table') with timeout 5000ms
  - waiting for getByRole('table')

```

```yaml
- text: Unauthorized
```

# Test source

```ts
  1   | import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
  2   | import { encode } from "next-auth/jwt";
  3   | 
  4   | const AUTH_SECRET = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? "ops-retrieval-e2e-secret";
  5   | const AUTH_SALT = "authjs.session-token";
  6   | const SESSION_COOKIE_NAMES = ["authjs.session-token", "next-auth.session-token"] as const;
  7   | const RETRIEVAL_ENDPOINT = "**/api/ops/applications**";
  8   | 
  9   | const createAuthSessionToken = async (roles: string[] = ["ops_reader"]): Promise<string> =>
  10  |   encode({
  11  |     secret: AUTH_SECRET,
  12  |     salt: AUTH_SALT,
  13  |     token: {
  14  |       sub: "ops-e2e-user",
  15  |       roles
  16  |     }
  17  |   });
  18  | 
  19  | const authorizePage = async (page: Page): Promise<string> => {
  20  |   const token = await createAuthSessionToken();
  21  |   const authorization = `Bearer ${token}`;
  22  |   await page.context().addCookies(
  23  |     SESSION_COOKIE_NAMES.map((name) => ({
  24  |       name,
  25  |       value: token,
  26  |       domain: "127.0.0.1",
  27  |       path: "/"
  28  |     }))
  29  |   );
  30  |   await page.context().setExtraHTTPHeaders({ authorization });
  31  |   return authorization;
  32  | };
  33  | 
  34  | const seedPilotApplication = async (
  35  |   request: APIRequestContext,
  36  |   input: {
  37  |     practice: string;
  38  |     name: string;
  39  |     role: string;
  40  |     email: string;
  41  |     volume: string;
  42  |     location?: string;
  43  |   }
  44  | ) => {
  45  |   const now = Date.now();
  46  |   const response = await request.post("/api/pilot-applications", {
  47  |     data: {
  48  |       ...input,
  49  |       startedAt: now - 5_000,
  50  |       submittedAt: now
  51  |     }
  52  |   });
  53  | 
  54  |   expect(response.status()).toBe(201);
  55  |   await expect(response.json()).resolves.toMatchObject({
  56  |     ok: true,
  57  |     state: "submitted"
  58  |   });
  59  | };
  60  | 
  61  | test.describe("US3 ops retrieval flow", () => {
  62  |   test("denies unauthorized retrieval access", async ({ page, request }) => {
  63  |     const pageResponse = await page.goto("/ops/applications");
  64  | 
  65  |     expect(pageResponse?.status()).toBe(401);
  66  |     await expect(page.locator("body")).toContainText(/unauthorized/i);
  67  |     await expect(page.getByRole("table")).toHaveCount(0);
  68  | 
  69  |     const apiResponse = await request.get("/api/ops/applications");
  70  |     expect(apiResponse.status()).toBe(401);
  71  |     await expect(apiResponse.json()).resolves.toEqual({ error: "unauthenticated" });
  72  |   });
  73  | 
  74  |   test("shows filtered retrieval rows through the ops retrieval view", async ({ page, request }) => {
  75  |     await authorizePage(page);
  76  | 
  77  |     const uniqueSuffix = `${Date.now()}`;
  78  |     const filterNeedle = `needle-${uniqueSuffix}`;
  79  |     await seedPilotApplication(request, {
  80  |       practice: `Alpha ${filterNeedle}`,
  81  |       name: "Mina Fares",
  82  |       role: "manager",
  83  |       email: `ops-alpha-${uniqueSuffix}@clinic.example`,
  84  |       volume: "1-5",
  85  |       location: "Cairo"
  86  |     });
  87  |     await seedPilotApplication(request, {
  88  |       practice: `Beta ${uniqueSuffix}`,
  89  |       name: "Laila Omar",
  90  |       role: "owner",
  91  |       email: `ops-beta-${uniqueSuffix}@clinic.example`,
  92  |       volume: "6-15",
  93  |       location: "Alexandria"
  94  |     });
  95  | 
  96  |     const today = new Date().toISOString().slice(0, 10);
  97  |     await page.goto(
  98  |       `/ops/applications?from=${today}&to=${today}&status=submitted&q=${encodeURIComponent(filterNeedle)}`
  99  |     );
  100 | 
> 101 |     await expect(page.getByRole("table")).toBeVisible();
      |                                           ^ Error: expect(locator).toBeVisible() failed
  102 |     const alphaRow = page.getByRole("row", { name: new RegExp(`Alpha ${filterNeedle}`) });
  103 |     await expect(alphaRow).toBeVisible();
  104 |     await expect(
  105 |       alphaRow.getByText(
  106 |         `Mina Fares (manager) • ops-alpha-${uniqueSuffix}@clinic.example • Location: Cairo • Volume: 1-5`
  107 |       )
  108 |     ).toBeVisible();
  109 |     await expect(alphaRow.getByText("submitted")).toBeVisible();
  110 |     await expect(page.locator("tbody tr")).toHaveCount(1);
  111 |     await expect(page.getByText(`Beta ${uniqueSuffix}`)).toHaveCount(0);
  112 |   });
  113 | 
  114 |   test("renders explicit empty state when active retrieval filters match no records", async ({ page, request }) => {
  115 |     await authorizePage(page);
  116 | 
  117 |     const uniqueSuffix = `${Date.now()}`;
  118 |     await seedPilotApplication(request, {
  119 |       practice: `Has Data ${uniqueSuffix}`,
  120 |       name: "Rana Samir",
  121 |       role: "other",
  122 |       email: `ops-has-data-${uniqueSuffix}@clinic.example`,
  123 |       volume: "30+",
  124 |       location: "Giza"
  125 |     });
  126 | 
  127 |     await page.goto(`/ops/applications?q=no-match-${uniqueSuffix}`);
  128 | 
  129 |     await expect(page.getByText(/no pilot applications found yet/i)).toBeVisible();
  130 |     await expect(page.getByRole("table")).toHaveCount(0);
  131 |     await expect(page.getByText(`Has Data ${uniqueSuffix}`)).toHaveCount(0);
  132 |   });
  133 | 
  134 |   test("supports retry after a simulated retrieval failure", async ({ page }) => {
  135 |     await authorizePage(page);
  136 | 
  137 |     let attempt = 0;
  138 |     await page.route(RETRIEVAL_ENDPOINT, async (route) => {
  139 |       attempt += 1;
  140 | 
  141 |       if (attempt === 1) {
  142 |         await route.fulfill({
  143 |           status: 503,
  144 |           headers: { "content-type": "application/json" },
  145 |           body: JSON.stringify({
  146 |             message: "Temporary retrieval failure."
  147 |           })
  148 |         });
  149 |         return;
  150 |       }
  151 | 
  152 |       await route.fulfill({
  153 |         status: 200,
  154 |         headers: { "content-type": "application/json" },
  155 |         body: JSON.stringify({
  156 |           applications: [
  157 |             {
  158 |               id: "app-retry-1",
  159 |               submittedAt: "2026-11-11T10:00:00.000Z",
  160 |               status: "submitted",
  161 |               clinicName: "Retry Success Clinic",
  162 |               contactName: "Amina Ali",
  163 |               contactRole: "manager",
  164 |               email: "retry@clinic.example",
  165 |               volume: "16-30",
  166 |               location: "Cairo"
  167 |             }
  168 |           ]
  169 |         })
  170 |       });
  171 |     });
  172 | 
  173 |     await page.goto("/ops/applications");
  174 | 
  175 |     await expect(page.locator("p[role='alert']")).toHaveText(/temporary retrieval failure/i);
  176 |     await page.getByRole("button", { name: /retry/i }).click();
  177 | 
  178 |     await expect(page.getByRole("table")).toBeVisible();
  179 |     await expect(page.getByText("Retry Success Clinic")).toBeVisible();
  180 |     expect(attempt).toBeGreaterThanOrEqual(2);
  181 |   });
  182 | });
  183 | 
```