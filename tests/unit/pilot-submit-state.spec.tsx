import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PilotApplicationForm } from "@/components/form/PilotApplicationForm";

async function fillRequiredFields() {
  fireEvent.change(screen.getByLabelText(/practice name/i), {
    target: { value: "Smile Clinic" }
  });
  fireEvent.change(screen.getByLabelText(/your name/i), {
    target: { value: "Amina Ali" }
  });
  const roleSelect = screen.getByRole("combobox", { name: /your role/i });
  fireEvent.keyDown(roleSelect, { key: "ArrowDown" });
  fireEvent.click(screen.getByRole("option", { name: "Office or practice manager" }));
  await waitFor(() => expect(roleSelect).toHaveFocus());
  fireEvent.change(screen.getByLabelText(/work email/i), {
    target: { value: "ops@smileclinic.test" }
  });
  fireEvent.change(screen.getByLabelText(/^city$/i), { target: { value: "Austin" } });
  const state = screen.getByRole("combobox", { name: /^state$/i });
  fireEvent.keyDown(state, { key: "ArrowDown" });
  fireEvent.click(screen.getByRole("option", { name: "Texas" }));
  await waitFor(() => expect(state).toHaveFocus());
}

function submitForm() {
  const submitButton = screen.getByRole("button", { name: /submit pilot application|submitting/i });
  const form = submitButton.closest("form");

  expect(form).not.toBeNull();
  fireEvent.submit(form!);
}

describe("pilot submit state machine", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("retains user input across failed submit and retry", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: false,
            message: "Submission could not be completed."
          }),
          {
            status: 503,
            headers: { "Content-Type": "application/json" }
          }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: true,
            state: "submitted",
            submissionId: "submission-1",
            submittedAt: new Date().toISOString()
          }),
          {
            status: 201,
            headers: { "Content-Type": "application/json" }
          }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    render(<PilotApplicationForm />);
    await fillRequiredFields();
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: "(202) 555-0123" } });
    submitForm();

    const retryAlert = await screen.findByRole("alert");
    expect(retryAlert).toHaveTextContent(/retry/i);
    expect(screen.getByLabelText(/practice name/i)).toHaveValue("Smile Clinic");
    expect(screen.getByLabelText(/work email/i)).toHaveValue("ops@smileclinic.test");
    expect(screen.getByRole("combobox", { name: /your role/i })).toHaveTextContent("Office or practice manager");
    expect(screen.getByLabelText(/^city$/i)).toHaveValue("Austin");
    expect(screen.getByRole("combobox", { name: /^state$/i })).toHaveTextContent("Texas");
    expect(screen.getByLabelText(/phone number/i)).toHaveValue("(202) 555-0123");

    submitForm();

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/submitted successfully/i);
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("prevents duplicate in-flight submissions", async () => {
    let resolveRequest: ((value: Response | PromiseLike<Response>) => void) | undefined;
    const fetchMock = vi.fn().mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolveRequest = resolve;
        })
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<PilotApplicationForm />);
    await fillRequiredFields();
    submitForm();
    submitForm();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /submitting/i })).toBeDisabled();

    if (!resolveRequest) {
      throw new Error("Expected in-flight request resolver to be captured.");
    }

    resolveRequest(
      new Response(
        JSON.stringify({
          ok: true,
          state: "submitted",
          submissionId: "submission-2",
          submittedAt: new Date().toISOString()
        }),
        {
          status: 201,
          headers: { "Content-Type": "application/json" }
        }
      )
    );

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(/submitted successfully/i);
    });
  });
});
