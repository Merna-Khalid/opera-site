"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { OPERA_DATA } from "@/data/operaData";
import { EquationCard, EquationLegendItem, MathInline } from "./Math";
import { ScrollHint } from "./ScrollHint";

const STAGE_LEGENDS: Record<string, { items: EquationLegendItem[] }> = {
  stem: {
    items: [
      { symbol: "e_{1:T}", meaning: "raw UTF-8 byte embeddings", tone: "neutral" },
      { symbol: "\\mathrm{DWConv}_3, \\mathrm{DWConv}_5", meaning: "multi-scale causal n-gram convolutions", tone: "amber" },
      { symbol: "1/\\sqrt{3L}", meaning: "attenuated residual init scale", tone: "blue" },
    ],
  },
  densestream: {
    items: [
      { symbol: "\\mathrm{softmax}(\\alpha^{(\\ell)})", meaning: "convex simplex weights over prior layers", tone: "blue" },
      { symbol: "\\mathrm{DWConv}_4", meaning: "4-tap local stream convolution", tone: "emerald" },
    ],
  },
  fenwick: {
    items: [
      { symbol: "R_L, R_R, R_O", meaning: "unconstrained per-block 3×3 maps", tone: "blue" },
      { symbol: "W_g \\in \\mathbb{R}^{2n_b \\times 2d}", meaning: "asymmetric gates (g₀, g₁) ∈ (0,1)^(2×n_b)", tone: "emerald" },
      { symbol: "\\phi(z)", meaning: "overflow-safe tanh-plus-linear activation", tone: "amber" },
    ],
  },
  diff: {
    items: [
      { symbol: "p_t", meaning: "current dyadic prefix summary", tone: "blue" },
      { symbol: "x_t - p_{t-1}", meaning: "causal mismatch between byte and prior prefix", tone: "red" },
      { symbol: "W_{\\text{mix}}, W_{\\text{cob}}", meaning: "unconstrained learned d × d projections", tone: "neutral" },
    ],
  },
  gdelta: {
    items: [
      { symbol: "a_t, \\beta_t \\in (0,1)^H", meaning: "decay and strictly contractive erase gates", tone: "amber" },
      { symbol: "I_P - \\beta_t k_{t-1}k_{t-1}^\\top", meaning: "rank-1 selective erasure along k_{t-1}", tone: "red" },
      { symbol: "q_t = k_t", meaning: "tied L₂-normalized query (lagged write k_{t-1})", tone: "emerald" },
    ],
  },
  ffn: {
    items: [
      { symbol: "u = \\mathrm{RMSNorm}(h_{\\text{mid}})", meaning: "normalized SwiGLU input (ffn_dim = d)", tone: "blue" },
      { symbol: "0.3\\times", meaning: "MTP-4 auxiliary loss (discarded at inference)", tone: "emerald" },
    ],
  },
};

