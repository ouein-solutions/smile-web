import { expect, test, type Page } from "@playwright/test";
import { encode } from "next-auth/jwt";
import type { Locale } from "../../src/lib/content/locale";
import { marketingCopy } from "../../src/lib/content/marketing";

async function selectCountry(page: Page, locale: Locale, country: string) {
  const name = new Intl.DisplayNames(locale, { type: "region" }).of(country)!;
  await page.locator("#f-country").click();
  await page.getByRole("combobox", { name: marketingCopy(locale).form.picker.searchCountry, exact: true }).fill(name);
  await page.getByRole("option", { name, exact: true }).click();
  await expect(page.locator("#f-country")).toHaveText(name);
}

async function fillRequired(page: Page, suffix: string, locale: Locale, country = "DE") {
  await page.locator("#f-name").fill("Amina Ali");
  await page.locator("#f-practice").fill(`Browser Dental ${suffix}`);
  await page.locator("#f-role").click();
  await page.getByRole("option", { name: marketingCopy(locale).form.roles.manager }).click();
  await page.locator("#f-email").fill(`browser-${suffix}@clinic.example`);
  await selectCountry(page, locale, country);
  await page.locator("#f-city").fill(country === "DE" ? "Berlin" : "Cairo");
}

test("starts unchecked, validates required international fields and retries without opt-in", async ({ page }) => {
  let attempts = 0;
  await page.route("**/api/pilot-applications", async (route) => {
    attempts += 1;
    if (attempts === 1) {
      await route.fulfill({ status: 503, json: { ok: false, code: "PERSISTENCE_UNAVAILABLE" } });
    } else {
      const payload = route.request().postDataJSON();
      expect(payload).toMatchObject({ country: "DE", city: "Berlin", marketingConsent: false });
      expect(payload).not.toHaveProperty("state");
      await route.fulfill({ status: 201, json: { ok: true, state: "submitted" } });
    }
  });
  const { form } = marketingCopy("de");
  await page.goto("/de#apply");
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await page.locator("#apply-submit").click();
  await expect(page.locator("#f-name")).toBeFocused();
  await expect(page.locator("#pilot-form").getByRole("alert")).toContainText(`${form.labels.country}: ${form.required}`);
  expect(attempts).toBe(0);
  await fillRequired(page, Date.now().toString(), "de");
  await expect(page.locator("#f-phone-code")).toHaveText("+49");
  await page.locator("#apply-submit").click();
  await expect(page.locator("#apply-error")).toHaveText(form.retry);
  await expect(page.locator("#f-city")).toHaveValue("Berlin");
  await page.locator("#apply-submit").click();
  await expect(page.locator("#apply-success")).toContainText(form.reply);
  await expect(page.locator("#apply-success a")).toHaveCount(0);
});

test("keeps a number and shared-code override across residence changes and normalizes international paste", async ({ page }) => {
  const { form } = marketingCopy("en");
  let submissions = 0;
  await page.route("**/api/pilot-applications", async (route) => {
    submissions += 1;
    expect(route.request().postDataJSON()).toMatchObject({ country: "AE", phone: "+14165550123" });
    await route.fulfill({ status: 201, json: { ok: true, state: "submitted" } });
  });
  await page.goto("/#apply");
  await fillRequired(page, Date.now().toString(), "en");
  const phone = page.locator("#f-phone");
  const prefix = page.locator("#f-phone-code");
  await expect(prefix).toHaveText("+49");
  await phone.fill("030 123456");
  await selectCountry(page, "en", "ES");
  await expect(prefix).toHaveText("+49");
  await expect(phone).toHaveValue("030 123456");
  await expect(phone).toHaveAccessibleDescription(new RegExp(form.picker.retainedCode.slice(0, -1)));
  await prefix.click();
  const search = page.getByRole("combobox", { name: form.picker.searchCallingCode });
  await search.fill("+1");
  await expect(page.getByRole("option", { name: "Canada +1", exact: true })).toBeVisible();
  await expect(page.getByRole("option", { name: "United States +1", exact: true })).toBeVisible();
  await page.getByRole("option", { name: "Canada +1", exact: true }).click();
  await selectCountry(page, "en", "AE");
  await expect(prefix).toHaveText("+1");
  await phone.fill("123");
  await page.locator("#apply-submit").click();
  await expect(phone).toBeFocused();
  await expect(phone).toHaveAccessibleDescription(new RegExp(form.invalid.phone.slice(0, -1)));
  expect(submissions).toBe(0);
  await phone.fill("");
  await page.keyboard.insertText("+1 416-555-0123");
  await expect(phone).toHaveValue("+1 416-555-0123");
  await page.locator("#apply-submit").click();
  await expect(page.locator("#apply-success")).toContainText(form.reply);
  expect(submissions).toBe(1);
});

test("submits the Arabic form, withdraws marketing only, and shows the withdrawal in Ops and CSV", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const { form, unsubscribe } = marketingCopy("ar");
  const suffix = Date.now().toString();
  await page.goto("/ar#apply");
  await expect(page.locator("#pilot-form")).toHaveCSS("direction", "rtl");
  const formOpenedAt = Date.now();
  await fillRequired(page, suffix, "ar", "EG");
  await page.locator("#f-city").fill("القاهرة");
  await page.locator("#f-state").fill("القاهرة الكبرى");
  await expect(page.locator("#f-phone-code")).toHaveText("+20");
  await page.locator("#f-phone").fill("٠١٠٠١٢٣٤٥٦٧");
  await expect(page.locator("#f-phone")).toHaveCSS("direction", "ltr");
  await page.getByRole("checkbox").check();
  await expect.poll(() => Date.now() - formOpenedAt, { timeout: 10_000 }).toBeGreaterThan(4500);
  const submission = page.waitForResponse((response) => response.url().endsWith("/api/pilot-applications") && response.request().method() === "POST");
  await page.locator("#apply-submit").click();
  expect((await submission).status()).toBe(201);
  await expect(page.locator("#apply-success")).toContainText(form.reply);
  await page.getByRole("link", { name: form.unsubscribe }).click();
  await expect(page.getByRole("heading", { name: unsubscribe.title })).toBeVisible();
  await page.getByRole("button", { name: unsubscribe.action }).click();
  await expect(page.getByRole("status")).toHaveText(unsubscribe.done);
  await expect(page).toHaveURL(/\/ar\/unsubscribe$/);
  expect(errors).toEqual([]);

  const denied = await request.get("/api/ops/applications");
  expect(denied.status()).toBe(401);
  const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET ?? "ops-retrieval-e2e-secret";
  const token = await encode({ secret, salt: "authjs.session-token", token: { sub: "refresh-test-user", roles: ["ops_reader"] } });
  const authorization = `Bearer ${token}`;
  await page.context().setExtraHTTPHeaders({ authorization });
  await page.goto(`/ops/applications?q=${suffix}`);
  const row = page.getByRole("row", { name: new RegExp(suffix) });
  await expect(row).toContainText("Country: Egypt");
  await expect(row).toContainText("City: القاهرة");
  await expect(row).toContainText("State / region: القاهرة الكبرى");
  await expect(row).toContainText("Phone: +201001234567");
  await expect(row).toContainText("Withdrawn");
  const download = await request.post(`/api/ops/applications/export?format=csv&q=${suffix}`, { headers: { authorization } });
  expect(download.ok()).toBe(true);
  const csv = await download.text();
  expect(csv).toContain("city,state,contactPhone,marketingConsentStatus,marketingConsentRecordedAt,marketingUnsubscribedAt");
  expect(csv).toContain("القاهرة,القاهرة الكبرى,'+201001234567,withdrawn");
});