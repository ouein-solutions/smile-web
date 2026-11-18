import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import MainNav from "@/components/navigation/MainNav";
import {
  MAIN_NAV_SECTION_ANCHORS,
  getSectionAnchor,
  isMainNavSectionId,
  resolveSectionHref,
} from "@/lib/content/section-map";

describe("main navigation section mapping", () => {
  it("resolves anchors for all supported section IDs", () => {
    for (const anchor of MAIN_NAV_SECTION_ANCHORS) {
      expect(resolveSectionHref(anchor.id)).toBe(anchor.href);
      expect(getSectionAnchor(anchor.id)).toEqual(anchor);
      expect(isMainNavSectionId(anchor.id)).toBe(true);
    }

    expect(isMainNavSectionId("unknown")).toBe(false);
    expect(getSectionAnchor("unknown")).toBeNull();
  });
});

describe("main navigation keyboard and focus behavior", () => {
  function renderNav() {
    render(<MainNav ariaLabel="Section navigation" />);

    const nav = screen.getByRole("navigation", { name: "Section navigation" });
    const links = screen.getAllByRole("link");

    expect(links).toHaveLength(MAIN_NAV_SECTION_ANCHORS.length);

    return { nav, links };
  }

  it("renders same-page anchor targets with focus-visible styles", () => {
    const { nav, links } = renderNav();

    expect(nav).toBeInTheDocument();

    MAIN_NAV_SECTION_ANCHORS.forEach((anchor, index) => {
      expect(links[index]).toHaveAttribute("href", anchor.href);
      expect(links[index]).toHaveAttribute("data-section-id", anchor.id);
      expect(links[index]).toHaveClass("focus-visible:ring-2");
    });
  });

  it("supports arrow, home, and end traversal for keyboard users", () => {
    const { links } = renderNav();
    const lastIndex = links.length - 1;

    links[0].focus();
    fireEvent.keyDown(links[0], { key: "ArrowRight" });
    expect(links[1]).toHaveFocus();

    fireEvent.keyDown(links[1], { key: "ArrowLeft" });
    expect(links[0]).toHaveFocus();

    fireEvent.keyDown(links[0], { key: "ArrowLeft" });
    expect(links[lastIndex]).toHaveFocus();

    fireEvent.keyDown(links[lastIndex], { key: "Home" });
    expect(links[0]).toHaveFocus();

    fireEvent.keyDown(links[0], { key: "End" });
    expect(links[lastIndex]).toHaveFocus();
  });

  it("activates section links with Space and ignores modified traversal keys", () => {
    const { links } = renderNav();

    const clickSpy = vi.fn();
    links[2].addEventListener("click", clickSpy);

    fireEvent.keyDown(links[2], { key: " " });
    expect(clickSpy).toHaveBeenCalledTimes(1);

    links[1].focus();
    fireEvent.keyDown(links[1], { key: "ArrowRight", altKey: true });
    expect(links[1]).toHaveFocus();
  });
});
