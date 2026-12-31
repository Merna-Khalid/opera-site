import React from "react";
import type { Metadata } from "next";
import { InspirationsSection } from "@/components/InspirationsSection";
import { ChapterNav } from "@/components/ChapterNav";

export const metadata: Metadata = {
  title: "Lineage & Inspirations · OPERA",
};

export default function LineagePage() {
  return (
    <div className="pb-6">
      <div className="border-b border-stone-300/80 bg-paper-100/60 py-10 dark:border-stone-800 dark:bg-charcoal-900/50">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="font-mono text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Chapter 03 · Intellectual Lineage
          </div>
          <h1 className="mt-2 font-serif text-4xl text-stone-950 sm:text-5xl dark:text-stone-50">
            Inspirations &amp; Architectural Landscape
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-stone-600 dark:text-stone-300">
            Tracing the ideas behind OPERA across prefix scans, fast-weight delta rules, cellular sheaf discrepancies,
            and byte-level conditioning, alongside a direct comparison with Log-Linear Attention and Transformer-PSM.
          </p>
        </div>
      </div>

      <InspirationsSection />
      <ChapterNav
        prev={{ href: "/erasure", label: "Chapter 02", title: "Erasure & Evolution" }}
        next={{ href: "/results", label: "Chapter 04", title: "Scaling, 16K & Flash-Decoder" }}
      />
    </div>
  );
}
