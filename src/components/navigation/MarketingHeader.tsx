"use client";

import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Globe2, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LOCALES, LOCALE_NAMES, MARKETING_SECTIONS, localeDirection, localePath, type Locale } from "@/lib/content/locale";
import type { MarketingCopy } from "@/lib/content/marketing/en";
import MainNav from "./MainNav";

export function BrandMark({ large = false }: { large?: boolean }) {
  return <svg className={large ? "ou-mark-large" : "ou-mark"} viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="27" stroke="currentColor" strokeWidth="1.7" />
    <path d="M14 34C19 42 26 46 32 46" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="1 6" />
    <path d="M32 46C38 46 45 42 50 34" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
  </svg>;
}

export function Wordmark() {
  return <span className="ou-brand" dir="ltr"><BrandMark /><span>ou<b>ein</b></span></span>;
}

export function MarketingHeader({ locale, copy, page = "/" }: { locale: Locale; copy: MarketingCopy["nav"]; page?: "/" | "/privacy" }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const languageList = useRef<HTMLUListElement>(null);
  const root = localePath(locale);
  const prefix = page === "/" ? "" : root;
  const items = MARKETING_SECTIONS.map((section) => ({ id: section, label: copy[section], href: `${prefix}#${section}` }));
  const rtl = localeDirection(locale) === "rtl";

  useEffect(() => {
    if (languageOpen) languageList.current?.querySelector<HTMLAnchorElement>("[aria-current]")?.focus({ preventScroll: true });
  }, [languageOpen]);

  return <header className="ou-header" onKeyDown={(event) => {
    if (event.key === "Escape" && menuOpen && !languageOpen) {
      setMenuOpen(false);
      menuButton.current?.focus();
    }
  }}>
    <a className="ou-skip" href="#content">{copy.skip}</a>
    <div className="ou-wrap ou-header-row">
      <a href={page === "/" ? "#top" : root} aria-label={copy.home}><Wordmark /></a>
      <MainNav ariaLabel={copy.primary} className="ou-desktop-nav" items={items} rtl={rtl} />
      <div className="ou-header-tools">
        <Popover.Root open={languageOpen} onOpenChange={setLanguageOpen}>
          <Popover.Trigger className="ou-select-trigger ou-language-trigger" aria-label={`${copy.language}: ${LOCALE_NAMES[locale]}`} title={copy.language}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setLanguageOpen(true); }
            }}>
            <Globe2 size={18} aria-hidden="true" /><span dir="ltr" className="ou-language-code">{locale.toUpperCase()}</span>
            <ChevronDown size={15} className="ou-select-chevron" aria-hidden="true" />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content className="ou-select-popup ou-language-popup" dir={localeDirection(locale)} aria-label={copy.language}
              aria-hidden={!languageOpen || undefined} inert={!languageOpen}
              align="end" sideOffset={6} collisionPadding={12}
              onOpenAutoFocus={(event) => { event.preventDefault(); languageList.current?.querySelector<HTMLAnchorElement>("[aria-current]")?.focus({ preventScroll: true }); }}>
              <ul ref={languageList} aria-label={copy.language} onKeyDown={(event) => {
                const links = Array.from(event.currentTarget.querySelectorAll("a"));
                const current = links.findIndex((link) => link === event.target);
                switch (event.key) {
                  case "ArrowUp":
                  case "ArrowDown":
                    event.preventDefault();
                    links[(current + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length]?.focus();
                    break;
                  case "Home": event.preventDefault(); links[0]?.focus(); break;
                  case "End": event.preventDefault(); links.at(-1)?.focus(); break;
                }
              }}>
                {LOCALES.map((code) => <li key={code}>
                  <a className="ou-select-option" href={localePath(code, page)} lang={code} hrefLang={code} dir={localeDirection(code)}
                    aria-current={code === locale ? "page" : undefined}>
                    <span>{LOCALE_NAMES[code]}</span>{code === locale && <Check size={16} aria-hidden="true" />}
                  </a>
                </li>)}
              </ul>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
        <a className="ou-button ou-button-primary ou-nav-apply" href={`${prefix}#apply`}>{copy.apply}</a>
        <button type="button" className="ou-icon-button ou-menu-toggle" aria-controls="ou-mobile-menu" aria-expanded={menuOpen}
          aria-label={menuOpen ? copy.closeMenu : copy.openMenu} title={menuOpen ? copy.closeMenu : copy.openMenu} ref={menuButton}
          onClick={() => { setLanguageOpen(false); setMenuOpen((open) => !open); }}>
          {menuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
        </button>
      </div>
    </div>
    <div id="ou-mobile-menu" className="ou-mobile-nav" hidden={!menuOpen}>
      <MainNav ariaLabel={copy.primary} items={items} rtl={rtl} onNavigate={() => setMenuOpen(false)} />
    </div>
  </header>;
}

export function StickyApply({ label }: { label: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("hero");
    const apply = document.getElementById("apply");
    if (!hero || !apply) return;
    let frame = 0;
    function update() {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setVisible(Boolean(hero && apply && hero.getBoundingClientRect().bottom < 60 && apply.getBoundingClientRect().top > window.innerHeight));
      });
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return <div className="ou-sticky-apply" data-visible={visible}><a className="ou-button ou-button-primary" href="#apply">{label}</a></div>;
}