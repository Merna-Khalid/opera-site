"use client";

import React, { useState } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { OPERA_DATA } from "@/data/operaData";
import { MathInline } from "./Math";

function CopyBlock({ label, text, buttonText = "Copy" }: { label?: string; text: string; buttonText?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
    }
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div>
      {label && <div className="mb-1.5 text-xs font-medium text-stone-600 dark:text-stone-400">{label}</div>}
      <div className="relative rounded border border-stone-300/80 bg-paper-50 px-4 py-3 dark:border-stone-800 dark:bg-charcoal-950">
        <button
          type="button"
          onClick={handleCopy}
          className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded border border-stone-300 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-stone-700 transition hover:border-stone-500 hover:text-stone-950 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-300 dark:hover:border-stone-500"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-700 dark:text-emerald-400" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : buttonText}
        </button>
        <pre className="opera-scroll-x overflow-x-auto whitespace-pre-wrap break-words pt-10 font-mono text-xs leading-relaxed text-stone-800 sm:pr-28 sm:pt-0 dark:text-stone-200">
          {text}
        </pre>
      </div>
    </div>
  );
}

export function CiteSection() {
  return (
    <section id="cite" className="mx-auto max-w-6xl px-5 pt-10 sm:px-8">
      <div className="max-w-3xl">
        <div className="font-mono text-xs uppercase tracking-wider text-stone-500 dark:text-stone-400">
          Section 5.1 · Open Boundaries &amp; Verification
        </div>
        <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">
          Limitations, Open Questions &amp; Citation
        </h2>
        <p className="mt-3 text-[15.5px] leading-relaxed text-stone-600 dark:text-stone-300">
          Transparent boundaries make empirical work reusable. Below are the four limitations documented in Section 6 of
          the preprint, verified raw artifacts on GitHub, environment prerequisites, and copyable citation metadata.
        </p>
      </div>

      {/* Balanced 2x2 Hairline Limitations Grid */}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-md border border-stone-300/80 bg-white p-5 dark:border-stone-800 dark:bg-charcoal-900">
          <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">01</span>
          <h3 className="mt-1 text-xl font-semibold">Non-RoPE Long-Context &amp; Pre-Train Controls</h3>
          <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
            The 16K evaluation compares against standard RoPE + QK-Norm only. Adding ALiBi, NoPE, RoPE-scaling
            baselines, a 56.4M no-tree rung, and a retrained <MathInline tex="W_{\text{cob}} = 0" /> control will
            sharpen attribution further.
          </p>
        </div>

        <div className="rounded-md border border-stone-300/80 bg-white p-5 dark:border-stone-800 dark:bg-charcoal-900">
          <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">02</span>
          <h3 className="mt-1 text-xl font-semibold">Multi-Seed Width Ablations</h3>
          <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
            While 384×6 and 640×3 are 3-seed replicated, the no-tree width controls (512×3 and 768×3) are single-seed.
            Multi-seed replication is needed to bound run-to-run variance on the −0.0049 and −0.0063 BPB deltas.
          </p>
        </div>

        <div className="rounded-md border border-stone-300/80 bg-white p-5 dark:border-stone-800 dark:bg-charcoal-900">
          <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">03</span>
          <h3 className="mt-1 text-xl font-semibold">Batched Serving &amp; Raw Step Speed</h3>
          <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
            Flash-Decoder solves single-stream GPU latency (0.80 ms/byte), while heterogeneous{" "}
            <code className="font-mono text-xs">batch &gt; 1</code> serving (requests at distinct carry depths{" "}
            <MathInline tex="\mathrm{ctz}(t_b + 1)" />) requires ragged/masked batched carry kernels.
          </p>
        </div>

        <div className="rounded-md border border-stone-300/80 bg-white p-5 dark:border-stone-800 dark:bg-charcoal-900">
          <span className="font-mono text-xs font-semibold text-blue-700 dark:text-blue-400">04</span>
          <h3 className="mt-1 text-xl font-semibold">Scale &amp; Decontamination Scope</h3>
          <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
            Completed scaling ladders cover 5.5M to 71.4M at r = 20 units/param (BPE runs see 4.09× more raw UTF-8
            text). All five families share identical <code className="font-mono text-xs">seed=42</code> splits; exact
            downstream n-gram decontamination was not separately audited.
          </p>
        </div>
      </div>

      {/* Verified Tracked GitHub Artifacts & Notebooks */}
      <div className="mt-10 rounded-md border border-stone-300/80 bg-white p-6 dark:border-stone-800 dark:bg-charcoal-900">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-xl font-semibold sm:text-2xl">Archived Data, Scripts &amp; Notebooks (GitHub)</h3>
          <span className="font-mono text-xs text-stone-500 dark:text-stone-400">Verified tracked files on main</span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {OPERA_DATA.trackedArtifacts.map((a) => (
            <a
              key={a.url}
              href={a.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded border border-stone-200 bg-paper-50 p-3 transition hover:border-blue-700/50 dark:border-stone-800 dark:bg-charcoal-950 dark:hover:border-blue-400/50"
            >
              <div className="flex items-center justify-between gap-2 font-mono text-xs font-medium text-blue-700 dark:text-blue-400">
                <span className="truncate">{a.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
              </div>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">{a.desc}</p>
            </a>
          ))}
        </div>
      </div>

      {/* BibTeX & Reproduction Commands */}
      <div className="mt-8 rounded-md border border-stone-300/80 bg-white p-6 dark:border-stone-800 dark:bg-charcoal-900">
        <h3 className="text-2xl font-semibold">Cite This Preprint (BibTeX)</h3>
        <div className="mt-3">
          <CopyBlock text={OPERA_DATA.bibtex} buttonText="Copy BibTeX" />
        </div>
        <p className="mt-2 text-xs text-stone-500 dark:text-stone-400">
          Note: for venues that reserve <code className="font-mono">@article</code> strictly for peer-reviewed journal
          entries, swap the entry type to <code className="font-mono">@misc</code>.
        </p>

        <h3 className="mt-8 text-2xl font-semibold">Primary Reproduction Commands</h3>
        <div className="mt-2 rounded border border-stone-200 bg-paper-50 px-4 py-3 text-xs leading-relaxed text-stone-600 dark:border-stone-800 dark:bg-charcoal-950 dark:text-stone-400">
          <strong className="font-semibold text-stone-800 dark:text-stone-200">Prerequisites:</strong>{" "}
          PyTorch 2.14.1+cu130, <code className="font-mono">bfloat16</code> AMP,{" "}
          <code className="font-mono">torch.compile(mode=&apos;default&apos;, recompile_limit=64)</code>, and{" "}
          <code className="font-mono">OPERA_TRITON_CUSTOM_OP=1</code> on CUDA. Commands expect pre-packed FineWeb-Edu
          pools (<code className="font-mono">fineweb_bytes_T1024_4GB</code>,{" "}
          <code className="font-mono">fineweb_bytes_16k_test.pkl</code>) created via the repo&apos;s data setup in{" "}
          <code className="font-mono">colab/OPERA_v11_Scale.ipynb</code>.
        </div>

        <div className="mt-4 space-y-4">
          {OPERA_DATA.cliCommands.map((c) => (
            <CopyBlock key={c.label} label={c.label} text={c.cmd} />
          ))}
        </div>
      </div>
    </section>
  );
}
