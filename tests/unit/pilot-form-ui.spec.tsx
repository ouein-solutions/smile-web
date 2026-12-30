import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApplySection } from "@/components/sections/ApplySection";
import { marketingCopy } from "@/lib/content/marketing";

const { form: copy, nav } = marketingCopy("en");

function control(name: keyof typeof copy.labels) {
  return screen.getByLabelText(new RegExp(`^${copy.labels[name].split("?")[0]}`, "i"));
}

async function pickCountry(name: string) {
  const country = control("country");
  country.focus();
  fireEvent.keyDown(country, { key: "ArrowDown" });
  const search = await screen.findByRole("combobox", { name: copy.picker.searchCountry });
  await waitFor(() => expect(search).toHaveFocus());
  fireEvent.change(search, { target: { value: name } });
  fireEvent.keyDown(search, { key: "Enter" });
  await waitFor(() => expect(country).toHaveFocus());
  expect(country).toHaveTextContent(name);
}

async function fillRequiredFields(omit?: "city" | "country") {
  const fields = { name: "Dr. Sara Ahmed", practice: "Bright Smile Clinic", email: "owner@brightsmile.example", city: "Toronto" } as const;
  for (const [name, value] of Object.entries(fields)) {
    if (name !== omit) fireEvent.change(control(name as keyof typeof fields), { target: { value } });
  }
  const role = control("role");
  role.focus();
  fireEvent.keyDown(role, { key: "ArrowDown" });
  fireEvent.keyDown(await screen.findByRole("option", { name: copy.roles.owner }), { key: "Enter" });
  await waitFor(() => expect(role).toHaveFocus());
  expect(role).toHaveTextContent(copy.roles.owner);
  if (omit !== "country") await pickCountry("Canada");
}

function submit() {
  fireEvent.submit(screen.getByRole("button", { name: nav.apply }).closest("form")!);
}

describe("pilot application form UI", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it("requires country and city but not region, phone, or marketing consent", () => {
    render(<ApplySection />);

    for (const name of ["name", "practice", "email", "role", "country", "city"] as const) expect(control(name)).toBeRequired();
    for (const name of ["state", "phone", "volume", "notes"] as const) expect(control(name)).not.toBeRequired();
    expect(control("phone")).toHaveAttribute("type", "tel");
    expect(control("phone")).toHaveAttribute("autocomplete", "tel");
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(screen.getByRole("checkbox")).not.toBeRequired();
    expect(screen.getByText(copy.patientNotice)).toBeVisible();
  });

  it.each(["city", "country"] as const)("blocks submission and focuses empty %s", async (field) => {
    render(<ApplySection />);
    await fillRequiredFields(field);
    submit();
    await waitFor(() => expect(control(field)).toHaveFocus());
    expect(control(field)).toHaveAccessibleDescription(copy.required);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("focuses an invalid phone and submits without phone, region or opt-in after correction", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: true, state: "submitted" }), { status: 201 }));
    render(<ApplySection />);
    await fillRequiredFields();
    const phone = control("phone");
    fireEvent.change(phone, { target: { value: "123" } });
    submit();
    await waitFor(() => expect(phone).toHaveFocus());
    expect(phone).toHaveAccessibleDescription(/valid phone number/i);
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(phone, { target: { value: "" } });
    submit();
    expect(await screen.findByRole("status")).toHaveTextContent(copy.reply);
    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload).toMatchObject({ country: "CA", city: "Toronto", marketingConsent: false });
    expect(payload).not.toHaveProperty("phone");
    expect(payload).not.toHaveProperty("state");
  });

  it("preserves a national number on residence changes and uses the new residence code when cleared", async () => {
    render(<ApplySection />);
    expect(control("country")).toHaveTextContent(copy.selectCountry);
    await pickCountry("Germany");
    const phone = control("phone");
    expect(phone).toHaveAttribute("inputmode", "tel");
    expect(screen.getByRole("combobox", { name: /phone calling code: \+49/i })).toBeVisible();
    fireEvent.change(phone, { target: { value: "030 123456" } });
    await pickCountry("Spain");
    expect(phone).toHaveValue("030 123456");
    expect(screen.getByRole("combobox", { name: /phone calling code: \+49/i })).toBeVisible();
    expect(phone).toHaveAccessibleDescription(new RegExp(copy.picker.retainedCode.slice(0, -1)));
    fireEvent.change(phone, { target: { value: "" } });
    expect(screen.getByRole("combobox", { name: /phone calling code: \+34/i })).toBeVisible();
  });

  it("keeps a manually selected shared calling code and submits one E.164 number", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: true, state: "submitted" }), { status: 201 }));
    render(<ApplySection />);
    await fillRequiredFields();
    const callingCode = screen.getByRole("combobox", { name: /phone calling code: \+1$/i });
    callingCode.focus();
    fireEvent.click(callingCode);
    const search = await screen.findByRole("combobox", { name: copy.picker.searchCallingCode });
    await waitFor(() => expect(search).toHaveFocus());
    fireEvent.change(search, { target: { value: "United States +1" } });
    fireEvent.keyDown(search, { key: "Enter" });
    await waitFor(() => expect(callingCode).toHaveFocus());
    await pickCountry("Egypt");
    expect(screen.getByRole("combobox", { name: /phone calling code: \+1$/i })).toBeVisible();
    fireEvent.change(control("phone"), { target: { value: "(202) 555-0123" } });
    submit();
    expect(await screen.findByRole("status")).toHaveTextContent(copy.reply);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ country: "EG", phone: "+12025550123" });
  });

  it("retains entered values and translates API issues without exposing English error strings", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      ok: false, code: "VALIDATION_FAILED", message: "Submission payload failed validation.",
      issues: [{ field: "email", code: "INVALID_FIELD_VALUE", message: "Untranslated backend message" }]
    }), { status: 422 }));
    render(<ApplySection />);
    await fillRequiredFields();
    submit();
    await screen.findByText(copy.invalid.email);
    expect(screen.getByRole("alert")).toHaveTextContent(`${copy.labels.email}: ${copy.invalid.email}`);
    expect(screen.queryByText(/untranslated backend message/i)).not.toBeInTheDocument();
    expect(control("email")).toHaveValue("owner@brightsmile.example");
    expect(control("role")).toHaveTextContent(copy.roles.owner);
  });
});