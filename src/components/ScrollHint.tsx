import React from "react";
import { MoveHorizontal } from "lucide-react";

const HIDE_CLASS: Record<"sm" | "md" | "lg", string> = {
  sm: "sm:hidden",
  md: "md:hidden",
  lg: "lg:hidden",
};

export function ScrollHint({
  label = "Swipe horizontally",
  breakpoint = "md",
}: {
  label?: string;
  breakpoint?: "sm" | "md" | "lg";
}) {
  return (
    <div
      className={`mb-2 inline-flex items-center gap-1.5 rounded border border-stone-200 bg-paper-100 px-2 py-0.5 font-mono text-[10px] text-stone-600 dark:border-stone-800 dark:bg-charcoal-900 dark:text-stone-400 ${HIDE_CLASS[breakpoint]}`}
      aria-hidden="true"
    >
      <MoveHorizontal className="h-3 w-3 shrink-0" />
      <span>{label}</span>
    </div>
  );
}
