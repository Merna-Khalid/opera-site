"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Play, Pause, RotateCcw, StepForward } from "lucide-react";
import { ScrollHint } from "./ScrollHint";
import { EquationCard, MathInline } from "./Math";

function ctz(n: number) {
  let c = 0;
  let x = n;
  while (x > 0 && (x & 1) === 0) {
    c++;
    x >>= 1;
  }
  return c;
}

function formatByteLabel(b: number) {
  if (b === 32) return "SP";
  if (b >= 33 && b <= 126) return String.fromCharCode(b);
  return "0x" + b.toString(16).toUpperCase();
}

export function FenwickLab() {
  const [text, setText] = useState("Position works!");
  const [prefix, setPrefix] = useState(7);
  const [mode, setMode] = useState<"downsweep" | "online">("downsweep");
  const [playing, setPlaying] = useState(false);

  const bytes = useMemo(() => {
    const enc = new TextEncoder().encode(text || "A");
    const arr = Array.from(enc).slice(0, 16);
    return arr.length ? arr : [65];
  }, [text]);

  const L = bytes.length;
  const n = Math.min(Math.max(1, prefix), L);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setPrefix((p) => (p >= L ? 1 : p + 1));
    }, 950);
    return () => clearInterval(id);
  }, [playing, L]);

  const maxSlots = L <= 8 ? 8 : 16;
  const maxLevel = maxSlots === 8 ? 3 : 4;

  const decomp = useMemo(() => {
    const spans: { level: number; idx: number; start: number; end: number }[] = [];
    let pos = 0;
    for (let k = maxLevel; k >= 0; k--) {
      const size = 1 << k;
      if (n & size) {
        spans.push({ level: k, idx: pos >> k, start: pos + 1, end: pos + size });
        pos += size;
      }
    }
    return spans;
  }, [n, maxLevel]);

  const activeSet = new Set(decomp.map((d) => `${d.level}:${d.idx}`));
  const carryDepth = ctz(n);
  const carrySet = useMemo(() => {
    const s = new Set<string>();
    if (mode === "online") {
      for (let k = 0; k <= carryDepth; k++) {
        s.add(`${k}:${(n - 1) >> k}`);
      }
    }
    return s;
  }, [mode, carryDepth, n]);

  const W = 980;
  const H = 342;
  const padX = 50;
  const innerW = W - padX * 2;
  const levelYs = maxLevel === 4 ? [290, 224, 158, 92, 34] : [278, 196, 114, 42];
  const nodeX = (level: number, idx: number) => {
    const span = 1 << level;
    return padX + ((idx * span + span / 2) / maxSlots) * innerW;
  };

  const bits = n.toString(2).padStart(maxLevel + 1, "0").split("");
  const hasLeft = n > 1 << carryDepth;
  const foldsUnshared = Math.max(0, decomp.length - 1);

  return (
    <section id="fenwick" className="mx-auto max-w-6xl px-5 pt-10 sm:px-8">
      <div className="max-w-3xl">
        <div className="font-mono text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Section 1.1 · Structural Position
        </div>
        <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">
          Encoding Position as Dyadic Graph Topology
        </h2>
        <p className="mt-3 text-[15.5px] leading-relaxed text-stone-600 dark:text-stone-300">
          Instead of adding positional coordinates, OPERA feeds raw UTF-8 bytes (shifted to IDs{" "}
          <code className="rounded bg-stone-200/70 px-1.5 py-0.5 font-mono text-xs dark:bg-stone-800">3..258</code>)
          into a bottom-up binary tree. Every prefix length <MathInline tex="n = \sum_{j=1}^m 2^{\ell_j}" /> folds at
          most <MathInline tex="\lfloor\log_2 n\rfloor + 1" /> disjoint dyadic spans determined strictly by its binary
          representation, assigning every position a unique non-commutative computation graph.
        </p>
      </div>

      <figure className="mt-8 overflow-hidden rounded-lg border border-stone-300/80 bg-white shadow-[0_2px_10px_rgba(20,20,19,0.03)] dark:border-stone-800 dark:bg-charcoal-900 dark:shadow-none">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-paper-50/70 px-5 py-4 dark:border-stone-800 dark:bg-charcoal-950/50">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Figure 1.1 · Interactive Fenwick Tree &amp; Carry Simulator
            </div>
            <div className="mt-0.5 text-sm font-semibold text-stone-900 dark:text-stone-100">
              Inspect offline shared downsweep vs. online frontier carry propagation
            </div>
          </div>

          <div className="flex flex-wrap border-b border-stone-200 dark:border-stone-800">
            {(
              [
                { id: "downsweep", label: "Training: Shared Downsweep" },
                { id: "online", label: "Inference: Online Carry + Cache" },
              ] as const
            ).map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMode(tab.id)}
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

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-paper-50 px-5 py-3.5 dark:border-stone-800 dark:bg-charcoal-950/60">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="fw-text" className="font-mono text-xs text-stone-600 dark:text-stone-400">
              Input
            </label>
            <input
              id="fw-text"
              type="text"
              maxLength={16}
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-40 rounded border border-stone-300 bg-white px-2.5 py-1 font-mono text-xs text-stone-950 outline-none focus:border-blue-700 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-100 dark:focus:border-blue-400"
            />
            {["Position works!", "The cat sat on !", "OPERA-LM v11.00!"].map((preset, idx) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setText(preset);
                  setPrefix(7);
                }}
                className="rounded border border-stone-300 bg-white px-2 py-1 font-mono text-[11px] text-stone-600 transition hover:border-stone-500 hover:text-stone-950 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-300 dark:hover:border-stone-500"
              >
                Ex {idx + 1}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-stone-700 dark:text-stone-300">
                n = <strong className="text-blue-700 dark:text-blue-400">{n}</strong>
              </span>
              <input
                type="range"
                min={1}
                max={L}
                value={n}
                onChange={(e) => setPrefix(Number(e.target.value))}
                aria-label="Prefix length"
                className="opera-slider w-28 sm:w-36"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPrefix((p) => (p >= L ? 1 : p + 1))}
                className="inline-flex items-center gap-1 rounded border border-stone-900 bg-stone-900 px-2.5 py-1 font-mono text-xs font-medium text-white transition hover:bg-stone-700 dark:border-stone-100 dark:bg-stone-100 dark:text-charcoal-950 dark:hover:bg-stone-300"
              >
                <StepForward className="h-3.5 w-3.5" />
                Step
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-2.5 py-1 font-mono text-xs text-stone-700 transition hover:border-stone-500 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-300"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? "Pause" : "Play"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setPrefix(1);
                }}
                aria-label="Reset prefix"
                className="inline-flex h-7 w-7 items-center justify-center rounded border border-stone-300 bg-white text-stone-600 hover:border-stone-500 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="p-5">
          {/* Binary Decomposition Strip */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-stone-500 dark:text-stone-400">Binary bits (n={n}):</span>
              <div className="flex items-center gap-1">
                {bits.map((b, i) => {
                  const pow = maxLevel - i;
                  const isOne = b === "1";
                  return (
                    <div
                      key={i}
                      className={`flex flex-col items-center rounded border px-2 py-0.5 font-mono text-xs ${
                        isOne
                          ? "border-blue-700 bg-blue-700 text-white dark:border-blue-400 dark:bg-blue-500"
                          : "border-stone-200 bg-paper-50 text-stone-400 dark:border-stone-800 dark:bg-charcoal-950 dark:text-stone-600"
                      }`}
                    >
                      <span className="font-semibold">{b}</span>
                      <span className={`text-[9px] ${isOne ? "text-blue-100" : "text-stone-400 dark:text-stone-600"}`}>
                        2^{pow}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="font-mono text-xs text-stone-600 dark:text-stone-300">
              Spans:{" "}
              <span className="font-semibold text-blue-700 dark:text-blue-400">
                {decomp.map((d) => `[${d.start}..${d.end}]`).join(" + ")}
              </span>
            </div>
          </div>

          <ScrollHint breakpoint="md" label="Swipe tree diagram horizontally" />
          <div className="opera-scroll-x overflow-x-auto rounded-md border border-stone-200 bg-paper-50 p-3 dark:border-stone-800 dark:bg-charcoal-950">
            <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[680px] w-full" role="img" aria-label="Dyadic Fenwick tree">
              <defs>
                <marker id="fwFoldArr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" className="fill-emerald-700 dark:fill-emerald-400" />
                </marker>
              </defs>

              {Array.from({ length: maxLevel + 1 }).map((_, k) => (
                <text
                  key={`lbl-${k}`}
                  x={10}
                  y={levelYs[k] + 4}
                  className="fill-stone-400 font-mono text-[11px] dark:fill-stone-500"
                >
                  L{k}
                </text>
              ))}

              {/* Smooth curved Bezier tree branches */}
              {Array.from({ length: maxLevel }).map((_, idxK) => {
                const k = idxK + 1;
                const count = maxSlots >> k;
                return Array.from({ length: count }).map((__, j) => {
                  const endPos = (j + 1) * (1 << k);
                  const exists = endPos <= L;
                  const built = endPos <= n;
                  const px = nodeX(k, j);
                  const py = levelYs[k];
                  const lx = nodeX(k - 1, 2 * j);
                  const rx = nodeX(k - 1, 2 * j + 1);
                  const cy = levelYs[k - 1];
                  const midY = (py + cy) / 2;
                  const isCarry = mode === "online" && carrySet.has(`${k}:${j}`);

                  return (
                    <g key={`edge-${k}-${j}`} opacity={exists ? 1 : 0.16}>
                      <path
                        d={`M ${lx} ${cy - 14} C ${lx} ${midY}, ${px} ${midY}, ${px} ${py + 14}`}
                        fill="none"
                        className={
                          isCarry
                            ? "stroke-red-700 dark:stroke-red-400"
                            : built
                            ? "stroke-blue-700/45 dark:stroke-blue-400/45"
                            : "stroke-stone-300 dark:stroke-stone-700"
                        }
                        strokeWidth={isCarry ? 2.2 : built ? 1.5 : 1}
                      />
                      <path
                        d={`M ${rx} ${cy - 14} C ${rx} ${midY}, ${px} ${midY}, ${px} ${py + 14}`}
                        fill="none"
                        className={
                          isCarry
                            ? "stroke-red-700 dark:stroke-red-400"
                            : built
                            ? "stroke-blue-700/45 dark:stroke-blue-400/45"
                            : "stroke-stone-300 dark:stroke-stone-700"
                        }
                        strokeWidth={isCarry ? 2.2 : built ? 1.5 : 1}
                      />
                    </g>
                  );
                });
              })}

              {decomp.length > 1 &&
                decomp.slice(0, -1).map((a, i) => {
                  const b = decomp[i + 1];
                  const x1 = nodeX(a.level, a.idx);
                  const y1 = levelYs[a.level];
                  const x2 = nodeX(b.level, b.idx);
                  const y2 = levelYs[b.level];
                  return (
                    <path
                      key={`fold-${i}`}
                      d={`M ${x1} ${y1 - 15} Q ${(x1 + x2) / 2} ${Math.min(y1, y2) - 28} ${x2} ${y2 - 15}`}
                      fill="none"
                      className="stroke-emerald-700 dark:stroke-emerald-400"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      markerEnd="url(#fwFoldArr)"
                    />
                  );
                })}

              {Array.from({ length: maxLevel + 1 }).map((_, k) => {
                const count = maxSlots >> k;
                const boxW = Math.min(112, Math.max(46, (innerW / maxSlots) * (1 << k) - 10));
                const boxH = k === 0 ? 36 : 26;
                return Array.from({ length: count }).map((__, j) => {
                  const startPos = j * (1 << k) + 1;
                  const endPos = (j + 1) * (1 << k);
                  const exists = endPos <= L;
                  const built = endPos <= n;
                  const key = `${k}:${j}`;
                  const isActive = activeSet.has(key);
                  const isCarry = mode === "online" && carrySet.has(key);
                  const cx = nodeX(k, j);
                  const cy = levelYs[k];
                  const foldOrder = decomp.findIndex((d) => d.level === k && d.idx === j) + 1;

                  let rectClass = "fill-white stroke-stone-300 dark:fill-charcoal-900 dark:stroke-stone-700";
                  let txtClass = "fill-stone-400 dark:fill-stone-500";

                  if (isActive && isCarry) {
                    rectClass = "fill-red-700 stroke-red-700 dark:fill-red-600 dark:stroke-red-400";
                    txtClass = "fill-white";
                  } else if (isActive) {
                    rectClass = "fill-blue-700 stroke-blue-700 dark:fill-blue-500 dark:stroke-blue-400";
                    txtClass = "fill-white";
                  } else if (isCarry) {
                    rectClass = "fill-red-50 stroke-red-700 dark:fill-red-950/60 dark:stroke-red-400";
                    txtClass = "fill-red-700 dark:fill-red-300";
                  } else if (built) {
                    rectClass = "fill-white stroke-stone-500 dark:fill-charcoal-850 dark:stroke-stone-500";
                    txtClass = "fill-stone-800 dark:fill-stone-100";
                  }

                  return (
                    <g
                      key={`node-${key}`}
                      opacity={exists ? 1 : 0.22}
                      className={k === 0 && exists ? "cursor-pointer" : ""}
                      onClick={() => k === 0 && exists && setPrefix(startPos)}
                    >
                      <rect
                        x={cx - boxW / 2}
                        y={cy - boxH / 2}
                        width={boxW}
                        height={boxH}
                        rx={4}
                        className={rectClass}
                        strokeWidth={isActive || isCarry ? 1.6 : 1}
                      />
                      {k === 0 && exists ? (
                        <>
                          <text
                            x={cx}
                            y={cy - 1}
                            textAnchor="middle"
                            className={`font-mono text-[12px] font-semibold ${txtClass}`}
                          >
                            {formatByteLabel(bytes[j])}
                          </text>
                          <text
                            x={cx}
                            y={cy + 12}
                            textAnchor="middle"
                            className={`font-mono text-[9.5px] ${
                              isActive ? "fill-white/80" : "fill-stone-400 dark:fill-stone-500"
                            }`}
                          >
                            #{bytes[j] + 3}
                          </text>
                        </>
                      ) : (
                        exists && (
                          <text
                            x={cx}
                            y={cy + 4}
                            textAnchor="middle"
                            className={`font-mono text-[11px] font-medium ${txtClass}`}
                          >
                            [{startPos}..{endPos}]
                          </text>
                        )
                      )}
                      {isActive && (
                        <g>
                          <circle
                            cx={cx + boxW / 2 - 2}
                            cy={cy - boxH / 2 + 1}
                            r={8}
                            className="fill-emerald-700 dark:fill-emerald-500"
                          />
                          <text
                            x={cx + boxW / 2 - 2}
                            y={cy - boxH / 2 + 4.5}
                            textAnchor="middle"
                            className="fill-white font-mono text-[9.5px] font-bold"
                          >
                            {foldOrder}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                });
              })}
            </svg>
          </div>

          <div className="mt-5 grid grid-cols-2 divide-y divide-stone-200 rounded-md border border-stone-200 sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-stone-800 dark:border-stone-800">
            {mode === "downsweep" ? (
              <>
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">Popcount Spans</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-blue-700 dark:text-blue-400">
                    {decomp.length} {decomp.length === 1 ? "span" : "spans"}
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500">Unique graph per length</div>
                </div>
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">Downsweep @ 1K</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    2,036 composes
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500">vs. 4,097 unshared fold</div>
                </div>
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">Parallel Depth</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-stone-900 dark:text-stone-100">
                    2 log₂(T) = 20
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500">Exact O(T) shared work</div>
                </div>
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">Byte Vocab</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-stone-900 dark:text-stone-100">
                    V = 259 IDs
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500">0..2 special, 3..258 bytes</div>
                </div>
              </>
            ) : (
              <>
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">Carry ctz({n})</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-red-700 dark:text-red-400">
                    {carryDepth} {carryDepth === 1 ? "merge" : "merges"}
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500">Carry on arriving byte #{n}</div>
                </div>
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">Fold (Cached)</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    {foldsUnshared} &rarr; {hasLeft ? 1 : 0} compose
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500">&lt; 2L amortized/byte</div>
                </div>
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">CUDA Graph Key</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-blue-700 dark:text-blue-400">
                    ({carryDepth}, {hasLeft ? "1" : "0"})
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500">Keyed on (ctz, has_left)</div>
                </div>
                <div className="p-3.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500">Frontier Held</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-stone-900 dark:text-stone-100">
                    {decomp.length} / {maxLevel + 1} slots
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500">&le;16 vectors/layer at 65K</div>
                </div>
              </>
            )}
          </div>

          {/* Annotated Equation Card */}
          <div className="mt-5">
            <EquationCard
              tex="E_k[2j] = E_{k+1}[j], \qquad E_k[2j+1] = \mathrm{Compose}\bigl(E_{k+1}[j],\, u_{k,2j}\bigr) \;\;(j \ge 1), \qquad p_t = E_0[t+1]"
              number="(0)"
              legend={[
                { symbol: "u_{k,i}", meaning: "dyadic tree node at level k, span index i", tone: "blue" },
                { symbol: "E_k[j]", meaning: "shared left-nested prefix fold of length j * 2^k", tone: "emerald" },
                { symbol: "2T - \\log_2 T - 2", meaning: "total composes/layer for T = 2^K (2,036 at 1K)", tone: "neutral" },
              ]}
            />
          </div>
        </div>
      </figure>
    </section>
  );
}
