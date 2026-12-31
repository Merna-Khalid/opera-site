"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";
import { OPERA_DATA } from "@/data/operaData";

function InteractiveFrontispieceDiagram() {
  const [step, setStep] = useState(7);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!autoPlay) return;
    const id = setInterval(() => {
      setStep((s) => (s >= 8 ? 1 : s + 1));
    }, 2100);
    return () => clearInterval(id);
  }, [autoPlay]);

  const bytes = ["P", "o", "s", "i", "t", "i", "o", "n"];
  const activeSpans: { level: number; idx: number; start: number; end: number }[] = [];
  let pos = 0;
  for (let k = 3; k >= 0; k--) {
    const sz = 1 << k;
    if (step & sz) {
      activeSpans.push({ level: k, idx: pos >> k, start: pos + 1, end: pos + sz });
      pos += sz;
    }
  }
  const activeSet = new Set(activeSpans.map((s) => `${s.level}:${s.idx}`));
  const binStr = step.toString(2).padStart(4, "0");

  // Smooth tree geometry
  const ly = [206, 152, 100, 48];
  const nodeX = (level: number, idx: number) => {
    const span = 1 << level;
    return 30 + ((idx * span + span / 2) / 8) * 360;
  };

  return (
    <figure className="overflow-hidden rounded-lg border border-stone-300/80 bg-white shadow-[0_2px_10px_rgba(20,20,19,0.04)] dark:border-stone-800 dark:bg-charcoal-900 dark:shadow-none">
      {/* Figure Header */}
      <div className="flex items-center justify-between border-b border-stone-200 bg-paper-50/70 px-4 py-2.5 dark:border-stone-800 dark:bg-charcoal-950/50">
        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Fig 0.1 · Position as Structure
        </span>
        <div className="flex items-center gap-2">
          <span className="rounded bg-blue-700/10 px-2 py-0.5 font-mono text-[11px] font-medium text-blue-700 dark:bg-blue-400/15 dark:text-blue-300">
            n = {step} ({binStr}₂)
          </span>
          <button
            type="button"
            onClick={() => setAutoPlay((p) => !p)}
            aria-label={autoPlay ? "Pause animation" : "Play animation"}
            className="inline-flex h-6 w-6 items-center justify-center rounded border border-stone-300 bg-white text-stone-600 transition hover:border-stone-500 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-300"
          >
            {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {/* Main Architectural Schematic SVG */}
      <div className="p-4">
        <svg viewBox="0 0 420 330" className="w-full" aria-label="OPERA serial Fenwick tree to Gated DeltaNet diagram">
          <defs>
            <marker id="arrowBlue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" className="fill-blue-700 dark:fill-blue-400" />
            </marker>
            <marker id="arrowEmerald" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" className="fill-emerald-700 dark:fill-emerald-400" />
            </marker>
          </defs>

          {/* Subtle stage band label: Stage 1 Tree */}
          <text x={14} y={18} className="fill-stone-400 font-mono text-[9.5px] uppercase tracking-wider dark:fill-stone-500">
            1. Dyadic Fenwick Prefix Tree (zero positional encodings)
          </text>

          {/* Curved Bezier tree branches */}
          {[1, 2, 3].map((k) =>
            Array.from({ length: 8 >> k }).map((_, j) => {
              const px = nodeX(k, j);
              const py = ly[k];
              const lx = nodeX(k - 1, 2 * j);
              const rx = nodeX(k - 1, 2 * j + 1);
              const cy = ly[k - 1];
              const built = (j + 1) * (1 << k) <= step;
              const midY = (py + cy) / 2;
              return (
                <g key={`e-${k}-${j}`}>
                  <path
                    d={`M ${lx} ${cy - 12} C ${lx} ${midY}, ${px} ${midY}, ${px} ${py + 12}`}
                    fill="none"
                    className={built ? "stroke-blue-700/40 dark:stroke-blue-400/45" : "stroke-stone-200 dark:stroke-stone-800"}
                    strokeWidth={built ? 1.5 : 1}
                  />
                  <path
                    d={`M ${rx} ${cy - 12} C ${rx} ${midY}, ${px} ${midY}, ${px} ${py + 12}`}
                    fill="none"
                    className={built ? "stroke-blue-700/40 dark:stroke-blue-400/45" : "stroke-stone-200 dark:stroke-stone-800"}
                    strokeWidth={built ? 1.5 : 1}
                  />
                </g>
              );
            })
          )}

          {/* Active left-to-right non-commutative fold curve */}
          {activeSpans.length > 1 &&
            activeSpans.slice(0, -1).map((a, i) => {
              const b = activeSpans[i + 1];
              const x1 = nodeX(a.level, a.idx);
              const y1 = ly[a.level];
              const x2 = nodeX(b.level, b.idx);
              const y2 = ly[b.level];
              return (
                <path
                  key={`arc-${i}`}
                  d={`M ${x1} ${y1 - 13} Q ${(x1 + x2) / 2} ${Math.min(y1, y2) - 24} ${x2} ${y2 - 13}`}
                  fill="none"
                  className="stroke-emerald-700 dark:stroke-emerald-400"
                  strokeWidth="1.8"
                  strokeDasharray="4 3"
                  markerEnd="url(#arrowEmerald)"
                />
              );
            })}

          {/* Tree Nodes */}
          {[0, 1, 2, 3].map((k) =>
            Array.from({ length: 8 >> k }).map((_, j) => {
              const cx = nodeX(k, j);
              const cy = ly[k];
              const endPos = (j + 1) * (1 << k);
              const startPos = j * (1 << k) + 1;
              const built = endPos <= step;
              const isActive = activeSet.has(`${k}:${j}`);
              const w = k === 0 ? 36 : Math.min(84, 36 + k * 14);
              return (
                <g
                  key={`n-${k}-${j}`}
                  className="cursor-pointer"
                  onClick={() => {
                    if (k === 0) {
                      setAutoPlay(false);
                      setStep(startPos);
                    }
                  }}
                >
                  <rect
                    x={cx - w / 2}
                    y={cy - 12}
                    width={w}
                    height={24}
                    rx={4}
                    className={
                      isActive
                        ? "fill-blue-700 stroke-blue-700 dark:fill-blue-500 dark:stroke-blue-400"
                        : built
                        ? "fill-paper-50 stroke-stone-400 dark:fill-charcoal-850 dark:stroke-stone-600"
                        : "fill-paper-100/70 stroke-stone-200 dark:fill-charcoal-950 dark:stroke-stone-800"
                    }
                    strokeWidth={isActive ? 1.5 : 1}
                  />
                  <text
                    x={cx}
                    y={cy + 4}
                    textAnchor="middle"
                    className={`font-mono text-[11px] font-medium ${
                      isActive
                        ? "fill-white"
                        : built
                        ? "fill-stone-800 dark:fill-stone-100"
                        : "fill-stone-400 dark:fill-stone-600"
                    }`}
                  >
                    {k === 0 ? bytes[j] : `[${startPos}..${endPos}]`}
                  </text>
                </g>
              );
            })
          )}

          {/* Divider arrow from Tree -> Prefix Diff -> Matrix Memory */}
          <line
            x1={210}
            y1={226}
            x2={210}
            y2={248}
            className="stroke-blue-700 dark:stroke-blue-400"
            strokeWidth={1.5}
            markerEnd="url(#arrowBlue)"
          />

          {/* Stage 2: Causal Prefix-Difference + Stage 3: Matrix Memory Boxes */}
          <rect
            x={10}
            y={252}
            width={186}
            height={68}
            rx={5}
            className="fill-paper-50 stroke-stone-300 dark:fill-charcoal-950 dark:stroke-stone-700"
            strokeWidth={1}
          />
          <text x={20} y={269} className="fill-stone-500 font-mono text-[8.5px] uppercase tracking-wider dark:fill-stone-400">
            2. Prefix-Diff Frame
          </text>
          <text x={20} y={288} className="fill-stone-800 font-mono text-[9.5px] font-medium dark:fill-stone-100">
            W
            <tspan dy={2} fontSize={7}>mix</tspan>
            <tspan dy={-2}>·p</tspan>
            <tspan dy={2} fontSize={7}>{step}</tspan>
            <tspan dy={-2}> + W</tspan>
            <tspan dy={2} fontSize={7}>cob</tspan>
            <tspan dy={-2}>(x</tspan>
            <tspan dy={2} fontSize={7}>{step}</tspan>
            <tspan dy={-2}> − p</tspan>
            <tspan dy={2} fontSize={7}>{step - 1}</tspan>
            <tspan dy={-2}>)</tspan>
          </text>
          <text x={20} y={307} className="fill-stone-500 font-sans text-[10px] dark:fill-stone-400">
            {activeSpans.length} active {activeSpans.length === 1 ? "span" : "spans"} folded
          </text>

          {/* Connector arrow 2 -> 3 */}
          <line
            x1={198}
            y1={286}
            x2={218}
            y2={286}
            className="stroke-emerald-700 dark:stroke-emerald-400"
            strokeWidth={1.6}
            markerEnd="url(#arrowEmerald)"
          />

          {/* Stage 3: Rank-32 Gated DeltaNet Box */}
          <rect
            x={224}
            y={252}
            width={186}
            height={68}
            rx={5}
            className="fill-paper-50 stroke-emerald-700/45 dark:fill-charcoal-950 dark:stroke-emerald-400/45"
            strokeWidth={1.2}
          />
          <text x={234} y={269} className="fill-emerald-700 font-mono text-[8.5px] uppercase tracking-wider dark:fill-emerald-400">
            3. Rank-32 Gated DeltaNet
          </text>
          <text x={234} y={289} className="fill-stone-800 font-mono text-[10px] font-medium dark:fill-stone-100">
            S<tspan dy={2} fontSize={7.5}>{step}</tspan>
            <tspan dy={-2}> (H×32×32)</tspan>
          </text>
          {/* Mini 5x3 matrix grid positioned cleanly to the right of S_t label */}
          {Array.from({ length: 15 }).map((_, i) => {
            const col = i % 5;
            const row = Math.floor(i / 5);
            const activeCol = (step - 1) % 5;
            const isWritten = col === activeCol;
            return (
              <rect
                key={`mat-${i}`}
                x={356 + col * 8}
                y={274 + row * 8}
                width={6}
                height={6}
                rx={1.5}
                className={
                  isWritten
                    ? "fill-emerald-700 dark:fill-emerald-400"
                    : "fill-stone-200 dark:fill-stone-800"
                }
              />
            );
          })}
          <text x={234} y={309} className="fill-stone-500 font-sans text-[9.5px] dark:fill-stone-400">
            Schematic slice · rank-1 erase
          </text>
        </svg>

        {/* Interactive step strip */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-2.5 dark:border-stone-800">
          <span className="text-[11px] text-stone-500 dark:text-stone-400">
            Click any byte leaf or step:
          </span>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setAutoPlay(false);
                  setStep(s);
                }}
                className={`h-5 w-5 rounded font-mono text-[10px] font-medium transition ${
                  step === s
                    ? "bg-blue-700 text-white dark:bg-blue-500"
                    : "bg-paper-100 text-stone-600 hover:bg-stone-200 dark:bg-charcoal-850 dark:text-stone-400 dark:hover:bg-stone-700"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}

const CHAPTERS = [
  {
    num: "01",
    href: "/architecture",
    title: "Architecture & Exact Equations",
    desc: "Interactive Fenwick prefix tree & online carry simulator, clickable SVG layer schematic for sheaf_seq, overflow-safe tanh-plus-linear activation plot, and Table 3 zeroing ledger.",
    labs: "Labs 01 & 02",
  },
  {
    num: "02",
    href: "/erasure",
    title: "Algebra of Erasure & Evolution",
    desc: "Visual orthogonal-subspace proof of why 4D unit-quaternion slots collapse under erasure, how rank-32 Gated DeltaNet solves it, the 3-era history, and 5 falsified hypotheses.",
    labs: "Lab 03 · Falsification Ledger",
  },
  {
    num: "03",
    href: "/lineage",
    title: "Inspirations & Architectural Positioning",
    desc: "How OPERA builds on Fenwick, Blelloch, Gated DeltaNet, Log-Linear Attention, Transformer-PSM, and HilbNets, with a head-to-head complexity and state comparison.",
    labs: "Lineage Map · Matrix",
  },
  {
    num: "04",
    href: "/results",
    title: "Scaling Laws, 16K Extrapolation & Flash-Decoder",
    desc: "Interactive plots from archived JSON benchmarks: 19 FineWeb-Edu runs, 3-seed Welch CI, 16K paired bootstrap 95% CIs, 0..15 byte-shift probe, and A100-40GB Flash-Decoder.",
    labs: "Labs 04, 05 & 06",
  },
  {
    num: "05",
    href: "/cite",
    title: "Limitations, Reproduction & Citation",
    desc: "Scope boundaries from Section 6 of the preprint, verbatim CLI commands for ladders and benchmarks, and one-click BibTeX with Zenodo DOI.",
    labs: "CLI · BibTeX",
  },
];

export function HeroSection() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-300/80 pb-3 font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:border-stone-800 dark:text-stone-400">
        <span>Research Monograph · December 2026</span>
        <a
          href={OPERA_DATA.meta.zenodoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-700 underline-offset-4 hover:underline dark:text-blue-400"
        >
          DOI {OPERA_DATA.meta.zenodoDoi}
        </a>
      </div>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-7">
          <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem]">
            Position as Structure
          </h1>

          <p className="mt-4 text-lg leading-relaxed text-stone-600 sm:text-xl dark:text-stone-300">
            Scaling attention-free, tokenizer-free, position-encoding-free language models via dyadic Fenwick trees and
            associative fast-weight memory.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-600 dark:text-stone-400">
            <span className="font-semibold text-stone-900 dark:text-stone-100">Merna Hafez</span>
            <span>Independent Researcher</span>
            <span className="text-stone-300 dark:text-stone-700">/</span>
            <a
              href={OPERA_DATA.meta.orcidUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs text-blue-700 underline-offset-4 hover:underline dark:text-blue-400"
            >
              ORCID {OPERA_DATA.meta.orcid}
            </a>
          </div>

          <p className="mt-6 max-w-2xl text-[15.5px] leading-relaxed text-stone-600 dark:text-stone-300">
            Standard language models depend on quadratic self-attention, fixed subword tokenizers, and explicit
            positional encodings. <strong>OPERA</strong> removes all three: each layer runs a 4D block-gated dyadic
            Fenwick tree with a causal prefix-difference residual in series before a rank-32 selective-erase Gated
            DeltaNet memory directly over raw UTF-8 bytes.
          </p>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-stone-500 dark:text-stone-400">
            *Originally <em>{OPERA_DATA.meta.acronymFull}</em>; the name is retained for lineage continuity after
            pre-registered ablations retired its initial SO(3)-equivariant and Clifford-product constraints (
            <Link href="/erasure" className="text-blue-700 underline-offset-2 hover:underline dark:text-blue-400">
              Chapter 02
            </Link>
            ).
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/architecture"
              className="inline-flex items-center gap-2 rounded-md border border-stone-900 bg-stone-900 px-4 py-2.5 text-sm font-medium text-paper-50 transition hover:bg-stone-800 dark:border-stone-100 dark:bg-stone-100 dark:text-charcoal-950 dark:hover:bg-stone-300"
            >
              Start Reading: Architecture &amp; Math
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={OPERA_DATA.meta.zenodoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-800 transition hover:border-stone-500 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-200 dark:hover:border-stone-500"
            >
              Preprint PDF
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href={OPERA_DATA.meta.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-800 transition hover:border-stone-500 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-200 dark:hover:border-stone-500"
            >
              GitHub Repository
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="lg:col-span-5">
          <InteractiveFrontispieceDiagram />
        </div>
      </div>

      {/* 4-Column Hairline Ledger */}
      <div className="mt-14 grid grid-cols-1 divide-y divide-stone-300/80 border-y border-stone-300/80 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x dark:divide-stone-800 dark:border-stone-800">
        {[
          {
            val: "1.2018 BPB",
            title: "56.4M OPERA-Byte",
            sub: "vs. 1.2619 BPB for 59.7M RoPE byte Transformer (~3.03x less C_proxy).",
          },
          {
            val: "1.016x at 16K",
            title: "Zero-Shot 16x Length",
            sub: "Trained on 1,024-byte windows; stays within 1.6% at 16,384 bytes (RoPE: 2.60x).",
          },
          {
            val: "88.6% No-Tree",
            title: "Controlled Attribution",
            sub: "At 32M, the shared no-tree recurrent recipe keeps 88.6% of 1K gain; tree wins all 10 bands.",
          },
          {
            val: "0.81 ms · 2.20 MiB",
            title: "A100 Decode (65K)",
            sub: "CUDA-Graph Flash-Decoder: 34.8x faster and 697x smaller state than KV cache.",
          },
        ].map((item) => (
          <div key={item.title} className="py-5 sm:px-5 first:sm:pl-0 last:sm:pr-0">
            <div className="font-mono text-lg font-semibold tracking-tight text-stone-900 tabular-nums whitespace-nowrap dark:text-stone-100">
              {item.val}
            </div>
            <div className="mt-1 text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
              {item.title}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">{item.sub}</p>
          </div>
        ))}
      </div>

      <div className="mt-2 text-[11.5px] leading-relaxed text-stone-500 dark:text-stone-400">
        *Compute proxy <code className="font-mono">C_proxy = 6ND_units</code> omits non-parameter sequence work
        (attention logits, P×P recurrent state updates, tree gates and norms); see{" "}
        <Link href="/results#decoder" className="text-blue-700 underline-offset-2 hover:underline dark:text-blue-400">
          Section 4.2
        </Link>{" "}
        for directly measured GPU training step times and decode latency.
      </div>

      {/* Editorial Note on the Central Finding */}
      <blockquote className="mt-8 rounded-r-md border-l-2 border-blue-700 bg-paper-100/70 py-4 pl-5 pr-5 dark:border-blue-400 dark:bg-charcoal-900/60">
        <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Central Scientific Finding
        </div>
        <p className="mt-1.5 max-w-4xl text-[15px] leading-relaxed text-stone-700 dark:text-stone-300">
          On FineWeb-Edu (5.5M to 59.7M byte models; up to 71.4M including BPE controls), OPERA-Byte outperforms a
          matched RoPE byte Transformer and extrapolates zero-shot from 1,024 to 16,384 bytes within 1.6% of in-length
          loss. Equally important, an iso-parameter{" "}
          <strong className="font-semibold text-stone-900 dark:text-stone-100">no-tree control</strong> establishes
          that most of the 1K advantage (88.6% at 32M) and near-flat 16K stability already arise in the shared no-tree
          recurrent architecture and training recipe, while adding the Fenwick tree and prefix-difference residual
          delivers smaller, consistent gains across every evaluated 1K to 16K context band and traverses four unseen
          tree levels without boundary jitter.
        </p>
      </blockquote>

      {/* Multi-Page Monograph Contents */}
      <div className="mt-16">
        <div className="flex items-baseline justify-between border-b border-stone-300/80 pb-3 dark:border-stone-800">
          <h2 className="text-2xl font-semibold sm:text-3xl">Contents</h2>
          <span className="font-mono text-xs text-stone-500 dark:text-stone-400">5 chapters · 6 interactive labs</span>
        </div>

        <div className="divide-y divide-stone-200 dark:divide-stone-800">
          {CHAPTERS.map((ch) => (
            <Link
              key={ch.href}
              href={ch.href}
              className="group grid items-baseline gap-3 py-5 transition hover:bg-paper-100/80 sm:grid-cols-12 sm:px-3 dark:hover:bg-charcoal-900/80"
            >
              <div className="font-mono text-xs text-stone-400 sm:col-span-1 dark:text-stone-500">{ch.num}</div>
              <div className="sm:col-span-4">
                <div className="text-lg font-semibold text-stone-900 group-hover:text-blue-700 dark:text-stone-100 dark:group-hover:text-blue-400">
                  {ch.title}
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-stone-500 dark:text-stone-400">{ch.labs}</div>
              </div>
              <p className="text-sm leading-relaxed text-stone-600 sm:col-span-6 dark:text-stone-400">{ch.desc}</p>
              <div className="flex justify-end sm:col-span-1">
                <ArrowRight className="h-4 w-4 text-stone-400 transition-transform group-hover:translate-x-1 group-hover:text-blue-700 dark:group-hover:text-blue-400" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
