"use client";

import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useId, useRef, useState, type FocusEventHandler, type ReactNode, type Ref } from "react";
import type { SelectOption } from "./select";

type SearchableSelectProps = {
  id: string;
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  placeholder: string;
  searchLabel: string;
  emptyLabel: string;
  dir: "ltr" | "rtl";
  triggerRef?: Ref<HTMLButtonElement>;
  triggerContent?: ReactNode;
  className?: string;
  required?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  onBlur?: FocusEventHandler<HTMLButtonElement>;
};

function foldForSearch(value: string) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[\u0660-\u0669\u06f0-\u06f9]/g, (digit) => String(digit.charCodeAt(0) & 15));
}

export function SearchableSelect({
  id, label, value, onValueChange, options, placeholder, searchLabel, emptyLabel, dir,
  triggerRef, triggerContent, className, required, disabled, invalid, describedBy, onBlur
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(value);
  const listId = useId();
  const popupId = `${listId}-popup`;
  const valueId = `${listId}-value`;
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const tabbing = useRef(false);
  const selected = options.find((option) => option.value === value);
  const words = foldForSearch(query).trim().split(/\s+/).filter(Boolean);
  const matches = words.length ? options.filter((option) => {
    const text = foldForSearch([option.label, option.detail, option.value, option.keywords].filter(Boolean).join(" "));
    return words.every((word) => text.includes(word));
  }) : options;
  const enabled = matches.filter((option) => !option.disabled);
  const activeOption = enabled.find((option) => option.value === active) ?? enabled[0];
  const activeId = activeOption ? `${listId}-${matches.indexOf(activeOption)}` : undefined;

  useEffect(() => {
    if (open) search.current?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    const viewport = list.current;
    const item = open && activeId ? viewport?.ownerDocument.getElementById(activeId) : undefined;
    if (!viewport || !item) return;
    const itemRect = item.getBoundingClientRect();
    const viewportRect = viewport.getBoundingClientRect();
    if (itemRect.top < viewportRect.top) viewport.scrollTop -= viewportRect.top - itemRect.top;
    if (itemRect.bottom > viewportRect.bottom) viewport.scrollTop += itemRect.bottom - viewportRect.bottom;
  }, [open, activeId]);

  function show(next: boolean) {
    if (next) {
      tabbing.current = false;
      setQuery("");
      setActive(value);
    }
    setOpen(next);
  }

  function select(option: SelectOption) {
    if (option.disabled) return;
    onValueChange(option.value);
    show(false);
  }

  return <Popover.Root open={open} onOpenChange={show}>
    <Popover.Trigger asChild>
      <button id={id} type="button" role="combobox" aria-label={label} aria-describedby={[describedBy, selected && triggerContent === undefined && valueId].filter(Boolean).join(" ") || undefined}
        aria-expanded={open} aria-controls={open ? popupId : undefined}
        aria-required={required || undefined} aria-invalid={invalid || undefined} aria-haspopup="dialog"
        className={["ou-select-trigger", className].filter(Boolean).join(" ")} disabled={disabled}
        data-placeholder={!selected && triggerContent === undefined ? "" : undefined}
        ref={(element) => {
          trigger.current = element;
          if (typeof triggerRef === "function") triggerRef(element);
          else if (triggerRef) triggerRef.current = element;
        }}
        onBlur={onBlur} onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); show(true); }
        }}>
        <span id={valueId} className="ou-select-value">{triggerContent ?? selected?.label ?? placeholder}</span>
        <ChevronDown size={17} className="ou-select-chevron" aria-hidden="true" />
      </button>
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Content id={popupId} dir={dir} aria-label={label} aria-hidden={!open || undefined} inert={!open}
        className="ou-select-popup ou-search-popup" align="start" sideOffset={6} collisionPadding={12}
        onOpenAutoFocus={(event) => { event.preventDefault(); search.current?.focus({ preventScroll: true }); }}
        onCloseAutoFocus={(event) => {
          if (tabbing.current) { event.preventDefault(); tabbing.current = false; }
        }}>
        <div className="ou-select-search"><Search size={17} aria-hidden="true" />
          <input ref={search} role="combobox" type="search" value={query} aria-label={searchLabel} placeholder={searchLabel}
            aria-autocomplete="list" aria-expanded="true" aria-controls={listId} aria-activedescendant={activeId} autoComplete="off"
            onChange={(event) => { setQuery(event.currentTarget.value); setActive(""); }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                const index = activeOption ? enabled.indexOf(activeOption) : -1;
                const next = index + (event.key === "ArrowDown" ? 1 : -1);
                if (enabled.length) setActive(enabled[(next + enabled.length) % enabled.length].value);
              } else if (event.key === "Enter") {
                event.preventDefault();
                if (activeOption) select(activeOption);
              } else if (event.key === "Tab") {
                tabbing.current = true;
                show(false);
                trigger.current?.focus({ preventScroll: true });
              }
            }} />
        </div>
        <ul ref={list} id={listId} role="listbox" aria-label={label} className="ou-select-list">
          {matches.map((option, index) => <li id={`${listId}-${index}`} key={option.value} role="option"
            aria-selected={value === option.value} aria-disabled={option.disabled || undefined}
            data-highlighted={activeOption === option ? "" : undefined} className="ou-select-option"
            onMouseDown={(event) => event.preventDefault()} onClick={() => select(option)}>
            <span>{option.label}</span>
            <span className="ou-select-meta">{option.detail && <bdi dir="ltr">{option.detail}</bdi>}
              {value === option.value && <Check size={16} aria-hidden="true" />}</span>
          </li>)}
        </ul>
        {matches.length === 0 && <p className="ou-select-empty" role="status">{emptyLabel}</p>}
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>;
}