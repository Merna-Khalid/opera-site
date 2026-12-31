"use client";

import React, { useState } from "react";
import { EquationCard, MathInline } from "./Math";

const STORED_KEYS = [
  { name: 'Key A ("cat")', short: "Key A" },
  { name: 'Key B ("sky")', short: "Key B" },
  { name: 'Key C ("code")', short: "Key C" },
];

function SubspaceGeometrySvg({
  mode,
  targetFactor,
  orthoFactor,
  targetName,
}: {
  mode: "quat" | "matrix";
  targetFactor: number;
  orthoFactor: number;
  targetName: string;
}) {
  const cx = 84;
  const cy = 98;
  const maxR = 64;
  const rx = Math.max(4, targetFactor * maxR);
  const ry = Math.max(4, orthoFactor * maxR);
  const isQuat = mode === "quat";

  return (
    <div className="my-4 rounded-md border border-stone-200 bg-paper-50 p-3 dark:border-stone-800 dark:bg-charcoal-950">
      <div className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-stone-500">
        <span>{isQuat ? "Isotropic Collapse (Circle)" : "Anisotropic Rank-1 Contraction (Ellipse)"}</span>
        <span>
          ‖k_target‖={(targetFactor * 100).toFixed(0)}% · ‖k_⊥‖={(orthoFactor * 100).toFixed(0)}%
        </span>
      </div>
      <svg viewBox="0 0 268 126" className="w-full" role="img" aria-label="Vector subspace retention geometry">
        <defs>
          <marker id={`arrTarget-${mode}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-blue-700 dark:fill-blue-400" />
          </marker>
          <marker id={`arrOrtho-${mode}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path
              d="M 0 1 L 10 5 L 0 9 z"
              className={isQuat ? "fill-red-700 dark:fill-red-400" : "fill-emerald-700 dark:fill-emerald-400"}
            />
          </marker>
        </defs>

        {/* Reference unit circle (original memory norm = 1.0) */}
        <path
          d={`M ${cx} ${cy - maxR} A ${maxR} ${maxR} 0 0 1 ${cx + maxR} ${cy}`}
          fill="none"
          className="stroke-stone-300 dark:stroke-stone-700"
          strokeWidth={1.2}
          strokeDasharray="3 3"
        />

        {/* Post-erasure transformed ball (quarter ellipse in 1st quadrant) */}
        <path
          d={`M ${cx} ${cy} L ${cx} ${cy - ry} A ${rx} ${ry} 0 0 1 ${cx + rx} ${cy} Z`}
          className={
            isQuat
              ? "fill-red-700/15 stroke-red-700/50 dark:fill-red-400/15 dark:stroke-red-400/50"
              : "fill-emerald-700/15 stroke-emerald-700/50 dark:fill-emerald-400/15 dark:stroke-emerald-400/50"
          }
          strokeWidth={1.3}
        />

        {/* Axes */}
        <line x1={cx - 12} y1={cy} x2={cx + maxR + 24} y2={cy} className="stroke-stone-300 dark:stroke-stone-700" strokeWidth={1} />
        <line x1={cx} y1={cy + 12} x2={cx} y2={cy - maxR - 14} className="stroke-stone-300 dark:stroke-stone-700" strokeWidth={1} />

        {/* Ghost original vectors */}
        <line x1={cx} y1={cy} x2={cx + maxR} y2={cy} className="stroke-stone-300 dark:stroke-stone-700" strokeWidth={2} strokeDasharray="2 2" />
        <line x1={cx} y1={cy} x2={cx} y2={cy - maxR} className="stroke-stone-300 dark:stroke-stone-700" strokeWidth={2} strokeDasharray="2 2" />

        {/* Target key vector (horizontal) */}
        <line
          x1={cx}
          y1={cy}
          x2={cx + rx}
          y2={cy}
          className="stroke-blue-700 dark:stroke-blue-400"
          strokeWidth={2.5}
          markerEnd={`url(#arrTarget-${mode})`}
        />

        {/* Orthogonal key vector (vertical) */}
        <line
          x1={cx}
          y1={cy}
          x2={cx}
          y2={cy - ry}
          className={isQuat ? "stroke-red-700 dark:stroke-red-400" : "stroke-emerald-700 dark:stroke-emerald-400"}
          strokeWidth={2.5}
          markerEnd={`url(#arrOrtho-${mode})`}
        />

        {/* Labels */}
        <text x={cx + maxR + 8} y={cy + 15} className="fill-blue-700 font-mono text-[9.5px] font-semibold dark:fill-blue-400">
          {targetName}
        </text>
        <text
          x={cx + 10}
          y={cy - maxR - 9}
          textAnchor="start"
          className={`font-mono text-[9.5px] font-semibold ${
            isQuat ? "fill-red-700 dark:fill-red-400" : "fill-emerald-700 dark:fill-emerald-400"
          }`}
        >
          {isQuat ? "u ⊥ k (collateral wipe)" : "u ⊥ k (preserved)"}
        </text>
        <text x={cx + 2} y={cy + 15} className="fill-stone-400 font-mono text-[8.5px]">
          0
        </text>
      </svg>
    </div>
  );
}

export function ErasureLab() {
  const [targetKey, setTargetKey] = useState(0);
  const [decay, setDecay] = useState(0.95);
  const [beta, setBeta] = useState(0.85);

  const qOld = decay * (1 - beta);

  return (
    <section id="erasure" className="mx-auto max-w-6xl px-5 pt-10 sm:px-8">
      <div className="max-w-3xl">
        <div className="font-mono text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Section 2.1 · The Algebra of Selective Erasure
        </div>
        <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">
          Why Quaternions Collapse Under Erasure
        </h2>
        <p className="mt-3 text-[15.5px] leading-relaxed text-stone-600 dark:text-stone-300">
          Era 2 (<code className="rounded bg-stone-200/70 px-1.5 py-0.5 font-mono text-xs dark:bg-stone-800">OPERA-Quat</code>)
          paired the Fenwick tree with a unit-quaternion holographic memory (a 4D division algebra{" "}
          <MathInline tex="\mathbb{H}" />). It solved associative recall immediately, but exposed an exact algebraic
          limit: inside a single 4D slot, conjugate unbind-and-subtract cancels the <em>entire</em> state for any unit
          key <MathInline tex="\|k\|_2 = 1" />. Moving to <MathInline tex="32 \times 32" /> matrix delta-rule slots
          restores directional rank-1 erasure.
        </p>
      </div>

      <figure className="mt-8 overflow-hidden rounded-lg border border-stone-300/80 bg-white shadow-[0_2px_10px_rgba(20,20,19,0.03)] dark:border-stone-800 dark:bg-charcoal-900 dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-paper-50/70 px-5 py-4 dark:border-stone-800 dark:bg-charcoal-950/50">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Figure 2.1 · Interactive Selective-Erasure Geometry &amp; Simulator
            </div>
            <div className="mt-0.5 text-sm font-semibold text-stone-900 dark:text-stone-100">
              Compare isotropic quaternion collapse vs. directional rank-1 matrix erasure
            </div>
          </div>

          <div className="flex flex-wrap border-b border-stone-200 dark:border-stone-800">
            {STORED_KEYS.map((k, idx) => {
              const active = targetKey === idx;
              return (
                <button
                  key={k.name}
                  type="button"
                  onClick={() => setTargetKey(idx)}
                  className={`border-b-2 px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-blue-700 font-semibold text-stone-950 dark:border-blue-400 dark:text-white"
                      : "border-transparent text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
                  }`}
                >
                  Overwrite {k.short}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sliders Row */}
        <div className="flex flex-wrap items-center justify-between gap-5 border-b border-stone-200 bg-paper-50 px-5 py-3.5 dark:border-stone-800 dark:bg-charcoal-950/60">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs text-stone-700 dark:text-stone-300">
                Decay a<sub>t</sub> = <strong className="text-blue-700 dark:text-blue-400">{decay.toFixed(2)}</strong>
              </span>
              <input
                type="range"
                min={0.5}
                max={1.0}
                step={0.01}
                value={decay}
                onChange={(e) => setDecay(Number(e.target.value))}
                aria-label="Global decay gate"
                className="opera-slider w-32 sm:w-40"
              />
            </div>

            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs text-stone-700 dark:text-stone-300">
                Erase/Write &beta;<sub>t</sub> ={" "}
                <strong className="text-emerald-700 dark:text-emerald-400">{beta.toFixed(2)}</strong>
              </span>
              <input
                type="range"
                min={0}
                max={1.0}
                step={0.01}
                value={beta}
                onChange={(e) => setBeta(Number(e.target.value))}
                aria-label="Erase and write strength"
                className="opera-slider w-32 sm:w-40"
              />
            </div>
          </div>

          <span className="font-mono text-xs text-stone-500 dark:text-stone-400">
            P = 32 &rarr; 31 orthogonal directions untouched
          </span>
        </div>

        {/* Side-by-Side Comparison */}
        <div className="grid divide-y divide-stone-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0 dark:divide-stone-800">
          {/* Quaternion Collapse */}
          <div className="min-w-0 p-5">
            <div className="font-mono text-[11px] uppercase tracking-wider text-red-700 dark:text-red-400">
              Era 2 · Unit-Quaternion Slot (Division Algebra H)
            </div>
            <h3 className="mt-1 text-xl font-semibold">Unbind-and-Subtract Collapses to Scalar Decay</h3>

            <div className="mt-3">
              <EquationCard
                tex="M - k \otimes (\bar{k} \otimes M) = M - (k \otimes \bar{k}) \otimes M = M - 1 \cdot M = \mathbf{0}"
                number="(7)"
                legend={[
                  { symbol: "k \\otimes \\bar{k} = 1", meaning: "unit quaternion invertibility wipes whole slot", tone: "red" },
                ]}
              />
            </div>

            <SubspaceGeometrySvg
              mode="quat"
              targetFactor={qOld}
              orthoFactor={qOld}
              targetName={STORED_KEYS[targetKey].short}
            />

            <div className="space-y-3">
              {STORED_KEYS.map((k, idx) => {
                const isTarget = idx === targetKey;
                const pct = qOld * 100;
                return (
                  <div key={k.name}>
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-medium text-stone-800 dark:text-stone-100">
                        {k.name}{" "}
                        <span className="text-stone-500">{isTarget ? "(overwritten)" : "(untouched)"}</span>
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          isTarget ? "text-blue-700 dark:text-blue-400" : "text-red-700 dark:text-red-400"
                        }`}
                      >
                        Old: {pct.toFixed(1)}%
                        {isTarget ? ` · New: ${(beta * 100).toFixed(0)}%` : " (wiped)"}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-sm bg-stone-200 dark:bg-stone-800">
                      <div
                        className={`h-full transition-all duration-200 ${
                          isTarget ? "bg-blue-700 dark:bg-blue-400" : "bg-red-700 dark:bg-red-400"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Matrix Delta Rule */}
          <div className="min-w-0 p-5">
            <div className="font-mono text-[11px] uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Era 3 · OPERA v11 (32&times;32 Matrix Delta Rule)
            </div>
            <h3 className="mt-1 text-xl font-semibold">Rank-1 Generalized Householder Selective Erasure</h3>

            <div className="mt-3">
              <EquationCard
                tex="S_t = a_t\,S_{t-1}\bigl(I_P - \beta_t k_{t-1} k_{t-1}^\top\bigr) + \beta_t v_t k_{t-1}^\top"
                number="(8)"
                legend={[
                  { symbol: "(I_P - \\beta_t k k^\\top)u = u", meaning: "for any orthogonal key u ⊥ k", tone: "emerald" },
                ]}
              />
            </div>

            <SubspaceGeometrySvg
              mode="matrix"
              targetFactor={qOld}
              orthoFactor={decay}
              targetName={STORED_KEYS[targetKey].short}
            />

            <div className="space-y-3">
              {STORED_KEYS.map((k, idx) => {
                const isTarget = idx === targetKey;
                const val = isTarget ? decay * (1 - beta) : decay;
                const pct = val * 100;
                return (
                  <div key={k.name}>
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-medium text-stone-800 dark:text-stone-100">
                        {k.name}{" "}
                        <span className="text-stone-500">{isTarget ? "(selectively erased)" : "(orthogonal)"}</span>
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          isTarget ? "text-blue-700 dark:text-blue-400" : "text-emerald-700 dark:text-emerald-400"
                        }`}
                      >
                        Old: {pct.toFixed(1)}%
                        {isTarget ? ` · New: ${(beta * 100).toFixed(0)}%` : " (preserved)"}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-sm bg-stone-200 dark:bg-stone-800">
                      <div
                        className={`h-full transition-all duration-200 ${
                          isTarget ? "bg-blue-700 dark:bg-blue-400" : "bg-emerald-700 dark:bg-emerald-400"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Explicit Confound & Gate-Range Disclosure */}
        <div className="border-t border-stone-200 bg-paper-100/60 px-5 py-3.5 text-xs leading-relaxed text-stone-600 dark:border-stone-800 dark:bg-charcoal-950/80 dark:text-stone-400">
          <strong className="font-semibold text-stone-800 dark:text-stone-200">Controlled-comparison caveats:</strong>{" "}
          Moving from <code className="font-mono">OPERA-Quat</code> (4 floats/head) to{" "}
          <code className="font-mono">Gated DeltaNet</code> (32×32 = 1,024 floats/head) also expands per-head state
          capacity by <strong>256×</strong> alongside fixing erasure algebra (and the 46.5× lower{" "}
          <code className="font-mono">C_proxy</code> vs. 384.8M Quat bundles serial wiring + recipe upgrades). Also,
          OPERA constrains <MathInline tex="\beta_t = \sigma(\cdot) \in (0, 1)" /> (strict contraction, no negative
          eigenvalues), distinguishing it from <MathInline tex="\beta_t \in (0, 2)" /> Householder reflections.
        </div>
        <div className="flex flex-wrap items-center justify-between gap-6 border-t border-stone-200 bg-paper-50 px-5 py-4 dark:border-stone-800 dark:bg-charcoal-950/60">
          <div className="max-w-xl">
            <div className="font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
              3&times;3 Projection of Operator <MathInline tex="I_P - \beta_t k k^\top" />
            </div>
            <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
              Only the diagonal entry matching the overwritten key contracts to{" "}
              <code className="font-mono">{(1 - beta).toFixed(2)}</code> while every orthogonal axis stays{" "}
              <code className="font-mono">1.00</code>. At <MathInline tex="\beta_t = 1" /> this is an orthogonal
              projector; at <MathInline tex="\beta_t = 2" /> a classical Householder reflection.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-md border border-stone-300 bg-white p-2 dark:border-stone-700 dark:bg-charcoal-900">
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => {
                const isDiag = r === c;
                const isErased = isDiag && r === targetKey;
                const val = isDiag ? (isErased ? 1 - beta : 1.0) : 0.0;
                return (
                  <div
                    key={`${r}-${c}`}
                    className={`flex h-9 w-12 items-center justify-center rounded-sm font-mono text-xs font-semibold tabular-nums ${
                      isErased
                        ? "bg-red-700/15 text-red-700 dark:bg-red-400/20 dark:text-red-300"
                        : isDiag
                        ? "bg-emerald-700/15 text-emerald-700 dark:bg-emerald-400/20 dark:text-emerald-300"
                        : "bg-paper-100 text-stone-400 dark:bg-charcoal-950 dark:text-stone-600"
                    }`}
                  >
                    {val.toFixed(2)}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </figure>
    </section>
  );
}
