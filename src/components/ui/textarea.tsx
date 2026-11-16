import * as React from "react";

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const BASE_TEXTAREA_CLASS_NAME =
  "resize-y rounded-[4px] border border-[#8ea1a9] bg-white px-[14px] py-3 text-base leading-[1.5] text-[#16232b] shadow-[0_1px_2px_rgba(22,35,43,0.12)] transition-all duration-200 placeholder:text-[#6f7d83] hover:border-[#3f6455] hover:shadow-[0_2px_6px_rgba(22,35,43,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3f6455]";

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, ...props },
  ref
) {
  const mergedClassName = className ? `${BASE_TEXTAREA_CLASS_NAME} ${className}` : BASE_TEXTAREA_CLASS_NAME;
  return <textarea ref={ref} className={mergedClassName} {...props} />;
});
