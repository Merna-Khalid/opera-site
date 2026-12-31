import React from "react";
import type { Metadata } from "next";
import { FenwickLab } from "@/components/FenwickLab";
import { ArchitectureLab } from "@/components/ArchitectureLab";
import { DataFlowLab } from "@/components/DataFlowLab";
import { ChapterNav } from "@/components/ChapterNav";

export const metadata: Metadata = {
  title: "Architecture & Math · OPERA",
};

export default function ArchitecturePage() {
  return (
    <div className="pb-6">
      <div className="border-b border-stone-300/80 bg-paper-100/60 py-10 dark:border-stone-800 dark:bg-charcoal-900/50">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="font-mono text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Chapter 01 · Architecture &amp; Equations
          </div>
          <h1 className="mt-2 font-serif text-4xl text-stone-950 sm:text-5xl dark:text-stone-50">
            Dyadic Fenwick Trees &amp; Serial Layer Mechanics
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-stone-600 dark:text-stone-300">
            How OPERA encodes position structurally through power-of-two prefix spans, shares downsweep work in O(T)
            time, feeds tree-conditioned states into rank-32 Gated DeltaNet memory, and moves activations and gates
            through all layers during parallel training versus single-step Flash-Decoder inference.
          </p>
        </div>
      </div>

      <FenwickLab />
      <ArchitectureLab />
      <DataFlowLab />
      <ChapterNav
        prev={{ href: "/", label: "Overview", title: "Position as Structure" }}
        next={{ href: "/erasure", label: "Chapter 02", title: "Algebra of Erasure & Evolution" }}
      />
    </div>
  );
}
