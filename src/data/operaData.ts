// Exact archived data from opera-lm/docs/figures/*.json and Preprint v1 (DOI: 10.5281/zenodo.25514622)

export interface LayerStage {
  id: string;
  step: string;
  scope: string;
  name: string;
  shortName: string;
  tag: string;
  eqNum: string;
  accent: "amber" | "zinc" | "blue" | "rose" | "emerald" | "indigo";
  summary: string;
  equations: string[];
  details: { label: string; value: string }[];
  knockout1k: number;
  knockout4k: number;
  knockoutLabel: string;
}

export interface ScalingRung {
  arm: string;
  group:
    | "opera_v11"
    | "opera_v11_depth"
    | "gdnotree"
    | "gdnotree_depth"
    | "tf_byte"
    | "tf_tok"
    | "opera_v10tok";
  label: string;
  d: number;
  L: number;
  params: number;
  rawGb: number;
  cProxy: number;
  bpb: number;
  swBpb: number | null;
  seeds: 1 | 3;
  sd3Seed?: number;
}

export interface PaperLink {
  label: string;
  url: string;
}

export interface InspirationPaper {
  name: string;
  work: string;
  role: string;
  links?: PaperLink[];
}

const GH_MAIN = "https://github.com/Merna-Khalid/OPERA-LM/blob/main";

