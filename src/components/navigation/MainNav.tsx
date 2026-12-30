"use client";

import { useRef, type KeyboardEvent } from "react";
import { MAIN_NAV_SECTION_ANCHORS } from "@/lib/content/section-map";

type MainNavProps = Readonly<{
  ariaLabel?: string;
  className?: string;
  items?: readonly { id: string; href: string; label: string; emphasis?: boolean }[];
  rtl?: boolean;
  onNavigate?: () => void;
}>;

function getWrappedIndex(currentIndex: number, delta: number, total: number): number {
  return (currentIndex + delta + total) % total;
}

function focusLinkAt(refs: Array<HTMLAnchorElement | null>, index: number): void {
  const link = refs[index];

  if (link) {
    link.focus();
  }
}

export default function MainNav({ ariaLabel = "Primary", className, items = MAIN_NAV_SECTION_ANCHORS, rtl = false, onNavigate }: MainNavProps) {
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLAnchorElement>, index: number): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const totalLinks = items.length;
    const lastIndex = totalLinks - 1;

    switch (event.key) {
      case "ArrowRight":
      case "ArrowLeft":
      case "ArrowDown":
      case "ArrowUp":
        event.preventDefault();
        focusLinkAt(linkRefs.current, getWrappedIndex(index,
          event.key === "ArrowDown" || (event.key === "ArrowRight" && !rtl) || (event.key === "ArrowLeft" && rtl) ? 1 : -1,
          totalLinks));
        return;
      case "Home":
        event.preventDefault();
        focusLinkAt(linkRefs.current, 0);
        return;
      case "End":
        event.preventDefault();
        focusLinkAt(linkRefs.current, lastIndex);
        return;
      case " ":
        event.preventDefault();
        event.currentTarget.click();
        return;
      default:
        return;
    }
  };

  return (
    <nav
      aria-label={ariaLabel}
      className={`flex flex-wrap items-center gap-x-7 gap-y-1 text-[15px] ${className ?? ""}`}
    >
      {items.map((item, index) => {
        const baseClassName =
          "inline-flex min-h-11 items-center text-[#16232b] no-underline transition-colors hover:text-[#3f6455] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3f6455] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fafbf9]";

        const itemClassName = item.emphasis
          ? `${baseClassName} rounded-full bg-[#3f6455] px-5 font-semibold text-white hover:text-[#e3eee8]`
          : `${baseClassName} font-medium`;

        return (
          <a
            key={item.id}
            ref={(link) => {
              linkRefs.current[index] = link;
            }}
            href={item.href}
            data-section-id={item.id}
            onKeyDown={(event) => {
              handleKeyDown(event, index);
            }}
            onClick={onNavigate}
            className={itemClassName}
          >
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
