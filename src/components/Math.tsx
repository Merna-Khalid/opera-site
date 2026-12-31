"use client";

import React, { useMemo } from "react";
import katex from "katex";

interface MathProps {
  tex: string;
  className?: string;
}

export function MathInline({ tex, className = "" }: MathProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: false,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return tex;
    }
  }, [tex]);

  return (
    <span
      className={`inline-block align-baseline ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function MathBlock({ tex, className = "" }: MathProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode: true,
        throwOnError: false,
        strict: false,
      });
    } catch {
      return tex;
    }
  }, [tex]);

  return (
    <div
      className={`overflow-x-auto py-1 text-stone-800 dark:text-stone-100 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export interface EquationLegendItem {
  symbol: string;
  meaning: string;
  tone?: "blue" | "emerald" | "red" | "amber" | "neutral";
}

const TONE_DOT: Record<string, string> = {
  blue: "bg-blue-700 dark:bg-blue-400",
  emerald: "bg-emerald-700 dark:bg-emerald-400",
  red: "bg-red-700 dark:bg-red-400",
  amber: "bg-amber-600 dark:bg-amber-400",
  neutral: "bg-stone-400 dark:bg-stone-500",
};

export function EquationCard({
  tex,
  equations,
  number,
  caption,
  legend,
}: {
  tex?: string;
  equations?: string[];
  number?: string;
  caption?: string;
  legend?: EquationLegendItem[];
}) {
  const list = equations ?? (tex ? [tex] : []);
  return (
    <div className="rounded-md border border-stone-200/90 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(20,20,19,0.03)] dark:border-stone-800 dark:bg-charcoal-900">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-1 text-[0.92rem]">
          {list.map((eq, i) => (
            <MathBlock key={i} tex={eq} />
          ))}
        </div>
        {number && (
          <span className="hidden shrink-0 font-mono text-xs text-stone-400 sm:inline-block dark:text-stone-500">
            {number}
          </span>
        )}
      </div>

      {legend && legend.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-stone-100 pt-2.5 dark:border-stone-800/80">
          {legend.map((item) => (
            <div key={item.symbol} className="inline-flex items-center gap-1.5 text-xs text-stone-600 dark:text-stone-400">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${TONE_DOT[item.tone ?? "neutral"]}`} />
              <span className="font-medium text-stone-800 dark:text-stone-200">
                <MathInline tex={item.symbol} />
              </span>
              <span>{item.meaning}</span>
            </div>
          ))}
        </div>
      )}

      {caption && (
        <div className="mt-2.5 border-t border-stone-100 pt-2 text-xs leading-relaxed text-stone-500 dark:border-stone-800/80 dark:text-stone-400">
          {caption}
        </div>
      )}
    </div>
  );
}
