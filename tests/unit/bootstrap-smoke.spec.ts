import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";

describe("bootstrap app shell smoke", () => {
  it("renders the marketing shell heading and supporting copy", () => {
    render(HomePage());

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /show the new smile while the patient is still in the chair\./i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(/ouein creates a realistic cosmetic preview in seconds/i),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: /apply for the founding pilot/i }),
    ).toBeInTheDocument();
  });
});
