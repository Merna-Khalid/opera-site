"use client";

import React, { useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { OPERA_DATA } from "@/data/operaData";
import { ScrollHint } from "./ScrollHint";

const GH_FIGURES = "https://github.com/Merna-Khalid/OPERA-LM/blob/main/docs/figures";

export function FlashDecoderLab() {
  const [modelKey, setModelKey] = useState<"d1024_L3" | "d1024_L11">("d1024_L3");
  const [ctxIdx, setCtxIdx] = useState(4);
  const [showTable7, setShowTable7] = useState(false);

  const contexts = OPERA_DATA.flashDecoder.contexts;
  const ctx = contexts[ctxIdx];
  const cfg = OPERA_DATA.flashDecoder.models[modelKey];
  const row = cfg.rows[ctx];

  const maxMs = Math.max(row.legacy, row.tf);
  const memRatio = row.tfMib / row.operaMib;
  const operaMemPct = Math.max(1.5, (row.operaMib / row.tfMib) * 100);

  const latencyItems = [
    {
      label: "Flash-Decoder (Triton + Cached Fold + CUDA Graph)",
      ms: row.cg,
      bar: "bg-emerald-700 dark:bg-emerald-400",
      text: "text-emerald-700 dark:text-emerald-400",
    },
    {
      label: "Fast + Cached Fold (Eager Python)",
      ms: row.fast,
      bar: "bg-blue-700 dark:bg-blue-400",
      text: "text-blue-700 dark:text-blue-400",
    },
    {
      label: "Width-Matched Transformer KV Cache (SDPA)",
      ms: row.tf,
      bar: "bg-red-700 dark:bg-red-400",
      text: "text-red-700 dark:text-red-400",
    },
    {
      label: "Legacy OperaDecoder (Unfused Python)",
      ms: row.legacy,
      bar: "bg-amber-700 dark:bg-amber-400",
      text: "text-amber-700 dark:text-amber-400",
    },
  ];

  return (
    <section id="decoder" className="mx-auto max-w-6xl px-5 pt-16 sm:px-8">
      <div className="max-w-3xl">
        <div className="font-mono text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Section 4.2 · Hardware &amp; Systems Profile
        </div>
        <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">
          Flash-Decoder &amp; Exact Incremental State
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-stone-700 dark:text-stone-300">
          A Transformer&apos;s KV cache grows linearly with context length. OPERA carries constant-size Gated DeltaNet
          matrices plus a logarithmic Fenwick frontier. Combining fused single-step Triton kernels, cached left-nested
          prefix folds, and per-carry-depth CUDA Graph replay holds single-stream A100 decoding at{" "}
          <strong className="font-semibold text-stone-900 dark:text-stone-50">0.80 to 0.81 ms/byte</strong> up to
          65,536 bytes.
        </p>
      </div>

      <figure className="mt-8 overflow-hidden rounded-lg border border-stone-300/80 bg-white shadow-[0_2px_10px_rgba(20,20,19,0.03)] dark:border-stone-800 dark:bg-charcoal-900 dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-paper-50/70 px-5 py-4 dark:border-stone-800 dark:bg-charcoal-950/50">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Figure 4.3 · NVIDIA A100-SXM4-40GB (fp32, batch=1, window=64)
            </div>
            <div className="mt-0.5 text-sm font-semibold text-stone-900 dark:text-stone-100">{cfg.title}</div>
            <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">{cfg.note}</div>
          </div>

          <div className="flex flex-wrap border-b border-stone-200 dark:border-stone-800">
            {(["d1024_L3", "d1024_L11"] as const).map((k) => {
              const active = modelKey === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setModelKey(k)}
                  className={`border-b-2 px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-blue-700 font-semibold text-stone-950 dark:border-blue-400 dark:text-white"
                      : "border-transparent text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
                  }`}
                >
                  {OPERA_DATA.flashDecoder.models[k].shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Context Length Scrubber */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-paper-50 px-5 py-3.5 dark:border-stone-800 dark:bg-charcoal-950/60">
          <div className="flex flex-1 flex-wrap items-center gap-4">
            <span className="font-mono text-xs text-stone-700 dark:text-stone-300">
              Context T = <strong className="text-blue-700 dark:text-blue-400">{ctx.toLocaleString()} bytes</strong>
            </span>
            <input
              type="range"
              min={0}
              max={4}
              step={1}
              value={ctxIdx}
              onChange={(e) => setCtxIdx(Number(e.target.value))}
              aria-label="Context length selector"
              className="opera-slider min-w-[160px] flex-1 max-w-sm"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {contexts.map((c, idx) => (
              <button
                key={c}
                type="button"
                onClick={() => setCtxIdx(idx)}
                className={`rounded border px-2.5 py-1 font-mono text-xs transition ${
                  ctxIdx === idx
                    ? "border-stone-900 bg-stone-900 font-semibold text-white dark:border-stone-100 dark:bg-stone-100 dark:text-charcoal-950"
                    : "border-stone-300 bg-white text-stone-600 hover:border-stone-500 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-300"
                }`}
              >
                {c >= 1024 ? `${c / 1024}K` : c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid divide-y divide-stone-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0 dark:divide-stone-800">
          {/* Latency */}
          <div className="min-w-0 p-5 lg:col-span-7">
            <h3 className="text-xl font-semibold">Single-Stream Latency (ms / byte, lower is better)</h3>

            <div className="mt-5 space-y-4">
              {latencyItems.map((it) => {
                const pct = Math.max(2, (it.ms / maxMs) * 100);
                return (
                  <div key={it.label}>
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-stone-700 dark:text-stone-300">{it.label}</span>
                      <span className={`font-mono font-semibold tabular-nums ${it.text}`}>{it.ms.toFixed(2)} ms</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-sm bg-stone-200 dark:bg-stone-800">
                      <div className={`h-full transition-all duration-200 ${it.bar}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 grid grid-cols-2 divide-x divide-stone-200 border border-stone-200 dark:divide-stone-800 dark:border-stone-800">
              <div className="p-3.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">CUDA Graph vs TF KV</div>
                <div className="mt-1 font-mono text-base font-semibold text-emerald-700 dark:text-emerald-400">
                  {row.vsTf.toFixed(2)}× faster
                </div>
                <div className="text-[11px] text-stone-500">At T = {ctx.toLocaleString()} bytes</div>
              </div>
              <div className="p-3.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">CUDA Graph vs Legacy</div>
                <div className="mt-1 font-mono text-base font-semibold text-blue-700 dark:text-blue-400">
                  {row.vsLeg.toFixed(1)}× faster
                </div>
                <div className="text-[11px] text-stone-500">Removes Python dispatch floor</div>
              </div>
            </div>
          </div>

          {/* State Memory */}
          <div className="p-5 lg:col-span-5">
            <h3 className="text-xl font-semibold">Carried State Footprint (MiB fp32)</h3>

            <div className="mt-5 space-y-4">
              <div>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium text-stone-900 dark:text-stone-100">OPERA Flash-Decoder (with fold cache)</span>
                  <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {row.operaMib.toFixed(3)} MiB
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-sm bg-stone-200 dark:bg-stone-800">
                  <div className="h-full bg-emerald-700 transition-all duration-200 dark:bg-emerald-400" style={{ width: `${operaMemPct}%` }} />
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="font-medium text-stone-900 dark:text-stone-100">Transformer KV Cache</span>
                  <span className="font-mono font-semibold tabular-nums text-red-700 dark:text-red-400">
                    {row.tfMib.toFixed(1)} MiB
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-sm bg-stone-200 dark:bg-stone-800">
                  <div className="h-full w-full bg-red-700 dark:bg-red-400" />
                </div>
              </div>
            </div>

            <div className="mt-3 border-l-2 border-emerald-700 pl-3 font-mono text-xs font-semibold text-emerald-700 dark:border-emerald-400 dark:text-emerald-400">
              {memRatio.toFixed(1)}× smaller fp32 state at T = {ctx.toLocaleString()} bytes
            </div>

            <div className="mt-5 border-t border-stone-200 pt-4 dark:border-stone-800">
              <div className="text-xs font-semibold text-stone-900 dark:text-stone-100">{cfg.breakdownTitle}</div>
              <div className="my-2.5 flex h-3 overflow-hidden rounded-sm border border-stone-300 dark:border-stone-700">
                {cfg.breakdown.map((b) => (
                  <div
                    key={b.name}
                    style={{ width: `${b.share}%`, backgroundColor: b.color }}
                    title={`${b.name}: ${b.mib.toFixed(3)} MiB (${b.share}%)`}
                  />
                ))}
              </div>
              <div className="space-y-1.5 text-[11.5px]">
                {cfg.breakdown.map((b) => (
                  <div key={b.name} className="flex items-center justify-between gap-2 text-stone-600 dark:text-stone-400">
                    <span className="flex items-center gap-2 truncate">
                      <span className="h-2 w-2 shrink-0 rounded-[1px]" style={{ backgroundColor: b.color }} />
                      <span className="truncate">{b.name}</span>
                    </span>
                    <span className="shrink-0 font-mono tabular-nums text-stone-800 dark:text-stone-200">
                      {b.mib.toFixed(3)} MiB ({b.share}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Collapsible Exact Table 7 + Fairness & Training Step Trade-Off */}
        <div className="space-y-4 border-t border-stone-200 bg-paper-50 px-5 py-4 dark:border-stone-800 dark:bg-charcoal-950/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowTable7((v) => !v)}
              className="inline-flex flex-1 items-center justify-between rounded border border-stone-300 bg-white px-4 py-2 text-left text-xs font-medium text-stone-800 transition hover:border-stone-500 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-200"
            >
              <span>Table 7: Exact 7-Tensor Minimal State Breakdown (56.4M 1024×3, T=65,536, Appendix B)</span>
              <ChevronDown className={`h-4 w-4 text-stone-500 transition-transform ${showTable7 ? "rotate-180" : ""}`} />
            </button>
            <div className="flex gap-1.5">
              <a
                href={`${GH_FIGURES}/flash_decoder_a100_summary.json`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 rounded border border-stone-300 bg-white px-2.5 py-2 font-mono text-[11px] text-blue-700 hover:border-stone-500 dark:border-stone-700 dark:bg-charcoal-900 dark:text-blue-400"
              >
                A100 JSON
                <ArrowUpRight className="h-3 w-3" />
              </a>
              <a
                href={`${GH_FIGURES}/bench_decode_v11_d1024_L3.json`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 rounded border border-stone-300 bg-white px-2.5 py-2 font-mono text-[11px] text-blue-700 hover:border-stone-500 dark:border-stone-700 dark:bg-charcoal-900 dark:text-blue-400"
              >
                M4 JSON
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>

          {showTable7 && (
            <div>
              <ScrollHint breakpoint="sm" label="Swipe table horizontally" />
              <div className="opera-scroll-x overflow-x-auto rounded border border-stone-300 bg-white dark:border-stone-800 dark:bg-charcoal-900">
              <table className="w-full text-left text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-stone-200 bg-paper-50 font-mono text-[10.5px] uppercase text-stone-500 dark:border-stone-800 dark:bg-charcoal-950">
                    <th className="px-3 py-2">Carried Tensor</th>
                    <th className="px-3 py-2">Formula</th>
                    <th className="px-3 py-2">Elements</th>
                    <th className="px-3 py-2">fp32 MiB</th>
                    <th className="px-3 py-2">bf16-eq MiB</th>
                    <th className="px-3 py-2">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                  {OPERA_DATA.flashDecoder.exactStateTable65k.map((t) => (
                    <tr key={t.tensor}>
                      <td className="px-3 py-2 font-medium text-stone-800 dark:text-stone-200">{t.tensor}</td>
                      <td className="px-3 py-2 font-mono text-[11px] text-stone-500">{t.formula}</td>
                      <td className="px-3 py-2 font-mono">{t.elems.toLocaleString()}</td>
                      <td className="px-3 py-2 font-mono">{t.fp32}</td>
                      <td className="px-3 py-2 font-mono">{t.bf16}</td>
                      <td className="px-3 py-2 font-mono">{t.share}</td>
                    </tr>
                  ))}
                  <tr className="bg-blue-700/[0.06] font-semibold dark:bg-blue-400/10">
                    <td className="px-3 py-2">Total Minimal State (no fold cache)</td>
                    <td className="px-3 py-2 font-mono text-[11px]">sum</td>
                    <td className="px-3 py-2 font-mono">531,776</td>
                    <td className="px-3 py-2 font-mono">2.029</td>
                    <td className="px-3 py-2 font-mono">1.014</td>
                    <td className="px-3 py-2 font-mono">100.0%</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-stone-600 dark:text-stone-400">+ Optional fenwick_fold_cache</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-stone-500">L·15·d</td>
                    <td className="px-3 py-2 font-mono">+46,080</td>
                    <td className="px-3 py-2 font-mono">+0.176</td>
                    <td className="px-3 py-2 font-mono">+0.088</td>
                    <td className="px-3 py-2 font-mono">→ 2.204</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-stone-500">Width-matched TF KV (1024×3, 38.3M)</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-stone-500">2·L·T·d</td>
                    <td className="px-3 py-2 font-mono">402,653,184</td>
                    <td className="px-3 py-2 font-mono">1,536.0</td>
                    <td className="px-3 py-2 font-mono">768.0</td>
                    <td className="px-3 py-2 font-mono">757× min</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 text-stone-500">Iso-param TF KV (1280×3, 59.7M)</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-stone-500">2·L·T·1280</td>
                    <td className="px-3 py-2 font-mono">503,316,480</td>
                    <td className="px-3 py-2 font-mono">1,920.0</td>
                    <td className="px-3 py-2 font-mono">960.0</td>
                    <td className="px-3 py-2 font-mono">946× min</td>
                  </tr>
                </tbody>
              </table>
              </div>
            </div>
          )}

          {/* Balanced Systems Fairness Trade-off */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded border border-stone-200 bg-white p-3.5 text-xs leading-relaxed text-stone-600 dark:border-stone-800 dark:bg-charcoal-900 dark:text-stone-300">
              <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Training Step-Time Trade-Off vs. FlashAttention-2
              </div>
              <p className="mt-1">
                Per-step training on NVIDIA L4 (<code className="font-mono">v2</code> kernels, B=8, T=1024) runs{" "}
                <strong>1.89× slower</strong> than cuDNN FlashAttention-2 (382 ms vs. 202 ms). Paired with ~3.03× lower{" "}
                <code className="font-mono">C_proxy</code>, that yields ~1.6× estimated faster convergence on{" "}
                <code className="font-mono">v2</code> (~2.0×–2.2× with Flash-OPERA v3.1: 1.66× faster delta scan, 2.31×
                faster node kernel, 1.89× faster checkpointed 203M step time on A100-40GB).
              </p>
            </div>

            <div className="rounded border border-stone-200 bg-white p-3.5 text-xs leading-relaxed text-stone-600 dark:border-stone-800 dark:bg-charcoal-900 dark:text-stone-300">
              <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                State-Capacity &amp; Benchmark Scope
              </div>
              <p className="mt-1">
                A fixed 32×32 matrix state compresses history rather than indexing verbatim KV pairs, so exact-needle
                retrieval over very long sequences is inherently bounded by finite matrix rank. Benchmarks above run in{" "}
                <strong>fp32, batch=1</strong>; bf16 execution and ragged batched carry kernels for concurrent{" "}
                <code className="font-mono">batch &gt; 1</code> serving remain open engineering work.
              </p>
            </div>
          </div>
        </div>
      </figure>
    </section>
  );
}
