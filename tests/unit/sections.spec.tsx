import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";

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

describe("homepage public sections", () => {
  it("renders all required prototype-equivalent headings in semantic sections", () => {
    const { container } = render(HomePage());

    for (const headingExpectation of REQUIRED_HEADINGS) {
      const heading = screen.getByRole("heading", {
        level: headingExpectation.level,
        name: headingExpectation.text,
      });

      const section = heading.closest("section");
      expect(section).not.toBeNull();
      expect(section).toHaveAttribute("aria-labelledby", heading.id);
    }

    const main = container.querySelector("main");
    expect(main).not.toBeNull();
    expect(main?.querySelectorAll("section")).toHaveLength(9);
  });

  it("includes approved pilot-fit and privacy intent messaging", () => {
    render(HomePage());

    expect(
      screen.getByText(/founding pilot open to a small group of us practices\./i),
    ).toBeInTheDocument();

    expect(screen.getAllByText(/practice details only/i).length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        /practice details only — please don't include any patient information\./i,
      ),
    ).toBeInTheDocument();
  });

  it("keeps required anchor targets for public section navigation", () => {
    const { container } = render(HomePage());

    const requiredIds = ["how", "example", "pilot", "privacy", "faq", "apply"];

    for (const id of requiredIds) {
      const section = container.querySelector(`section#${id}`);
      expect(section).not.toBeNull();
    }
  });
});
