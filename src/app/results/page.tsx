import React from "react";
import type { Metadata } from "next";
import { EvidenceSection } from "@/components/EvidenceSection";
import { FlashDecoderLab } from "@/components/FlashDecoderLab";
import { ChapterNav } from "@/components/ChapterNav";

export const metadata: Metadata = {
  title: "Results & Flash-Decoder · OPERA",
};

export default function ResultsPage() {
  return (
    <div className="pb-6">
      <div className="border-b border-stone-300/80 bg-paper-100/60 py-10 dark:border-stone-800 dark:bg-charcoal-900/50">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="font-mono text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Chapter 04 · Experiments &amp; Systems
          </div>
          <h1 className="mt-2 font-serif text-4xl text-stone-950 sm:text-5xl dark:text-stone-50">
            Scaling Laws, 16K Extrapolation &amp; Flash-Decoder
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-stone-600 dark:text-stone-300">
            Interactive visualizations built directly from the archived benchmark JSONs: 19 FineWeb-Edu scaling runs,
            paired 16K bootstrap controls, 0..15 byte-shift stability, and NVIDIA A100-40GB CUDA-Graph decoding.
          </p>
        </div>
      </div>

      <EvidenceSection />
      <FlashDecoderLab />
      <ChapterNav
        prev={{ href: "/lineage", label: "Chapter 03", title: "Inspirations & Positioning" }}
        next={{ href: "/cite", label: "Chapter 05", title: "Limitations, Reproduce & Cite" }}
      />
    </div>
  );
}
