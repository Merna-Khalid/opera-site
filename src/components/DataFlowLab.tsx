"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { EquationCard, MathInline } from "./Math";
import { ScrollHint } from "./ScrollHint";

type FlowMode = "train" | "infer";
type ModelKey = "1024x3" | "320x3";
type BlockKey =
  | "embed"
  | "stem"
  | "densestream"
  | "conv4"
  | "fenwick"
  | "diff"
  | "gdelta"
  | "ffn"
  | "head"
  | "mtp";

interface ModelConfig {
  label: string;
  params: string;
  d: number;
  L: number;
  nb: number;
  stemDim: number;
  H: number;
  P: number;
  D: number;
  v0Rank: number;
  V: number;
  Ttrain: number;
  state65k: string;
  latency: string;
}

const MODEL_CONFIGS: Record<ModelKey, ModelConfig> = {
  "1024x3": {
    label: "1024×3 (56.4M)",
    params: "56.4M",
    d: 1024,
    L: 3,
    nb: 256,
    stemDim: 352,
    H: 118,
    P: 32,
    D: 3776,
    v0Rank: 96,
    V: 259,
    Ttrain: 1024,
    state65k: "2.204 MiB fp32 (577,856 elems)",
    latency: "0.80–0.82 ms/byte (A100 CG)",
  },
  "320x3": {
    label: "320×3 (5.7M)",
    params: "5.7M",
    d: 320,
    L: 3,
    nb: 80,
    stemDim: 112,
    H: 37,
    P: 32,
    D: 1184,
    v0Rank: 32,
    V: 259,
    Ttrain: 1024,
    state65k: "Smaller rung (same O(log T) rule)",
    latency: "14 CUDA-Graph buckets",
  },
};

interface DecodePreset {
  t: number;
  label: string;
  note: string;
}

const DECODE_PRESETS: DecodePreset[] = [
  { t: 6, label: "t = 6 (ctz=0)", note: "Odd position, 1 fold compose" },
  { t: 7, label: "t = 7 (ctz=3)", note: "8th byte, 3-level carry" },
  { t: 15, label: "t = 15 (ctz=4)", note: "Power-of-2 boundary, no high" },
  { t: 1023, label: "t = 1023 (ctz=10)", note: "Full 1K window carry" },
];

function ctzInt(x: number): number {
  if (x <= 0) return 0;
  let c = 0;
  let n = x;
  while ((n & 1) === 0) {
    c += 1;
    n >>= 1;
  }
  return c;
}

interface PhaseMeta {
  id: number;
  short: string;
  trainTitle: string;
  inferTitle: string;
  layerFocus: number | "entry" | "out" | "loop";
  defaultBlock: BlockKey;
  blocks: BlockKey[];
}

const PHASES: PhaseMeta[] = [
  {
    id: 0,
    short: "01 Embed+Stem",
    trainTitle: "Byte embedding & multi-scale gated stem (L0 only)",
    inferTitle: "Single-byte lookup & ring-buffered byte stem (L0 only)",
    layerFocus: "entry",
    defaultBlock: "stem",
    blocks: ["embed", "stem"],
  },
  {
    id: 1,
    short: "02 L0 Tree",
    trainTitle: "Layer 0: sconv4, LayerNorm & O(T) Fenwick downsweep",
    inferTitle: "Layer 0: conv4 ring buffer & binary-counter carry fold",
    layerFocus: 0,
    defaultBlock: "fenwick",
    blocks: ["conv4", "fenwick"],
  },
  {
    id: 2,
    short: "03 L0 Diff+Mem",
    trainTitle: "Layer 0: prefix-diff residual & chunk-32 Gated DeltaNet (saves v⁰)",
    inferTitle: "Layer 0: sheaf_prev_prefix & fused single-step DeltaNet (saves v⁰)",
    layerFocus: 0,
    defaultBlock: "gdelta",
    blocks: ["diff", "gdelta"],
  },
  {
    id: 3,
    short: "04 L0 FFN→h¹",
    trainTitle: "Layer 0: SwiGLU FFN + peri_ffn RMSNorm → stream_hist[1]",
    inferTitle: "Layer 0: SwiGLU FFN + peri_ffn RMSNorm → h¹ vector",
    layerFocus: 0,
    defaultBlock: "ffn",
    blocks: ["ffn"],
  },
  {
    id: 4,
    short: "05 Layer 1",
    trainTitle: "Layer 1: DenseStream(h⁰,h¹), tree, diff, V0-lerp, DeltaNet & FFN → h²",
    inferTitle: "Layer 1: DenseStream mix, carry fold, V0-lerp blend, S₁ step & FFN → h²",
    layerFocus: 1,
    defaultBlock: "densestream",
    blocks: ["densestream", "conv4", "fenwick", "diff", "gdelta", "ffn"],
  },
  {
    id: 5,
    short: "06 Layer 2",
    trainTitle: "Layer 2: DenseStream(h⁰..h²), tree, diff, V0-lerp, DeltaNet & FFN → h³",
    inferTitle: "Layer 2: DenseStream mix, carry fold, V0-lerp blend, S₂ step & FFN → h³",
    layerFocus: 2,
    defaultBlock: "densestream",
    blocks: ["densestream", "conv4", "fenwick", "diff", "gdelta", "ffn"],
  },
  {
    id: 6,
    short: "07 Head",
    trainTitle: "Final stream_norm[-1] (LayerNorm) & LM Head projection (d → 259)",
    inferTitle: "Final stream_norm[-1] (LayerNorm) & LM Head logits (259 bytes)",
    layerFocus: "out",
    defaultBlock: "head",
    blocks: ["head"],
  },
  {
    id: 7,
    short: "08 Loss / Loop",
    trainTitle: "Primary CE + MTP-4 (+0.3×), grad-ckpt backward & Muon/AdamW step",
    inferTitle: "MTP-4 discarded (0 FLOPs); sample byte t+1 & replay CUDA Graph",
    layerFocus: "loop",
    defaultBlock: "mtp",
    blocks: ["mtp", "head", "embed"],
  },
];

interface InspectorSpec {
  title: string;
  scope: string;
  normInfo: string;
  trainShape: (c: ModelConfig) => string;
  inferShape: (c: ModelConfig) => string;
  tex: string;
  equations?: string[];
  gateLabel: string;
  gateBars: { name: string; range: string; fillPct: number; tone: "blue" | "emerald" | "amber" | "rose" }[];
  trainMech: string;
  inferMech: (c: ModelConfig, ctz: number, hasHigh: boolean) => string;
}