export const OPERA_DATA = {
  meta: {
    title: "Position as Structure",
    acronymFull: "Operadic Planar Equivariant Recursive Algebra",
    subtitle:
      "Scaling Attention-Free, Position-Encoding-Free Language Models via Dyadic Fenwick Trees and Associative Fast-Weight Memory",
    author: "Merna Hafez",
    affiliation: "Independent Researcher",
    orcid: "0009-0001-8955-8734",
    orcidUrl: "https://orcid.org/0009-0001-8955-8734",
    zenodoDoi: "10.5281/zenodo.25514622",
    zenodoUrl: "https://doi.org/10.5281/zenodo.25514622",
    githubUrl: "https://github.com/Merna-Khalid/OPERA-LM",
    date: "December 2026",
  },

  layerStages: [
    {
      id: "stem",
      step: "01",
      scope: "Layer 0 Only",
      name: "Multi-Scale Causal Byte Stem",
      shortName: "Byte Stem",
      tag: "Layer 0 Only · Byte Mode",
      eqNum: "Eq. 1a–b",
      accent: "amber",
      summary:
        "Applied once after byte embedding lookup (never inside deeper layers). Raw UTF-8 lookup concentrates Layer-0 states into a narrow low-rank subspace (PR = 15.2 / 320); gated dual-kernel causal depthwise convolutions (k = 3 and k = 5) synthesize local byte n-grams before the stack begins.",
      equations: [
        "u_s, v_s = \\mathrm{chunk}_2\\!\\bigl(W_{\\text{stem,in}}\\,\\mathrm{RMSNorm}(e_{1:T})\\bigr) \\in \\mathbb{R}^{B \\times T \\times d_s}",
        "x^{(0)}_{1:T} = e_{1:T} + \\mathrm{RMSNorm}_{\\text{peri,stem}}\\!\\Bigl(W_{\\text{stem,out}}\\bigl(\\mathrm{SiLU}(\\mathrm{DWConv}_3(u_s)) \\odot \\mathrm{DWConv}_5(v_s)\\bigr)\\Bigr)",
      ],
      details: [
        { label: "Stem Width", value: "d_s = 16 × round(112 × (d / 320) / 16) [352 at d = 1024; 0 on BPE]" },
        { label: "Residual Init", value: "1 / √(3L) on both W_stem,out and RMSNorm_peri,stem" },
        { label: "Measured Rank Lift", value: "Layer-0 PR 15.2 → 18.9; Layer-1 key rank 45.3 → 60.4" },
        { label: "Causal Tap Init", value: "Lag-0 tap = 0; lags 1..k−1 ~ N(0, 0.25²) [k=3] and N(0, 0.20²) [k=5]" },
      ],
      knockout1k: 0.3811,
      knockout4k: 0.3684,
      knockoutLabel: "Zeroing Byte Stem",
    },
    {
      id: "densestream",
      step: "02",
      scope: "Layers ℓ ≥ 1",
      name: "Convex DenseStream & 4-Tap Conv",
      shortName: "DenseStream",
      tag: "Cross-Layer Highway · ℓ ≥ 1",
      eqNum: "Eq. 2a–b",
      accent: "zinc",
      summary:
        "Before each layer ℓ ≥ 1, a learned simplex-weighted mixture combines the post-stem embedding and every prior layer output (DenseFormer). Each layer then applies a 4-tap causal depthwise stream convolution and full-vector LayerNorm to form the tree leaf input x_{1:T}.",
      equations: [
        "h^{(\\ell)}_{\\text{in}} = \\sum_{j=0}^{\\ell} \\mathrm{softmax}(\\alpha^{(\\ell)})_j\\, h^{(j)}_{\\text{stream}} \\quad (\\ell \\ge 1)",
        "x_{1:T} = \\mathrm{LayerNorm}_d\\!\\bigl(\\mathrm{DWConv}_4(h^{(\\ell)}_{\\text{in}})\\bigr)",
      ],
      details: [
        { label: "Simplex Weights", value: "Convex softmax(α^(ℓ)) keeps cross-layer residual norms bounded" },
        { label: "Stream Conv State", value: "4-tap causal DWConv carrying 4 × d elements per layer" },
        { label: "Depth Scaling", value: "384×6 beats interpolated L=3 fit by −0.0166 BPB at matched C_proxy" },
        { label: "Codebase Flags", value: "dstream-convex + sconv4" },
      ],
      knockout1k: 0.2913,
      knockout4k: 0.3147,
      knockoutLabel: "Zeroing 4-Tap Stream Conv (+0.0209 DenseStream)",
    },
    {
      id: "fenwick",
      step: "03",
      scope: "Every Layer",
      name: "4D Block-Gated Dyadic Fenwick Tree",
      shortName: "Fenwick Tree",
      tag: "Position as Structure · O(T) Downsweep",
      eqNum: "Eq. 3a–c",
      accent: "blue",
      summary:
        "Partitions d = 4 n_b channels into n_b four-dimensional (s, v) blocks (kept after retiring SO(3) and Clifford products for parameter efficiency and grouped asymmetric mixing). Pairs compose bottom-up via per-block 3×3 maps, 2-channel child gates, full-vector LayerNorm, and overflow-safe φ(z), then share prefix folds via an O(T) top-down downsweep.",
      equations: [
        "v'_L = R_L v_L, \\qquad v'_R = R_R v_R",
        "(g_0, g_1) = \\sigma\\bigl(W_g[h_L; h_R] + b_g\\bigr) \\in (0, 1)^{2 \\times n_b}",
        "f_s = g_0 s_L + g_1 s_R, \\qquad f_v = R_O\\bigl(g_0 v'_L + g_1 v'_R\\bigr)",
        "h_{\\text{parent}} = \\phi\\!\\bigl(\\mathrm{LayerNorm}_d([f_s, f_v])\\bigr), \\qquad \\phi(z) = \\tanh(z) + 0.1z",
      ],
      details: [
        { label: "Gate Projection W_g", value: "nn.Linear(2d, 2·n_b); g₀ weights (s_L, v'_L) and g₁ weights (s_R, v'_R) per block" },
        { label: "Unconstrained Maps", value: "R_L, R_R, R_O ∈ ℝ^(n_b×3×3), init I₃ + N(0, 0.1²) (SO(3) retired)" },
        { label: "Why Keep (1+3) Blocks", value: "Compact block-diagonal 3×3 parameter budget vs. dense d×d mixing; node_product='none'" },
        { label: "Downsweep Work", value: "2T − log₂(T) − 2 composes/layer (2,036 at T = 1024 vs. 4,097 unshared)" },
      ],
      knockout1k: 1.5558,
      knockout4k: 1.4968,
      knockoutLabel: "Zeroing Fenwick prefix p_t (both mix & diff)",
    },
    {
      id: "diff",
      step: "04",
      scope: "Every Layer",
      name: "Causal Prefix-Difference Residual",
      shortName: "Prefix Diff",
      tag: "Sheaf-Inspired Serial Wiring (sheaf_seq)",
      eqNum: "Eq. 4a–b",
      accent: "rose",
      summary:
        "Combines the current prefix summary p_t with the causal mismatch (x_t − p_{t−1}) between the arriving leaf state and the preceding prefix. Both unconstrained linear projections share one joint peripheral RMSNorm and add directly back onto the residual stream before memory reads it.",
      equations: [
        "\\text{frame}_t = \\mathrm{RMSNorm}_{\\text{peri,tree}}\\!\\bigl(W_{\\text{mix}}\\,p_t + W_{\\text{cob}}(x_t - p_{t-1})\\bigr)",
        "x_{\\text{frame},t} = h_{\\text{stream},t} + \\text{frame}_t \\qquad (p_0 = 0)",
      ],
      details: [
        { label: "Linear Projections", value: "Unconstrained learned d × d maps W_mix, W_cob (init 1 / √(3L))" },
        { label: "Sheaf Inspiration", value: "Motivated by cellular sheaf / HilbNets coboundaries, not formal cohomology" },
        { label: "Shift Stability", value: "Zeroing W_cob post-training raises 0..15 shift SD by 2.80× (512) / 2.30× (768)" },
        { label: "Serial Handoff", value: "Feeds x_frame,t directly into Gated DeltaNet so keys/values see tree context" },
      ],
      knockout1k: 0.1692,
      knockout4k: 0.1465,
      knockoutLabel: "Zeroing p_{t-1} in diff (+0.1317 zeroing cob_raw)",
    },
    {
      id: "gdelta",
      step: "05",
      scope: "Every Layer",
      name: "Rank-32 Selective-Erase Gated DeltaNet",
      shortName: "Gated DeltaNet",
      tag: "Associative Fast-Weight Memory + V0-lerp",
      eqNum: "Eq. 5a–d",
      accent: "emerald",
      summary:
        "Maintains H matrix-valued fast-weight states S_t ∈ ℝ^(H×32×32). Keys and values pass a 4-tap causal DWConv; keys are L₂-normalized and tied (q_t = k_t) with a 1-step lagged write k_{t−1} so each position writes the previous byte's association before querying its own. β_t ∈ (0, 1) keeps the update strictly contractive.",
      equations: [
        "k_t = \\frac{\\tilde{k}_t}{\\|\\tilde{k}_t\\|_2}, \\qquad q_t = k_t",
        "a_t = \\sigma(W_f u_{\\text{mem},t} + b_f), \\qquad \\beta_t = \\sigma(W_\\beta u_{\\text{mem},t} + b_\\beta) \\in (0,1)^H",
        "v^{(\\ell)}_t \\leftarrow v^{(\\ell)}_t + \\sigma\\!\\bigl(W_{\\text{up}}^{(\\ell)} W_{\\text{down}}^{(\\ell)} u_{\\text{mem},t}\\bigr) \\odot \\bigl(v^{(0)}_t - v^{(\\ell)}_t\\bigr) \\; (\\ell \\ge 1)",
        "S_t = a_t\\,S_{t-1}\\!\\bigl(I_P - \\beta_t\\,k_{t-1} k_{t-1}^\\top\\bigr) + \\beta_t\\,v_t k_{t-1}^\\top, \\qquad r_t = S_t k_t",
        "h_{\\text{mid},t} = x_{\\text{frame},t} + \\mathrm{RMSNorm}_{\\text{peri,mix}}\\!\\bigl(\\gamma_\\ell \\odot W_o\\,\\mathrm{LayerNorm}_{HP}(r_t)\\bigr)",
      ],
      details: [
        { label: "Head Geometry", value: "P = 32 fixed; H = round(37 × d / 320) [118 heads at d = 1024]" },
        { label: "Why Lagged Write + Tied q=k", value: "Binding (k_{t−1}, v_t) creates bigram/induction lookup with half the key projections" },
        { label: "Strict Contraction", value: "β_t ∈ (0, 1) contracts only k_{t−1}; no negative eigenvalues (unlike β ∈ (0, 2))" },
        { label: "V0-lerp & Kernels", value: "r_v = max(32, 8⌊d/80⌋) [96 at d=1024]; Flash-OPERA v3.1 chunk-32 WY scan" },
      ],
      knockout1k: 2.6619,
      knockout4k: 2.4799,
      knockoutLabel: "Zeroing Rank-32 Gated DeltaNet",
    },
    {
      id: "ffn",
      step: "06",
      scope: "Every Layer",
      name: "SwiGLU FFN, Peri-LN & Optimization",
      shortName: "SwiGLU & Recipe",
      tag: "Channel Mixing · MTP-4 · Tail SWA · Muon",
      eqNum: "Eq. 6a–b",
      accent: "indigo",
      summary:
        "Each layer ends with a matched-width SwiGLU MLP (hidden dim d) applied to u = RMSNorm(h_mid) under Peri-LN scaling. Training adds 4-step Multi-Token Prediction (0.3× weight, discarded at inference), 20% tail SWA weight averaging, and Muon + AdamW optimization.",
      equations: [
        "u = \\mathrm{RMSNorm}(h_{\\text{mid}})",
        "h^{(\\ell+1)}_{\\text{stream}} = h_{\\text{mid}} + \\mathrm{RMSNorm}_{\\text{peri,ffn}}\\!\\Bigl(W_{\\text{down}}\\bigl(\\mathrm{SiLU}(W_{\\text{gate}} u) \\odot W_{\\text{up}} u\\bigr)\\Bigr)",
        "\\mathcal{L}_{\\text{train}} = \\mathrm{CE}_{t+1} + 0.3\\,\\frac{1}{3}\\sum_{k=1}^{3} \\mathrm{CE}_{t+1+k}",
      ],
      details: [
        { label: "Peri-LN Scaling", value: "1 / √(3L) on peripheral norms & stem/tree/diff maps; 1 / √(2L) on FFN out" },
        { label: "FFN Width", value: "ffn_dim = d (compact channel mixer balancing memory + tree budget)" },
        { label: "Optimizer Split", value: "Muon (lr = 0.02, wd = 0.01) on hidden matrices + fusion_gate + rot_free; AdamW (1e−3)" },
        { label: "Tail SWA", value: "Uniform weight average across final 20% of training steps" },
      ],
      knockout1k: 1.1622,
      knockout4k: 0.9643,
      knockoutLabel: "Zeroing SwiGLU FFN",
    },
  ] as LayerStage[],

  knockoutTable: [
    { name: "Full OPERA-Byte (intact)", bpb1k: 1.365, d1k: 0.0, bpb4k: 1.3263, d4k: 0.0 },
    { name: "− Rank-32 Gated DeltaNet (mem_u = 0)", bpb1k: 4.0269, d1k: 2.6619, bpb4k: 3.8062, d4k: 2.4799 },
    { name: "− Fenwick prefix p_t (both mix_out & diff)", bpb1k: 2.9208, d1k: 1.5558, bpb4k: 2.8231, d4k: 1.4968 },
    { name: "− Entire Tree+Diff sublayer (frame_u = 0)", bpb1k: 2.678, d1k: 1.3129, bpb4k: 2.6538, d4k: 1.3275 },
    { name: "− SwiGLU FFN (ffn_u = 0)", bpb1k: 2.5272, d1k: 1.1622, bpb4k: 2.2906, d4k: 0.9643 },
    { name: "− Multi-Scale Gated Byte Stem", bpb1k: 1.7461, d1k: 0.3811, bpb4k: 1.6947, d4k: 0.3684 },
    { name: "− 4-Tap Stream Conv", bpb1k: 1.6564, d1k: 0.2913, bpb4k: 1.641, d4k: 0.3147 },
    { name: "− p_{t−1} in prefix diff (x_t vs x_t − p_{t−1})", bpb1k: 1.5342, d1k: 0.1692, bpb4k: 1.4728, d4k: 0.1465 },
    { name: "− Prefix diff linear (cob_raw = 0)", bpb1k: 1.4968, d1k: 0.1317, bpb4k: 1.4455, d4k: 0.1192 },
    { name: "− V0-lerp Layer-0 Value Anchor", bpb1k: 1.4644, d1k: 0.0994, bpb4k: 1.4066, d4k: 0.0803 },
    { name: "− Tree mix_out only (keep p_{t−1} in diff)", bpb1k: 1.4324, d1k: 0.0674, bpb4k: 1.3856, d4k: 0.0593 },
    { name: "− DenseStream Cross-Layer Highway", bpb1k: 1.3859, d1k: 0.0209, bpb4k: 1.3471, d4k: 0.0208 },
  ],

  noTreeTable: [
    { tier: "320×3 (5.7M, H: 37→44)", operaFw: 1.5214, operaSw: 1.7896, noTreeFw: 1.5212, noTreeSw: 1.7838, dFw: 0.0002, dSw: 0.0058, note: "Single seed · parity" },
    { tier: "512×3 (14.3M, H: 59→70)", operaFw: 1.3761, operaSw: 1.6151, noTreeFw: 1.381, noTreeSw: 1.6195, dFw: -0.0049, dSw: -0.0044, note: "Single seed · full leads" },
    { tier: "768×3 (32.0M, H: 89→105)", operaFw: 1.2703, operaSw: 1.4871, noTreeFw: 1.2766, noTreeSw: 1.501, dFw: -0.0063, dSw: -0.0139, note: "Single seed · full leads (88.6% gap retained)" },
    { tier: "384×6 (15.8M, H: 44→52)", operaFw: 1.3459, operaSw: 1.5736, noTreeFw: 1.3428, noTreeSw: 1.5633, dFw: 0.0031, dSw: 0.0103, note: "3-seed mean for full* · narrow depth favors +H" },
  ],

  evolutionEras: [
    {
      era: "Era 01",
      title: "OPERA (Tree-Only) & The 128-Byte Plateau",
      period: "Origin: Operadic Planar Equivariant Recursive Algebra",
      badge: "Diagnostic Elimination",
      summary:
        "OPERA started as a pure recursive dyadic Fenwick tree built from Cl⁺(3) spinor blocks (scalar + 3-vector) to encode position structurally with zero attention and zero positional embeddings. On Simple English Wikipedia bytes, it hit a hard effective-context ceiling near 100 to 130 bytes.",
      keyFinding:
        "Linear probes recovered 4.6 bits of distant single-copy content still alive inside old Fenwick tree nodes, yet 0.00 bits reached the folded readout. On Multi-Query Associative Recall (MQAR), the tree scored at pure chance (0.002) even at distance < 32 while hitting 100% on an adjacent-token control. Availability is not use: a fixed prefix tree lacks content-addressable key-value binding.",
      metrics: [
        { k: "MQAR Recall", v: "0.2% (chance)" },
        { k: "Old Tree Linear Probe", v: "4.6 bits present" },
        { k: "Readout Patches Nulled", v: "10 interventions" },
      ],
    },
    {
      era: "Era 02",
      title: "OPERA-Quat (Unit-Quaternion Holographic Memory)",
      period: "First Associative Memory Breakthrough",
      badge: "Fixed Recall, Exposed Erasure Limit",
      summary:
        "Pairing the tree with a parallel gated unit-quaternion holographic superposition broke the 128-byte wall immediately: MQAR jumped from 0.2% to 97.3–100%, SimpleWiki BPB improved by −7.8% (2.0252 → 1.8676), and mutual-information droop flattened out to 2,048 bytes.",
      keyFinding:
        "Scaled to 384.8M parameters (1.2279 BPB on FineWeb-Edu), a clean mathematical wall appeared: because unit quaternions form a 4D division algebra, conjugate unbind-and-subtract satisfies M − k ⊗ (k̄ ⊗ M) = M − 1·M = 0. You cannot erase one key without wiping the entire slot, collapsing erasure to scalar decay with √(items/slots) superposition noise.",
      metrics: [
        { k: "MQAR Recall", v: "97.3% to 100%" },
        { k: "384.8M FineWeb BPB", v: "1.2279 BPB" },
        { k: "Erasure Algebra", v: "Collapses to scalar" },
      ],
    },
    {
      era: "Era 03",
      title: "OPERA v11 (Serial Tree + Rank-32 Gated DeltaNet)",
      period: "Pre-Registered Simplification & Systems Co-Design",
      badge: "Active Architecture",
      summary:
        "Inspired by Gated DeltaNet, Log-Linear Attention, and HilbNets, OPERA moved from 4D quaternion slots to H × 32 × 32 matrix delta-rule states wired sequentially behind the Fenwick tree and prefix-difference residual. Pre-registered ablations retired SO(3) and Clifford constraints while adding the byte stem, Peri-LN, DenseStream, V0-lerp, MTP-4, SWA, Muon, and custom Flash kernels.",
      keyFinding:
        "56.4M OPERA-Byte reaches 1.2018 BPB, beating the 6.8× larger 384.8M OPERA-Quat model (1.2279 BPB) at 46.5× lower C_proxy (bundling the 256× larger per-head state, serial wiring, and recipe upgrades). Crucially, the retrained no-tree control revealed that 88.6% of the 32M 1K gain and near-flat 16K stability already arise in the shared no-tree recurrent architecture, while the Fenwick tree adds consistent gains across all 10 evaluated 1K–16K bands.",
      metrics: [
        { k: "56.4M FineWeb BPB", v: "1.2018 BPB" },
        { k: "vs 384.8M Quat", v: "46.5× less C_proxy*" },
        { k: "A100 Decode (65K)", v: "0.81 ms · 2.20 MiB" },
      ],
    },
  ],

  falsifiedLedger: [
    {
      id: "so3",
      title: "SO(3) Manifold Constraint on 3×3 Maps",
      flag: "rot_mode='so3' → rot_free",
      verdict: "Retired (Nulled Twice)",
      detail:
        "Constraining per-block 3×3 maps to orthogonal rotations failed to beat unconstrained 3×3 matrices in two eager MPS runs (including a depth rematch). Retiring SO(3) also exposed a silent zero-gradient bug in eager-wrapped Triton kernels, resolved cleanly via torch.library.custom_op.",
    },
    {
      id: "clifford",
      title: "Clifford Geometric & Quaternion Bilinear Products",
      flag: "node_product='quat'/'hadamard' → 'none'",
      verdict: "Falsified on All 3 Seeds",
      detail:
        "At d = 512 across 3 seeds, removing the bilinear product outperformed both geometric products: none reached 1.8153 BPB vs. hadamard (1.8296) and quat (1.8356). OPERA retains 4D (1+3) block partitioning purely for parameter efficiency and asymmetric gated mixing.",
    },
    {
      id: "pericob",
      title: "Separate PeriCobNorm & Log-Bounded Softplus Decay",
      flag: "peri_cob_norm=False · hmem_decay='gated'",
      verdict: "Falsified (+0.0074 BPB)",
      detail:
        "Separating the prefix-difference norm from PeriTreeNorm slowed convergence. Replacing additive sigmoid decay logits with log-bounded softplus hurt 1K BPB by +0.0074 (+0.0042 at 4K OOD); blocking SpacePunct resets collapsed L0/L1 key rank (4.13 → 3.22), revealing resets act as morphological scratchpad erasers.",
    },
    {
      id: "quatconv",
      title: "Short Causal Conv Inside OPERA-Quat",
      flag: "hmem_conv=4 (Quat era)",
      verdict: "Null in Quat; Helpful in Matrix",
      detail:
        "A 4-tap causal conv inside 4D quaternion holographic slots was inconsistent across seeds (−2.1% / +3.2%). Once paired with rank-32 Gated DeltaNet matrices and the multi-scale byte stem in v11, local causal convolutions became reliably beneficial.",
    },
    {
      id: "readouts",
      title: "15 Readout-Side & 128-Byte Plateau Patches",
      flag: "attend, salience, trajectory, far-repeat, SAMuon",
      verdict: "All Nulled (Zero Horizon Shift)",
      detail:
        "Five heuristic readout heads, doubling tree width, node mixing, innovation folds, disentanglers, counterfactual folds, 1+6× distant-repeat loss reweighting, byte dropout, fixed RetNet-style decays (1.9751 vs 1.9416), SOAP (parity by 9k), and SAMuon all left the ~128-byte plateau untouched.",
    },
  ],

  inspirations: [
    {
      category: "trees",
      catLabel: "Dyadic Trees & Prefix Scans",
      papers: [
        {
          name: "Fenwick (1994)",
          work: "Binary Indexed Trees",
          role: "Provides the dyadic prefix decomposition n = Σ 2^ℓⱼ giving every length a unique O(log n) span chain without coordinates.",
          links: [{ label: "DOI", url: "https://doi.org/10.1002/spe.4380240306" }],
        },
        {
          name: "Blelloch (1990)",
          work: "Parallel Prefix Scans",
          role: "Inspires the shared top-down downsweep cutting offline tree fold work from O(T log T) to O(T) in 2 log₂(T) parallel depth.",
        },
        {
          name: "Yau et al. (ICLR 2026)",
          work: "Transformer-PSM",
          role: "Formalizes non-associative prefix-scannable models and O(log T) binary-counter decoding with chunked softmax attention; OPERA stays fully attention-free.",
          links: [{ label: "arXiv:2506.10918", url: "https://arxiv.org/abs/2506.10918" }],
        },
        {
          name: "Choi (2018), Shen (2018), Drozdov (2019)",
          work: "Neural Tree LMs",
          role: "Early tree-structured language models whose dynamic parse overhead OPERA replaced with a fixed causal dyadic topology.",
          links: [{ label: "arXiv:1707.02786", url: "https://arxiv.org/abs/1707.02786" }],
        },
      ] as InspirationPaper[],
    },
    {
      category: "memory",
      catLabel: "Fast Weights & Selective-Erase Memory",
      papers: [
        {
          name: "Yang et al. (2024a, 2024c)",
          work: "DeltaNet & Gated DeltaNet",
          role: "Provides the rank-1 generalized Householder selective-erase matrix update that solved quaternion erasure collapse.",
          links: [
            { label: "DeltaNet", url: "https://arxiv.org/abs/2406.06484" },
            { label: "Gated DeltaNet", url: "https://arxiv.org/abs/2412.06464" },
          ],
        },
        {
          name: "Guo et al. (2025)",
          work: "Log-Linear Attention",
          role: "Closest memory counterpart: partitions Gated DeltaNet into O(log T) Fenwick buckets in O(T log T) time, inspiring OPERA's complementary design (upstream O(T) tree + single fixed matrix).",
          links: [{ label: "arXiv:2506.04761", url: "https://arxiv.org/abs/2506.04761" }],
        },
        {
          name: "Widrow & Hoff (1960), Schmidhuber (1992), Schlag (2021)",
          work: "Delta Rule & Fast Weight Programmers",
          role: "Foundational fast-weight memory theory connecting linear attention to online gradient updates.",
        },
        {
          name: "Bischof & Van Loan (1987)",
          work: "Compact WY Householder Products",
          role: "Enables Flash-OPERA v3.1's parallel chunk-32 WY scan to run 1.66× faster with zero Sbuf HBM workspace in backward.",
          links: [{ label: "DOI", url: "https://doi.org/10.1137/0908009" }],
        },
      ] as InspirationPaper[],
    },
    {
      category: "sheaf",
      catLabel: "Sheaf Motivation & Geometric Origins",
      papers: [
        {
          name: "Tandon, Gould, Battiloro et al. (2026)",
          work: "HilbNets (Hilbert Bundles & Cellular Sheaves)",
          role: "Motivated OPERA's serial tree-before-memory wiring and causal prefix-difference residual (implemented with unconstrained learned maps).",
          links: [{ label: "arXiv:2605.06395", url: "https://arxiv.org/abs/2605.06395" }],
        },
        {
          name: "Hansen & Gebhart (2020), Bodnar et al. (2022)",
          work: "Sheaf Neural Networks & Neural Sheaf Diffusion",
          role: "Introduced coboundary discrepancy propagation on graphs, inspiring differential frame conditioning between token state and prefix summary.",
          links: [
            { label: "Hansen 2020", url: "https://arxiv.org/abs/2012.06333" },
            { label: "Bodnar 2022", url: "https://arxiv.org/abs/2202.04579" },
          ],
        },
        {
          name: "Plate (1995), Kanerva (2009), Parcollet (2019)",
          work: "Holographic Reduced Representations & Quaternion RNNs",
          role: "Shaped Era 2 (OPERA-Quat) holographic binding and taught the exact algebraic boundary of 4D division-algebra erasure.",
          links: [{ label: "arXiv:1806.04418", url: "https://arxiv.org/abs/1806.04418" }],
        },
      ] as InspirationPaper[],
    },
    {
      category: "recipe",
      catLabel: "Byte Stems, Conditioning & Optimization",
      papers: [
        {
          name: "Pagnoni et al. (2024), Huang (2025), Allen-Zhu (2025)",
          work: "BLT, Over-Tokenized LM & Canon Layers",
          role: "Motivated OPERA's multi-scale causal gated byte stem (k=3, k=5 DWConv) to cure raw UTF-8 Zipf rank collapse.",
          links: [
            { label: "BLT", url: "https://arxiv.org/abs/2412.09871" },
            { label: "Over-Tok", url: "https://arxiv.org/abs/2501.16975" },
            { label: "Canon", url: "https://arxiv.org/abs/2512.17351" },
          ],
        },
        {
          name: "Pagliardini et al. (2024), Zhou et al. (2024)",
          work: "DenseFormer & ResFormer (V0-lerp)",
          role: "Inspired convex cross-layer DenseStream mixing and Layer-0 value anchoring (V0-lerp) across deeper Gated DeltaNet layers.",
          links: [
            { label: "DenseFormer", url: "https://arxiv.org/abs/2402.02622" },
            { label: "ResFormer", url: "https://arxiv.org/abs/2410.17897" },
          ],
        },
        {
          name: "Kim et al. (2025), Team OLMo (2024)",
          work: "Peri-LN & OLMo 2",
          role: "Peripheral RMSNorm placement with 1 / √(3L) and 1 / √(2L) residual init scaling stabilized deeper stacks.",
          links: [
            { label: "Peri-LN", url: "https://arxiv.org/abs/2502.02732" },
            { label: "OLMo 2", url: "https://arxiv.org/abs/2501.00656" },
          ],
        },
        {
          name: "Gloeckle (2024), DeepSeek-V3, Jordan (2024), Izmailov (2018)",
          work: "MTP-4, Muon & Tail SWA",
          role: "4-step multi-token prediction (0.3×, discarded at inference), orthogonalized Muon matrix updates, and 20% tail SWA.",
          links: [
            { label: "MTP", url: "https://arxiv.org/abs/2404.19737" },
            { label: "DeepSeek-V3", url: "https://arxiv.org/abs/2412.19437" },
            { label: "Muon", url: "https://kellerjordan.github.io/posts/muon/" },
            { label: "SWA", url: "https://arxiv.org/abs/1803.05407" },
          ],
        },
      ] as InspirationPaper[],
    },
  ],

  comparisonMatrix: [
    {
      model: "Transformer (RoPE)",
      attn: "Quadratic softmax",
      tree: "None (RoPE coords)",
      mem: "Growing KV cache O(LTd)",
      train: "O(T²)",
      decodeState: "1,536.0 MiB (65K)",
    },
    {
      model: "Gated DeltaNet",
      attn: "None",
      tree: "None",
      mem: "1 matrix/head O(LHP²)",
      train: "O(T)",
      decodeState: "Constant O(1)",
    },
    {
      model: "Log-Linear Attention",
      attn: "None",
      tree: "Fenwick inside memory",
      mem: "O(log T) matrices/head",
      train: "O(T log T)",
      decodeState: "O(LHP² log T)",
    },
    {
      model: "Transformer-PSM",
      attn: "Chunked softmax",
      tree: "Non-assoc prefix scan",
      mem: "Prefix + chunk KV",
      train: "O(T)",
      decodeState: "O(log T) + chunk",
    },
    {
      model: "OPERA (This Work)",
      attn: "None",
      tree: "Upstream 4D Fenwick + diff",
      mem: "1 matrix/head + log T frontier",
      train: "O(T) shared downsweep",
      decodeState: "2.204 MiB (65K, cached)",
    },
  ],

  scalingRungs: [
    { arm: "320×3", group: "opera_v11", label: "OPERA-Byte", d: 320, L: 3, params: 5681187, rawGb: 0.114, cProxy: 3.8735112841930755e15, bpb: 1.5214, swBpb: 1.7896, seeds: 1 },
    { arm: "512×3", group: "opera_v11", label: "OPERA-Byte", d: 512, L: 3, params: 14287171, rawGb: 0.286, cProxy: 2.4495328866627296e16, bpb: 1.3761, swBpb: 1.6151, seeds: 1 },
    { arm: "768×3", group: "opera_v11", label: "OPERA-Byte", d: 768, L: 3, params: 32006243, rawGb: 0.64, cProxy: 1.2293264620443227e17, bpb: 1.2703, swBpb: 1.4871, seeds: 1 },
    { arm: "1024×3", group: "opera_v11", label: "OPERA-Byte", d: 1024, L: 3, params: 56423867, rawGb: 1.128, cProxy: 3.8204525831407846e17, bpb: 1.2018, swBpb: 1.4188, seeds: 1 },
    { arm: "384×6 (3-seed)", group: "opera_v11_depth", label: "OPERA-Byte (L=6)", d: 384, L: 6, params: 15801289, rawGb: 0.316, cProxy: 2.9961787705258536e16, bpb: 1.3459, swBpb: 1.5736, seeds: 3, sd3Seed: 0.0005 },
    { arm: "320×3", group: "gdnotree", label: "OPERA w/o Tree", d: 320, L: 3, params: 5722728, rawGb: 0.114, cProxy: 3.9303447812652835e15, bpb: 1.5212, swBpb: 1.7838, seeds: 1 },
    { arm: "512×3", group: "gdnotree", label: "OPERA w/o Tree", d: 512, L: 3, params: 14366072, rawGb: 0.287, cProxy: 2.476863402805074e16, bpb: 1.381, swBpb: 1.6195, seeds: 1 },
    { arm: "768×3", group: "gdnotree", label: "OPERA w/o Tree", d: 768, L: 3, params: 32074144, rawGb: 0.641, cProxy: 1.2345025444859726e17, bpb: 1.2766, swBpb: 1.501, seeds: 1 },
    { arm: "384×6", group: "gdnotree_depth", label: "OPERA w/o Tree (L=6)", d: 384, L: 6, params: 15831307, rawGb: 0.317, cProxy: 3.0077859601785104e16, bpb: 1.3428, swBpb: 1.5633, seeds: 1 },
    { arm: "384×3", group: "tf_byte", label: "Transformer-Byte", d: 384, L: 3, params: 5523715, rawGb: 0.11, cProxy: 3.661966388398832e15, bpb: 1.584, swBpb: null, seeds: 1 },
    { arm: "640×3 (3-seed)", group: "tf_byte", label: "Transformer-Byte", d: 640, L: 3, params: 15104003, rawGb: 0.302, cProxy: 2.737654322367032e16, bpb: 1.4298, swBpb: null, seeds: 3, sd3Seed: 0.0013 },
    { arm: "960×3", group: "tf_byte", label: "Transformer-Byte", d: 960, L: 3, params: 33714883, rawGb: 0.674, cProxy: 1.3640593255628392e17, bpb: 1.3257, swBpb: null, seeds: 1 },
    { arm: "1280×3", group: "tf_byte", label: "Transformer-Byte", d: 1280, L: 3, params: 59698563, rawGb: 1.194, cProxy: 4.27671439998395e17, bpb: 1.2619, swBpb: null, seeds: 1 },
    { arm: "256×3", group: "tf_tok", label: "Transformer-BPE", d: 256, L: 3, params: 10775168, rawGb: 0.882, cProxy: 1.3932737545228292e16, bpb: 1.3667, swBpb: null, seeds: 1 },
    { arm: "384×3", group: "tf_tok", label: "Transformer-BPE", d: 384, L: 3, params: 17923840, rawGb: 1.468, cProxy: 3.85533357973534e16, bpb: 1.2762, swBpb: null, seeds: 1 },
    { arm: "512×3", group: "tf_tok", label: "Transformer-BPE", d: 512, L: 3, params: 26252160, rawGb: 2.149, cProxy: 8.270293135762843e16, bpb: 1.2165, swBpb: null, seeds: 1 },
    { arm: "768×3", group: "tf_tok", label: "Transformer-BPE", d: 768, L: 3, params: 46447744, rawGb: 3.803, cProxy: 2.588876926545338e17, bpb: 1.1428, swBpb: null, seeds: 1 },
    { arm: "1024×3", group: "tf_tok", label: "Transformer-BPE", d: 1024, L: 3, params: 71361920, rawGb: 5.843, cProxy: 6.111111346255396e17, bpb: 1.095, swBpb: null, seeds: 1 },
    { arm: "512×3", group: "opera_v10tok", label: "OPERA-BPE", d: 512, L: 3, params: 31300488, rawGb: 2.563, cProxy: 1.1757032061919475e17, bpb: 1.1839, swBpb: null, seeds: 1 },
  ] as ScalingRung[],

  powerLawFits: {
    opera_v11: { E: 0.5897675368421053, A: 24.659703826845536, alpha: 0.09127638862979326, minC: 3.5e15, maxC: 4.5e17 },
    tf_byte: { E: 0.6792912067669173, A: 25.003574931128526, alpha: 0.09261491599586955, minC: 3.5e15, maxC: 4.5e17 },
    tf_tok: { E: 0.7950687969924811, A: 323.73159483938076, alpha: 0.17052552718098837, minC: 1.2e16, maxC: 6.5e17 },
  } as Record<string, { E: number; A: number; alpha: number; minC: number; maxC: number }>,

  downstreamTable: [
    { model: "OPERA-Byte (1024×3)", mode: "Bytes", params: "56.4M", hs: "38.0% / 32.8%", arce: "37.0% / 38.8%", arcc: "19.6% / 17.8%", wg: "49.6% / 51.8%" },
    { model: "Transformer-Byte (1280×3)", mode: "Bytes", params: "59.7M", hs: "37.3% / 31.7%", arce: "36.1% / 36.4%", arcc: "21.3% / 16.5%", wg: "51.0% / 51.7%" },
    { model: "OPERA-BPE (512×3)", mode: "BPE", params: "31.3M", hs: "35.7% / 31.9%", arce: "39.4% / 40.8%", arcc: "20.2% / 17.0%", wg: "49.4% / 50.3%" },
    { model: "Transformer-BPE (768×3)", mode: "BPE", params: "46.4M", hs: "34.9% / 32.3%", arce: "40.5% / 43.1%", arcc: "21.6% / 18.1%", wg: "49.7% / 51.1%" },
    { model: "Transformer-BPE (1024×3)", mode: "BPE", params: "71.4M", hs: "35.7% / 32.7%", arce: "42.4% / 45.1%", arcc: "21.5% / 17.0%", wg: "51.2% / 52.3%" },
  ],

  extrapBands: ["1–1024", "1025–2048", "2049–4096", "4097–8192", "8193–16384"],
  extrapLabels: ["1–1K (1×)", "1K–2K (2×)", "2K–4K (4×)", "4K–8K (8×)", "8K–16K (16×)"],
  extrapArms: [
    { id: "fw_d1024_L3_r20_v11", name: "OPERA-Byte 1024×3 (56.4M)", short: "OPERA 56.4M", family: "opera", color: "#1D4ED8", dashed: false, values: [1.1318, 1.1122, 1.125, 1.1437, 1.1496], ratios: [1.0, 0.983, 0.994, 1.01, 1.016] },
    { id: "fw_d768_L3_r20_v11", name: "OPERA-Byte 768×3 (32.0M)", short: "OPERA 32.0M", family: "opera", color: "#15803D", dashed: false, values: [1.2082, 1.1786, 1.1929, 1.2108, 1.2155], ratios: [1.0, 0.975, 0.987, 1.002, 1.006] },
    { id: "fw_d768_L3_r20_gdnotree", name: "OPERA w/o Tree 768×3 (32.1M)", short: "No-Tree 32.1M", family: "notree", color: "#B45309", dashed: true, values: [1.2154, 1.1889, 1.2002, 1.219, 1.2233], ratios: [1.0, 0.978, 0.987, 1.003, 1.006] },
    { id: "fw_d512_L3_r20_v11", name: "OPERA-Byte 512×3 (14.3M)", short: "OPERA 14.3M", family: "opera", color: "#60A5FA", dashed: false, values: [1.3222, 1.287, 1.2943, 1.3112, 1.3175], ratios: [1.0, 0.973, 0.979, 0.992, 0.996] },
    { id: "fw_d512_L3_r20_gdnotree", name: "OPERA w/o Tree 512×3 (14.4M)", short: "No-Tree 14.4M", family: "notree", color: "#D97706", dashed: true, values: [1.3266, 1.2924, 1.3015, 1.3192, 1.3245], ratios: [1.0, 0.974, 0.981, 0.994, 0.998] },
    { id: "tfb_d1280_L3_r20_rope_qknorm", name: "Transformer-Byte 1280×3 (59.7M, RoPE)", short: "TF-Byte 59.7M", family: "tf", color: "#B91C1C", dashed: false, values: [1.1945, 1.19, 1.2779, 1.9304, 3.1103], ratios: [1.0, 0.996, 1.07, 1.616, 2.604] },
    { id: "tfb_d960_L3_r20_rope_qknorm", name: "Transformer-Byte 960×3 (33.7M, RoPE)", short: "TF-Byte 33.7M", family: "tf", color: "#E11D48", dashed: true, values: [1.2657, 1.2616, 1.4554, 2.4181, 3.392], ratios: [1.0, 0.997, 1.15, 1.911, 2.68] },
  ],

  pairedBootstrap: {
    d512: [
      { band: "1–1K", mean: -0.0045, lo: -0.0073, hi: -0.0016 },
      { band: "1K–2K", mean: -0.0054, lo: -0.0084, hi: -0.0023 },
      { band: "2K–4K", mean: -0.0072, lo: -0.0095, hi: -0.0048 },
      { band: "4K–8K", mean: -0.008, lo: -0.0098, hi: -0.0062 },
      { band: "8K–16K", mean: -0.007, lo: -0.0083, hi: -0.0056 },
    ],
    d768: [
      { band: "1–1K", mean: -0.0072, lo: -0.0105, hi: -0.0037 },
      { band: "1K–2K", mean: -0.0103, lo: -0.0135, hi: -0.0072 },
      { band: "2K–4K", mean: -0.0073, lo: -0.0094, hi: -0.0052 },
      { band: "4K–8K", mean: -0.0083, lo: -0.0098, hi: -0.0067 },
      { band: "8K–16K", mean: -0.0077, lo: -0.009, hi: -0.0065 },
    ],
  },

  byteShiftProbe: [
    { tier: "512×3 (14.3M)", variant: "OPERA-Byte (intact)", mean: 1.3448, sd: 0.0006, range: 0.00226, mult: "1.00×", highlight: "good" },
    { tier: "512×3 (14.4M)", variant: "OPERA w/o Tree", mean: 1.3496, sd: 0.00058, range: 0.00168, mult: "0.97×", highlight: "neutral" },
    { tier: "512×3 (14.3M)", variant: "OPERA-Byte (W_cob = 0 post-train)", mean: 1.5714, sd: 0.00168, range: 0.00579, mult: "2.80× SD", highlight: "warn" },
    { tier: "768×3 (32.0M)", variant: "OPERA-Byte (intact)", mean: 1.2282, sd: 0.00149, range: 0.00451, mult: "1.00×", highlight: "good" },
    { tier: "768×3 (32.1M)", variant: "OPERA w/o Tree", mean: 1.2355, sd: 0.00089, range: 0.00292, mult: "0.60×", highlight: "neutral" },
    { tier: "768×3 (32.0M)", variant: "OPERA-Byte (W_cob = 0 post-train)", mean: 1.3484, sd: 0.00343, range: 0.01137, mult: "2.30× SD", highlight: "warn" },
  ],

  flashDecoder: {
    contexts: [256, 1024, 4096, 16384, 65536] as const,
    models: {
      d1024_L3: {
        shortLabel: "56.4M (1024×3)",
        title: "56.4M OPERA-Byte (1024×3) vs. 38.3M Width-Matched Transformer KV",
        note: "Trained canonical checkpoint · NVIDIA A100-SXM4-40GB · fp32 · batch=1 · window=64",
        rows: {
          256: { legacy: 19.86, fast: 6.04, cg: 0.8, tf: 2.44, operaMib: 2.017, tfMib: 6.0, vsLeg: 24.9, vsTf: 3.05 },
          1024: { legacy: 24.98, fast: 6.01, cg: 0.8, tf: 2.43, operaMib: 2.064, tfMib: 24.0, vsLeg: 31.2, vsTf: 3.04 },
          4096: { legacy: 30.3, fast: 6.12, cg: 0.81, tf: 2.92, operaMib: 2.111, tfMib: 96.0, vsLeg: 37.6, vsTf: 3.6 },
          16384: { legacy: 35.85, fast: 6.16, cg: 0.81, tf: 7.82, operaMib: 2.157, tfMib: 384.0, vsLeg: 44.2, vsTf: 9.65 },
          65536: { legacy: 40.82, fast: 6.27, cg: 0.81, tf: 28.22, operaMib: 2.204, tfMib: 1536.0, vsLeg: 50.1, vsTf: 34.84 },
        } as Record<number, { legacy: number; fast: number; cg: number; tf: number; operaMib: number; tfMib: number; vsLeg: number; vsTf: number }>,
        breakdownTitle: "Exact 56.4M Tensor Breakdown at T = 65,536 (577,856 elems = 2.204 MiB)",
        breakdown: [
          { name: "hmem_M (Gated DeltaNet matrices)", mib: 1.383, share: 62.7, color: "#059669" },
          { name: "hmem_yhist (4-tap k,v conv hist)", mib: 0.346, share: 15.7, color: "#34D399" },
          { name: "fenwick_frontier_pend (≤16 bits)", mib: 0.188, share: 8.5, color: "#2563EB" },
          { name: "fenwick_fold_cache (cached folds)", mib: 0.176, share: 8.0, color: "#60A5FA" },
          { name: "sconv + kprev + prev_prefix + bstem", mib: 0.113, share: 5.1, color: "#D97706" },
        ],
      },
      d1024_L11: {
        shortLabel: "202.9M (1024×11 .eval)",
        title: "202.9M OPERA-Byte (1024×11) vs. 139.1M Width-Matched Transformer KV",
        note: "Randomly initialized architectural scaling target (.eval()) · A100-SXM4-40GB · fp32 · batch=1 · window=64",
        rows: {
          256: { legacy: 73.84, fast: 21.5, cg: 2.4, tf: 8.51, operaMib: 7.366, tfMib: 22.0, vsLeg: 30.8, vsTf: 3.55 },
          1024: { legacy: 93.52, fast: 21.74, cg: 2.41, tf: 8.47, operaMib: 7.538, tfMib: 88.0, vsLeg: 38.8, vsTf: 3.51 },
          4096: { legacy: 113.67, fast: 22.29, cg: 2.54, tf: 8.72, operaMib: 7.71, tfMib: 352.0, vsLeg: 44.7, vsTf: 3.43 },
          16384: { legacy: 133.56, fast: 22.9, cg: 2.58, tf: 26.73, operaMib: 7.882, tfMib: 1408.0, vsLeg: 51.8, vsTf: 10.36 },
          65536: { legacy: 151.79, fast: 22.59, cg: 2.46, tf: 100.54, operaMib: 8.054, tfMib: 5632.0, vsLeg: 61.8, vsTf: 40.87 },
        } as Record<number, { legacy: number; fast: number; cg: number; tf: number; operaMib: number; tfMib: number; vsLeg: number; vsTf: number }>,
        breakdownTitle: "Exact 202.9M Tensor Breakdown at T = 65,536 (2,111,296 elems = 8.054 MiB)",
        breakdown: [
          { name: "hmem_M (Gated DeltaNet matrices)", mib: 5.07, share: 62.9, color: "#059669" },
          { name: "hmem_yhist (4-tap k,v conv hist)", mib: 1.268, share: 15.7, color: "#34D399" },
          { name: "fenwick_frontier_pend (≤16 bits)", mib: 0.688, share: 8.5, color: "#2563EB" },
          { name: "fenwick_fold_cache (cached folds)", mib: 0.645, share: 8.0, color: "#60A5FA" },
          { name: "sconv + kprev + prev_prefix + bstem", mib: 0.384, share: 4.8, color: "#D97706" },
        ],
      },
    },
    exactStateTable65k: [
      { tensor: "hmem_M (Gated DeltaNet matrices)", formula: "L · H · P²", elems: 362496, fp32: "1.383", bf16: "0.691", share: "68.2%" },
      { tensor: "hmem_yhist (4-tap k,v conv hist)", formula: "L · 4 · 2HP", elems: 90624, fp32: "0.346", bf16: "0.173", share: "17.0%" },
      { tensor: "fenwick_frontier_pend (≤16 bits)", formula: "L · 16 · d", elems: 49152, fp32: "0.188", bf16: "0.094", share: "9.2%" },
      { tensor: "sconv_hist (4-tap stream conv hist)", formula: "L · 4 · d", elems: 12288, fp32: "0.047", bf16: "0.023", share: "2.3%" },
      { tensor: "hmem_kprev (lagged write key)", formula: "L · H · P", elems: 11328, fp32: "0.043", bf16: "0.022", share: "2.1%" },
      { tensor: "sheaf_prev_prefix (p_{t−1})", formula: "L · d", elems: 3072, fp32: "0.012", bf16: "0.006", share: "0.6%" },
      { tensor: "bstem_hist (DWConv₃ + DWConv₅)", formula: "(3 + 5) · d_s", elems: 2816, fp32: "0.011", bf16: "0.005", share: "0.5%" },
    ],
  },

  trackedArtifacts: [
    { label: "v11_scaling_fits.json", desc: "All 19 FineWeb-Edu rungs, fits & LOO ratios", url: `${GH_MAIN}/docs/figures/v11_scaling_fits.json` },
    { label: "reviewer_controls_summary.json", desc: "16K bands, paired bootstraps & byte-shift probe", url: `${GH_MAIN}/docs/figures/reviewer_controls_summary.json` },
    { label: "flash_decoder_a100_summary.json", desc: "A100-40GB Flash-Decoder latency & parity", url: `${GH_MAIN}/docs/figures/flash_decoder_a100_summary.json` },
    { label: "bench_decode_v11_d1024_L3.json", desc: "Exact 7-tensor minimal state & M4 CPU timings", url: `${GH_MAIN}/docs/figures/bench_decode_v11_d1024_L3.json` },
    { label: "build_v11_scaling_figure.py", desc: "Script reproducing scaling fits & Figure 5", url: `${GH_MAIN}/docs/figures/build_v11_scaling_figure.py` },
    { label: "build_v11_extrapolation_figure.py", desc: "Script reproducing 16K Figure 6", url: `${GH_MAIN}/docs/figures/build_v11_extrapolation_figure.py` },
    { label: "OPERA_v11_Scale.ipynb", desc: "Colab notebook for scaling ladders", url: `${GH_MAIN}/colab/OPERA_v11_Scale.ipynb` },
    { label: "OPERA_v11_Flagship_Demo.ipynb", desc: "Colab notebook for interactive generation", url: `${GH_MAIN}/colab/OPERA_v11_Flagship_Demo.ipynb` },
    { label: "OPERA_v11_Paper_Completion.ipynb", desc: "Colab notebook for paper completion runs", url: `${GH_MAIN}/colab/OPERA_v11_Paper_Completion.ipynb` },
  ],

  limitations: [
    {
      num: "01",
      title: "Non-RoPE Long-Context & Pre-Train Controls",
      body: "The 16K evaluation compares against standard RoPE + QK-Norm only. Adding ALiBi, NoPE, RoPE-scaling baselines, a 56.4M no-tree rung, and a retrained W_cob = 0 control will sharpen attribution further.",
    },
    {
      num: "02",
      title: "Multi-Seed Width Ablations",
      body: "While 384×6 and 640×3 are 3-seed replicated, the no-tree width controls (512×3 and 768×3) are single-seed. Multi-seed replication is needed to bound run-to-run variance on the −0.0049 and −0.0063 BPB deltas.",
    },
    {
      num: "03",
      title: "Batched Serving & Raw Step Speed",
      body: "Flash-Decoder solves single-stream GPU latency (0.80 ms/byte), while heterogeneous batch > 1 serving (requests at different carry depths ctz(t_b+1)) requires ragged/masked batched carry kernels.",
    },
    {
      num: "04",
      title: "Scale & Decontamination Scope",
      body: "Completed scaling ladders cover 5.5M to 71.4M at r = 20 units/param (BPE runs see 4.09× more raw UTF-8 text). All five families share identical seed=42 splits; exact downstream n-gram decontamination was not separately audited.",
    },
  ],

  bibtex: `@article{hafez2026position,
  title   = {Position as Structure: Scaling Attention-Free, Position-Encoding-Free Language Models via Dyadic Fenwick Trees and Associative Fast-Weight Memory},
  author  = {Hafez, Merna},
  year    = {2026},
  month   = {December},
  doi     = {10.5281/zenodo.25514622},
  url     = {https://doi.org/10.5281/zenodo.25514622},
  note    = {Preprint. Code: https://github.com/Merna-Khalid/OPERA-LM}
}`,

  cliCommands: [
    {
      label: "Train OPERA-Byte scaling ladder (v11)",
      cmd: "python experiments/ladder.py run --model opera --variant v11 --width-layers 3 --pool fineweb_bytes_T1024_4GB --rungs 320x3 512x3 768x3 1024x3 --ratio 20 --batch 32 --device cuda",
    },
    {
      label: "Train iso-parameter no-tree control (gdnotree)",
      cmd: "python experiments/ladder.py run --model opera --variant gdnotree --width-layers 3 --pool fineweb_bytes_T1024_4GB --rungs 320x3 512x3 384x6 768x3 --ratio 20 --batch 32 --device cuda",
    },
    {
      label: "Evaluate zero-shot 16,384-byte extrapolation",
      cmd: "python experiments/eval_position.py --arms fw_d1024_L3_r20_v11 tfb_d1280_L3_r20_rope_qknorm --test-pkl fineweb_bytes_16k_test.pkl --eval-len 16384 --train-len 1024 --bin 512 --max-docs 128 --batch 1 --device cuda",
    },
    {
      label: "Run Flash-Decoder A100 CUDA-Graph benchmark (65K)",
      cmd: "python experiments/bench_decode.py --variant v11 --d 1024 --layers 3 --max-ctx 65536 --window 64 --fast-seek --cache-fold --cuda-graph --device cuda",
    },
  ],
};