function InteractiveLayerSchematic({
  activeId,
  onSelect,
}: {
  activeId: string;
  onSelect: (id: string) => void;
}) {
  const preBlocks = [
    { id: "stem", num: "01", badge: "L0 ONLY", title: "Multi-Scale Byte Stem", sub: "DWConv3 ⊙ DWConv5 (post-embed)", y: 26 },
    { id: "densestream", num: "02", badge: "ℓ ≥ 1", title: "DenseStream + Conv4", sub: "Convex prior-layer mix → LN_d", y: 94 },
  ];
  const layerBlocks = [
    { id: "fenwick", num: "03", title: "4D Dyadic Fenwick Tree", sub: "O(T) shared downsweep → p_t", y: 178, hasResidAdd: false },
    { id: "diff", num: "04", title: "Causal Prefix-Diff", sub: "W_mix·p_t + W_cob(x_t − p_{t−1})", y: 244, hasResidAdd: true },
    { id: "gdelta", num: "05", title: "Rank-32 Gated DeltaNet", sub: "H × 32 × 32 + V0-lerp", y: 310, hasResidAdd: true },
    { id: "ffn", num: "06", title: "SwiGLU FFN + Peri-LN", sub: "ffn_dim = d · 1/√2L", y: 376, hasResidAdd: true },
  ];

  return (
    <div className="rounded-md border border-stone-200 bg-paper-50 p-3 dark:border-stone-800 dark:bg-charcoal-950">
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="font-mono text-[10px] uppercase tracking-wider text-stone-500">
          Entry Setup + Repeating Layer (ℓ = 0..L−1)
        </span>
        <span className="font-mono text-[10px] text-stone-400">Click block</span>
      </div>
      <svg viewBox="0 0 326 446" className="w-full" role="img" aria-label="Interactive serial OPERA layer schematic">
        <defs>
          <marker id="schArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-stone-400 dark:fill-stone-500" />
          </marker>
          <marker id="schArrowBlue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-blue-700 dark:fill-blue-400" />
          </marker>
        </defs>

        {/* Top Scope Label */}
        <text x={52} y={15} className="fill-stone-400 font-mono text-[8.5px] uppercase tracking-wider dark:fill-stone-500">
          Pre-Block Entry (scope-gated)
        </text>

        {/* Dashed frame enclosing repeating layer 03..06 */}
        <rect
          x={12}
          y={156}
          width={304}
          height={278}
          rx={7}
          fill="none"
          className="stroke-stone-300 dark:stroke-stone-700"
          strokeWidth={1.1}
          strokeDasharray="4 3"
        />
        <text x={22} y={169} className="fill-stone-500 font-mono text-[8.5px] uppercase tracking-wider dark:fill-stone-400">
          Repeating Layer ℓ ∈ {"{"}0..L−1{"}"} (sheaf_seq)
        </text>

        {/* Vertical residual highway bus */}
        <line
          x1={28}
          y1={14}
          x2={28}
          y2={430}
          className="stroke-stone-300 dark:stroke-stone-700"
          strokeWidth={2}
          markerEnd="url(#schArrow)"
        />
        <text x={14} y={11} className="fill-stone-400 font-mono text-[8.5px] dark:fill-stone-500">
          e_t
        </text>
        <text x={10} y={442} className="fill-stone-400 font-mono text-[8.5px] dark:fill-stone-500">
          h_out
        </text>

        {/* Entry Blocks 01 & 02 */}
        {preBlocks.map((b, i) => {
          const isActive = b.id === activeId;
          const cy = b.y + 23;
          return (
            <g key={b.id} className="cursor-pointer" onClick={() => onSelect(b.id)}>
              {i === 0 && (
                <line
                  x1={168}
                  y1={b.y + 46}
                  x2={168}
                  y2={preBlocks[1].y - 2}
                  className="stroke-stone-300 dark:stroke-stone-700"
                  strokeWidth={1.4}
                  markerEnd="url(#schArrow)"
                />
              )}
              {i === 1 && (
                <line
                  x1={168}
                  y1={b.y + 46}
                  x2={168}
                  y2={layerBlocks[0].y - 2}
                  className="stroke-stone-400 dark:stroke-stone-600"
                  strokeWidth={1.5}
                  markerEnd="url(#schArrow)"
                />
              )}
              <line
                x1={28}
                y1={cy}
                x2={50}
                y2={cy}
                className={isActive ? "stroke-blue-700 dark:stroke-blue-400" : "stroke-stone-300 dark:stroke-stone-700"}
                strokeWidth={1.3}
              />
              {b.id === "stem" && (
                <g>
                  <circle cx={28} cy={cy} r={6.5} className={isActive ? "fill-blue-700 stroke-blue-700 dark:fill-blue-500" : "fill-white stroke-stone-400 dark:fill-charcoal-900 dark:stroke-stone-600"} strokeWidth={1.2} />
                  <text x={28} y={cy + 3.2} textAnchor="middle" className={`font-mono text-[9.5px] font-bold ${isActive ? "fill-white" : "fill-stone-600 dark:fill-stone-300"}`}>+</text>
                </g>
              )}

              <rect
                x={52}
                y={b.y}
                width={234}
                height={46}
                rx={5}
                className={
                  isActive
                    ? "fill-blue-700/10 stroke-blue-700 dark:fill-blue-400/15 dark:stroke-blue-400"
                    : "fill-white stroke-stone-300 hover:stroke-stone-500 dark:fill-charcoal-900 dark:stroke-stone-700 dark:hover:stroke-stone-500"
                }
                strokeWidth={isActive ? 1.8 : 1.1}
                strokeDasharray="3 2"
              />
              <rect x={62} y={b.y + 12} width={22} height={22} rx={3} className={isActive ? "fill-blue-700 dark:fill-blue-500" : "fill-paper-100 dark:fill-charcoal-850"} />
              <text x={73} y={b.y + 26.5} textAnchor="middle" className={`font-mono text-[10px] font-semibold ${isActive ? "fill-white" : "fill-stone-500 dark:fill-stone-400"}`}>
                {b.num}
              </text>
              <text x={92} y={b.y + 20} className={`text-[11.5px] font-semibold ${isActive ? "fill-blue-800 dark:fill-blue-300" : "fill-stone-800 dark:fill-stone-100"}`}>
                {b.title}
              </text>
              <rect x={232} y={b.y + 8} width={46} height={15} rx={3} className="fill-amber-600/15 dark:fill-amber-400/15" />
              <text x={255} y={b.y + 18.5} textAnchor="middle" className="fill-amber-800 font-mono text-[7.5px] font-semibold dark:fill-amber-300">
                {b.badge}
              </text>
              <text x={92} y={b.y + 35} className="fill-stone-500 font-mono text-[9px] dark:fill-stone-400">
                {b.sub}
              </text>
            </g>
          );
        })}

        {/* Recurrent loop badge on Stage 05 (Gated DeltaNet) */}
        <path
          d="M 288 324 C 310 324, 310 344, 288 344"
          fill="none"
          className="stroke-emerald-700/75 dark:stroke-emerald-400/75"
          strokeWidth={1.6}
          markerEnd="url(#schArrowBlue)"
        />
        <text x={308} y={337} textAnchor="middle" className="fill-emerald-700 font-mono text-[8.5px] font-semibold dark:fill-emerald-400">
          S_t
        </text>

        {/* Repeating Layer Blocks 03..06 */}
        {layerBlocks.map((b, i) => {
          const isActive = b.id === activeId;
          const cy = b.y + 23;
          return (
            <g key={b.id} className="cursor-pointer" onClick={() => onSelect(b.id)}>
              {i < layerBlocks.length - 1 && (
                <line
                  x1={168}
                  y1={b.y + 46}
                  x2={168}
                  y2={layerBlocks[i + 1].y - 2}
                  className={isActive ? "stroke-blue-700 dark:stroke-blue-400" : "stroke-stone-300 dark:stroke-stone-700"}
                  strokeWidth={1.5}
                  markerEnd={isActive ? "url(#schArrowBlue)" : "url(#schArrow)"}
                />
              )}
              {b.hasResidAdd && (
                <>
                  <line
                    x1={52}
                    y1={cy}
                    x2={36}
                    y2={cy}
                    className={isActive ? "stroke-blue-700 dark:stroke-blue-400" : "stroke-stone-300 dark:stroke-stone-700"}
                    strokeWidth={1.3}
                    markerEnd={isActive ? "url(#schArrowBlue)" : "url(#schArrow)"}
                  />
                  <circle
                    cx={28}
                    cy={cy}
                    r={6.5}
                    className={isActive ? "fill-blue-700 stroke-blue-700 dark:fill-blue-500 dark:stroke-blue-400" : "fill-white stroke-stone-400 dark:fill-charcoal-900 dark:stroke-stone-600"}
                    strokeWidth={1.2}
                  />
                  <text x={28} y={cy + 3.2} textAnchor="middle" className={`font-mono text-[9.5px] font-bold ${isActive ? "fill-white" : "fill-stone-600 dark:fill-stone-300"}`}>
                    +
                  </text>
                </>
              )}

              <rect
                x={52}
                y={b.y}
                width={234}
                height={46}
                rx={5}
                className={
                  isActive
                    ? "fill-blue-700/10 stroke-blue-700 dark:fill-blue-400/15 dark:stroke-blue-400"
                    : "fill-white stroke-stone-300 hover:stroke-stone-500 dark:fill-charcoal-900 dark:stroke-stone-700 dark:hover:stroke-stone-500"
                }
                strokeWidth={isActive ? 1.8 : 1.1}
              />
              <rect x={62} y={b.y + 12} width={22} height={22} rx={3} className={isActive ? "fill-blue-700 dark:fill-blue-500" : "fill-paper-100 dark:fill-charcoal-850"} />
              <text x={73} y={b.y + 26.5} textAnchor="middle" className={`font-mono text-[10px] font-semibold ${isActive ? "fill-white" : "fill-stone-500 dark:fill-stone-400"}`}>
                {b.num}
              </text>
              <text x={92} y={b.y + 20} className={`text-[11.5px] font-semibold ${isActive ? "fill-blue-800 dark:fill-blue-300" : "fill-stone-800 dark:fill-stone-100"}`}>
                {b.title}
              </text>
              <text x={92} y={b.y + 35} className="fill-stone-500 font-mono text-[9px] dark:fill-stone-400">
                {b.sub}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function ComposeNodeMiniDiagram() {
  return (
    <div className="mt-4 rounded-md border border-stone-200 bg-white p-3.5 dark:border-stone-800 dark:bg-charcoal-900">
      <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-stone-500">
        4D Block-Gated Compose Node (n_b blocks of scalar s + 3-vector v)
      </div>
      <ScrollHint breakpoint="sm" label="Swipe node diagram horizontally" />
      <div className="opera-scroll-x overflow-x-auto">
        <svg viewBox="0 0 596 112" className="min-w-[520px] w-full" role="img" aria-label="4D compose node diagram">
        {/* Left & Right children */}
        <rect x={8} y={12} width={108} height={32} rx={4} className="fill-paper-100 stroke-stone-300 dark:fill-charcoal-850 dark:stroke-stone-700" />
        <text x={62} y={32} textAnchor="middle" className="fill-stone-800 font-mono text-[10.5px] font-medium dark:fill-stone-100">h_L = (s_L, v_L)</text>

        <rect x={8} y={66} width={108} height={32} rx={4} className="fill-paper-100 stroke-stone-300 dark:fill-charcoal-850 dark:stroke-stone-700" />
        <text x={62} y={86} textAnchor="middle" className="fill-stone-800 font-mono text-[10.5px] font-medium dark:fill-stone-100">h_R = (s_R, v_R)</text>

        {/* Arrows to R_L / R_R */}
        <line x1={116} y1={28} x2={142} y2={28} className="stroke-stone-400" strokeWidth={1.3} />
        <line x1={116} y1={82} x2={142} y2={82} className="stroke-stone-400" strokeWidth={1.3} />

        {/* R_L & R_R 3x3 maps */}
        <rect x={142} y={12} width={78} height={32} rx={4} className="fill-blue-700/10 stroke-blue-700/50 dark:fill-blue-400/15 dark:stroke-blue-400/50" />
        <text x={181} y={32} textAnchor="middle" className="fill-blue-800 font-mono text-[10.5px] font-semibold dark:fill-blue-300">R_L (3×3)</text>

        <rect x={142} y={66} width={78} height={32} rx={4} className="fill-blue-700/10 stroke-blue-700/50 dark:fill-blue-400/15 dark:stroke-blue-400/50" />
        <text x={181} y={86} textAnchor="middle" className="fill-blue-800 font-mono text-[10.5px] font-semibold dark:fill-blue-300">R_R (3×3)</text>

        {/* Lines to gated mix */}
        <line x1={220} y1={28} x2={252} y2={48} className="stroke-stone-400" strokeWidth={1.3} />
        <line x1={220} y1={82} x2={252} y2={62} className="stroke-stone-400" strokeWidth={1.3} />

        {/* Asymmetric Fusion Gates */}
        <rect x={252} y={32} width={114} height={46} rx={4} className="fill-emerald-700/10 stroke-emerald-700/50 dark:fill-emerald-400/15 dark:stroke-emerald-400/50" />
        <text x={309} y={51} textAnchor="middle" className="fill-emerald-800 font-mono text-[10.5px] font-semibold dark:fill-emerald-300">g₀·L + g₁·R</text>
        <text x={309} y={67} textAnchor="middle" className="fill-stone-500 font-mono text-[9.5px] dark:fill-stone-400">then R_O on v</text>

        <line x1={366} y1={55} x2={394} y2={55} className="stroke-stone-400" strokeWidth={1.3} />

        {/* LayerNorm + phi */}
        <rect x={394} y={32} width={104} height={46} rx={4} className="fill-amber-600/10 stroke-amber-600/50 dark:fill-amber-400/15 dark:stroke-amber-400/50" />
        <text x={446} y={51} textAnchor="middle" className="fill-amber-800 font-mono text-[10.5px] font-semibold dark:fill-amber-300">LayerNorm_d</text>
        <text x={446} y={67} textAnchor="middle" className="fill-stone-600 font-mono text-[9.5px] dark:fill-stone-400">φ(z)=tanh+0.1z</text>

        <line x1={498} y1={55} x2={524} y2={55} className="stroke-stone-400" strokeWidth={1.3} />

        {/* Parent output */}
        <rect x={524} y={37} width={64} height={36} rx={4} className="fill-stone-900 dark:fill-stone-100" />
        <text x={556} y={59} textAnchor="middle" className="fill-white font-mono text-[10.5px] font-semibold dark:fill-charcoal-950">h_par</text>
      </svg>
      </div>
    </div>
  );
}

function PhiCurvePlot({ phiZ, safePhi }: { phiZ: number; safePhi: number }) {
  const W = 420;
  const H = 136;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 24;
  const pw = W - padL - padR;
  const ph = H - padT - padB;

  const xS = (z: number) => padL + ((z + 80) / 160) * pw;
  const yS = (v: number) => padT + ((10 - v) / 20) * ph;

  // Build OPERA phi(z) curve over [-80, 80]
  const ptsSafe: string[] = [];
  const ptsNaive: string[] = [];
  for (let z = -80; z <= 80; z += 2) {
    const absZ = Math.abs(z);
    const eNeg = Math.exp(-2 * absZ);
    const t = (z >= 0 ? 1 : -1) * ((1 - eNeg) / (1 + eNeg));
    ptsSafe.push(`${z === -80 ? "M" : "L"} ${xS(z).toFixed(1)} ${yS(t + 0.1 * z).toFixed(1)}`);
    if (absZ < 44.36) {
      ptsNaive.push(`${ptsNaive.length === 0 ? "M" : "L"} ${xS(z).toFixed(1)} ${yS(t).toFixed(1)}`);
    }
  }

  return (
    <div className="mt-4 overflow-hidden rounded-md border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-charcoal-900">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Overflow-safe activation curve">
        {/* Danger overflow zones |z| >= 44.36 */}
        <rect x={xS(-80)} y={padT} width={xS(-44.36) - xS(-80)} height={ph} className="fill-red-700/[0.07] dark:fill-red-400/10" />
        <rect x={xS(44.36)} y={padT} width={xS(80) - xS(44.36)} height={ph} className="fill-red-700/[0.07] dark:fill-red-400/10" />

        {/* Axes */}
        <line x1={padL} y1={yS(0)} x2={W - padR} y2={yS(0)} className="stroke-stone-200 dark:stroke-stone-800" />
        <line x1={xS(0)} y1={padT} x2={xS(0)} y2={H - padB} className="stroke-stone-200 dark:stroke-stone-800" />

        {/* Threshold dashed lines */}
        {[-44.36, 44.36].map((th) => (
          <g key={th}>
            <line
              x1={xS(th)}
              y1={padT}
              x2={xS(th)}
              y2={H - padB}
              className="stroke-red-700/50 dark:stroke-red-400/50"
              strokeDasharray="3 3"
            />
            <text
              x={xS(th)}
              y={H - 8}
              textAnchor="middle"
              className="fill-red-700 font-mono text-[9px] dark:fill-red-400"
            >
              {th > 0 ? "+44.4" : "-44.4"}
            </text>
          </g>
        ))}

        <text x={xS(-62)} y={padT + 12} textAnchor="middle" className="fill-red-700/80 font-mono text-[8.5px] dark:fill-red-400">
          fp32 NaN
        </text>
        <text x={xS(62)} y={padT + 12} textAnchor="middle" className="fill-red-700/80 font-mono text-[8.5px] dark:fill-red-400">
          fp32 NaN
        </text>

        {/* Naive tanh curve (stops at +/- 44.36) */}
        <path d={ptsNaive.join(" ")} fill="none" className="stroke-stone-400 dark:stroke-stone-600" strokeWidth={1.4} strokeDasharray="4 3" />

        {/* OPERA safe phi(z) curve */}
        <path d={ptsSafe.join(" ")} fill="none" className="stroke-emerald-700 dark:stroke-emerald-400" strokeWidth={2.2} />

        {/* Live slider crosshair */}
        <line x1={xS(phiZ)} y1={padT} x2={xS(phiZ)} y2={H - padB} className="stroke-blue-700/40 dark:stroke-blue-400/40" strokeDasharray="2 2" />
        <circle cx={xS(phiZ)} cy={yS(safePhi)} r={4.5} className="fill-blue-700 stroke-white dark:fill-blue-400 dark:stroke-charcoal-900" strokeWidth={1.5} />

        <text x={xS(0)} y={H - 8} textAnchor="middle" className="fill-stone-400 font-mono text-[9px]">
          z = 0
        </text>
      </svg>
    </div>
  );
}

export function ArchitectureLab() {
  const [activeId, setActiveId] = useState("fenwick");
  const [phiZ, setPhiZ] = useState(50);
  const [showTable3, setShowTable3] = useState(false);

  const stage = OPERA_DATA.layerStages.find((s) => s.id === activeId) || OPERA_DATA.layerStages[2];
  const legendMeta = STAGE_LEGENDS[stage.id];

  const absZ = Math.abs(phiZ);
  const fp32Overflows = absZ >= 44.3614;
  const eNeg = Math.exp(-2 * absZ);
  const safeTanh = (phiZ >= 0 ? 1 : -1) * ((1 - eNeg) / (1 + eNeg));
  const safePhi = safeTanh + 0.1 * phiZ;
  const gradPhi = 1 - safeTanh * safeTanh + 0.1;

  const knockoutPct = Math.min(100, (stage.knockout1k / 2.75) * 100);

  return (
    <section id="architecture" className="mx-auto max-w-6xl px-5 pt-16 sm:px-8">
      <div className="max-w-3xl">
        <div className="font-mono text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Section 1.2 · Serial Layer &amp; Equations
        </div>
        <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">
          Inside One Serial Layer (<code className="font-mono text-2xl sm:text-3xl">sheaf_seq</code>)
        </h2>
        <p className="mt-3 text-[15.5px] leading-relaxed text-stone-600 dark:text-stone-300">
          Every OPERA layer wires two sequence mechanisms in series: the 4D block-gated Fenwick tree and causal
          prefix-difference residual first, feeding sequentially into rank-32 selective-erase Gated DeltaNet memory,
          followed by a SwiGLU MLP under Peri-LN scaling. Click any block in the schematic to inspect its equations and
          initialization scales.
        </p>
      </div>

      <figure className="mt-8 overflow-hidden rounded-lg border border-stone-300/80 bg-white shadow-[0_2px_10px_rgba(20,20,19,0.03)] dark:border-stone-800 dark:bg-charcoal-900 dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-paper-50/70 px-5 py-3.5 dark:border-stone-800 dark:bg-charcoal-950/50">
          <div className="font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Figure 1.2 · Interactive Serial Layer Schematic &amp; Mathematical Spec
          </div>
          <span className="font-mono text-xs text-stone-500 dark:text-stone-400">Click any block (01 to 06)</span>
        </div>

        <div className="grid gap-6 p-5 lg:grid-cols-12">
          {/* Interactive Visual SVG Block Schematic */}
          <div className="min-w-0 lg:col-span-5">
            <InteractiveLayerSchematic activeId={activeId} onSelect={setActiveId} />
          </div>

          {/* Right Annotated Mathematical Inspector */}
          <div className="flex min-w-0 flex-col justify-between rounded-md border border-stone-200 bg-paper-50 p-5 lg:col-span-7 dark:border-stone-800 dark:bg-charcoal-950/70">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Stage {stage.step} · {stage.tag}
              </div>
              <h3 className="mt-1.5 text-2xl font-semibold">{stage.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">{stage.summary}</p>

              <div className="mt-4">
                <EquationCard
                  equations={stage.equations}
                  number={stage.eqNum}
                  legend={legendMeta?.items}
                />
              </div>

              {stage.id === "fenwick" && <ComposeNodeMiniDiagram />}

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {stage.details.map((d) => (
                  <div
                    key={d.label}
                    className="rounded-md border border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-charcoal-900"
                  >
                    <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">{d.label}</div>
                    <div className="mt-1 text-xs leading-relaxed text-stone-700 dark:text-stone-300">{d.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 border-t border-stone-200 pt-4 dark:border-stone-800">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-stone-800 dark:text-stone-200">
                  Post-Training Circuit Sensitivity ({stage.knockoutLabel})
                </span>
                <span className="font-mono font-semibold text-red-700 dark:text-red-400">
                  +{stage.knockout1k.toFixed(4)} BPB (1K) · +{stage.knockout4k.toFixed(4)} (4K)
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-sm bg-stone-200 dark:bg-stone-800">
                <div
                  className="h-full bg-red-700 transition-all duration-300 dark:bg-red-400"
                  style={{ width: `${knockoutPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                Zeroing inside the trained 5.68M 9k checkpoint (intact 1K = 1.3650 BPB) measures learned co-adaptation,
                not independent pre-training necessity.
              </p>
            </div>
          </div>
        </div>

        {/* Overflow-Safe Activation Visual Plot & Explorer */}
        <div className="border-t border-stone-200 bg-paper-50 px-5 py-5 dark:border-stone-800 dark:bg-charcoal-950/60">
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-6">
              <div className="font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Numerical Stability · Overflow-Safe Activation
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                OPERA uses <MathInline tex="\phi(z) = \tanh(z) + 0.1z" />. Standard fp32{" "}
                <MathInline tex="(e^{2z}-1)/(e^{2z}+1)" /> overflows to <code className="font-mono text-xs">NaN</code>{" "}
                for <MathInline tex="|z| \ge 44.36" />; OPERA computes{" "}
                <MathInline tex="\mathrm{sign}(z)(1 - e^{-2|z|})/(1 + e^{-2|z|}) + 0.1z" />.
              </p>

              <div className="mt-4 flex items-center gap-3">
                <span className="font-mono text-xs text-stone-700 dark:text-stone-300">
                  z = <strong className="text-blue-700 dark:text-blue-400">{phiZ.toFixed(1)}</strong>
                </span>
                <input
                  type="range"
                  min={-80}
                  max={80}
                  step={0.5}
                  value={phiZ}
                  onChange={(e) => setPhiZ(Number(e.target.value))}
                  aria-label="Test pre-activation value z"
                  className="opera-slider flex-1 max-w-xs"
                />
              </div>

              <div className="mt-4 grid grid-cols-3 divide-x divide-stone-200 rounded-md border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-charcoal-900">
                <div className="p-2.5">
                  <div className="font-mono text-[9.5px] uppercase text-stone-500">Naive fp32</div>
                  <div
                    className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${
                      fp32Overflows ? "text-red-700 dark:text-red-400" : "text-stone-900 dark:text-stone-100"
                    }`}
                  >
                    {fp32Overflows ? "NaN" : safeTanh.toFixed(4)}
                  </div>
                </div>
                <div className="p-2.5">
                  <div className="font-mono text-[9.5px] uppercase text-stone-500">OPERA phi(z)</div>
                  <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {safePhi.toFixed(4)}
                  </div>
                </div>
                <div className="p-2.5">
                  <div className="font-mono text-[9.5px] uppercase text-stone-500">Grad phi&apos;(z)</div>
                  <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-blue-700 dark:text-blue-400">
                    {gradPhi.toFixed(4)}
                  </div>
                </div>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <PhiCurvePlot phiZ={phiZ} safePhi={safePhi} />
            </div>
          </div>

          <div className="mt-5">
            <button
              type="button"
              onClick={() => setShowTable3((v) => !v)}
              className="flex w-full items-center justify-between rounded-md border border-stone-300 bg-white px-4 py-2.5 text-left text-xs font-medium text-stone-800 transition hover:border-stone-500 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-200"
            >
              <span>Table 3: Full Post-Training Circuit Zeroing Ledger (5.68M 9k checkpoint)</span>
              <ChevronDown className={`h-4 w-4 text-stone-500 transition-transform ${showTable3 ? "rotate-180" : ""}`} />
            </button>

            {showTable3 && (
              <div className="mt-2">
                <ScrollHint breakpoint="sm" label="Swipe table horizontally" />
                <div className="opera-scroll-x overflow-x-auto rounded-md border border-stone-300 bg-white dark:border-stone-800 dark:bg-charcoal-900">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-stone-200 bg-paper-50 font-mono text-[11px] uppercase text-stone-500 dark:border-stone-800 dark:bg-charcoal-950">
                      <th className="px-4 py-2.5">Zeroing Intervention</th>
                      <th className="px-4 py-2.5">1K BPB</th>
                      <th className="px-4 py-2.5">&Delta; 1K</th>
                      <th className="px-4 py-2.5">2K-4K OOD</th>
                      <th className="px-4 py-2.5">&Delta; 2K-4K</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-stone-800">
                    {OPERA_DATA.knockoutTable.map((row, idx) => (
                      <tr key={row.name} className={idx === 0 ? "bg-blue-700/[0.06] font-semibold dark:bg-blue-400/10" : ""}>
                        <td className="px-4 py-2 text-stone-800 dark:text-stone-200">{row.name}</td>
                        <td className="px-4 py-2 font-mono">{row.bpb1k.toFixed(4)}</td>
                        <td className={`px-4 py-2 font-mono ${row.d1k > 0.5 ? "font-semibold text-red-700 dark:text-red-400" : ""}`}>
                          {row.d1k === 0 ? "0.0000" : `+${row.d1k.toFixed(4)}`}
                        </td>
                        <td className="px-4 py-2 font-mono">{row.bpb4k.toFixed(4)}</td>
                        <td className="px-4 py-2 font-mono">
                          {row.d4k === 0 ? "0.0000" : `+${row.d4k.toFixed(4)}`}
                        </td>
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
    </section>
  );
}