const INSPECTOR_DATA: Record<BlockKey, InspectorSpec> = {
  embed: {
    title: "Byte Embedding (word_emb)",
    scope: "Entry · pe_mode = 'none'",
    normInfo: "No positional encoding added; Fenwick tree encodes structure",
    trainShape: (c) => `[B, ${c.Ttrain}] → [B, ${c.Ttrain}, ${c.d}]`,
    inferShape: (c) => `[1] (meta_gpu[0]) → [${c.d}]`,
    tex: "e_t = W_{\\text{emb}}[b_t], \\quad V = 259 \\; (256\\text{ UTF-8 bytes} + 3\\text{ special})",
    gateLabel: "Embedding lookup only (no learned PE or RoPE table)",
    gateBars: [{ name: "Lookup", range: "259 rows", fillPct: 45, tone: "blue" }],
    trainMech:
      "Parallel gather over the full 1,024-byte batch tensor. Trained with AdamW (lr = 1e-3); no sinusoidal or rotary phase tables.",
    inferMech: (c) =>
      `Dynamic index_select(0, _step_meta_gpu[0:1]) inside CUDA Graph so token ID is never baked as a Python int ([${c.d}] vector).`,
  },
  stem: {
    title: "Multi-Scale Gated Byte Stem",
    scope: "Pre-Block Entry · L0 ONLY",
    normInfo: "byte_stem_norm: RMSNorm_d · peri_stem_norm: RMSNorm_d (init 1/√3L)",
    trainShape: (c) => `[B, ${c.Ttrain}, ${c.d}] → 2×[B, ${c.Ttrain}, ${c.stemDim}] → [B, ${c.Ttrain}, ${c.d}]`,
    inferShape: (c) => `[${c.d}] → (u_s, v_s): 2×[${c.stemDim}] → h^(0): [${c.d}]`,
    tex: "u_c = u_s + \\mathrm{DWConv}_3(u_s), \\qquad v_c = v_s + \\mathrm{DWConv}_5(v_s)",
    equations: [
      "u_c = u_s + \\mathrm{DWConv}_3(u_s), \\qquad v_c = v_s + \\mathrm{DWConv}_5(v_s)",
      "h^{(0)} = e_t + \\mathrm{RMS}_{\\text{peri}}\\!\\bigl(W_{\\text{out}}(\\mathrm{SiLU}(u_c)\\odot v_c)\\bigr)",
    ],
    gateLabel: "Multiplicative SwiGLU-style n-gram gate SiLU(u_c) ⊙ v_c",
    gateBars: [
      { name: "DWConv₃(u)", range: "3-byte local", fillPct: 58, tone: "amber" },
      { name: "DWConv₅(v)", range: "5-byte local", fillPct: 74, tone: "amber" },
      { name: "SiLU(u)⊙v", range: "unbounded", fillPct: 84, tone: "blue" },
    ],
    trainMech:
      "Parallel causal depthwise convs (k=3 and k=5) fuse character n-grams before Layer 0 sees the stream. h^(0) seeds stream_hist[0].",
    inferMech: (c) =>
      `In-place ring buffers bstem_uhist [3, ${c.stemDim}] and bstem_vhist [5, ${c.stemDim}] shift by one row per decoded byte.`,
  },
  densestream: {
    title: "Convex DenseStream Highway",
    scope: "Layers ℓ ≥ 1 (bypassed at ℓ = 0)",
    normInfo: "No extra norm inside mix; convex softmax weights keep norm bounded",
    trainShape: (c) => `{(ℓ+1) × [B, ${c.Ttrain}, ${c.d}]} → [B, ${c.Ttrain}, ${c.d}]`,
    inferShape: (c) => `shist[0..ℓ] ([${c.d}] each) → [${c.d}]`,
    tex: "h^{(\\ell)}_{\\text{in}} = \\sum_{j=0}^{\\ell} \\mathrm{softmax}(\\alpha^{(\\ell)})_j\\, h^{(j)}, \\qquad \\ell \\in \\{1, 2\\}",
    gateLabel: "Simplex-normalized cross-layer mixture weights",
    gateBars: [
      { name: "softmax(α)", range: "Σ w_j = 1", fillPct: 100, tone: "blue" },
    ],
    trainMech:
      "Reads stream_hist[0..ℓ] (post-stem h^(0) plus prior layer outputs) via learned softmax(α^(ℓ)) weights (DenseFormer-style).",
    inferMech: (c) =>
      `Accumulates pre-computed fp32/bf16 weights ds_w[ℓ-1] over the current step's local shist list ([${c.d}] each; 0 cross-step buffer).`,
  },
  conv4: {
    title: "4-Tap Stream Conv & Tree Input Norm",
    scope: "Every Layer (ℓ = 0, 1, 2)",
    normInfo: "tree_in_norm: full-vector LayerNorm_d before tree leaf entry",
    trainShape: (c) => `[B, ${c.Ttrain}, ${c.d}] → DWConv₄ → LayerNorm_d → x_leaf`,
    inferShape: (c) => `[${c.d}] + sconv_hist[ℓ] [4, ${c.d}] → LayerNorm_d`,
    tex: "x_{\\text{leaf}} = \\mathrm{LayerNorm}_d\\!\\bigl(x + \\mathrm{DWConv}_4(x)\\bigr)",
    gateLabel: "Residual causal 4-tap filter + full-vector LayerNorm",
    gateBars: [
      { name: "sconv₄", range: "4-byte tap", fillPct: 64, tone: "amber" },
      { name: "LayerNorm_d", range: "unit var", fillPct: 80, tone: "blue" },
    ],
    trainMech:
      "Parallel causal_dwconv kernel (k=4) across all T=1,024 positions; full-vector LayerNorm bounds leaf magnitudes for the Fenwick tree.",
    inferMech: (c) =>
      `Shifts sconv_hist[ℓ] [4, ${c.d}] in-place per step, computes weighted sum over 4 prior stream states, then applies LayerNorm_d.`,
  },
  fenwick: {
    title: "4D Block-Gated Dyadic Fenwick Tree",
    scope: "Every Layer (ℓ = 0, 1, 2) · node_product = 'none'",
    normInfo: "Full-vector LayerNorm_d before overflow-safe φ(z)",
    trainShape: (c) => `${c.nb} blocks × (1+3) = ${c.d}ch · 2,036 composes/layer`,
    inferShape: (c) => `_pend_buf[ℓ, 0..c] + _fold_buf[ℓ, hi] ([${c.d}] each)`,
    tex: "(g_0, g_1) = \\sigma\\bigl(W_g[h_L;h_R]+b_g\\bigr) \\in (0,1)^{2\\times n_b}",
    equations: [
      "(g_0, g_1) = \\sigma\\bigl(W_g[h_L;h_R]+b_g\\bigr) \\in (0,1)^{2\\times n_b}",
      "h_p = \\phi\\!\\bigl(\\mathrm{LN}_d([g_0 s_L + g_1 s_R,\\; R_O(g_0 R_L v_L + g_1 R_R v_R)])\\bigr)",
    ],
    gateLabel: "Asymmetric child gates (g₀, g₁) + unbounded φ(z) = tanh(z)+0.1z",
    gateBars: [
      { name: "g₀, g₁ = σ", range: "(0, 1)^(2×n_b)", fillPct: 72, tone: "emerald" },
      { name: "φ(z)", range: "tanh(z)+0.1z", fillPct: 88, tone: "amber" },
    ],
    trainMech:
      "Bottom-up upsweep (1,023 composes) + O(T) shared top-down downsweep (1,013 composes) across 2 log₂(T) = 20 parallel tree levels per layer.",
    inferMech: (_c, ctz, hasHigh) =>
      `Binary-counter step: c = ctz(t+1) = ${ctz} carry compose${ctz === 1 ? "" : "s"} + ${hasHigh ? "1 cached fold compose" : "0 fold compose (power-of-2)"} = ${ctz + (hasHigh ? 1 : 0)} total ops/layer (14 CUDA-Graph buckets).`,
  },
  diff: {
    title: "Causal Prefix-Difference (sheaf_seq)",
    scope: "Every Layer (ℓ = 0, 1, 2)",
    normInfo: "peri_tree_norm: RMSNorm_d (1/√3L) · hmem_frame_norm: RMSNorm_d",
    trainShape: (c) => `cat(p_t, x_leaf − p_{t-1}): [B, ${c.Ttrain}, ${c.d}] → u_mem`,
    inferShape: (c) => `_pair_buf [${2 * c.d}] → mix_cob_W → RMSNorm → [${c.d}]`,
    tex: "\\text{frame}_t = \\mathrm{RMS}_{\\text{tree}}\\!\\bigl(W_{\\text{mix}} p_t + W_{\\text{cob}}(x_t - p_{t-1})\\bigr)",
    equations: [
      "\\text{frame}_t = \\mathrm{RMS}_{\\text{tree}}\\!\\bigl(W_{\\text{mix}} p_t + W_{\\text{cob}}(x_t - p_{t-1})\\bigr)",
      "u_{\\text{mem}} = \\mathrm{RMS}_{\\text{frame}}(x_t + \\text{frame}_t)",
    ],
    gateLabel: "Unconstrained learned mix + coboundary discrepancy residual",
    gateBars: [
      { name: "W_mix p_t", range: "prefix frame", fillPct: 68, tone: "blue" },
      { name: "W_cob Δ", range: "x_t − p_{t-1}", fillPct: 78, tone: "rose" },
    ],
    trainMech:
      "Parallel right-shift constructs p_{t-1} = [0, p_{1:T-1}]. Residual x_frame = x + frame_u feeds directly into Gated DeltaNet.",
    inferMech: (c) =>
      `Reads 1-slot buffer sheaf_prev_prefix[ℓ] [${c.d}], writes new p_t in-place, and multiplies fused mix_cob_W over [p_t; x_leaf − p_{t-1}].`,
  },
  gdelta: {
    title: "Rank-32 Gated DeltaNet + V0-lerp",
    scope: "Every Layer (L0 writes v⁰; L1–L2 blend via V0-lerp)",
    normInfo: "hmem_norm: LayerNorm_{HP} · peri_mix_norm: RMSNorm_d (1/√3L)",
    trainShape: (c) => `S_t: [B, ${c.H}, 32, 32] · D = ${c.D} · chunk-32 WY scan`,
    inferShape: (c) => `hmem_M[ℓ] [${c.H}, 32, 32] + kprev [${c.H}, 32] + yhist [4, ${2 * c.D}]`,
    tex: "S_t = a_t S_{t-1}(I_{32} - \\beta_t k_{t-1}k_{t-1}^\\top) + \\beta_t v_t k_{t-1}^\\top",
    equations: [
      "a_t, \\beta_t \\in (0,1)^H, \\qquad q_t = k_t = \\tilde{k}_t / \\|\\tilde{k}_t\\|_2",
      "S_t = a_t S_{t-1}(I_{32} - \\beta_t k_{t-1}k_{t-1}^\\top) + \\beta_t v_t k_{t-1}^\\top, \\qquad r_t = S_t k_t",
    ],
    gateLabel: "Decay a_t, strict-contraction erase β_t, V0-lerp g_v0 & L₂(k)",
    gateBars: [
      { name: "a_t = σ", range: "(0, 1)^H decay", fillPct: 86, tone: "amber" },
      { name: "β_t = σ", range: "(0, 1)^H erase", fillPct: 68, tone: "rose" },
      { name: "g_v0 = σ", range: "L≥1 v⁰ lerp", fillPct: 54, tone: "emerald" },
    ],
    trainMech:
      "Flash-OPERA v3.1 chunk-32 WY Triton scan (32 chunks × 32 bytes, 0 Sbuf HBM workspace in backward). Layer 0 saves v^(0); L1–L2 blend via bottleneck rank v0_rank.",
    inferMech: (c) =>
      `Single fused Triton step updates S_t [${c.H}×32×32] in-place with lagged k_{t-1} and reads r_t = S_t k_t. v^(0) sits in _v0_buf [${c.H}, 32].`,
  },
  ffn: {
    title: "SwiGLU FFN + Peri-LN",
    scope: "Every Layer (ℓ = 0, 1, 2) · ffn_dim = d",
    normInfo: "ffn_norm: LayerNorm_d · peri_ffn_norm: RMSNorm_d (ffn_out init 1/√2L)",
    trainShape: (c) => `[B, ${c.Ttrain}, ${c.d}] → 2×[B, ${c.Ttrain}, ${c.d}] → [B, ${c.Ttrain}, ${c.d}]`,
    inferShape: (c) => `[${c.d}] → (fu, fv): 2×[${c.d}] → h^(ℓ+1): [${c.d}]`,
    tex: "u = \\mathrm{LN}_d(h_{\\text{mid}})",
    equations: [
      "u = \\mathrm{LN}_d(h_{\\text{mid}})",
      "h^{(\\ell+1)} = h_{\\text{mid}} + \\mathrm{RMS}_{\\text{ffn}}\\!\\bigl(W_{\\text{down}}(\\mathrm{SiLU}(W_{\\text{gate}} u) \\odot W_{\\text{up}} u)\\bigr)",
    ],
    gateLabel: "SwiGLU multiplicative channel gate SiLU(fu) ⊙ fv",
    gateBars: [{ name: "SiLU(fu)⊙fv", range: "ffn_dim = d", fillPct: 82, tone: "blue" }],
    trainMech:
      "Parallel GEMMs (Muon optimizer on hidden 2D matrices); layer output appends to stream_hist for downstream DenseStream layers.",
    inferMech: (c) =>
      `Stateless fused linear ffn_in ([${c.d}] → [${2 * c.d}]), SiLU multiply, ffn_out, and peri_ffn RMSNorm added onto the residual vector.`,
  },
  head: {
    title: "Final StreamNorm & LM Head",
    scope: "Post-Layer 2",
    normInfo: "stream_norm[-1]: full-vector LayerNorm_d",
    trainShape: (c) => `[B, ${c.Ttrain}, ${c.d}] → [B, ${c.Ttrain}, ${c.V}]`,
    inferShape: (c) => `[${c.d}] → _logits_buf [${c.V}]`,
    tex: "z_t = W_{\\text{head}}\\,\\mathrm{LayerNorm}_d(h^{(3)}_t) \\in \\mathbb{R}^{259}",
    gateLabel: "Normalized projection to raw UTF-8 byte logits (V = 259)",
    gateBars: [{ name: "LM Head", range: "259 logits", fillPct: 76, tone: "blue" }],
    trainMech:
      "Training computes next-byte cross-entropy CE_{t+1} across all 1,024 positions in parallel alongside auxiliary MTP-4 heads.",
    inferMech: (c) =>
      `Writes logits into static _logits_buf [${c.V}] inside the captured CUDA Graph; caller samples byte t+1 and loops back.`,
  },
  mtp: {
    title: "MTP-4 Aux Heads (Train) / Loop (Infer)",
    scope: "Training-Only Loss · Discarded at Inference",
    normInfo: "0 inference FLOPs · 0 bytes of inference state",
    trainShape: (c) => `Primary CE_{t+1} + 3 aux heads CE_{t+2..t+4} ([B, ${c.Ttrain}, ${c.V}])`,
    inferShape: () => "MTP-4 dropped; byte t+1 → word_emb",
    tex: "\\mathcal{L}_{\\text{train}} = \\mathrm{CE}_{t+1} + 0.3\\,\\frac{1}{3}\\sum_{k=1}^{3} \\mathrm{CE}_{t+1+k}",
    gateLabel: "Auxiliary multi-token supervision vs. autoregressive feedback",
    gateBars: [
      { name: "CE_{t+1}", range: "weight 1.0", fillPct: 100, tone: "blue" },
      { name: "MTP-4 aux", range: "weight 0.3 (train)", fillPct: 30, tone: "amber" },
    ],
    trainMech:
      "Backpropagates with layer-level gradient checkpointing. Muon (lr = 0.02, wd = 0.01) updates hidden 2D matrices + fusion_gate + rot_free; AdamW (1e-3) updates embeddings/norms/convs. Final 20% tail SWA averages weights.",
    inferMech: (c) =>
      `MTP-4 heads are stripped completely. Sampled byte t+1 feeds directly back into word_emb; full 65K state is ${c.state65k}.`,
  },
};

