import { expect, test, type Locator } from "@playwright/test";

const ROLE_LABEL_BY_VALUE: Readonly<Record<string, RegExp>> = {
  owner: /dentist \/ practice owner/i,
  associate: /associate dentist/i,
  manager: /office or practice manager/i,
  other: /other/i
};

const VOLUME_LABEL_BY_VALUE: Readonly<Record<string, RegExp>> = {
  "1-5": /1[–-]5/i,
  "6-15": /6[–-]15/i,
  "16-30": /16[–-]30/i,
  "30+": /more than 30/i
};

const chooseLabeledOption = async (
  form: Locator,
  label: RegExp,
  value: string,
  optionLabel: RegExp
): Promise<void> => {
  const field = form.getByLabel(label);
  const tagName = await field.evaluate((element) => element.tagName.toLowerCase());

  if (tagName === "select") {
    await field.selectOption(value);
    return;
  }

  await field.click();
  await field.page().getByRole("option", { name: optionLabel }).click();
};

const expectLabeledSelection = async (
  form: Locator,
  label: RegExp,
  value: string,
  optionLabel: RegExp
): Promise<void> => {
  const field = form.getByLabel(label);
  const tagName = await field.evaluate((element) => element.tagName.toLowerCase());

  if (tagName === "select") {
    await expect(field).toHaveValue(value);
    return;
  }

  await expect(field).toHaveText(optionLabel);
};

const fillRequiredFields = async (suffix: string, form: Locator) => {
  await form.getByLabel(/contact person name/i).fill("Amina Ali");
  await form.getByLabel(/clinic\/practice name/i).fill(`Retry Clinic ${suffix}`);
  await chooseLabeledOption(form, /^role/i, "manager", ROLE_LABEL_BY_VALUE.manager);
  await form.getByLabel(/work email/i).fill(`ops+${suffix}@clinic.example`);
};

