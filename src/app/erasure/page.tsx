import React from "react";
import type { Metadata } from "next";
import { ErasureLab } from "@/components/ErasureLab";
import { EvolutionSection } from "@/components/EvolutionSection";
import { ChapterNav } from "@/components/ChapterNav";

export const metadata: Metadata = {
  title: "Erasure Math & Evolution · OPERA",
};

export default function ErasurePage() {
  return (
    <div className="pb-6">
      <div className="border-b border-stone-300/80 bg-paper-100/60 py-10 dark:border-stone-800 dark:bg-charcoal-900/50">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="font-mono text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Chapter 02 · Diagnostics, Erasure &amp; History
          </div>
          <h1 className="mt-2 font-serif text-4xl text-stone-950 sm:text-5xl dark:text-stone-50">
            The Algebra of Erasure &amp; Scientific Evolution
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-stone-600 dark:text-stone-300">
            The diagnostic path from a tree-only 128-byte plateau to unit-quaternion holographic memory, why division
            algebras collapse under selective erasure, and the pre-registered ledger of retired hypotheses.
          </p>
        </div>
      </div>

      <ErasureLab />
      <EvolutionSection />
      <ChapterNav
        prev={{ href: "/architecture", label: "Chapter 01", title: "Architecture & Math" }}
        next={{ href: "/lineage", label: "Chapter 03", title: "Inspirations & Positioning" }}
      />
    </div>
  );
}
