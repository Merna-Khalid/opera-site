"use client";

import React, { useState } from "react";
import { OPERA_DATA } from "@/data/operaData";

function EraMiniDiagram({ eraIndex }: { eraIndex: number }) {
  if (eraIndex === 0) {
    return (
      <svg viewBox="0 0 260 54" className="mt-3 w-full" aria-label="Era 1 tree-only topology">
        <rect x={4} y={14} width={54} height={24} rx={3} className="fill-paper-100 stroke-stone-300 dark:fill-charcoal-950 dark:stroke-stone-700" />
        <text x={31} y={30} textAnchor="middle" className="fill-stone-600 font-mono text-[9.5px] dark:fill-stone-300">Bytes</text>
        <line x1={58} y1={26} x2={76} y2={26} className="stroke-stone-400" strokeWidth={1.2} />
        <rect x={76} y={14} width={96} height={24} rx={3} className="fill-blue-700/10 stroke-blue-700/50 dark:fill-blue-400/15 dark:stroke-blue-400/50" />
        <text x={124} y={30} textAnchor="middle" className="fill-blue-800 font-mono text-[9.5px] font-semibold dark:fill-blue-300">Fenwick Tree</text>
        <line x1={172} y1={26} x2={190} y2={26} className="stroke-stone-400" strokeWidth={1.2} />
        <rect x={190} y={14} width={66} height={24} rx={3} className="fill-red-700/10 stroke-red-700/40 dark:fill-red-400/15 dark:stroke-red-400/40" />
        <text x={223} y={30} textAnchor="middle" className="fill-red-700 font-mono text-[9px] font-semibold dark:fill-red-300">128B wall</text>
      </svg>
    );
  }
  if (eraIndex === 1) {
    return (
      <svg viewBox="0 0 260 54" className="mt-3 w-full" aria-label="Era 2 parallel quaternion topology">
        <rect x={4} y={15} width={44} height={24} rx={3} className="fill-paper-100 stroke-stone-300 dark:fill-charcoal-950 dark:stroke-stone-700" />
        <text x={26} y={30} textAnchor="middle" className="fill-stone-600 font-mono text-[9px] dark:fill-stone-300">Bytes</text>
        <line x1={48} y1={27} x2={68} y2={14} className="stroke-stone-400" strokeWidth={1.1} />
        <line x1={48} y1={27} x2={68} y2={40} className="stroke-stone-400" strokeWidth={1.1} />
        <rect x={68} y={3} width={104} height={20} rx={3} className="fill-blue-700/10 stroke-blue-700/50 dark:fill-blue-400/15 dark:stroke-blue-400/50" />
        <text x={120} y={16} textAnchor="middle" className="fill-blue-800 font-mono text-[9px] dark:fill-blue-300">Fenwick Tree</text>
        <rect x={68} y={30} width={104} height={20} rx={3} className="fill-amber-600/15 stroke-amber-600/50 dark:fill-amber-400/15 dark:stroke-amber-400/50" />
        <text x={120} y={43} textAnchor="middle" className="fill-amber-800 font-mono text-[8.5px] dark:fill-amber-300">4D Quat (parallel)</text>
        <line x1={172} y1={13} x2={192} y2={27} className="stroke-stone-400" strokeWidth={1.1} />
        <line x1={172} y1={40} x2={192} y2={27} className="stroke-stone-400" strokeWidth={1.1} />
        <rect x={192} y={15} width={64} height={24} rx={3} className="fill-paper-100 stroke-stone-300 dark:fill-charcoal-950 dark:stroke-stone-700" />
        <text x={224} y={30} textAnchor="middle" className="fill-stone-600 font-mono text-[9px] dark:fill-stone-300">Sum Out</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 260 54" className="mt-3 w-full" aria-label="Era 3 serial tree and matrix topology">
      <rect x={2} y={14} width={44} height={24} rx={3} className="fill-amber-600/15 stroke-amber-600/50 dark:fill-amber-400/15 dark:stroke-amber-400/50" />
      <text x={24} y={29} textAnchor="middle" className="fill-amber-800 font-mono text-[9px] dark:fill-amber-300">Stem</text>
      <line x1={46} y1={26} x2={58} y2={26} className="stroke-stone-400" strokeWidth={1.2} />
      <rect x={58} y={14} width={86} height={24} rx={3} className="fill-blue-700/10 stroke-blue-700/50 dark:fill-blue-400/15 dark:stroke-blue-400/50" />
      <text x={101} y={29} textAnchor="middle" className="fill-blue-800 font-mono text-[9px] font-semibold dark:fill-blue-300">Tree + Diff</text>
      <line x1={144} y1={26} x2={156} y2={26} className="stroke-stone-400" strokeWidth={1.2} />
      <rect x={156} y={14} width={102} height={24} rx={3} className="fill-emerald-700/15 stroke-emerald-700/55 dark:fill-emerald-400/15 dark:stroke-emerald-400/55" />
      <text x={207} y={29} textAnchor="middle" className="fill-emerald-800 font-mono text-[9px] font-semibold dark:fill-emerald-300">32×32 DeltaNet</text>
    </svg>
  );
}

export function EvolutionSection() {
  const [activeEra, setActiveEra] = useState(2);
  const era = OPERA_DATA.evolutionEras[activeEra];

  return (
    <section id="evolution" className="mx-auto max-w-6xl px-5 pt-16 sm:px-8">
      <div className="max-w-3xl">
        <div className="font-mono text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Section 2.2 · Scientific Evolution
        </div>
        <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">
          How OPERA Evolved (and What Was Retired)
        </h2>
        <p className="mt-3 text-[15.5px] leading-relaxed text-stone-600 dark:text-stone-300">
          OPERA originally stood for <em>Operadic Planar Equivariant Recursive Algebra</em>. Every major architectural
          step came from pre-registered diagnostic gates that isolated bottlenecks and retired geometric constraints
          that failed empirical tests.
        </p>
      </div>

      {/* Horizontal 3-Era Index Bar with Visual Topology Schematics */}
      <div className="mt-8 grid divide-y divide-stone-300/80 overflow-hidden rounded-t-lg border border-stone-300/80 bg-white md:grid-cols-3 md:divide-x md:divide-y-0 dark:divide-stone-800 dark:border-stone-800 dark:bg-charcoal-900">
        {OPERA_DATA.evolutionEras.map((item, idx) => {
          const isActive = idx === activeEra;
          return (
            <button
              key={item.era}
              type="button"
              onClick={() => setActiveEra(idx)}
              className={`relative p-5 text-left transition-colors ${
                isActive
                  ? "bg-paper-50 dark:bg-charcoal-850"
                  : "hover:bg-paper-50/60 dark:hover:bg-charcoal-850/50"
              }`}
            >
              {isActive && (
                <span className="absolute inset-x-0 top-0 h-[2px] bg-blue-700 dark:bg-blue-400" />
              )}
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider">
                <span className={isActive ? "font-semibold text-blue-700 dark:text-blue-400" : "text-stone-500"}>
                  {item.era}
                </span>
                <span className="text-stone-400 dark:text-stone-500">{item.badge}</span>
              </div>
              <div className="mt-2 text-lg font-semibold text-stone-900 dark:text-stone-100">{item.title}</div>
              <EraMiniDiagram eraIndex={idx} />
            </button>
          );
        })}
      </div>

      {/* Selected Era Editorial Detail */}
      <div className="rounded-b-lg border-x border-b border-stone-300/80 bg-white p-6 shadow-[0_2px_10px_rgba(20,20,19,0.03)] sm:p-7 dark:border-stone-800 dark:bg-charcoal-900 dark:shadow-none">
        <div className="font-mono text-[11px] uppercase tracking-wider text-blue-700 dark:text-blue-400">
          {era.era} · {era.period}
        </div>
        <h3 className="mt-1.5 text-2xl font-semibold">{era.title}</h3>
        <p className="mt-3 max-w-4xl text-[15px] leading-relaxed text-stone-600 dark:text-stone-300">{era.summary}</p>

        <blockquote className="mt-5 rounded-r-md border-l-2 border-stone-800 bg-paper-100/70 py-3.5 pl-4 pr-4 dark:border-stone-300 dark:bg-charcoal-950/60">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Diagnostic Discovery
          </div>
          <p className="mt-1 text-sm leading-relaxed text-stone-700 dark:text-stone-300">{era.keyFinding}</p>
        </blockquote>

        <div className="mt-6 grid divide-y divide-stone-200 rounded-md border border-stone-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0 dark:divide-stone-800 dark:border-stone-800">
          {era.metrics.map((m) => (
            <div key={m.k} className="p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">{m.k}</div>
              <div className="mt-1 font-mono text-sm font-semibold text-stone-900 dark:text-stone-100">{m.v}</div>
            </div>
          ))}
        </div>
        {activeEra === 2 && (
          <p className="mt-3 text-[11.5px] text-stone-500 dark:text-stone-400">
            *The 46.5× C_proxy comparison vs. 384.8M OPERA-Quat bundles three changes simultaneously: 256× larger
            per-head state (4 → 1,024 floats), serial tree-before-memory wiring, and the v11 stem/normalization/recipe
            upgrades.
          </p>
        )}
      </div>

      {/* Falsification Ledger */}
      <div className="mt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-300/80 pb-3 dark:border-stone-800">
          <div>
            <h3 className="text-2xl font-semibold sm:text-3xl">Pre-Registered Falsification Ledger</h3>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
              Five classes of interventions that failed held-out BPB gates and were cleanly retired.
            </p>
          </div>
          <span className="font-mono text-xs text-red-700 dark:text-red-400">5 retired classes</span>
        </div>

        <div className="divide-y divide-stone-200 border-b border-stone-200 dark:divide-stone-800 dark:border-stone-800">
          {OPERA_DATA.falsifiedLedger.map((item, idx) => (
            <div key={item.id} className="grid gap-3 py-5 sm:grid-cols-12">
              <div className="font-mono text-xs text-stone-400 sm:col-span-1">0{idx + 1}</div>
              <div className="sm:col-span-4">
                <div className="text-base font-semibold text-stone-900 dark:text-stone-100">{item.title}</div>
                <div className="mt-1 font-mono text-[11px] text-red-700 dark:text-red-400">{item.verdict}</div>
                <code className="mt-1.5 inline-block rounded bg-stone-200/70 px-1.5 py-0.5 font-mono text-[11px] text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                  {item.flag}
                </code>
              </div>
              <p className="text-sm leading-relaxed text-stone-600 sm:col-span-7 dark:text-stone-400">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
