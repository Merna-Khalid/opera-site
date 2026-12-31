"use client";

import React, { useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { OPERA_DATA, ScalingRung } from "@/data/operaData";
import { ScrollHint } from "./ScrollHint";

const FAMILY_STYLES: Record<string, { label: string; color: string }> = {
  opera_v11: { label: "OPERA-Byte (L=3)", color: "#1D4ED8" },
  opera_v11_depth: { label: "OPERA-Byte (384×6)", color: "#15803D" },
  gdnotree: { label: "OPERA w/o Tree", color: "#B45309" },
  tf_byte: { label: "Transformer-Byte (RoPE)", color: "#B91C1C" },
  tf_tok: { label: "Transformer-BPE (16k)", color: "#6D28D9" },
  opera_v10tok: { label: "OPERA-BPE (512×3)", color: "#0F766E" },
};

const GH_FIGURES = "https://github.com/Merna-Khalid/OPERA-LM/blob/main/docs/figures";

export function EvidenceSection() {
  const [xAxis, setXAxis] = useState<"cProxy" | "params">("cProxy");
  const [visible, setVisible] = useState<Record<string, boolean>>({
    opera_v11: true,
    opera_v11_depth: true,
    gdnotree: true,
    tf_byte: true,
    tf_tok: true,
    opera_v10tok: true,
  });
  const [hoveredRung, setHoveredRung] = useState<{ rung: ScalingRung; x: number; y: number } | null>(null);
  const [showDownstream, setShowDownstream] = useState(false);

  const [exView, setExView] = useState<"curves" | "bootstrap" | "shift">("curves");
  const [showTable4, setShowTable4] = useState(false);
  const [hoveredEx, setHoveredEx] = useState<{
    title: string;
    band: string;
    bpb: string;
    extra: string;
    x: number;
    y: number;
  } | null>(null);

  const W = 940;
  const H = 390;
  const m = { t: 24, r: 28, b: 54, l: 70 };
  const pw = W - m.l - m.r;
  const ph = H - m.t - m.b;
  const isCompute = xAxis === "cProxy";
  const xMinLog = isCompute ? Math.log10(3e15) : Math.log10(4.5e6);
  const xMaxLog = isCompute ? Math.log10(8e17) : Math.log10(8.5e7);
  const yMin = 1.05;
  const yMax = 1.63;

  const xScale = (val: number) => m.l + ((Math.log10(val) - xMinLog) / (xMaxLog - xMinLog)) * pw;
  const yScale = (val: number) => m.t + ((yMax - val) / (yMax - yMin)) * ph;

  const xTicks = isCompute
    ? [
        { v: 5e15, l: "5e15" },
        { v: 1e16, l: "1e16" },
        { v: 3e16, l: "3e16" },
        { v: 1e17, l: "1e17" },
        { v: 3e17, l: "3e17" },
        { v: 6e17, l: "6e17" },
      ]
    : [
        { v: 5e6, l: "5M" },
        { v: 1e7, l: "10M" },
        { v: 2e7, l: "20M" },
        { v: 4e7, l: "40M" },
        { v: 7e7, l: "70M" },
      ];

  const exM = { t: 24, r: 195, b: 50, l: 64 };
  const exPw = W - exM.l - exM.r;
  const exPh = H - exM.t - exM.b;
  const exX = (i: number) => exM.l + (i / 4) * exPw;
  const exY = (v: number) => exM.t + ((3.55 - v) / (3.55 - 1.0)) * exPh;

  const bH = 340;
  const bM = { t: 34, r: 30, b: 50, l: 74 };
  const bPw = W - bM.l - bM.r;
  const bPh = bH - bM.t - bM.b;
  const bX = (i: number) => bM.l + ((i + 0.5) / 5) * bPw;
  const bY = (v: number) => bM.t + ((0.002 - v) / (0.002 - -0.015)) * bPh;

  return (
    <section id="evidence" className="mx-auto max-w-6xl px-5 pt-10 sm:px-8">
      <div className="max-w-3xl">
        <div className="font-mono text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Section 4.1 · Empirical Evidence (Exact Archived JSONs)
        </div>
        <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">
          FineWeb-Edu Scaling Laws &amp; 16K Extrapolation
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-stone-700 dark:text-stone-300">
          Every value below is loaded verbatim from the archived JSON benchmark artifacts. Hover any point to inspect
          exact rungs, toggle families, switch x-axis units, or inspect paired bootstrap 95% confidence intervals.
        </p>
      </div>

      {/* ==================== FIGURE 4.1: SCALING ==================== */}
      <figure className="mt-8 overflow-hidden rounded-lg border border-stone-300/80 bg-white shadow-[0_2px_10px_rgba(20,20,19,0.03)] dark:border-stone-800 dark:bg-charcoal-900 dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-paper-50/70 px-5 py-4 dark:border-stone-800 dark:bg-charcoal-950/50">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Figure 4.1 · 19 FineWeb-Edu Runs (5.5M–59.7M byte; up to 71.4M BPE · r = 20 units/param)
            </div>
            <div className="mt-0.5 text-sm font-semibold text-stone-900 dark:text-stone-100">
              Five-family scaling comparison on held-out bits per byte
            </div>
            <p className="mt-1 max-w-2xl text-xs text-stone-500 dark:text-stone-400">
              <strong>Data-unit caveat:</strong> BPE models train on 20 BPE tokens/param (81.9 raw bytes/param,{" "}
              <strong>4.094× more raw text and byte context</strong> per 1,024-unit window than byte models). Curves
              are descriptive 3-parameter fits (n=4 byte rungs, 1 df). Outer-ringed dots indicate 3-seed means.
            </p>
          </div>

          <div className="flex flex-wrap border-b border-stone-200 dark:border-stone-800">
            {(
              [
                { id: "cProxy", label: "X: Compute C_proxy" },
                { id: "params", label: "X: Parameters N" },
              ] as const
            ).map((tab) => {
              const active = xAxis === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setXAxis(tab.id)}
                  className={`border-b-2 px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-blue-700 font-semibold text-stone-950 dark:border-blue-400 dark:text-white"
                      : "border-transparent text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {Object.entries(FAMILY_STYLES).map(([key, st]) => {
                const on = visible[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setVisible((v) => ({ ...v, [key]: !v[key] }))}
                    className={`inline-flex items-center gap-2 rounded border px-2.5 py-1 text-xs font-medium transition ${
                      on
                        ? "border-stone-300 bg-paper-50 text-stone-900 dark:border-stone-700 dark:bg-charcoal-850 dark:text-stone-100"
                        : "border-stone-200 bg-transparent text-stone-400 opacity-50 dark:border-stone-800 dark:text-stone-600"
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: st.color }} />
                    {st.label}
                  </button>
                );
              })}
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-stone-500 dark:text-stone-400">
              <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-stone-500">
                <span className="h-1.5 w-1.5 rounded-full bg-stone-500" />
              </span>
              3-seed mean
            </span>
          </div>

          <ScrollHint breakpoint="md" label="Swipe chart horizontally" />
          <div className="opera-scroll-x relative overflow-x-auto rounded border border-stone-200 bg-paper-50 p-3 dark:border-stone-800 dark:bg-charcoal-950">
            <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[680px] w-full" role="img" aria-label="Scaling comparison">
              {[1.1, 1.2, 1.3, 1.4, 1.5, 1.6].map((yv) => {
                const y = yScale(yv);
                return (
                  <g key={yv}>
                    <line x1={m.l} y1={y} x2={W - m.r} y2={y} className="stroke-stone-200 dark:stroke-stone-800" strokeDasharray="3 3" />
                    <text x={m.l - 10} y={y + 4} textAnchor="end" className="fill-stone-500 font-mono text-[11px] dark:fill-stone-400">
                      {yv.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              {xTicks.map((tk) => {
                const x = xScale(tk.v);
                return (
                  <g key={tk.l}>
                    <line x1={x} y1={m.t} x2={x} y2={H - m.b} className="stroke-stone-200 dark:stroke-stone-800" strokeDasharray="3 3" />
                    <text x={x} y={H - m.b + 20} textAnchor="middle" className="fill-stone-500 font-mono text-[11px] dark:fill-stone-400">
                      {tk.l}
                    </text>
                  </g>
                );
              })}

              <text x={m.l + pw / 2} y={H - 10} textAnchor="middle" className="fill-stone-700 text-[12px] font-medium dark:fill-stone-300">
                {isCompute ? "Dense Compute Proxy C_proxy = 6 N D_units (log scale; omits sequence-state ops)" : "Total Model Parameters N (log scale)"}
              </text>
              <text
                x={18}
                y={m.t + ph / 2}
                textAnchor="middle"
                transform={`rotate(-90 18 ${m.t + ph / 2})`}
                className="fill-stone-700 text-[12px] font-medium dark:fill-stone-300"
              >
                FineWeb-Edu Held-Out BPB (lower is better)
              </text>

              {(["opera_v11", "gdnotree", "tf_byte", "tf_tok"] as const).map((grp) => {
                if (!visible[grp]) return null;
                const st = FAMILY_STYLES[grp];
                let d = "";
                if (isCompute && OPERA_DATA.powerLawFits[grp]) {
                  const fit = OPERA_DATA.powerLawFits[grp];
                  const steps = 40;
                  for (let i = 0; i <= steps; i++) {
                    const c = Math.pow(10, Math.log10(fit.minC) + (i / steps) * (Math.log10(fit.maxC) - Math.log10(fit.minC)));
                    const yv = fit.E + fit.A * Math.pow(c, -fit.alpha);
                    d += `${i === 0 ? "M" : "L"} ${xScale(c).toFixed(1)} ${yScale(yv).toFixed(1)} `;
                  }
                } else {
                  const pts = OPERA_DATA.scalingRungs
                    .filter((r) => r.group === grp)
                    .sort((a, b) => a[xAxis] - b[xAxis]);
                  d = pts
                    .map((p, i) => `${i === 0 ? "M" : "L"} ${xScale(p[xAxis]).toFixed(1)} ${yScale(p.bpb).toFixed(1)}`)
                    .join(" ");
                }
                return (
                  <path
                    key={grp}
                    d={d}
                    fill="none"
                    stroke={st.color}
                    strokeWidth={2.2}
                    strokeDasharray={grp === "tf_tok" ? "6 4" : grp === "gdnotree" ? "4 3" : undefined}
                    opacity={0.85}
                  />
                );
              })}

              {isCompute && visible.opera_v11 && visible.tf_byte && (
                <g>
                  <line
                    x1={xScale(1.4127e17)}
                    y1={yScale(1.2619)}
                    x2={xScale(4.2767e17) - 8}
                    y2={yScale(1.2619)}
                    stroke="#1D4ED8"
                    strokeWidth={1.6}
                    strokeDasharray="4 3"
                  />
                  <line
                    x1={(xScale(1.4127e17) + xScale(4.2767e17)) / 2}
                    y1={yScale(1.2619)}
                    x2={(xScale(1.4127e17) + xScale(4.2767e17)) / 2}
                    y2={yScale(1.2619) - 42}
                    stroke="#1D4ED8"
                    strokeWidth={1}
                    strokeDasharray="2 2"
                    opacity={0.65}
                  />
                  <text
                    x={(xScale(1.4127e17) + xScale(4.2767e17)) / 2}
                    y={yScale(1.2619) - 48}
                    textAnchor="middle"
                    className="fill-blue-700 font-mono text-[10.5px] font-semibold dark:fill-blue-400"
                  >
                    ~3.03× less C_proxy
                  </text>
                </g>
              )}

              {hoveredRung && (
                <g className="pointer-events-none">
                  <line x1={hoveredRung.x} y1={m.t} x2={hoveredRung.x} y2={H - m.b} className="stroke-stone-400/60 dark:stroke-stone-500/60" strokeDasharray="2 3" />
                  <line x1={m.l} y1={hoveredRung.y} x2={W - m.r} y2={hoveredRung.y} className="stroke-stone-400/60 dark:stroke-stone-500/60" strokeDasharray="2 3" />
                </g>
              )}

              {OPERA_DATA.scalingRungs.map((r) => {
                const visKey = r.group === "gdnotree_depth" ? "gdnotree" : r.group;
                if (!visible[visKey]) return null;
                const st = FAMILY_STYLES[visKey];
                const cx = xScale(r[xAxis]);
                const cy = yScale(r.bpb);
                const isHovered = hoveredRung?.rung === r;

                return (
                  <g key={`${r.group}-${r.arm}`}>
                    {r.seeds === 3 && (
                      <circle cx={cx} cy={cy} r={10} fill="none" stroke={st.color} strokeWidth={1.3} opacity={0.75} />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHovered ? 8 : r.group === "opera_v10tok" || r.group === "opera_v11_depth" ? 6 : 5}
                      fill={r.group === "tf_tok" ? "transparent" : st.color}
                      stroke={st.color}
                      strokeWidth={2.2}
                      className="cursor-pointer transition-all"
                      onMouseEnter={() => setHoveredRung({ rung: r, x: cx, y: cy })}
                      onMouseLeave={() => setHoveredRung(null)}
                    />
                  </g>
                );
              })}
            </svg>

            {hoveredRung && (
              <div
                style={{
                  left: `${Math.min(72, Math.max(4, (hoveredRung.x / W) * 100))}%`,
                  top: `${Math.max(6, (hoveredRung.y / H) * 100 - 28)}%`,
                }}
                className="pointer-events-none absolute z-30 w-60 rounded border border-stone-700 bg-charcoal-950 p-3 text-xs text-stone-100 shadow-lg"
              >
                <div className="font-semibold text-white">
                  {hoveredRung.rung.label} · {hoveredRung.rung.arm}
                </div>
                <div className="mt-1.5 space-y-0.5 font-mono text-[11px] text-stone-300 tabular-nums">
                  <div>
                    FineWeb BPB: <strong className="text-blue-300">{hoveredRung.rung.bpb.toFixed(4)}</strong>
                    {hoveredRung.rung.sd3Seed ? ` ± ${hoveredRung.rung.sd3Seed.toFixed(4)}` : " (1 seed)"}
                  </div>
                  {hoveredRung.rung.swBpb && (
                    <div>
                      SimpleWiki: <strong className="text-emerald-300">{hoveredRung.rung.swBpb.toFixed(4)}</strong>
                    </div>
                  )}
                  <div>Params N: {(hoveredRung.rung.params / 1e6).toFixed(2)}M</div>
                  <div>Raw text: {hoveredRung.rung.rawGb.toFixed(2)} GB</div>
                  <div>C_proxy: {hoveredRung.rung.cProxy.toExponential(2)}</div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 divide-y divide-stone-200 border border-stone-200 lg:grid-cols-4 lg:divide-x lg:divide-y-0 dark:divide-stone-800 dark:border-stone-800">
            <div className="p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">Compute Savings</div>
              <div className="mt-1 font-mono text-sm font-semibold text-blue-700 dark:text-blue-400">~3.03× less C_proxy</div>
              <div className="mt-0.5 text-[11px] text-stone-500">LOO range 3.02×–3.14× vs 59.7M TF-Byte</div>
            </div>
            <div className="p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">3-Seed Welch CI</div>
              <div className="mt-1 font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400">−0.0838 BPB</div>
              <div className="mt-0.5 text-[11px] text-stone-500">95% CI [−0.0867, −0.0809], p = 1.2e-5</div>
            </div>
            <div className="p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">No-Tree Control</div>
              <div className="mt-1 font-mono text-sm font-semibold text-amber-700 dark:text-amber-400">88.6% at 32M</div>
              <div className="mt-0.5 text-[11px] text-stone-500">1.2766 no-tree vs 1.2703 full (TF: 1.3257)</div>
            </div>
            <div className="p-3.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">OPERA-BPE Control</div>
              <div className="mt-1 font-mono text-sm font-semibold text-stone-900 dark:text-stone-100">1.1839 BPB</div>
              <div className="mt-0.5 text-[11px] text-stone-500">Below 5-pt TF-BPE fit (1.1925)</div>
            </div>
          </div>

          {/* Always-Visible Table 2: Retrained Iso-Parameter No-Tree Control (Transparency Upgrade) */}
          <div className="mt-6">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-300">
                Table 2 · Retrained Iso-Parameter No-Tree Control (including tie &amp; narrow-depth reversal)
              </div>
              <a
                href={`${GH_FIGURES}/v11_scaling_fits.json`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-mono text-[11px] text-blue-700 underline-offset-2 hover:underline dark:text-blue-400"
              >
                v11_scaling_fits.json
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
            <ScrollHint breakpoint="sm" label="Swipe table horizontally" />
            <div className="opera-scroll-x overflow-x-auto rounded border border-stone-300/80 bg-white dark:border-stone-800 dark:bg-charcoal-950">
              <table className="w-full text-left text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-stone-200 bg-paper-50 font-mono text-[11px] uppercase text-stone-500 dark:border-stone-800 dark:bg-charcoal-900">
                    <th className="px-4 py-2.5">Tier (r = 20)</th>
                    <th className="px-4 py-2.5">OPERA-Byte (FW / SW)</th>
                    <th className="px-4 py-2.5">No-Tree (FW / SW)</th>
                    <th className="px-4 py-2.5">Δ FW (Tree − NoTree)</th>
                    <th className="px-4 py-2.5">Δ SW (OOD)</th>
                    <th className="px-4 py-2.5">Interpretation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                  {OPERA_DATA.noTreeTable.map((row) => (
                    <tr key={row.tier}>
                      <td className="px-4 py-2.5 font-mono">{row.tier}</td>
                      <td className="px-4 py-2.5 font-mono">
                        {row.operaFw.toFixed(4)} / {row.operaSw.toFixed(4)}
                      </td>
                      <td className="px-4 py-2.5 font-mono">
                        {row.noTreeFw.toFixed(4)} / {row.noTreeSw.toFixed(4)}
                      </td>
                      <td
                        className={`px-4 py-2.5 font-mono font-semibold ${
                          row.dFw < 0
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-amber-700 dark:text-amber-400"
                        }`}
                      >
                        {row.dFw >= 0 ? `+${row.dFw.toFixed(4)}` : row.dFw.toFixed(4)}
                      </td>
                      <td
                        className={`px-4 py-2.5 font-mono ${
                          row.dSw < 0 ? "text-emerald-700 dark:text-emerald-400" : "text-stone-600 dark:text-stone-400"
                        }`}
                      >
                        {row.dSw >= 0 ? `+${row.dSw.toFixed(4)}` : row.dSw.toFixed(4)}
                      </td>
                      <td className="px-4 py-2.5 text-stone-600 dark:text-stone-400">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-1.5 text-[11px] text-stone-500 dark:text-stone-400">
              *384×6 OPERA-Byte is a 3-seed mean (SD = 0.0005); all other Table 2 entries are single-seed (seed=42).
              Notice the honest parity at 320×3 and slight reversal (+0.0031) at narrow depth 384×6.
            </p>
          </div>

          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowDownstream((v) => !v)}
              className="flex w-full items-center justify-between rounded border border-stone-300 bg-paper-50 px-4 py-2.5 text-left text-xs font-medium text-stone-800 transition hover:border-stone-500 dark:border-stone-700 dark:bg-charcoal-950 dark:text-stone-200"
            >
              <span>Table 5: Zero-Shot Downstream Multiple-Choice Accuracy (n = 1,000 items/task)</span>
              <ChevronDown className={`h-4 w-4 text-stone-500 transition-transform ${showDownstream ? "rotate-180" : ""}`} />
            </button>

            {showDownstream && (
              <div className="mt-2">
                <ScrollHint breakpoint="sm" label="Swipe table horizontally" />
                <div className="opera-scroll-x overflow-x-auto rounded border border-stone-300 bg-white dark:border-stone-800 dark:bg-charcoal-900">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-stone-200 bg-paper-50 font-mono text-[11px] uppercase text-stone-500 dark:border-stone-800 dark:bg-charcoal-950">
                      <th className="px-4 py-2.5">Model (r = 20)</th>
                      <th className="px-4 py-2.5">Mode</th>
                      <th className="px-4 py-2.5">Params</th>
                      <th className="px-4 py-2.5">HellaSwag (bpb/raw)</th>
                      <th className="px-4 py-2.5">ARC-Easy</th>
                      <th className="px-4 py-2.5">ARC-Chal</th>
                      <th className="px-4 py-2.5">WinoGrande</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                    {OPERA_DATA.downstreamTable.map((row, idx) => (
                      <tr key={row.model} className={idx === 0 ? "bg-blue-700/[0.06] font-semibold dark:bg-blue-400/10" : ""}>
                        <td className="px-4 py-2">{row.model}</td>
                        <td className="px-4 py-2">{row.mode}</td>
                        <td className="px-4 py-2 font-mono">{row.params}</td>
                        <td className="px-4 py-2 font-mono">{row.hs}</td>
                        <td className="px-4 py-2 font-mono">{row.arce}</td>
                        <td className="px-4 py-2 font-mono">{row.arcc}</td>
                        <td className="px-4 py-2 font-mono">{row.wg}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </figure>

      {/* ==================== FIGURE 4.2: 16K EXTRAPOLATION ==================== */}
      <figure className="mt-10 overflow-hidden rounded-lg border border-stone-300/80 bg-white shadow-[0_2px_10px_rgba(20,20,19,0.03)] dark:border-stone-800 dark:bg-charcoal-900 dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-paper-50/70 px-5 py-4 dark:border-stone-800 dark:bg-charcoal-950/50">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Figure 4.2 · 128 Held-Out Documents × 16,384 Bytes
            </div>
            <div className="mt-0.5 text-sm font-semibold text-stone-900 dark:text-stone-100">
              Zero-shot 16× extrapolation, paired bootstrap 95% CIs &amp; byte-shift probe
            </div>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              Baseline scope: compares against standard RoPE + QK-Norm only (ALiBi, NoPE, YaRN, and 56.4M no-tree are
              listed as open controls in Section 6).
            </p>
          </div>

          <div className="flex flex-wrap border-b border-stone-200 dark:border-stone-800">
            {(
              [
                { id: "curves", label: "7 Checkpoints (1K–16K)" },
                { id: "bootstrap", label: "Paired Δ (Tree − NoTree)" },
                { id: "shift", label: "0..15 Byte-Shift Probe" },
              ] as const
            ).map((tab) => {
              const active = exView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setExView(tab.id);
                    setHoveredEx(null);
                  }}
                  className={`border-b-2 px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-blue-700 font-semibold text-stone-950 dark:border-blue-400 dark:text-white"
                      : "border-transparent text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-5">
          {exView === "curves" && (
            <div>
              <ScrollHint breakpoint="md" label="Swipe chart horizontally" />
              <div className="opera-scroll-x relative overflow-x-auto rounded border border-stone-200 bg-paper-50 p-3 dark:border-stone-800 dark:bg-charcoal-950">
              <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[680px] w-full" role="img" aria-label="16K extrapolation">
                <rect x={exM.l} y={exM.t} width={exPw * 0.12} height={exPh} className="fill-blue-700/10 dark:fill-blue-400/10" />
                <text x={exM.l + 2} y={exM.t - 8} className="fill-blue-700 font-mono text-[10px] font-semibold dark:fill-blue-400">
                  T_train = 1K
                </text>

                {[1.0, 1.5, 2.0, 2.5, 3.0, 3.5].map((yv) => {
                  const y = exY(yv);
                  return (
                    <g key={yv}>
                      <line x1={exM.l} y1={y} x2={W - exM.r} y2={y} className="stroke-stone-200 dark:stroke-stone-800" strokeDasharray="3 3" />
                      <text x={exM.l - 10} y={y + 4} textAnchor="end" className="fill-stone-500 font-mono text-[11px] dark:fill-stone-400">
                        {yv.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                {OPERA_DATA.extrapLabels.map((lbl, i) => {
                  const x = exX(i);
                  return (
                    <g key={lbl}>
                      <line x1={x} y1={exM.t} x2={x} y2={H - exM.b} className="stroke-stone-200 dark:stroke-stone-800" strokeDasharray="3 3" />
                      <text x={x} y={H - exM.b + 20} textAnchor="middle" className="fill-stone-500 font-mono text-[11px] dark:fill-stone-400">
                        {lbl}
                      </text>
                    </g>
                  );
                })}

                <text x={exM.l + exPw / 2} y={H - 8} textAnchor="middle" className="fill-stone-700 text-[12px] font-medium dark:fill-stone-300">
                  Evaluation Context Band (Trained Strictly on 1,024-Byte Windows)
                </text>

                {OPERA_DATA.extrapArms.map((arm, aIdx) => {
                  const d = arm.values.map((v, i) => `${i === 0 ? "M" : "L"} ${exX(i).toFixed(1)} ${exY(v).toFixed(1)}`).join(" ");
                  const ly = exM.t + 18 + aIdx * 28;
                  return (
                    <g key={arm.id}>
                      <path d={d} fill="none" stroke={arm.color} strokeWidth={arm.id.includes("1024") ? 3 : 2.1} strokeDasharray={arm.dashed ? "5 4" : undefined} />
                      <line x1={W - exM.r + 16} y1={ly} x2={W - exM.r + 36} y2={ly} stroke={arm.color} strokeWidth={2.6} strokeDasharray={arm.dashed ? "5 3" : undefined} />
                      <text x={W - exM.r + 42} y={ly + 4} className="fill-stone-700 text-[11.5px] font-medium dark:fill-stone-200">
                        {arm.short}
                      </text>

                      {arm.values.map((v, i) => (
                        <circle
                          key={`${arm.id}-${i}`}
                          cx={exX(i)}
                          cy={exY(v)}
                          r={4.5}
                          fill={arm.color}
                          className="cursor-pointer stroke-paper-50 dark:stroke-charcoal-950"
                          strokeWidth={1.5}
                          onMouseEnter={() =>
                            setHoveredEx({
                              title: arm.name,
                              band: OPERA_DATA.extrapBands[i],
                              bpb: `${v.toFixed(4)} BPB`,
                              extra: `Ratio vs 1K: ${arm.ratios[i].toFixed(3)}×`,
                              x: exX(i),
                              y: exY(v),
                            })
                          }
                          onMouseLeave={() => setHoveredEx(null)}
                        />
                      ))}
                    </g>
                  );
                })}
              </svg>

              {hoveredEx && (
                <div
                  style={{
                    left: `${Math.min(64, Math.max(4, (hoveredEx.x / W) * 100))}%`,
                    top: `${Math.max(6, (hoveredEx.y / H) * 100 - 24)}%`,
                  }}
                  className="pointer-events-none absolute z-30 w-56 rounded border border-stone-700 bg-charcoal-950 p-3 text-xs text-stone-100 shadow-lg"
                >
                  <div className="font-semibold text-white">{hoveredEx.title}</div>
                  <div className="mt-1 space-y-0.5 font-mono text-[11px] text-stone-300">
                    <div>Band: {hoveredEx.band}</div>
                    <div className="text-emerald-300">{hoveredEx.bpb}</div>
                    <div>{hoveredEx.extra}</div>
                  </div>
                </div>
              )}
              </div>
            </div>
          )}

          {exView === "bootstrap" && (
            <div>
              <ScrollHint breakpoint="md" label="Swipe chart horizontally" />
              <div className="opera-scroll-x relative overflow-x-auto rounded border border-stone-200 bg-paper-50 p-3 dark:border-stone-800 dark:bg-charcoal-950">
                <svg viewBox={`0 0 ${W} ${bH}`} className="min-w-[680px] w-full" role="img" aria-label="Paired bootstrap CIs">
                  <line x1={bM.l} y1={bY(0)} x2={W - bM.r} y2={bY(0)} stroke="#B91C1C" strokeWidth={1.6} strokeDasharray="5 4" />
                  <text x={W - bM.r - 6} y={bY(0) - 8} textAnchor="end" className="fill-red-700 font-mono text-[11px] font-semibold dark:fill-red-400">
                    0.000 (below = full OPERA-Byte wins)
                  </text>

                  {[-0.014, -0.01, -0.006, -0.002, 0.0].map((yv) => (
                    <g key={yv}>
                      <line x1={bM.l} y1={bY(yv)} x2={W - bM.r} y2={bY(yv)} className="stroke-stone-200 dark:stroke-stone-800" strokeDasharray="3 3" />
                      <text x={bM.l - 10} y={bY(yv) + 4} textAnchor="end" className="fill-stone-500 font-mono text-[11px] dark:fill-stone-400">
                        {yv.toFixed(3)}
                      </text>
                    </g>
                  ))}

                  {OPERA_DATA.extrapLabels.map((lbl, i) => (
                    <text key={lbl} x={bX(i)} y={bH - bM.b + 22} textAnchor="middle" className="fill-stone-500 font-mono text-[11px] dark:fill-stone-400">
                      {lbl}
                    </text>
                  ))}

                  {(
                    [
                      { key: "d512", label: "512×3 (14.3M): Tree − NoTree", color: "#1D4ED8", dx: -18 },
                      { key: "d768", label: "768×3 (32.0M): Tree − NoTree", color: "#15803D", dx: 18 },
                    ] as const
                  ).map((ser, sIdx) => (
                    <g key={ser.key}>
                      <circle cx={bM.l + 14 + sIdx * 245} cy={14} r={4.5} fill={ser.color} />
                      <text x={bM.l + 24 + sIdx * 245} y={18} className="fill-stone-800 text-[12px] font-medium dark:fill-stone-200">
                        {ser.label}
                      </text>

                      {OPERA_DATA.pairedBootstrap[ser.key].map((pt, i) => {
                        const cx = bX(i) + ser.dx;
                        return (
                          <g key={`${ser.key}-${pt.band}`}>
                            <line x1={cx} y1={bY(pt.hi)} x2={cx} y2={bY(pt.lo)} stroke={ser.color} strokeWidth={2.2} />
                            <line x1={cx - 6} y1={bY(pt.hi)} x2={cx + 6} y2={bY(pt.hi)} stroke={ser.color} strokeWidth={1.8} />
                            <line x1={cx - 6} y1={bY(pt.lo)} x2={cx + 6} y2={bY(pt.lo)} stroke={ser.color} strokeWidth={1.8} />
                            <circle
                              cx={cx}
                              cy={bY(pt.mean)}
                              r={5}
                              fill={ser.color}
                              className="cursor-pointer stroke-paper-50 dark:stroke-charcoal-950"
                              strokeWidth={1.5}
                              onMouseEnter={() =>
                                setHoveredEx({
                                  title: ser.label,
                                  band: pt.band,
                                  bpb: `Mean Δ: ${pt.mean.toFixed(4)} BPB`,
                                  extra: `95% CI: [${pt.lo.toFixed(4)}, ${pt.hi.toFixed(4)}]`,
                                  x: cx,
                                  y: bY(pt.mean),
                                })
                              }
                              onMouseLeave={() => setHoveredEx(null)}
                            />
                          </g>
                        );
                      })}
                    </g>
                  ))}
                </svg>

                {hoveredEx && (
                  <div
                    style={{
                      left: `${Math.min(68, Math.max(4, (hoveredEx.x / W) * 100))}%`,
                      top: `${Math.max(8, (hoveredEx.y / bH) * 100 - 26)}%`,
                    }}
                    className="pointer-events-none absolute z-30 w-60 rounded border border-stone-700 bg-charcoal-950 p-3 text-xs text-stone-100 shadow-lg"
                  >
                    <div className="font-semibold text-white">{hoveredEx.title}</div>
                    <div className="mt-1 space-y-0.5 font-mono text-[11px] text-stone-300">
                      <div>Band: {hoveredEx.band}</div>
                      <div className="text-emerald-300">{hoveredEx.bpb}</div>
                      <div>{hoveredEx.extra}</div>
                    </div>
                  </div>
                )}
              </div>
              <figcaption className="mt-3 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                All 10 paired 10,000-resample per-document bootstrap 95% CIs lie strictly below zero. Because these
                checkpoints are single-seed, paired document CIs quantify cross-document evaluation precision rather
                than training-seed variance.
              </figcaption>
            </div>
          )}

          {exView === "shift" && (
            <div>
              <p className="mb-4 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                Scoring identical target bytes 128..960 across 64 FineWeb-Edu documents prepended with 0 to 15 leading
                space bytes tests whether fixed power-of-two Fenwick boundaries cause alignment jitter. Intact
                OPERA-Byte matches tree-free stability at lower mean BPB; zeroing{" "}
                <code className="font-mono">W_cob</code> post-training raises shift SD by{" "}
                <strong className="text-red-700 dark:text-red-400">2.80×</strong> (512×3) and{" "}
                <strong className="text-red-700 dark:text-red-400">2.30×</strong> (768×3).
              </p>
              <div className="overflow-x-auto rounded border border-stone-300 bg-white dark:border-stone-800 dark:bg-charcoal-950">
                <table className="w-full text-left text-xs sm:text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-stone-200 bg-paper-50 font-mono text-[11px] uppercase text-stone-500 dark:border-stone-800 dark:bg-charcoal-900">
                      <th className="px-4 py-2.5">Scale</th>
                      <th className="px-4 py-2.5">Model / Intervention</th>
                      <th className="px-4 py-2.5">Mean BPB</th>
                      <th className="px-4 py-2.5">Across-Offset SD</th>
                      <th className="px-4 py-2.5">Range</th>
                      <th className="px-4 py-2.5">Relative SD</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                    {OPERA_DATA.byteShiftProbe.map((r) => (
                      <tr key={`${r.tier}-${r.variant}`} className={r.highlight === "good" ? "bg-blue-700/[0.06] dark:bg-blue-400/10" : ""}>
                        <td className="px-4 py-2.5 font-mono text-xs">{r.tier}</td>
                        <td className="px-4 py-2.5 font-medium text-stone-900 dark:text-stone-100">{r.variant}</td>
                        <td className="px-4 py-2.5 font-mono">{r.mean.toFixed(4)}</td>
                        <td className={`px-4 py-2.5 font-mono ${r.highlight === "warn" ? "font-semibold text-red-700 dark:text-red-400" : ""}`}>
                          {r.sd.toFixed(5)}
                        </td>
                        <td className="px-4 py-2.5 font-mono">{r.range.toFixed(5)}</td>
                        <td
                          className={`px-4 py-2.5 font-mono font-semibold ${
                            r.highlight === "warn" ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"
                          }`}
                        >
                          {r.mult}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Collapsible Table 4 & Source JSON Link */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowTable4((v) => !v)}
              className="inline-flex flex-1 items-center justify-between rounded border border-stone-300 bg-paper-50 px-4 py-2.5 text-left text-xs font-medium text-stone-800 transition hover:border-stone-500 dark:border-stone-700 dark:bg-charcoal-950 dark:text-stone-200"
            >
              <span>Table 4: Exact 16K Extrapolation Bands (all 7 checkpoints, ratios vs 1K)</span>
              <ChevronDown className={`h-4 w-4 text-stone-500 transition-transform ${showTable4 ? "rotate-180" : ""}`} />
            </button>
            <a
              href={`${GH_FIGURES}/reviewer_controls_summary.json`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 rounded border border-stone-300 bg-white px-3 py-2.5 font-mono text-[11px] text-blue-700 hover:border-stone-500 dark:border-stone-700 dark:bg-charcoal-900 dark:text-blue-400"
            >
              JSON
              <ArrowUpRight className="h-3 w-3" />
            </a>
          </div>

          {showTable4 && (
            <div className="mt-2">
              <ScrollHint breakpoint="sm" label="Swipe table horizontally" />
              <div className="opera-scroll-x overflow-x-auto rounded border border-stone-300 bg-white dark:border-stone-800 dark:bg-charcoal-900">
              <table className="w-full text-left text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-stone-200 bg-paper-50 font-mono text-[10.5px] uppercase text-stone-500 dark:border-stone-800 dark:bg-charcoal-950">
                    <th className="px-3 py-2.5">Checkpoint</th>
                    {OPERA_DATA.extrapLabels.map((l) => (
                      <th key={l} className="px-3 py-2.5">{l}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                  {OPERA_DATA.extrapArms.map((arm) => (
                    <tr key={arm.id}>
                      <td className="px-3 py-2 font-medium text-stone-900 dark:text-stone-100">{arm.short}</td>
                      {arm.values.map((v, i) => (
                        <td key={i} className="px-3 py-2 font-mono">
                          {v.toFixed(4)}{" "}
                          <span className="text-[10.5px] text-stone-400">({arm.ratios[i].toFixed(3)}×)</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          )}
        </div>
      </figure>
    </section>
  );
}
