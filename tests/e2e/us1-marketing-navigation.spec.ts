import { expect, test, type Page } from "@playwright/test";

const REQUIRED_HEADINGS = [
  { level: 1, text: /show the new smile while the patient is still in the chair\./i },
  { level: 2, text: /the plan is clear to you\. to the patient, it(?:'|’)s still imagination\./i },
  { level: 2, text: /one photo\. a few seconds\. a decision made together\./i },
  { level: 2, text: /what the patient sees, before they leave the chair\./i },
  { level: 2, text: /every patient deserves to see before they decide\./i },
  { level: 2, text: /help us prove the chairside moment\./i },
  { level: 2, text: /patient privacy is the gate, not a feature\./i },
  { level: 2, text: /questions practices ask first\./i },
  { level: 2, text: /apply for the founding pilot\./i },
] as const;

const VIEWPORT_CLASSES = [
  {
    name: "desktop",
    use: {
      viewport: { width: 1366, height: 768 },
      isMobile: false,
      hasTouch: false,
    },
  },
  {
    name: "mobile",
    use: {
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    },
  },
] as const;

async function expectSectionReached(page: Page, hash: string) {
  await expect(page).toHaveURL(new RegExp(`${hash}$`));
  await expect(page.locator(`section${hash}`)).toBeInViewport();
}

for (const viewportClass of VIEWPORT_CLASSES) {
  test.describe(`US1 marketing navigation (${viewportClass.name})`, () => {
    test.use(viewportClass.use);

    test("shows all required marketing sections and pilot-fit context", async ({ page }) => {
      await page.goto("/");

      for (const heading of REQUIRED_HEADINGS) {
        await expect(page.getByRole("heading", { level: heading.level, name: heading.text })).toBeVisible();
      }

      await expect(
        page.getByText(/founding pilot open to a small group of us practices\./i),
      ).toBeVisible();
    });

    test("navigates to same-page sections from primary links", async ({ page }) => {
      await page.goto("/");

      await page.getByRole("link", { name: /see how it works/i }).click();
      await expectSectionReached(page, "#how");

      await page.getByRole("link", { name: /apply for the founding pilot/i }).first().click();
      await expectSectionReached(page, "#apply");
    });
  });
}