const BAR_COLORS: Record<string, string> = {
  blue: "bg-blue-700 dark:bg-blue-400",
  emerald: "bg-emerald-700 dark:bg-emerald-400",
  amber: "bg-amber-600 dark:bg-amber-400",
  rose: "bg-rose-700 dark:bg-rose-400",
};

interface LaneCoords {
  idx: number;
  top: number;
  height: number;
  resY: number;
  midY: number;
  botY: number;
}

const LANES: LaneCoords[] = [
  { idx: 0, top: 44, height: 152, resY: 70, midY: 132, botY: 196 },
  { idx: 1, top: 232, height: 152, resY: 258, midY: 320, botY: 384 },
  { idx: 2, top: 420, height: 152, resY: 446, midY: 508, botY: 572 },
];

const COLS = {
  ds: { x: 198, w: 84 },
  conv: { x: 298, w: 88 },
  tree: { x: 402, w: 142 },
  diff: { x: 560, w: 118 },
  gdelta: { x: 694, w: 156 },
  ffn: { x: 866, w: 116 },
};

export function DataFlowLab() {
  const [mode, setMode] = useState<FlowMode>("train");
  const [modelKey, setModelKey] = useState<ModelKey>("1024x3");
  const [decodeStep, setDecodeStep] = useState<number>(7);
  const [phaseIdx, setPhaseIdx] = useState<number>(2);
  const [selectedBlock, setSelectedBlock] = useState<BlockKey>("gdelta");
  const [playing, setPlaying] = useState<boolean>(false);

  const cfg = MODEL_CONFIGS[modelKey];
  const phase = PHASES[phaseIdx];
  const inspector = INSPECTOR_DATA[selectedBlock];

  const ctz = useMemo(() => ctzInt(decodeStep + 1), [decodeStep]);
  const hasHigh = useMemo(() => ((decodeStep + 1) & ~((1 << ctz) - 1)) !== 1 << ctz, [decodeStep, ctz]);
  const treeOpsPerLayer = ctz + (hasHigh ? 1 : 0);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setPhaseIdx((prev) => {
        const next = (prev + 1) % PHASES.length;
        setSelectedBlock(PHASES[next].defaultBlock);
        return next;
      });
    }, 2400);
    return () => window.clearInterval(timer);
  }, [playing]);

  const handlePhaseChange = (idx: number) => {
    setPlaying(false);
    setPhaseIdx(idx);
    setSelectedBlock(PHASES[idx].defaultBlock);
  };

  const handleBlockClick = (blk: BlockKey, lane?: number) => {
    setPlaying(false);
    setSelectedBlock(blk);
    if (blk === "embed" || blk === "stem") setPhaseIdx(0);
    else if (blk === "head") setPhaseIdx(6);
    else if (blk === "mtp") setPhaseIdx(7);
    else if (lane === 1) setPhaseIdx(4);
    else if (lane === 2) setPhaseIdx(5);
    else if (blk === "conv4" || blk === "fenwick") setPhaseIdx(1);
    else if (blk === "diff" || blk === "gdelta") setPhaseIdx(2);
    else if (blk === "ffn") setPhaseIdx(3);
  };

  const isTrain = mode === "train";
  const activeBlocks = new Set<BlockKey>(phase.blocks);

  const isNodeHighlighted = (blk: BlockKey, lane?: number) => {
    if (selectedBlock === blk && (lane === undefined || phase.layerFocus === lane)) return "selected";
    if (activeBlocks.has(blk) && (lane === undefined || phase.layerFocus === lane)) return "phase";
    return "idle";
  };

  const nodeBoxClass = (state: "selected" | "phase" | "idle", accent: "blue" | "emerald" | "amber" | "rose" | "neutral") => {
    if (state === "selected") {
      if (accent === "emerald") return "fill-emerald-700/15 stroke-emerald-700 dark:fill-emerald-400/15 dark:stroke-emerald-400";
      if (accent === "amber") return "fill-amber-600/15 stroke-amber-600 dark:fill-amber-400/15 dark:stroke-amber-400";
      if (accent === "rose") return "fill-rose-700/15 stroke-rose-700 dark:fill-rose-400/15 dark:stroke-rose-400";
      return "fill-blue-700/10 stroke-blue-700 dark:fill-blue-400/15 dark:stroke-blue-400";
    }
    if (state === "phase") {
      return "fill-blue-700/5 stroke-blue-700/70 dark:fill-blue-400/10 dark:stroke-blue-400/70";
    }
    return "fill-white stroke-stone-300 hover:stroke-stone-500 dark:fill-charcoal-900 dark:stroke-stone-700 dark:hover:stroke-stone-500";
  };

  const denseRailActive = phase.layerFocus === 1 || phase.layerFocus === 2 || selectedBlock === "densestream";
  const v0RailActive = phase.layerFocus === 1 || phase.layerFocus === 2 || selectedBlock === "gdelta";
  const loopRailActive = phase.layerFocus === "loop";

  return (
    <section id="dataflow" className="mx-auto max-w-6xl px-5 pt-14 sm:px-8">
      <div className="max-w-3xl">
        <div className="font-mono text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Section 1.3 · End-to-End Execution Trace
        </div>
        <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">
          How Data &amp; Gates Flow Through Every Layer
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-stone-600 dark:text-stone-300">
          Switch between <strong className="font-semibold text-stone-900 dark:text-stone-100">parallel training</strong>{" "}
          (<MathInline tex="T = 1024" /> with shared <MathInline tex="O(T)" /> downsweep, chunk-32 WY scan, and{" "}
          <code className="rounded bg-stone-200/70 px-1 py-0.5 font-mono text-xs dark:bg-stone-800">MTP-4</code>) and{" "}
          <strong className="font-semibold text-stone-900 dark:text-stone-100">Flash-Decoder inference</strong> (single-byte
          step with in-place ring buffers, <MathInline tex="\mathrm{ctz}(t+1)" /> carry folds, and CUDA-Graph replay).
          Click any block or step through the 8 phases below.
        </p>
      </div>

      <figure className="mt-8 overflow-hidden rounded-lg border border-stone-300/80 bg-white shadow-[0_2px_10px_rgba(20,20,19,0.03)] dark:border-stone-800 dark:bg-charcoal-900 dark:shadow-none">
        {/* Header & Mode Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 bg-paper-50/80 px-5 py-4 dark:border-stone-800 dark:bg-charcoal-950/60">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Figure 1.5 · Verified Against opera_lm/model.py &amp; incremental.py
            </div>
            <div className="mt-0.5 text-sm font-semibold text-stone-900 dark:text-stone-100">
              {isTrain ? phase.trainTitle : phase.inferTitle}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Train / Inference Toggle */}
            <div className="flex max-w-full flex-wrap rounded-md border border-stone-300 bg-paper-100 p-0.5 dark:border-stone-700 dark:bg-charcoal-900">
              <button
                type="button"
                onClick={() => setMode("train")}
                className={`rounded px-3 py-1.5 text-xs font-medium transition ${
                  isTrain
                    ? "bg-blue-700 text-white shadow-sm dark:bg-blue-500"
                    : "text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
                }`}
              >
                Training (T=1024)
              </button>
              <button
                type="button"
                onClick={() => setMode("infer")}
                className={`rounded px-3 py-1.5 text-xs font-medium transition ${
                  !isTrain
                    ? "bg-emerald-700 text-white shadow-sm dark:bg-emerald-500"
                    : "text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
                }`}
              >
                Inference (T=1)
              </button>
            </div>

            {/* Config Toggle */}
            <div className="flex max-w-full flex-wrap rounded-md border border-stone-300 bg-paper-100 p-0.5 dark:border-stone-700 dark:bg-charcoal-900">
              {(["1024x3", "320x3"] as ModelKey[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setModelKey(k)}
                  className={`rounded px-2.5 py-1.5 font-mono text-[11px] font-medium transition ${
                    modelKey === k
                      ? "bg-white text-stone-950 shadow-sm dark:bg-charcoal-800 dark:text-white"
                      : "text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100"
                  }`}
                >
                  {MODEL_CONFIGS[k].label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Phase Stepper + Optional Decode Step Picker */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-paper-50/40 px-5 py-3 dark:border-stone-800 dark:bg-charcoal-950/30">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-stone-800 hover:bg-paper-100 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-100 dark:hover:bg-charcoal-800"
              aria-label={playing ? "Pause trace" : "Play trace"}
            >
              {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {playing ? "Pause" : "Trace"}
            </button>
            <button
              type="button"
              onClick={() => handlePhaseChange((phaseIdx - 1 + PHASES.length) % PHASES.length)}
              className="rounded border border-stone-300 bg-white p-1 text-stone-600 hover:text-stone-950 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-400 dark:hover:text-white"
              aria-label="Previous phase"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handlePhaseChange((phaseIdx + 1) % PHASES.length)}
              className="rounded border border-stone-300 bg-white p-1 text-stone-600 hover:text-stone-950 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-400 dark:hover:text-white"
              aria-label="Next phase"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>

            <div className="ml-1 flex flex-wrap gap-1">
              {PHASES.map((p) => {
                const active = p.id === phaseIdx;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePhaseChange(p.id)}
                    className={`rounded px-2 py-1 font-mono text-[10.5px] transition ${
                      active
                        ? isTrain
                          ? "bg-blue-700 font-semibold text-white dark:bg-blue-500"
                          : "bg-emerald-700 font-semibold text-white dark:bg-emerald-500"
                        : "bg-paper-100 text-stone-600 hover:bg-stone-200/80 dark:bg-charcoal-850 dark:text-stone-400 dark:hover:bg-charcoal-800"
                    }`}
                  >
                    {p.short}
                  </button>
                );
              })}
            </div>
          </div>

          {!isTrain && (
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10.5px]">
              <span className="text-stone-500 dark:text-stone-400">Decode step:</span>
              {DECODE_PRESETS.map((pr) => (
                <button
                  key={pr.t}
                  type="button"
                  onClick={() => setDecodeStep(pr.t)}
                  title={pr.note}
                  className={`rounded border px-2 py-0.5 transition ${
                    decodeStep === pr.t
                      ? "border-emerald-700 bg-emerald-700/15 font-semibold text-emerald-800 dark:border-emerald-400 dark:bg-emerald-400/15 dark:text-emerald-300"
                      : "border-stone-300 bg-white text-stone-600 hover:border-stone-500 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-400"
                  }`}
                >
                  {pr.label}
                </button>
              ))}
              <span className="ml-1 rounded bg-emerald-700/10 px-2 py-0.5 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300">
                bucket ({ctz}, {hasHigh ? "1" : "0"}) · {treeOpsPerLayer} op{treeOpsPerLayer === 1 ? "" : "s"}/L
              </span>
            </div>
          )}
        </div>

        {/* Full-Network Multi-Layer SVG */}
        <div className="bg-paper-50/70 px-4 pt-3 dark:bg-charcoal-950/70 lg:hidden">
          <ScrollHint breakpoint="lg" label="Swipe full 3-layer diagram horizontally" />
        </div>
        <div className="opera-scroll-x overflow-x-auto bg-paper-50/70 p-4 dark:bg-charcoal-950/70">
          <svg
            viewBox="0 0 1160 688"
            className="min-w-[920px] w-full"
            role="img"
            aria-label="End-to-end OPERA multi-layer data and activation gate flow diagram"
          >
            <defs>
              <marker id="dfArrMuted" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" className="fill-stone-400 dark:fill-stone-500" />
              </marker>
              <marker id="dfArrBlue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" className="fill-blue-700 dark:fill-blue-400" />
              </marker>
              <marker id="dfArrEmerald" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" className="fill-emerald-700 dark:fill-emerald-400" />
              </marker>
              <marker id="dfArrRose" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" className="fill-rose-700 dark:fill-rose-400" />
              </marker>
            </defs>

            {/* Top Column Labels */}
            <text x={72} y={24} textAnchor="middle" className="fill-stone-500 font-mono text-[9px] uppercase tracking-wider dark:fill-stone-400">
              Entry (L0 Only)
            </text>
            <text x={590} y={24} textAnchor="middle" className="fill-stone-500 font-mono text-[9px] uppercase tracking-wider dark:fill-stone-400">
              {isTrain
                ? `3-Layer Serial Backbone (sheaf_seq) · Parallel [B, T=${cfg.Ttrain}, d=${cfg.d}]`
                : `3-Layer Serial Backbone (sheaf_seq) · Single-Step Flash-Decoder [d=${cfg.d}]`}
            </text>
            <text x={1084} y={24} textAnchor="middle" className="fill-stone-500 font-mono text-[9px] uppercase tracking-wider dark:fill-stone-400">
              Head &amp; Objective
            </text>

            {/* ============ LEFT ENTRY COLUMN ============ */}
            {/* UTF-8 Bytes Input */}
            <rect
              x={14}
              y={44}
              width={116}
              height={46}
              rx={5}
              className="fill-white stroke-stone-300 dark:fill-charcoal-900 dark:stroke-stone-700"
              strokeWidth={1.2}
            />
            <text x={72} y={63} textAnchor="middle" className="fill-stone-800 text-[10.5px] font-semibold dark:fill-stone-100">
              {isTrain ? "UTF-8 Batch Bytes" : `Byte b_t (t=${decodeStep})`}
            </text>
            <text x={72} y={79} textAnchor="middle" className="fill-stone-500 font-mono text-[8.5px] dark:fill-stone-400">
              {isTrain ? `[B, ${cfg.Ttrain}] · V=${cfg.V}` : `[1] · V=${cfg.V} raw`}
            </text>

            <line
              x1={72}
              y1={90}
              x2={72}
              y2={106}
              className={phase.layerFocus === "entry" ? "opera-flow-line stroke-blue-700 dark:stroke-blue-400" : "stroke-stone-400 dark:stroke-stone-600"}
              strokeWidth={1.5}
              markerEnd={phase.layerFocus === "entry" ? "url(#dfArrBlue)" : "url(#dfArrMuted)"}
            />

            {/* word_emb */}
            <g className="cursor-pointer" onClick={() => handleBlockClick("embed")}>
              <rect
                x={14}
                y={108}
                width={116}
                height={52}
                rx={5}
                className={nodeBoxClass(isNodeHighlighted("embed"), "blue")}
                strokeWidth={selectedBlock === "embed" ? 2 : 1.2}
              />
              <text x={72} y={127} textAnchor="middle" className="fill-stone-900 text-[10.5px] font-semibold dark:fill-stone-100">
                word_emb
              </text>
              <text x={72} y={142} textAnchor="middle" className="fill-stone-500 font-mono text-[8.5px] dark:fill-stone-400">
                {cfg.V} → {cfg.d}
              </text>
              <text x={72} y={154} textAnchor="middle" className="fill-blue-700 font-mono text-[8px] dark:fill-blue-400">
                pe_mode=&apos;none&apos;
              </text>
            </g>

            <line
              x1={72}
              y1={160}
              x2={72}
              y2={176}
              className={phase.layerFocus === "entry" ? "opera-flow-line stroke-blue-700 dark:stroke-blue-400" : "stroke-stone-400 dark:stroke-stone-600"}
              strokeWidth={1.5}
              markerEnd={phase.layerFocus === "entry" ? "url(#dfArrBlue)" : "url(#dfArrMuted)"}
            />

            {/* Byte Stem L0 Only */}
            <g className="cursor-pointer" onClick={() => handleBlockClick("stem")}>
              <rect
                x={14}
                y={178}
                width={116}
                height={102}
                rx={5}
                className={nodeBoxClass(isNodeHighlighted("stem"), "amber")}
                strokeWidth={selectedBlock === "stem" ? 2 : 1.2}
                strokeDasharray="4 2"
              />
              <rect x={24} y={185} width={44} height={13} rx={3} className="fill-amber-600/15 dark:fill-amber-400/15" />
              <text x={46} y={194.5} textAnchor="middle" className="fill-amber-800 font-mono text-[7.5px] font-semibold dark:fill-amber-300">
                L0 ONLY
              </text>
              <text x={72} y={211} textAnchor="middle" className="fill-stone-900 text-[10.5px] font-semibold dark:fill-stone-100">
                Byte Stem
              </text>
              <text x={72} y={224} textAnchor="middle" className="fill-stone-500 font-mono text-[8px] dark:fill-stone-400">
                RMS → d_s={cfg.stemDim}
              </text>
              <text x={72} y={236} textAnchor="middle" className="fill-stone-500 font-mono text-[8px] dark:fill-stone-400">
                {isTrain ? "DWConv 3 / 5" : "ring buf 3 / 5"}
              </text>
              <rect x={24} y={244} width={96} height={16} rx={3} className="fill-amber-600/15 stroke-amber-600/40 dark:fill-amber-400/15 dark:stroke-amber-400/40" strokeWidth={0.8} />
              <text x={72} y={255} textAnchor="middle" className="fill-amber-800 font-mono text-[8px] font-semibold dark:fill-amber-300">
                Gate: SiLU(u) ⊙ v
              </text>
              <text x={72} y={273} textAnchor="middle" className="fill-stone-500 font-mono text-[7.5px] dark:fill-stone-400">
                peri_stem RMS + e_t
              </text>
            </g>

            {/* h^(0) badge on left rail */}
            <circle cx={154} cy={229} r={4} className="fill-blue-700 dark:fill-blue-400" />
            <text x={144} y={247} textAnchor="end" className="fill-blue-700 font-mono text-[8px] font-semibold dark:fill-blue-400">
              h⁰
            </text>

            {/* ============ CROSS-LAYER DENSESTREAM RAILS (BLUE) ============ */}
            {/* ByteStem -> h^(0) node */}
            <line
              x1={130}
              y1={229}
              x2={154}
              y2={229}
              className={phase.layerFocus === "entry" || denseRailActive ? "opera-flow-line stroke-blue-700 dark:stroke-blue-400" : "stroke-blue-700/50 dark:stroke-blue-400/50"}
              strokeWidth={1.6}
            />
            {/* h^(0) rail -> L0 entry (132), L1 DenseStream (314), L2 DenseStream (502) */}
            <path
              d="M 154 229 L 154 132 L 195 132"
              fill="none"
              className={phase.layerFocus === "entry" ? "opera-flow-line stroke-blue-700 dark:stroke-blue-400" : "stroke-blue-700/60 dark:stroke-blue-400/60"}
              strokeWidth={1.6}
              markerEnd="url(#dfArrBlue)"
            />
            <path
              d="M 154 229 L 154 502 L 195 502"
              fill="none"
              className={denseRailActive ? "opera-flow-line stroke-blue-700 dark:stroke-blue-400" : "stroke-blue-700/45 dark:stroke-blue-400/45"}
              strokeWidth={1.4}
              markerEnd="url(#dfArrBlue)"
            />
            <line
              x1={154}
              y1={312}
              x2={195}
              y2={312}
              className={denseRailActive ? "opera-flow-line stroke-blue-700 dark:stroke-blue-400" : "stroke-blue-700/45 dark:stroke-blue-400/45"}
              strokeWidth={1.4}
              markerEnd="url(#dfArrBlue)"
            />

            {/* h^(1) rail: L0 SwiGLU out -> gap y=210 -> x=169 -> L1 (328) & L2 (518) */}
            <path
              d="M 982 132 L 992 132 L 992 210 L 169 210 L 169 518 L 195 518"
              fill="none"
              className={phase.layerFocus === 0 || phase.layerFocus === 1 || phase.layerFocus === 2 ? "opera-flow-line-slow stroke-blue-700/75 dark:stroke-blue-400/75" : "stroke-blue-700/40 dark:stroke-blue-400/40"}
              strokeWidth={1.3}
              markerEnd="url(#dfArrBlue)"
            />
            <line
              x1={169}
              y1={328}
              x2={195}
              y2={328}
              className={phase.layerFocus === 1 ? "opera-flow-line stroke-blue-700 dark:stroke-blue-400" : "stroke-blue-700/40 dark:stroke-blue-400/40"}
              strokeWidth={1.3}
              markerEnd="url(#dfArrBlue)"
            />
            <text x={542} y={206} textAnchor="middle" className="fill-blue-700/80 font-mono text-[8px] dark:fill-blue-400/80">
              DenseStream: h¹ → stream_hist[1] (feeds L1, L2)
            </text>

            {/* h^(2) rail: L1 SwiGLU out -> gap y=398 -> x=183 -> L2 (534) */}
            <path
              d="M 982 320 L 992 320 L 992 398 L 183 398 L 183 534 L 195 534"
              fill="none"
              className={phase.layerFocus === 1 || phase.layerFocus === 2 ? "opera-flow-line-slow stroke-blue-700/75 dark:stroke-blue-400/75" : "stroke-blue-700/40 dark:stroke-blue-400/40"}
              strokeWidth={1.3}
              markerEnd="url(#dfArrBlue)"
            />
            <text x={542} y={394} textAnchor="middle" className="fill-blue-700/80 font-mono text-[8px] dark:fill-blue-400/80">
              DenseStream: h² → stream_hist[2] (feeds L2)
            </text>

            {/* ============ CROSS-LAYER V0-LERP RAIL (EMERALD DASHED, ZERO CROSSINGS) ============ */}
            {/* L0 DeltaNet bottom (x=820, under save v⁰ chip) -> y=223 -> x=1004 vertical -> L1 & L2 g_v0 ports */}
            <path
              d="M 820 182 L 820 223 L 1004 223 L 1004 411 L 820 411 L 820 466"
              fill="none"
              strokeDasharray="4 3"
              className={v0RailActive ? "opera-flow-line stroke-emerald-700 dark:stroke-emerald-400" : "stroke-emerald-700/45 dark:stroke-emerald-400/45"}
              strokeWidth={1.4}
              markerEnd="url(#dfArrEmerald)"
            />
            {/* Tap from y=223 down to L1 Gated DeltaNet top (x=820, clear of residual + at 772) */}
            <line
              x1={820}
              y1={223}
              x2={820}
              y2={278}
              strokeDasharray="4 3"
              className={v0RailActive ? "opera-flow-line stroke-emerald-700 dark:stroke-emerald-400" : "stroke-emerald-700/45 dark:stroke-emerald-400/45"}
              strokeWidth={1.4}
              markerEnd="url(#dfArrEmerald)"
            />
            <rect x={854} y={214} width={92} height={15} rx={3} className="fill-paper-50 dark:fill-charcoal-950" />
            <text x={900} y={224} textAnchor="middle" className="fill-emerald-700 font-mono text-[8px] font-semibold dark:fill-emerald-400">
              v⁰ skip (V0-lerp)
            </text>
            <rect x={844} y={402} width={104} height={15} rx={3} className="fill-paper-50 dark:fill-charcoal-950" />
            <text x={896} y={412} textAnchor="middle" className="fill-emerald-700 font-mono text-[8px] font-semibold dark:fill-emerald-400">
              v⁰ → L2 g_v0 gate
            </text>

            {/* ============ 3 HORIZONTAL LAYER LANES (ℓ = 0, 1, 2) ============ */}
            {LANES.map((lane) => {
              const l = lane.idx;
              const isLayerActive = phase.layerFocus === l;
              const boxTop = lane.midY - 40;
              const boxH = 88;
              return (
                <g key={`lane-${l}`}>
                  {/* Dashed Layer Container */}
                  <rect
                    x={190}
                    y={lane.top}
                    width={800}
                    height={lane.height}
                    rx={8}
                    className={
                      isLayerActive
                        ? "fill-blue-700/5 stroke-blue-700/60 dark:fill-blue-400/5 dark:stroke-blue-400/50"
                        : "fill-white/60 stroke-stone-300 dark:fill-charcoal-900/50 dark:stroke-stone-800"
                    }
                    strokeWidth={isLayerActive ? 1.5 : 1}
                    strokeDasharray="5 3"
                  />

                  {/* Layer Tag */}
                  <text
                    x={202}
                    y={lane.top + 16}
                    className={`font-mono text-[9.5px] font-semibold uppercase tracking-wider ${
                      isLayerActive ? "fill-blue-700 dark:fill-blue-400" : "fill-stone-500 dark:fill-stone-400"
                    }`}
                  >
                    Layer ℓ = {l} {l === 0 ? "(saves v⁰)" : "(DenseStream + V0-lerp)"}
                  </text>

                  {/* Top Residual Highway Line inside layer */}
                  <line
                    x1={290}
                    y1={lane.resY}
                    x2={966}
                    y2={lane.resY}
                    className={isLayerActive ? "stroke-blue-700/60 dark:stroke-blue-400/60" : "stroke-stone-300 dark:stroke-stone-700"}
                    strokeWidth={1.3}
                  />
                  <line
                    x1={290}
                    y1={lane.midY}
                    x2={290}
                    y2={lane.resY}
                    className={isLayerActive ? "stroke-blue-700/60 dark:stroke-blue-400/60" : "stroke-stone-300 dark:stroke-stone-700"}
                    strokeWidth={1.2}
                  />
                  <text x={473} y={lane.resY - 5} textAnchor="middle" className="fill-stone-400 font-mono text-[7.5px] dark:fill-stone-500">
                    residual stream x
                  </text>

                  {/* 1. DenseStream */}
                  <g className="cursor-pointer" onClick={() => handleBlockClick("densestream", l)}>
                    <rect
                      x={COLS.ds.x}
                      y={boxTop + 8}
                      width={COLS.ds.w}
                      height={boxH - 16}
                      rx={5}
                      strokeDasharray={l === 0 ? "3 2" : undefined}
                      className={
                        l === 0
                          ? "fill-paper-100/80 stroke-stone-300 dark:fill-charcoal-950/70 dark:stroke-stone-700"
                          : nodeBoxClass(isNodeHighlighted("densestream", l), "blue")
                      }
                      strokeWidth={selectedBlock === "densestream" && isLayerActive ? 2 : 1.1}
                    />
                    <text x={COLS.ds.x + COLS.ds.w / 2} y={lane.midY - 6} textAnchor="middle" className="fill-stone-800 text-[9.5px] font-semibold dark:fill-stone-100">
                      DenseStream
                    </text>
                    <text x={COLS.ds.x + COLS.ds.w / 2} y={lane.midY + 9} textAnchor="middle" className="fill-stone-500 font-mono text-[8px] dark:fill-stone-400">
                      {l === 0 ? "bypass (ℓ=0)" : `mix h⁰..h${l === 1 ? "¹" : "²"}`}
                    </text>
                    {l > 0 && (
                      <text x={COLS.ds.x + COLS.ds.w / 2} y={lane.midY + 23} textAnchor="middle" className="fill-blue-700 font-mono text-[7.5px] font-semibold dark:fill-blue-400">
                        softmax(α)
                      </text>
                    )}
                  </g>

                  {/* Arrow DS -> Conv4 */}
                  <line
                    x1={COLS.ds.x + COLS.ds.w}
                    y1={lane.midY}
                    x2={COLS.conv.x - 2}
                    y2={lane.midY}
                    className={isLayerActive ? "opera-flow-line stroke-blue-700 dark:stroke-blue-400" : "stroke-stone-400 dark:stroke-stone-600"}
                    strokeWidth={1.3}
                    markerEnd={isLayerActive ? "url(#dfArrBlue)" : "url(#dfArrMuted)"}
                  />

                  {/* 2. sconv4 + tree_in_norm */}
                  <g className="cursor-pointer" onClick={() => handleBlockClick("conv4", l)}>
                    <rect
                      x={COLS.conv.x}
                      y={boxTop + 8}
                      width={COLS.conv.w}
                      height={boxH - 16}
                      rx={5}
                      className={nodeBoxClass(isNodeHighlighted("conv4", l), "amber")}
                      strokeWidth={selectedBlock === "conv4" && isLayerActive ? 2 : 1.1}
                    />
                    <text x={COLS.conv.x + COLS.conv.w / 2} y={lane.midY - 7} textAnchor="middle" className="fill-stone-800 text-[9.5px] font-semibold dark:fill-stone-100">
                      sconv₄ + LN
                    </text>
                    <text x={COLS.conv.x + COLS.conv.w / 2} y={lane.midY + 7} textAnchor="middle" className="fill-stone-500 font-mono text-[8px] dark:fill-stone-400">
                      {isTrain ? "DWConv₄" : `buf [4,${cfg.d}]`}
                    </text>
                    <text x={COLS.conv.x + COLS.conv.w / 2} y={lane.midY + 21} textAnchor="middle" className="fill-stone-500 font-mono text-[7.5px] dark:fill-stone-400">
                      LayerNorm_d
                    </text>
                  </g>

                  {/* Arrow Conv4 -> Fenwick */}
                  <line
                    x1={COLS.conv.x + COLS.conv.w}
                    y1={lane.midY}
                    x2={COLS.tree.x - 2}
                    y2={lane.midY}
                    className={isLayerActive ? "opera-flow-line stroke-blue-700 dark:stroke-blue-400" : "stroke-stone-400 dark:stroke-stone-600"}
                    strokeWidth={1.3}
                    markerEnd={isLayerActive ? "url(#dfArrBlue)" : "url(#dfArrMuted)"}
                  />

                  {/* 3. 4D Dyadic Fenwick Tree */}
                  <g className="cursor-pointer" onClick={() => handleBlockClick("fenwick", l)}>
                    <rect
                      x={COLS.tree.x}
                      y={boxTop}
                      width={COLS.tree.w}
                      height={boxH}
                      rx={5}
                      className={nodeBoxClass(isNodeHighlighted("fenwick", l), "blue")}
                      strokeWidth={selectedBlock === "fenwick" && isLayerActive ? 2 : 1.1}
                    />
                    <text x={COLS.tree.x + COLS.tree.w / 2} y={boxTop + 17} textAnchor="middle" className="fill-stone-900 text-[10px] font-semibold dark:fill-stone-100">
                      4D Fenwick Tree
                    </text>
                    <text x={COLS.tree.x + COLS.tree.w / 2} y={boxTop + 30} textAnchor="middle" className="fill-stone-500 font-mono text-[7.8px] dark:fill-stone-400">
                      {cfg.nb}×(1+3) · R_L, R_R, R_O
                    </text>
                    {/* Gate chips */}
                    <rect x={COLS.tree.x + 8} y={boxTop + 38} width={68} height={16} rx={3} className="fill-emerald-700/15 stroke-emerald-700/40 dark:fill-emerald-400/15 dark:stroke-emerald-400/40" strokeWidth={0.8} />
                    <text x={COLS.tree.x + 42} y={boxTop + 49} textAnchor="middle" className="fill-emerald-800 font-mono text-[7.8px] font-semibold dark:fill-emerald-300">
                      (g₀,g₁)=σ
                    </text>
                    <rect x={COLS.tree.x + 80} y={boxTop + 38} width={54} height={16} rx={3} className="fill-amber-600/15 stroke-amber-600/40 dark:fill-amber-400/15 dark:stroke-amber-400/40" strokeWidth={0.8} />
                    <text x={COLS.tree.x + 107} y={boxTop + 49} textAnchor="middle" className="fill-amber-800 font-mono text-[7.8px] font-semibold dark:fill-amber-300">
                      φ(LN_d)
                    </text>
                    {/* Runtime badge */}
                    <text x={COLS.tree.x + COLS.tree.w / 2} y={boxTop + 72} textAnchor="middle" className="fill-blue-700 font-mono text-[7.8px] font-medium dark:fill-blue-400">
                      {isTrain ? "O(T) downsweep · 2,036 ops" : `ctz=${ctz} · ${treeOpsPerLayer} op${treeOpsPerLayer === 1 ? "" : "s"} (CG)`}
                    </text>
                  </g>

                  {/* Arrow Fenwick -> Diff */}
                  <line
                    x1={COLS.tree.x + COLS.tree.w}
                    y1={lane.midY}
                    x2={COLS.diff.x - 2}
                    y2={lane.midY}
                    className={isLayerActive ? "opera-flow-line stroke-blue-700 dark:stroke-blue-400" : "stroke-stone-400 dark:stroke-stone-600"}
                    strokeWidth={1.3}
                    markerEnd={isLayerActive ? "url(#dfArrBlue)" : "url(#dfArrMuted)"}
                  />

                  {/* 4. Prefix-Diff (sheaf_seq) */}
                  <g className="cursor-pointer" onClick={() => handleBlockClick("diff", l)}>
                    <rect
                      x={COLS.diff.x}
                      y={boxTop + 2}
                      width={COLS.diff.w}
                      height={boxH - 4}
                      rx={5}
                      className={nodeBoxClass(isNodeHighlighted("diff", l), "rose")}
                      strokeWidth={selectedBlock === "diff" && isLayerActive ? 2 : 1.1}
                    />
                    <text x={COLS.diff.x + COLS.diff.w / 2} y={boxTop + 19} textAnchor="middle" className="fill-stone-900 text-[10px] font-semibold dark:fill-stone-100">
                      Prefix-Diff
                    </text>
                    <text x={COLS.diff.x + COLS.diff.w / 2} y={boxTop + 33} textAnchor="middle" className="fill-stone-500 font-mono text-[7.8px] dark:fill-stone-400">
                      W_mix·p_t + W_cob·Δ
                    </text>
                    <rect x={COLS.diff.x + 12} y={boxTop + 41} width={94} height={16} rx={3} className="fill-rose-700/10 stroke-rose-700/35 dark:fill-rose-400/15 dark:stroke-rose-400/40" strokeWidth={0.8} />
                    <text x={COLS.diff.x + COLS.diff.w / 2} y={boxTop + 52} textAnchor="middle" className="fill-rose-800 font-mono text-[7.5px] font-semibold dark:fill-rose-300">
                      {isTrain ? "Δ = x_t − p_{t-1}" : "1-slot prev_p buf"}
                    </text>
                    <text x={COLS.diff.x + COLS.diff.w / 2} y={boxTop + 72} textAnchor="middle" className="fill-stone-500 font-mono text-[7.5px] dark:fill-stone-400">
                      peri_tree + frame RMS
                    </text>
                  </g>

                  {/* Residual + tap above Prefix-Diff */}
                  <line x1={COLS.diff.x + COLS.diff.w / 2} y1={boxTop + 2} x2={COLS.diff.x + COLS.diff.w / 2} y2={lane.resY + 7} className="stroke-stone-400 dark:stroke-stone-600" strokeWidth={1.1} />
                  <circle cx={COLS.diff.x + COLS.diff.w / 2} cy={lane.resY} r={6.5} className="fill-white stroke-stone-500 dark:fill-charcoal-900 dark:stroke-stone-400" strokeWidth={1.1} />
                  <text x={COLS.diff.x + COLS.diff.w / 2} y={lane.resY + 3.2} textAnchor="middle" className="fill-stone-700 font-mono text-[9.5px] font-bold dark:fill-stone-200">+</text>

                  {/* Arrow Diff -> Gated DeltaNet */}
                  <line
                    x1={COLS.diff.x + COLS.diff.w}
                    y1={lane.midY}
                    x2={COLS.gdelta.x - 2}
                    y2={lane.midY}
                    className={isLayerActive ? "opera-flow-line stroke-emerald-700 dark:stroke-emerald-400" : "stroke-stone-400 dark:stroke-stone-600"}
                    strokeWidth={1.3}
                    markerEnd={isLayerActive ? "url(#dfArrEmerald)" : "url(#dfArrMuted)"}
                  />

                  {/* 5. Rank-32 Gated DeltaNet */}
                  <g className="cursor-pointer" onClick={() => handleBlockClick("gdelta", l)}>
                    <rect
                      x={COLS.gdelta.x}
                      y={boxTop}
                      width={COLS.gdelta.w}
                      height={boxH}
                      rx={5}
                      className={nodeBoxClass(isNodeHighlighted("gdelta", l), "emerald")}
                      strokeWidth={selectedBlock === "gdelta" && isLayerActive ? 2 : 1.1}
                    />
                    <text x={COLS.gdelta.x + COLS.gdelta.w / 2} y={boxTop + 17} textAnchor="middle" className="fill-stone-900 text-[10px] font-semibold dark:fill-stone-100">
                      Gated DeltaNet
                    </text>
                    <text x={COLS.gdelta.x + COLS.gdelta.w / 2} y={boxTop + 30} textAnchor="middle" className="fill-stone-500 font-mono text-[7.8px] dark:fill-stone-400">
                      {cfg.H}×32×32 · q=k, k_&#123;t-1&#125;
                    </text>
                    {/* Gate chips row */}
                    <rect x={COLS.gdelta.x + 8} y={boxTop + 38} width={44} height={16} rx={3} className="fill-amber-600/15 stroke-amber-600/40 dark:fill-amber-400/15 dark:stroke-amber-400/40" strokeWidth={0.8} />
                    <text x={COLS.gdelta.x + 30} y={boxTop + 49} textAnchor="middle" className="fill-amber-800 font-mono text-[7.5px] font-semibold dark:fill-amber-300">
                      a_t=σ
                    </text>
                    <rect x={COLS.gdelta.x + 56} y={boxTop + 38} width={44} height={16} rx={3} className="fill-rose-700/15 stroke-rose-700/40 dark:fill-rose-400/15 dark:stroke-rose-400/40" strokeWidth={0.8} />
                    <text x={COLS.gdelta.x + 78} y={boxTop + 49} textAnchor="middle" className="fill-rose-800 font-mono text-[7.5px] font-semibold dark:fill-rose-300">
                      β_t=σ
                    </text>
                    <rect x={COLS.gdelta.x + 104} y={boxTop + 38} width={44} height={16} rx={3} className="fill-emerald-700/15 stroke-emerald-700/40 dark:fill-emerald-400/15 dark:stroke-emerald-400/40" strokeWidth={0.8} />
                    <text x={COLS.gdelta.x + 126} y={boxTop + 49} textAnchor="middle" className="fill-emerald-800 font-mono text-[7.3px] font-semibold dark:fill-emerald-300">
                      {l === 0 ? "save v⁰" : "g_v0 σ"}
                    </text>
                    <text x={COLS.gdelta.x + COLS.gdelta.w / 2} y={boxTop + 72} textAnchor="middle" className="fill-emerald-700 font-mono text-[7.8px] font-medium dark:fill-emerald-400">
                      {isTrain ? "Flash v3.1 chunk-32 WY" : "fused Triton in-place S_t"}
                    </text>
                  </g>

                  {/* Residual + tap above Gated DeltaNet */}
                  <line x1={COLS.gdelta.x + COLS.gdelta.w / 2} y1={boxTop} x2={COLS.gdelta.x + COLS.gdelta.w / 2} y2={lane.resY + 7} className="stroke-stone-400 dark:stroke-stone-600" strokeWidth={1.1} />
                  <circle cx={COLS.gdelta.x + COLS.gdelta.w / 2} cy={lane.resY} r={6.5} className="fill-white stroke-stone-500 dark:fill-charcoal-900 dark:stroke-stone-400" strokeWidth={1.1} />
                  <text x={COLS.gdelta.x + COLS.gdelta.w / 2} y={lane.resY + 3.2} textAnchor="middle" className="fill-stone-700 font-mono text-[9.5px] font-bold dark:fill-stone-200">+</text>

                  {/* Arrow DeltaNet -> FFN */}
                  <line
                    x1={COLS.gdelta.x + COLS.gdelta.w}
                    y1={lane.midY}
                    x2={COLS.ffn.x - 2}
                    y2={lane.midY}
                    className={isLayerActive ? "opera-flow-line stroke-blue-700 dark:stroke-blue-400" : "stroke-stone-400 dark:stroke-stone-600"}
                    strokeWidth={1.3}
                    markerEnd={isLayerActive ? "url(#dfArrBlue)" : "url(#dfArrMuted)"}
                  />

                  {/* 6. SwiGLU FFN */}
                  <g className="cursor-pointer" onClick={() => handleBlockClick("ffn", l)}>
                    <rect
                      x={COLS.ffn.x}
                      y={boxTop + 2}
                      width={COLS.ffn.w}
                      height={boxH - 4}
                      rx={5}
                      className={nodeBoxClass(isNodeHighlighted("ffn", l), "blue")}
                      strokeWidth={selectedBlock === "ffn" && isLayerActive ? 2 : 1.1}
                    />
                    <text x={COLS.ffn.x + COLS.ffn.w / 2} y={boxTop + 19} textAnchor="middle" className="fill-stone-900 text-[10px] font-semibold dark:fill-stone-100">
                      SwiGLU FFN
                    </text>
                    <text x={COLS.ffn.x + COLS.ffn.w / 2} y={boxTop + 33} textAnchor="middle" className="fill-stone-500 font-mono text-[7.8px] dark:fill-stone-400">
                      LN_d · ffn_dim={cfg.d}
                    </text>
                    <rect x={COLS.ffn.x + 12} y={boxTop + 41} width={92} height={16} rx={3} className="fill-blue-700/10 stroke-blue-700/35 dark:fill-blue-400/15 dark:stroke-blue-400/40" strokeWidth={0.8} />
                    <text x={COLS.ffn.x + COLS.ffn.w / 2} y={boxTop + 52} textAnchor="middle" className="fill-blue-800 font-mono text-[7.5px] font-semibold dark:fill-blue-300">
                      SiLU(u) ⊙ v
                    </text>
                    <text x={COLS.ffn.x + COLS.ffn.w / 2} y={boxTop + 72} textAnchor="middle" className="fill-stone-500 font-mono text-[7.5px] dark:fill-stone-400">
                      peri_ffn RMS (1/√2L)
                    </text>
                  </g>

                  {/* Residual + tap above SwiGLU FFN */}
                  <line x1={COLS.ffn.x + COLS.ffn.w / 2} y1={boxTop + 2} x2={COLS.ffn.x + COLS.ffn.w / 2} y2={lane.resY + 7} className="stroke-stone-400 dark:stroke-stone-600" strokeWidth={1.1} />
                  <circle cx={COLS.ffn.x + COLS.ffn.w / 2} cy={lane.resY} r={6.5} className="fill-white stroke-stone-500 dark:fill-charcoal-900 dark:stroke-stone-400" strokeWidth={1.1} />
                  <text x={COLS.ffn.x + COLS.ffn.w / 2} y={lane.resY + 3.2} textAnchor="middle" className="fill-stone-700 font-mono text-[9.5px] font-bold dark:fill-stone-200">+</text>
                </g>
              );
            })}

            {/* ============ RIGHT OUTPUT COLUMN ============ */}
            {/* Mode Summary Card at Top-Right */}
            <rect
              x={1018}
              y={44}
              width={130}
              height={138}
              rx={6}
              className={
                isTrain
                  ? "fill-blue-700/5 stroke-blue-700/35 dark:fill-blue-400/10 dark:stroke-blue-400/35"
                  : "fill-emerald-700/5 stroke-emerald-700/35 dark:fill-emerald-400/10 dark:stroke-emerald-400/35"
              }
              strokeWidth={1}
            />
            <text
              x={1030}
              y={64}
              className={`font-mono text-[8.5px] font-semibold uppercase tracking-wider ${
                isTrain ? "fill-blue-700 dark:fill-blue-400" : "fill-emerald-700 dark:fill-emerald-400"
              }`}
            >
              {isTrain ? "Training Runtime" : "Inference Runtime"}
            </text>
            {(isTrain
              ? [
                  `T = ${cfg.Ttrain} parallel`,
                  "O(T) tree downsweep",
                  "32×32 WY chunk scan",
                  "0 Sbuf HBM bwd",
                  "Layer grad-ckpt",
                  "Muon + AdamW",
                  "20% tail SWA",
                ]
              : [
                  "T = 1 single byte",
                  "In-place ring bufs",
                  `ctz=${ctz}, hi=${hasHigh ? "1" : "0"}`,
                  "14 CUDA Graphs",
                  "State @ 65K:",
                  "2.204 MiB fp32",
                  "0.80–0.82 ms/B",
                ]
            ).map((line, i) => (
              <text key={line} x={1030} y={84 + i * 14.5} className="fill-stone-600 font-mono text-[8.2px] dark:fill-stone-300">
                {line}
              </text>
            ))}

            {/* MTP-4 Aux Heads Box */}
            <g className="cursor-pointer" onClick={() => handleBlockClick("mtp")}>
              <rect
                x={1018}
                y={266}
                width={130}
                height={70}
                rx={5}
                strokeDasharray={isTrain ? undefined : "4 3"}
                className={
                  isTrain
                    ? nodeBoxClass(isNodeHighlighted("mtp"), "amber")
                    : "fill-paper-100/60 stroke-stone-300 opacity-60 dark:fill-charcoal-950/60 dark:stroke-stone-700"
                }
                strokeWidth={selectedBlock === "mtp" ? 2 : 1.1}
              />
              <text x={1083} y={286} textAnchor="middle" className="fill-stone-900 text-[10px] font-semibold dark:fill-stone-100">
                {isTrain ? "MTP-4 Aux Heads" : "MTP-4 Discarded"}
              </text>
              <text x={1083} y={302} textAnchor="middle" className="fill-stone-500 font-mono text-[8px] dark:fill-stone-400">
                {isTrain ? "CE_{t+2..t+4}" : "0 FLOPs · 0 bytes"}
              </text>
              <text x={1083} y={319} textAnchor="middle" className={isTrain ? "fill-amber-700 font-mono text-[8px] font-semibold dark:fill-amber-400" : "fill-stone-400 font-mono text-[7.8px] dark:fill-stone-500"}>
                {isTrain ? "weight +0.3 × avg" : "stripped at decode"}
              </text>
            </g>

            {/* Arrow from L2 SwiGLU out -> stream_norm */}
            <line
              x1={982}
              y1={508}
              x2={1016}
              y2={508}
              className={phase.layerFocus === "out" || phase.layerFocus === 2 ? "opera-flow-line stroke-blue-700 dark:stroke-blue-400" : "stroke-stone-400 dark:stroke-stone-600"}
              strokeWidth={1.6}
              markerEnd={phase.layerFocus === "out" || phase.layerFocus === 2 ? "url(#dfArrBlue)" : "url(#dfArrMuted)"}
            />

            {/* stream_norm[-1] */}
            <g className="cursor-pointer" onClick={() => handleBlockClick("head")}>
              <rect
                x={1018}
                y={366}
                width={130}
                height={46}
                rx={5}
                className={nodeBoxClass(isNodeHighlighted("head"), "blue")}
                strokeWidth={selectedBlock === "head" ? 2 : 1.1}
              />
              <text x={1083} y={385} textAnchor="middle" className="fill-stone-900 text-[9.5px] font-semibold dark:fill-stone-100">
                stream_norm[-1]
              </text>
              <text x={1083} y={400} textAnchor="middle" className="fill-stone-500 font-mono text-[8px] dark:fill-stone-400">
                LayerNorm_d ({cfg.d})
              </text>
            </g>

            {/* Branch from L2 out upward into stream_norm */}
            <path
              d="M 1016 508 L 1010 508 L 1010 389 L 1016 389"
              fill="none"
              className={phase.layerFocus === "out" ? "opera-flow-line stroke-blue-700 dark:stroke-blue-400" : "stroke-stone-400 dark:stroke-stone-600"}
              strokeWidth={1.3}
            />
            {/* Branch upward from stream_norm to MTP-4 */}
            <line
              x1={1083}
              y1={366}
              x2={1083}
              y2={338}
              strokeDasharray={isTrain ? undefined : "3 3"}
              className={isTrain ? "stroke-amber-600 dark:stroke-amber-400" : "stroke-stone-300 dark:stroke-stone-700"}
              strokeWidth={1.2}
              markerEnd={isTrain ? "url(#dfArrMuted)" : undefined}
            />

            {/* Arrow stream_norm -> LM Head */}
            <line
              x1={1083}
              y1={412}
              x2={1083}
              y2={428}
              className={phase.layerFocus === "out" ? "opera-flow-line stroke-blue-700 dark:stroke-blue-400" : "stroke-stone-400 dark:stroke-stone-600"}
              strokeWidth={1.4}
              markerEnd={phase.layerFocus === "out" ? "url(#dfArrBlue)" : "url(#dfArrMuted)"}
            />

            {/* LM Head */}
            <g className="cursor-pointer" onClick={() => handleBlockClick("head")}>
              <rect
                x={1018}
                y={430}
                width={130}
                height={52}
                rx={5}
                className={nodeBoxClass(isNodeHighlighted("head"), "blue")}
                strokeWidth={selectedBlock === "head" ? 2 : 1.1}
              />
              <text x={1083} y={450} textAnchor="middle" className="fill-stone-900 text-[10px] font-semibold dark:fill-stone-100">
                LM Head
              </text>
              <text x={1083} y={465} textAnchor="middle" className="fill-stone-500 font-mono text-[8px] dark:fill-stone-400">
                {cfg.d} → {cfg.V} logits
              </text>
              <text x={1083} y={476} textAnchor="middle" className="fill-stone-400 font-mono text-[7.5px] dark:fill-stone-500">
                {isTrain ? "all T positions" : "_logits_buf"}
              </text>
            </g>

            {/* Output Loss / Sample Box */}
            <line
              x1={1083}
              y1={482}
              x2={1083}
              y2={514}
              className={loopRailActive ? `opera-flow-line ${isTrain ? "stroke-rose-700 dark:stroke-rose-400" : "stroke-emerald-700 dark:stroke-emerald-400"}` : "stroke-stone-400 dark:stroke-stone-600"}
              strokeWidth={1.4}
              markerEnd={isTrain ? "url(#dfArrRose)" : "url(#dfArrEmerald)"}
            />
            <g className="cursor-pointer" onClick={() => handleBlockClick("mtp")}>
              <rect
                x={1018}
                y={516}
                width={130}
                height={56}
                rx={5}
                className={
                  isTrain
                    ? "fill-rose-700/10 stroke-rose-700/60 dark:fill-rose-400/15 dark:stroke-rose-400/50"
                    : "fill-emerald-700/10 stroke-emerald-700/60 dark:fill-emerald-400/15 dark:stroke-emerald-400/50"
                }
                strokeWidth={loopRailActive ? 2 : 1.2}
              />
              <text
                x={1083}
                y={537}
                textAnchor="middle"
                className={`text-[10px] font-semibold ${
                  isTrain ? "fill-rose-800 dark:fill-rose-300" : "fill-emerald-800 dark:fill-emerald-300"
                }`}
              >
                {isTrain ? "CE_{t+1} + 0.3·MTP" : `Sample Byte t+${1}`}
              </text>
              <text x={1083} y={553} textAnchor="middle" className="fill-stone-600 font-mono text-[8px] dark:fill-stone-300">
                {isTrain ? "Backward + Optimizer" : `next step t = ${decodeStep + 1}`}
              </text>
            </g>

            {/* ============ BOTTOM FEEDBACK / BACKWARD LOOP ============ */}
            <path
              d="M 1083 572 L 1083 628 L 72 628 L 72 572"
              fill="none"
              strokeDasharray="6 4"
              className={
                loopRailActive
                  ? `opera-flow-line ${isTrain ? "stroke-rose-700 dark:stroke-rose-400" : "stroke-emerald-700 dark:stroke-emerald-400"}`
                  : isTrain
                  ? "stroke-rose-700/50 dark:stroke-rose-400/45"
                  : "stroke-emerald-700/50 dark:stroke-emerald-400/45"
              }
              strokeWidth={1.7}
            />
            <line
              x1={72}
              y1={572}
              x2={72}
              y2={284}
              strokeDasharray="6 4"
              className={
                loopRailActive
                  ? `opera-flow-line ${isTrain ? "stroke-rose-700 dark:stroke-rose-400" : "stroke-emerald-700 dark:stroke-emerald-400"}`
                  : isTrain
                  ? "stroke-rose-700/40 dark:stroke-rose-400/35"
                  : "stroke-emerald-700/40 dark:stroke-emerald-400/35"
              }
              strokeWidth={1.4}
              markerEnd={isTrain ? "url(#dfArrRose)" : "url(#dfArrEmerald)"}
            />
            <rect x={162} y={615} width={836} height={24} rx={4} className="fill-paper-50 stroke-stone-300/80 dark:fill-charcoal-950 dark:stroke-stone-700" strokeWidth={0.9} />
            <text
              x={580}
              y={630.5}
              textAnchor="middle"
              className={`font-mono text-[8.8px] font-semibold ${
                isTrain ? "fill-rose-800 dark:fill-rose-300" : "fill-emerald-800 dark:fill-emerald-300"
              }`}
            >
              {isTrain
                ? "Backward pass: layer grad checkpointing · Muon (hidden 2D + fusion_gate + rot_free) · AdamW (embed/norm/conv) · 20% tail SWA"
                : `Autoregressive loop: byte t+1 feeds word_emb · in-place state (no KV cache) · ${cfg.state65k} · ${cfg.latency}`}
            </text>

            {/* Bottom Legend Row */}
            <g transform="translate(20, 668)">
              <line x1={0} y1={-3} x2={18} y2={-3} className="stroke-blue-700 dark:stroke-blue-400" strokeWidth={2} />
              <text x={24} y={0} className="fill-stone-500 font-mono text-[8.5px] dark:fill-stone-400">
                DenseStream convex skip (h⁰..h²)
              </text>

              <line x1={230} y1={-3} x2={248} y2={-3} strokeDasharray="4 3" className="stroke-emerald-700 dark:stroke-emerald-400" strokeWidth={2} />
              <text x={254} y={0} className="fill-stone-500 font-mono text-[8.5px] dark:fill-stone-400">
                V0-lerp skip (L0 value → L1, L2)
              </text>

              <circle cx={462} cy={-3} r={5} className="fill-white stroke-stone-500 dark:fill-charcoal-900 dark:stroke-stone-400" strokeWidth={1.1} />
              <text x={462} y={0} textAnchor="middle" className="fill-stone-700 font-mono text-[8px] font-bold dark:fill-stone-200">+</text>
              <text x={473} y={0} className="fill-stone-500 font-mono text-[8.5px] dark:fill-stone-400">
                Residual add (Peri-LN)
              </text>

              <line
                x1={620}
                y1={-3}
                x2={638}
                y2={-3}
                strokeDasharray="5 3"
                className={isTrain ? "stroke-rose-700 dark:stroke-rose-400" : "stroke-emerald-700 dark:stroke-emerald-400"}
                strokeWidth={2}
              />
              <text x={644} y={0} className="fill-stone-500 font-mono text-[8.5px] dark:fill-stone-400">
                {isTrain ? "Backward gradient flow" : "Autoregressive byte loop"}
              </text>
            </g>
          </svg>
        </div>

        {/* Interactive Gate & Tensor Inspector */}
        <div className="border-t border-stone-200 dark:border-stone-800">
          {/* Top Row: Tensor Shapes/Norms + Training vs Inference Mechanics */}
          <div className="grid divide-y divide-stone-200 lg:grid-cols-2 lg:divide-x lg:divide-y-0 dark:divide-stone-800">
            {/* Col 1: Tensor Shapes & Norms */}
            <div className="min-w-0 p-5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Selected Stage · {inspector.scope}
              </div>
              <h3 className="mt-1 text-lg font-semibold text-stone-900 dark:text-stone-100">
                {inspector.title}
              </h3>
              <div className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
                <div className="rounded border border-stone-200 bg-paper-50 p-2.5 dark:border-stone-800 dark:bg-charcoal-950">
                  <div className="font-mono text-[10px] uppercase text-blue-700 dark:text-blue-400">
                    Training Shape (T={cfg.Ttrain})
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] font-medium text-stone-800 dark:text-stone-200">
                    {inspector.trainShape(cfg)}
                  </div>
                </div>
                <div className="rounded border border-stone-200 bg-paper-50 p-2.5 dark:border-stone-800 dark:bg-charcoal-950">
                  <div className="font-mono text-[10px] uppercase text-emerald-700 dark:text-emerald-400">
                    Inference Shape (T=1)
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] font-medium text-stone-800 dark:text-stone-200">
                    {inspector.inferShape(cfg)}
                  </div>
                </div>
              </div>
              <div className="mt-2.5 text-[11.5px] leading-relaxed text-stone-600 dark:text-stone-400">
                <strong className="font-semibold text-stone-800 dark:text-stone-200">Norms:</strong> {inspector.normInfo}
              </div>
            </div>

            {/* Col 2: Training vs Inference Mechanics */}
            <div className="min-w-0 p-5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Execution &amp; Memory Mechanics
              </div>
              <div className="mt-3 grid gap-2.5 text-xs leading-relaxed sm:grid-cols-2">
                <div
                  className={`rounded border p-3 ${
                    isTrain
                      ? "border-blue-700/40 bg-blue-700/5 dark:border-blue-400/40 dark:bg-blue-400/10"
                      : "border-stone-200 bg-paper-50/60 dark:border-stone-800 dark:bg-charcoal-950/60"
                  }`}
                >
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                    Training (Parallel)
                  </div>
                  <p className="mt-1 text-stone-700 dark:text-stone-300">{inspector.trainMech}</p>
                </div>
                <div
                  className={`rounded border p-3 ${
                    !isTrain
                      ? "border-emerald-700/40 bg-emerald-700/5 dark:border-emerald-400/40 dark:bg-emerald-400/10"
                      : "border-stone-200 bg-paper-50/60 dark:border-stone-800 dark:bg-charcoal-950/60"
                  }`}
                >
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    Inference (Flash-Decoder)
                  </div>
                  <p className="mt-1 text-stone-700 dark:text-stone-300">
                    {inspector.inferMech(cfg, ctz, hasHigh)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Full-Width Strip: Activation Gates & Equation (zero clipping) */}
          <div className="border-t border-stone-200 bg-paper-50/40 p-5 dark:border-stone-800 dark:bg-charcoal-950/30">
            <div className="mb-2.5 font-mono text-[10px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Activation Gates &amp; Equation
            </div>
            <div className="grid min-w-0 items-center gap-5 lg:grid-cols-[minmax(0,1.8fr)_minmax(240px,1fr)]">
              <div className="min-w-0">
                <EquationCard
                  tex={inspector.equations ? undefined : inspector.tex}
                  equations={inspector.equations}
                  caption={inspector.gateLabel}
                />
              </div>
              <div className="space-y-2.5">
                {inspector.gateBars.map((b) => (
                  <div key={b.name}>
                    <div className="flex items-center justify-between font-mono text-[10.5px]">
                      <span className="font-medium text-stone-800 dark:text-stone-200">{b.name}</span>
                      <span className="text-stone-500 dark:text-stone-400">{b.range}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-sm bg-stone-200 dark:bg-stone-800">
                      <div className={`h-full ${BAR_COLORS[b.tone]}`} style={{ width: `${b.fillPct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </figure>
    </section>
  );
}
