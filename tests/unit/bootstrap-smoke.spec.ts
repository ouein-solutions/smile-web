import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HeroSection } from "@/components/sections";
import { marketingCopy } from "@/lib/content/marketing";

describe("bootstrap app shell smoke", () => {
  it("renders the marketing shell heading and supporting copy", () => {
    render(HeroSection({}));

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /show the new smile while the patient is still in the chair\./i,
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText(marketingCopy("en").hero.body),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: marketingCopy("en").nav.apply }),
    ).toBeInTheDocument();
  });
});