test.describe("US2 pilot application submit flow", () => {
  test("shows patient-data exclusion and invalid-submit guidance", async ({ page }) => {
    await page.goto("/#apply");
    const form = page.locator("section#apply form");

    await expect(form.getByText(/patient-data exclusion:/i)).toBeVisible();
    await expect(
      form.getByText(/do not submit patient data, patient media, or patient health information/i)
    ).toBeVisible();

    const contactNameInput = form.getByLabel(/contact person name/i);
    await form.getByRole("button", { name: /submit pilot application/i }).click();
    await expect(contactNameInput).toBeFocused();
    expect(await contactNameInput.evaluate((input) => (input as HTMLInputElement).matches(":invalid"))).toBe(true);
    await expect(form.getByRole("status")).toHaveCount(0);
  });

  test("handles transient failure then retries successfully with retained input", async ({ page }) => {
    let attempt = 0;
    await page.route("**/api/pilot-applications", async (route, request) => {
      attempt += 1;

      if (attempt === 1) {
        await route.fulfill({
          status: 503,
          headers: {
            "content-type": "application/json"
          },
          body: JSON.stringify({
            ok: false,
            message: "Submission could not be completed."
          })
        });
        return;
      }

      const payload = request.postDataJSON() as Record<string, unknown>;
      const now = Date.now();
      await route.continue({
        headers: request.headers(),
        postData: JSON.stringify({
          ...payload,
          startedAt: now - 5_000,
          submittedAt: now
        })
      });
    });

    await page.goto("/#apply");
    const form = page.locator("section#apply form");

    const uniqueSuffix = `${Date.now()}`;
    await fillRequiredFields(uniqueSuffix, form);

    await form.getByRole("button", { name: /submit pilot application/i }).click();

    await expect(form.getByRole("alert")).toHaveText(/retry/i);
    await expect(form.getByLabel(/clinic\/practice name/i)).toHaveValue(`Retry Clinic ${uniqueSuffix}`);
    await expectLabeledSelection(form, /^role/i, "manager", ROLE_LABEL_BY_VALUE.manager);
    await expect(form.getByLabel(/work email/i)).toHaveValue(`ops+${uniqueSuffix}@clinic.example`);

    await form.getByRole("button", { name: /submit pilot application/i }).click();

    await expect(form.getByRole("status")).toHaveText(/submitted successfully/i);
    expect(attempt).toBeGreaterThanOrEqual(2);
  });

  test("submits canonical payload values for all editable fields", async ({ page }) => {
    let capturedPayload: Record<string, unknown> | null = null;

    await page.route("**/api/pilot-applications", async (route, request) => {
      capturedPayload = request.postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 201,
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          ok: true,
          state: "submitted",
          submissionId: "sub-e2e-normalized",
          submittedAt: new Date().toISOString()
        })
      });
    });

    await page.goto("/#apply");
    const form = page.locator("section#apply form");

    await form.getByLabel(/contact person name/i).fill("  Dr.   Sara   Ahmed  ");
    await form.getByLabel(/clinic\/practice name/i).fill("  Bright   Smile Clinic  ");
    await form.getByLabel(/work email/i).fill("  Owner@BrightSmile.EXAMPLE  ");
    await form.getByLabel(/location/i).fill("  Cairo   Egypt  ");
    await chooseLabeledOption(form, /^role/i, "owner", ROLE_LABEL_BY_VALUE.owner);
    await chooseLabeledOption(form, /monthly consult volume/i, "6-15", VOLUME_LABEL_BY_VALUE["6-15"]);
    await form.getByLabel(/notes/i).fill("  Interested in pilot launch timing.\nPlease follow up next week.  ");
    await form.getByRole("button", { name: /submit pilot application/i }).click();
    await expect(form.getByRole("status")).toHaveText(/submitted successfully/i);

    expect(capturedPayload).not.toBeNull();
    const payload = capturedPayload as unknown as Record<string, unknown>;
    expect(payload).toEqual(
      expect.objectContaining({
        role: "owner",
        volume: "6-15",
        website: "",
        startedAt: expect.any(Number),
        submittedAt: expect.any(Number)
      })
    );

    expect(typeof payload.name).toBe("string");
    expect((payload.name as string).trim()).toBe("Dr.   Sara   Ahmed");
    expect(typeof payload.practice).toBe("string");
    expect((payload.practice as string).trim()).toBe("Bright   Smile Clinic");
    expect(payload.email).toBe("Owner@BrightSmile.EXAMPLE");
    expect(payload.location).toBe("Cairo   Egypt");
    expect(payload.notes).toBe("Interested in pilot launch timing.\nPlease follow up next week.");
    expect((payload.submittedAt as number) - (payload.startedAt as number)).toBeGreaterThanOrEqual(0);
  });

  test("routes non-empty website honeypot through generic 202 disposition without exposing spam codes", async ({
    page
  }) => {
    let capturedPayload: Record<string, unknown> | null = null;
    await page.route("**/api/pilot-applications", async (route, request) => {
      const payload = request.postDataJSON() as Record<string, unknown>;
      capturedPayload = payload;
      const now = Date.now();
      await route.continue({
        headers: request.headers(),
        postData: JSON.stringify({
          ...payload,
          startedAt: now - 5_000,
          submittedAt: now
        })
      });
    });

    await page.goto("/#apply");
    const form = page.locator("section#apply form");
    const uniqueSuffix = `${Date.now()}`;
    const intakeResponse = page.waitForResponse((response) =>
      response.url().includes("/api/pilot-applications") && response.request().method() === "POST"
    );

    await fillRequiredFields(uniqueSuffix, form);
    await form.locator("#website").fill("https://bot.example", { force: true });
    await form.getByRole("button", { name: /submit pilot application/i }).click();

    const response = await intakeResponse;
    const responseBody = await response.json();

    expect(capturedPayload).toEqual(expect.objectContaining({ website: "https://bot.example" }));
    expect(response.status()).toBe(202);
    expect(responseBody).toEqual({
      ok: true,
      state: "submitted"
    });
    await expect(form.getByRole("status")).toHaveText(/submitted successfully/i);
    await expect(form.getByRole("alert")).toHaveCount(0);
  });
});
