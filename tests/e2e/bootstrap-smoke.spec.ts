import { expect, test } from "@playwright/test";

test("homepage bootstraps and shows key marketing shell content", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /show the new smile while the patient is still in the chair\./i,
  );
  await expect(page.getByText(/OUEIN creates a realistic cosmetic preview in seconds/i)).toBeVisible();
  await expect(
    page.getByRole("link", { name: /apply for the founding pilot/i }),
  ).toBeVisible();
});
