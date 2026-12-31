import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";

interface ChapterLink {
  href: string;
  label: string;
  title: string;
}

export function ChapterNav({
  prev,
  next,
}: {
  prev?: ChapterLink;
  next?: ChapterLink;
}) {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-14 sm:px-8">
      <div className="grid gap-4 border-t border-stone-300/80 pt-8 sm:grid-cols-2 dark:border-stone-800">
        {prev ? (
          <Link
            href={prev.href}
            className="group flex flex-col items-start rounded-md border border-stone-300/80 bg-white px-5 py-4 transition hover:border-stone-500 dark:border-stone-800 dark:bg-charcoal-900 dark:hover:border-stone-600"
          >
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
              {prev.label}
            </span>
            <span className="mt-1 font-serif text-xl text-stone-950 dark:text-stone-100">
              {prev.title}
            </span>
          </Link>
        ) : (
          <div />
        )}

        {next ? (
          <Link
            href={next.href}
            className="group flex flex-col items-end rounded-md border border-stone-300/80 bg-white px-5 py-4 text-right transition hover:border-stone-500 dark:border-stone-800 dark:bg-charcoal-900 dark:hover:border-stone-600"
          >
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
              {next.label}
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
            <span className="mt-1 font-serif text-xl text-stone-950 dark:text-stone-100">
              {next.title}
            </span>
          </Link>
        ) : (
          <div />
        )}
      </div>
    </div>
  );
}
