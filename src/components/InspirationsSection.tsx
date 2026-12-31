"use client";

import React, { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { OPERA_DATA } from "@/data/operaData";
import { MathInline } from "./Math";
import { ScrollHint } from "./ScrollHint";

export function InspirationsSection() {
  const [cat, setCat] = useState("all");

  const categories = [
    { id: "all", label: "All Lineage" },
    ...OPERA_DATA.inspirations.map((g) => ({ id: g.category, label: g.catLabel })),
  ];

  const cards = OPERA_DATA.inspirations.flatMap((g) =>
    cat === "all" || g.category === cat
      ? g.papers.map((p) => ({ ...p, catLabel: g.catLabel, category: g.category }))
      : []
  );

  return (
    <section id="inspirations" className="mx-auto max-w-6xl px-5 pt-10 sm:px-8">
      <div className="max-w-3xl">
        <div className="font-mono text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Section 3.1 · Research Foundations
        </div>
        <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">
          Inspirations &amp; Architectural Positioning
        </h2>
        <p className="mt-3 text-[15.5px] leading-relaxed text-stone-600 dark:text-stone-300">
          OPERA sits at the intersection of four lines of research: binary-indexed prefix scans, selective-erase
          fast-weight memories, sheaf-inspired differential wiring (
          <MathInline tex="W_{\text{cob}}(x_t - p_{t-1})" /> with unconstrained learned maps), and modern byte-level
          conditioning.
        </p>
      </div>

      {/* Flat Underlined Category Filters */}
      <div className="mt-8 flex flex-wrap gap-1 border-b border-stone-300/80 dark:border-stone-800">
        {categories.map((c) => {
          const active = cat === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={`border-b-2 px-3.5 py-2 text-xs font-medium transition-colors ${
                active
                  ? "border-blue-700 font-semibold text-stone-950 dark:border-blue-400 dark:text-white"
                  : "border-transparent text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
              }`}
            >
              {c.label}
            </button>
          );
        })}
      </div>

      {/* Editorial Grid with Verified Outbound Paper Links */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((p) => (
          <div
            key={`${p.category}-${p.work}`}
            className="flex flex-col justify-between rounded-md border border-stone-300/80 bg-white p-4 dark:border-stone-800 dark:bg-charcoal-900"
          >
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-blue-700 dark:text-blue-400">
                {p.catLabel}
              </div>
              <div className="mt-1.5 text-base font-semibold leading-snug text-stone-900 dark:text-stone-100">
                {p.work}
              </div>
              <div className="mt-0.5 text-xs font-medium text-stone-500 dark:text-stone-400">{p.name}</div>
              <p className="mt-2.5 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                {p.work.startsWith("HilbNets") ? (
                  <>
                    Motivated OPERA&apos;s serial tree-before-memory wiring and causal prefix-difference residual{" "}
                    <MathInline tex="W_{\text{cob}}(x_t - p_{t-1})" /> (implemented with unconstrained learned maps).
                  </>
                ) : (
                  p.role
                )}
              </p>
            </div>

            {p.links && p.links.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-stone-100 pt-2.5 dark:border-stone-800/80">
                {p.links.map((lnk) => (
                  <a
                    key={lnk.url}
                    href={lnk.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-mono text-[11px] font-medium text-blue-700 underline-offset-2 hover:underline dark:text-blue-400"
                  >
                    {lnk.label}
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Head-to-Head Positioning Table */}
      <div className="mt-14">
        <h3 className="text-2xl font-semibold sm:text-3xl">Head-to-Head Architectural Comparison</h3>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-stone-600 dark:text-stone-400">
          Compare OPERA directly with <strong className="text-stone-900 dark:text-stone-100">Log-Linear Attention</strong>{" "}
          (Guo et al., 2025) and <strong className="text-stone-900 dark:text-stone-100">Transformer-PSM</strong> (Yau
          et al., ICLR 2026): Log-Linear Attention partitions Gated DeltaNet across{" "}
          <MathInline tex="\mathcal{O}(\log T)" /> Fenwick buckets in <MathInline tex="\mathcal{O}(T \log T)" />{" "}
          training time; OPERA retains one constant <MathInline tex="P = 32" /> matrix per head and places a nonlinear
          4D Fenwick tree upstream in an <MathInline tex="\mathcal{O}(T)" /> shared downsweep.
        </p>

        <div className="mt-5">
          <ScrollHint breakpoint="sm" label="Swipe comparison table horizontally" />
          <div className="opera-scroll-x overflow-x-auto rounded-md border border-stone-300/80 bg-white dark:border-stone-800 dark:bg-charcoal-900">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-paper-50 font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:border-stone-800 dark:bg-charcoal-950">
                <th className="px-4 py-3">Architecture</th>
                <th className="px-4 py-3">Attention</th>
                <th className="px-4 py-3">Tree / Position Role</th>
                <th className="px-4 py-3">Associative Memory</th>
                <th className="px-4 py-3">Training Work</th>
                <th className="px-4 py-3">Decode State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
              {OPERA_DATA.comparisonMatrix.map((row, idx) => {
                const isOpera = idx === OPERA_DATA.comparisonMatrix.length - 1;
                return (
                  <tr
                    key={row.model}
                    className={
                      isOpera
                        ? "bg-blue-700/[0.06] font-semibold text-stone-950 dark:bg-blue-400/10 dark:text-white"
                        : "text-stone-700 dark:text-stone-300"
                    }
                  >
                    <td className="px-4 py-3 font-semibold">{row.model}</td>
                    <td className="px-4 py-3">{row.attn}</td>
                    <td className="px-4 py-3">{row.tree}</td>
                    <td className="px-4 py-3">{row.mem}</td>
                    <td className="px-4 py-3 font-mono text-xs">{row.train}</td>
                    <td className="px-4 py-3 font-mono text-xs">{row.decodeState}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      </div>
    </section>
  );
}
