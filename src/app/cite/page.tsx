import React from "react";
import type { Metadata } from "next";
import { CiteSection } from "@/components/CiteSection";
import { ChapterNav } from "@/components/ChapterNav";

export const metadata: Metadata = {
  title: "Limitations & Cite · OPERA",
};

export default function CitePage() {
  return (
    <div className="pb-6">
      <div className="border-b border-stone-300/80 bg-paper-100/60 py-10 dark:border-stone-800 dark:bg-charcoal-900/50">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="font-mono text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Chapter 05 · Scope, Reproduction &amp; Citation
          </div>
          <h1 className="mt-2 font-serif text-4xl text-stone-950 sm:text-5xl dark:text-stone-50">
            Limitations, CLI Commands &amp; BibTeX
          </h1>
          <p className="mt-3 max-w-3xl text-base leading-relaxed text-stone-600 dark:text-stone-300">
            Open research boundaries from Section 6 of the preprint, verbatim training and evaluation commands, and
            citation metadata for Zenodo DOI 10.5281/zenodo.25514622.
          </p>
        </div>
      </div>

      <CiteSection />
      <ChapterNav
        prev={{ href: "/results", label: "Chapter 04", title: "Scaling, 16K & Flash-Decoder" }}
        next={{ href: "/", label: "Return", title: "Overview: Position as Structure" }}
      />
    </div>
  );
}
