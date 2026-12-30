import { expect, test } from "@playwright/test";

test("homepage bootstraps and shows key marketing shell content", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /show the new smile while the patient is still in the chair\./i,
  );
  await expect(page.locator("#hero").getByText(/a realistic preview of the treatment you propose/i)).toBeVisible();
  await expect(
    page.locator("#hero").getByRole("link", { name: /apply for the pilot/i }),
  ).toBeVisible();
});
