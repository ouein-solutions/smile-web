import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApplySection } from "@/components/sections/ApplySection";
import { PATIENT_DATA_EXCLUSION_MESSAGE } from "@/lib/domain/pilot-application";

async function fillRequiredFields(omit?: "city" | "state") {
  fireEvent.change(screen.getByLabelText(/contact person name/i), { target: { value: "Dr. Sara Ahmed" } });
  fireEvent.change(screen.getByLabelText(/clinic\/practice name/i), { target: { value: "Bright Smile Clinic" } });
  fireEvent.change(screen.getByLabelText(/work email/i), { target: { value: "owner@brightsmile.example" } });
  const role = screen.getByRole("combobox", { name: /your role/i });
  fireEvent.keyDown(role, { key: "ArrowDown" });
  fireEvent.click(screen.getByRole("option", { name: "Dentist / practice owner" }));
  await waitFor(() => expect(role).toHaveFocus());

  if (omit !== "city") fireEvent.change(screen.getByLabelText(/^city$/i), { target: { value: "Austin" } });
  if (omit !== "state") {
    const state = screen.getByRole("combobox", { name: /^state$/i });
    fireEvent.keyDown(state, { key: "ArrowDown" });
    fireEvent.click(screen.getByRole("option", { name: "Texas" }));
    await waitFor(() => expect(state).toHaveFocus());
  }
}

describe("pilot application form UI", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders required/optional guidance and patient-data exclusion messaging", () => {
    render(<ApplySection />);

    expect(screen.getByText(/required fields are marked with \*/i)).toBeInTheDocument();
    expect(screen.getByText(/optional fields can be left blank\./i)).toBeInTheDocument();
    expect(screen.getAllByText(new RegExp(PATIENT_DATA_EXCLUSION_MESSAGE, "i")).length).toBeGreaterThan(0);
  });

  it("marks canonical required and optional form fields correctly", () => {
    const { container } = render(<ApplySection />);

    expect(screen.getByLabelText(/contact person name/i)).toBeRequired();
    expect(screen.getByLabelText(/clinic\/practice name/i)).toBeRequired();
    expect(screen.getByLabelText(/work email/i)).toBeRequired();
    expect(screen.getByLabelText(/^role/i)).toBeRequired();

    expect(screen.getByLabelText(/^city$/i)).toBeRequired();
    expect(screen.getByRole("combobox", { name: /^state$/i })).toBeRequired();
    const phone = screen.getByLabelText(/phone number/i);
    expect(phone).not.toBeRequired();
    expect(phone).toHaveAttribute("type", "tel");
    expect(phone).toHaveAttribute("autocomplete", "tel");
    expect(screen.getByLabelText(/monthly consult volume/i)).not.toBeRequired();
    expect(screen.getByLabelText(/notes/i)).not.toBeRequired();

    const requiredIndicators = Array.from(container.querySelectorAll('label span[aria-hidden="true"]'));
    expect(requiredIndicators.map((indicator) => indicator.closest("label")?.htmlFor)).toEqual([
      "f-name", "f-role", "f-practice", "f-email", "f-city", "f-state"
    ]);
    requiredIndicators.forEach((indicator) => expect(indicator).toHaveClass("text-[#7c2430]", "before:content-['*']"));

    const optionalIndicators = screen.getAllByText("(optional)");
    expect(optionalIndicators.map((indicator) => indicator.closest("label")?.htmlFor)).toEqual([
      "f-phone", "f-volume", "f-notes"
    ]);
    optionalIndicators.forEach((indicator) => expect(indicator).toHaveClass("font-normal", "text-[#4b5b62]"));
  });

  it.each(["city", "state"] as const)("blocks submission and focuses empty %s", async (field) => {
    render(<ApplySection />);
    await fillRequiredFields(field);
    const control = field === "city" ? screen.getByLabelText(/^city$/i) : screen.getByRole("combobox", { name: /^state$/i });
    fireEvent.submit(screen.getByRole("button", { name: /submit pilot application/i }).closest("form")!);

    expect(control).toHaveFocus();
    expect(control).toHaveAccessibleDescription(`Field "${field}" cannot be empty.`);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects invalid supplied phone and accepts a blank phone after correction", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: true, state: "submitted" }), { status: 201 }));
    render(<ApplySection />);
    await fillRequiredFields();
    const phone = screen.getByLabelText(/phone number/i);
    const form = screen.getByRole("button", { name: /submit pilot application/i }).closest("form")!;
    fireEvent.change(phone, { target: { value: "123" } });
    fireEvent.submit(form);
    expect(phone).toHaveFocus();
    expect(phone).toHaveAccessibleDescription(/valid US phone number/);
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(phone, { target: { value: "" } });
    fireEvent.submit(form);
    await screen.findByRole("status");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ city: "Austin", state: "TX" });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).not.toHaveProperty("phone");
  });

  it("shows inline + summary validation feedback and focuses the first invalid field", () => {
    render(<ApplySection />);

    const submitButton = screen.getByRole("button", { name: /submit pilot application/i });
    const form = submitButton.closest("form");

    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    const summary = screen.getByRole("alert");
    expect(summary).toHaveTextContent(/please correct the following/i);
    expect(summary).toHaveTextContent(/contact person name:/i);
    expect(summary).toHaveTextContent(/clinic\/practice name:/i);

    expect(screen.getByText('Field "name" cannot be empty.')).toBeInTheDocument();
    expect(screen.getByLabelText(/contact person name/i)).toHaveFocus();
  });

  it("retains entered values and maps API issues to shared correction feedback", async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: false,
          code: "VALIDATION_FAILED",
          message: "Submission payload failed validation.",
          issues: [
            {
              field: "email",
              code: "INVALID_FIELD_VALUE",
              message: 'Field "email" must be a valid email address.'
            }
          ]
        }),
        {
          status: 422,
          headers: {
            "Content-Type": "application/json"
          }
        }
      )
    );

    render(<ApplySection />);
    await fillRequiredFields();

    const submitButton = screen.getByRole("button", { name: /submit pilot application/i });
    const form = submitButton.closest("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await screen.findByText('Field "email" must be a valid email address.');
    const summary = await screen.findByRole("alert");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText(/work email/i)).toHaveValue("owner@brightsmile.example");
    expect(screen.getByRole("combobox", { name: /your role/i })).toHaveTextContent("Dentist / practice owner");
    expect(screen.getByText('Field "email" must be a valid email address.')).toBeInTheDocument();
    expect(summary).toHaveTextContent(/work email: field "email" must be a valid email address\./i);
  });
});
