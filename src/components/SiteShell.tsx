"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import { OPERA_DATA } from "@/data/operaData";
import { useTheme } from "./ThemeProvider";

export const SITE_ROUTES = [
  { href: "/", label: "Overview", short: "00" },
  { href: "/architecture", label: "Architecture & Math", short: "01" },
  { href: "/erasure", label: "Erasure & Evolution", short: "02" },
  { href: "/lineage", label: "Lineage", short: "03" },
  { href: "/results", label: "Results & Systems", short: "04" },
  { href: "/cite", label: "Limitations & Cite", short: "05" },
];

function normalizePath(p: string) {
  if (!p || p === "/") return "/";
  return p.replace(/\/+$/, "");
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = normalizePath(usePathname() || "/");
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-paper-50 text-stone-800 transition-colors duration-150 dark:bg-charcoal-950 dark:text-stone-200">
      <header className="sticky top-0 z-50 border-b border-stone-300/80 bg-paper-50/95 backdrop-blur-sm dark:border-stone-800 dark:bg-charcoal-950/95">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link
            href="/"
            className="flex items-baseline gap-2 text-stone-950 dark:text-stone-50"
          >
            <span className="font-serif text-xl font-semibold tracking-tight">OPERA</span>
            <span className="font-mono text-[11px] text-stone-500 dark:text-stone-400">
              preprint · v1
            </span>
          </Link>

          <nav className="hidden h-full items-center gap-6 md:flex" aria-label="Primary navigation">
            {SITE_ROUTES.map((route) => {
              const active = pathname === route.href;
              return (
                <Link
                  key={route.href}
                  href={route.href}
                  className={`relative flex h-full items-center text-[13px] transition-colors ${
                    active
                      ? "font-semibold text-stone-950 dark:text-white"
                      : "font-medium text-stone-600 hover:text-stone-950 dark:text-stone-400 dark:hover:text-stone-100"
                  }`}
                >
                  {route.label}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-blue-700 dark:bg-blue-400" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <a
              href={OPERA_DATA.meta.zenodoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1 font-mono text-xs text-stone-600 underline-offset-4 hover:text-blue-700 hover:underline sm:inline-flex dark:text-stone-400 dark:hover:text-blue-400"
            >
              PDF
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Switch color theme"
              className="inline-flex items-center gap-1.5 rounded border border-stone-300 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-stone-700 transition hover:border-stone-500 hover:text-stone-950 dark:border-stone-700 dark:bg-charcoal-900 dark:text-stone-300 dark:hover:border-stone-500 dark:hover:text-white"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  <span>Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-stone-300 text-stone-700 md:hidden dark:border-stone-700 dark:text-stone-300"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-stone-300/80 bg-paper-50 px-5 py-3 md:hidden dark:border-stone-800 dark:bg-charcoal-950">
            <nav className="flex flex-col gap-1">
              {SITE_ROUTES.map((route) => {
                const active = pathname === route.href;
                return (
                  <Link
                    key={route.href}
                    href={route.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between rounded px-3 py-2 text-sm ${
                      active
                        ? "bg-stone-200/70 font-semibold text-stone-950 dark:bg-stone-800 dark:text-white"
                        : "text-stone-600 dark:text-stone-400"
                    }`}
                  >
                    <span>{route.label}</span>
                    <span className="font-mono text-xs text-stone-400">{route.short}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-20 border-t border-stone-300/80 py-10 dark:border-stone-800">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 text-xs text-stone-500 sm:px-8 dark:text-stone-400">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-serif text-sm font-semibold text-stone-900 dark:text-stone-100">
              OPERA: Position as Structure
            </span>
            <span>&middot;</span>
            <span>Merna Hafez (2026)</span>
            <span>&middot;</span>
            <a
              href={OPERA_DATA.meta.zenodoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-blue-700 underline-offset-4 hover:underline dark:text-blue-400"
            >
              DOI {OPERA_DATA.meta.zenodoDoi}
            </a>
          </div>
          <div className="flex items-center gap-5 font-mono">
            <a
              href={OPERA_DATA.meta.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-stone-950 dark:hover:text-stone-100"
            >
              GitHub
            </a>
            <a
              href={OPERA_DATA.meta.orcidUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-stone-950 dark:hover:text-stone-100"
            >
              ORCID
            </a>
            <Link href="/cite" className="hover:text-stone-950 dark:hover:text-stone-100">
              BibTeX
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
