"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";

const triggerClassName =
  "flex min-h-12 w-full items-center justify-between gap-2 rounded-[4px] border border-[#8ea1a9] bg-white px-3 text-base text-[#16232b] shadow-[0_1px_2px_rgba(22,35,43,0.12)] transition-all duration-200 placeholder:text-[#6f7d83] hover:border-[#3f6455] hover:shadow-[0_2px_6px_rgba(22,35,43,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3f6455] disabled:cursor-not-allowed disabled:opacity-60";

const contentClassName =
  "z-50 overflow-hidden rounded-[4px] border border-[#dedbd2] bg-white shadow-[0_16px_32px_rgba(22,35,43,0.16)]";

const itemClassName =
  "relative flex min-h-10 cursor-default select-none items-center rounded-[2px] px-[12px] py-2 text-sm text-[#16232b] outline-none data-[highlighted]:bg-[#f1f3ef] data-[state=checked]:font-medium";

export const Select = SelectPrimitive.Root;
export const SelectValue = SelectPrimitive.Value;

export const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(function SelectTrigger({ className, children, ...props }, ref) {
  const mergedClassName = className ? `${triggerClassName} ${className}` : triggerClassName;

  return (
    <SelectPrimitive.Trigger ref={ref} className={mergedClassName} {...props}>
      {children}
      <SelectPrimitive.Icon asChild>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
});

export const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(function SelectContent({ className, children, position = "popper", ...props }, ref) {
  const mergedClassName = className ? `${contentClassName} ${className}` : contentClassName;

  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content ref={ref} className={mergedClassName} position={position} {...props}>
        <SelectPrimitive.Viewport className="p-1">{children}</SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
});

export const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(function SelectItem({ className, children, ...props }, ref) {
  const mergedClassName = className ? `${itemClassName} ${className}` : itemClassName;

  return (
    <SelectPrimitive.Item ref={ref} className={mergedClassName} {...props}>
      <span className="absolute right-[10px] flex h-4 w-4 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3F6455" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  );
});
