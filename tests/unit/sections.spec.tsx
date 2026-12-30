import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import { TeamSection } from "@/components/sections/public-sections";
import { EVIDENCE_STUDIES } from "@/lib/content/evidence";
import { LOCALES, MARKETING_SECTIONS, localePath } from "@/lib/content/locale";
import { marketingCopy } from "@/lib/content/marketing";

vi.mock("@/lib/content/marketing/request-locale", () => ({ requestLocale: async () => "en" }));

describe("homepage public sections", () => {
  it("renders the refresh sections in reference order with accessible names and navigation targets", async () => {
    render(await HomePage());
    const main = screen.getByRole("main");
    expect([...main.querySelectorAll("section")].map((section) => section.id)).toEqual([
      "hero", "example", "how", "evidence", "pilot", "team", "privacy", "faq", "apply"
    ]);
    expect(within(main).getByRole("heading", { level: 1, name: marketingCopy("en").hero.title })).toBeVisible();
    for (const section of main.querySelectorAll("section")) {
      const heading = document.getElementById(section.getAttribute("aria-labelledby") ?? "");
      expect(heading).not.toBeNull();
      expect(section).toContainElement(heading);
    }
    const primary = document.querySelector(".ou-desktop-nav") as HTMLElement;
    for (const id of MARKETING_SECTIONS) {
      expect(within(primary).getByRole("link", { name: marketingCopy("en").nav[id] })).toHaveAttribute("href", `#${id}`);
    }
  });

  it("features verified citations and only supported chart numbers", async () => {
    render(await HomePage());
    const section = within(screen.getByRole("region", { name: marketingCopy("en").research.title }));
    expect(section.getAllByRole("article")).toHaveLength(3);
    for (const [index, study] of EVIDENCE_STUDIES.entries()) {
      expect(section.getByRole("link", { name: `Read the study: ${marketingCopy("en").research.cards[index].title}` })).toHaveAttribute("href", `https://doi.org/${study.doi}`);
    }
    expect(section.getByText(/higher|greater willingness/i)).toHaveTextContent(/not treatment uptake/i);
    expect(section.queryByText(/5\.8|Godden/)).not.toBeInTheDocument();
    const sources = section.getByText("See all sources (3)");
    expect(sources.closest("details")).not.toHaveAttribute("open");
  });

  it("makes each locale reachable and keeps pilot and patient-data boundaries visible", async () => {
    render(await HomePage());
    fireEvent.click(screen.getByLabelText("Language: English"));
    for (const locale of LOCALES) {
      expect(document.querySelector(`.ou-language-popup a[lang="${locale}"]`)).toHaveAttribute("href", localePath(locale));
    }
    expect(screen.getAllByText(marketingCopy("en").pilot.terms).length).toBeGreaterThan(0);
    expect(screen.getByText(marketingCopy("en").form.patientNotice)).toBeVisible();
  });

  it.each(LOCALES)("renders Fadi Michel's localized profile and LinkedIn link in %s", (locale) => {
    render(<TeamSection locale={locale} />);

    const card = screen.getByRole("heading", { name: "Fadi Michel" }).closest("article")!;
    const { role, body } = marketingCopy(locale).team.profiles[1];
    expect(within(card).getByText(role)).toBeVisible();
    expect(within(card).getByText(body)).toBeVisible();
    const link = within(card).getByRole("link", { name: /Fadi Michel.*LinkedIn/ });
    expect(link).toHaveAttribute("href", "https://www.linkedin.com/in/fadi-michel-08526619b/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});