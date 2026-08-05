"use client";

import { useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import Seal from "./Seal";
import type { SiteConfig } from "@/lib/types";

const NAV = [
  { label: "Investment Map", href: "#map" },
  { label: "Announcements", href: "#announcements" },
  { label: "Services", href: "#services" },
  { label: "Transparency", href: "#transparency" },
  { label: "Contact", href: "#contact" },
];

export default function Header({ agency }: { agency: SiteConfig["agency"] }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-[900] border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <a href="#top" className="flex items-center gap-3">
          <Seal />
          <span className="leading-tight">
            <span className="block text-sm font-bold text-slate-900 sm:text-base">
              {agency.short}
            </span>
            <span className="block text-[11px] text-slate-500 sm:text-xs">
              {agency.region}
            </span>
          </span>
        </a>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-blue-800"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={agency.portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 sm:inline-flex"
          >
            Staff Portal
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
          </a>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Toggle navigation menu"
            className="rounded-lg border border-slate-300 p-2 text-slate-700 lg:hidden"
          >
            {open ? (
              <X className="h-4 w-4" aria-hidden />
            ) : (
              <Menu className="h-4 w-4" aria-hidden />
            )}
          </button>
        </div>
      </div>

      {open && (
        <nav
          className="border-t border-slate-200 bg-white px-4 py-2 lg:hidden"
          aria-label="Mobile"
        >
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-md px-2 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {item.label}
            </a>
          ))}
          <a
            href={agency.portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 block rounded-md px-2 py-2.5 text-sm font-semibold text-blue-800"
          >
            Staff Portal ↗
          </a>
        </nav>
      )}
    </header>
  );
}
