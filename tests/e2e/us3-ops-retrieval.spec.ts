import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { encode } from "next-auth/jwt";

const AUTH_SECRET = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? "ops-retrieval-e2e-secret";
const AUTH_SALT = "authjs.session-token";
const SESSION_COOKIE_NAMES = ["authjs.session-token", "next-auth.session-token"] as const;
const RETRIEVAL_ENDPOINT = "**/api/ops/applications**";

const createAuthSessionToken = async (roles: string[] = ["ops_reader"]): Promise<string> =>
  encode({
    secret: AUTH_SECRET,
    salt: AUTH_SALT,
    token: {
      sub: "ops-e2e-user",
      roles
    }
  });

const authorizePage = async (page: Page): Promise<string> => {
  const token = await createAuthSessionToken();
  const authorization = `Bearer ${token}`;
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

test.describe("US3 ops retrieval flow", () => {
  test("denies unauthorized retrieval access", async ({ page, request }) => {
    const pageResponse = await page.goto("/ops/applications");

    expect(pageResponse?.status()).toBe(401);
    await expect(page.locator("body")).toContainText(/unauthorized/i);
    await expect(page.getByRole("table")).toHaveCount(0);

    const apiResponse = await request.get("/api/ops/applications");
    expect(apiResponse.status()).toBe(401);
    await expect(apiResponse.json()).resolves.toEqual({ error: "unauthenticated" });
  });

  test("shows filtered retrieval rows through the ops retrieval view", async ({ page, request }) => {
    await authorizePage(page);

    const uniqueSuffix = `${Date.now()}`;
    const filterNeedle = `needle-${uniqueSuffix}`;
    await seedPilotApplication(request, {
      practice: `Alpha ${filterNeedle}`,
      name: "Mina Fares",
      role: "manager",
      email: `ops-alpha-${uniqueSuffix}@clinic.example`,
      volume: "1-5",
      city: "Austin",
      state: "TX",
      phone: "(202) 555-0123"
    });
    await seedPilotApplication(request, {
      practice: `Beta ${uniqueSuffix}`,
      name: "Laila Omar",
      role: "owner",
      email: `ops-beta-${uniqueSuffix}@clinic.example`,
      volume: "6-15",
      city: "Albany",
      state: "NY"
    });

    const today = new Date().toISOString().slice(0, 10);
    await page.goto(
      `/ops/applications?from=${today}&to=${today}&status=submitted&q=${encodeURIComponent(filterNeedle)}`
    );

    await expect(page.getByRole("table")).toBeVisible();
    const alphaRow = page.getByRole("row", { name: new RegExp(`Alpha ${filterNeedle}`) });
    await expect(alphaRow).toBeVisible();
    await expect(
      alphaRow.getByText(
        `Mina Fares (manager) • ops-alpha-${uniqueSuffix}@clinic.example • Phone: +12025550123 • Country: United States • City: Austin • State / region: TX • Volume: 1-5`
      )
    ).toBeVisible();
    await expect(alphaRow.getByText("submitted")).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.getByText(`Beta ${uniqueSuffix}`)).toHaveCount(0);
  });

  test("renders explicit empty state when active retrieval filters match no records", async ({ page, request }) => {
    await authorizePage(page);

    const uniqueSuffix = `${Date.now()}`;
    await seedPilotApplication(request, {
      practice: `Has Data ${uniqueSuffix}`,
      name: "Rana Samir",
      role: "other",
      email: `ops-has-data-${uniqueSuffix}@clinic.example`,
      volume: "30+",
      city: "Austin",
      state: "TX"
    });

    await page.goto(`/ops/applications?q=no-match-${uniqueSuffix}`);

    await expect(page.getByText(/no pilot applications found yet/i)).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
    await expect(page.getByText(`Has Data ${uniqueSuffix}`)).toHaveCount(0);
  });

  test("supports retry after a simulated retrieval failure", async ({ page }) => {
    await authorizePage(page);

    let attempt = 0;
    await page.route(RETRIEVAL_ENDPOINT, async (route) => {
      attempt += 1;

      if (attempt === 1) {
        await route.fulfill({
          status: 503,
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            message: "Temporary retrieval failure."
          })
        });
        return;
      }

      await route.fulfill({
        status: 200,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          applications: [
            {
              id: "app-retry-1",
              submittedAt: "2026-11-11T10:00:00.000Z",
              status: "submitted",
              clinicName: "Retry Success Clinic",
              contactName: "Amina Ali",
              contactRole: "manager",
              email: "retry@clinic.example",
              volume: "16-30",
              location: "Cairo"
            }
          ]
        })
      });
    });

    await page.goto("/ops/applications");

    await expect(page.locator("p[role='alert']")).toHaveText(/temporary retrieval failure/i);
    await page.getByRole("button", { name: /retry/i }).click();

    await expect(page.getByRole("table")).toBeVisible();
    await expect(page.getByText("Retry Success Clinic")).toBeVisible();
    expect(attempt).toBeGreaterThanOrEqual(2);
  });
});
