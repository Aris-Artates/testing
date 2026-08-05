"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import type { Facets, Filters } from "@/lib/types";

interface Props {
  facets: Facets;
  filters: Filters;
  onChange: (next: Filters) => void;
  onReset: () => void;
  activeCount: number;
}

const selectClass =
  "w-full appearance-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20";

export default function FilterControls({
  facets,
  filters,
  onChange,
  onReset,
  activeCount,
}: Props) {
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    onChange({ ...filters, [key]: value });

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden
        />
        <input
          type="search"
          value={filters.search}
          onChange={(e) => set("search", e.target.value)}
          placeholder="Search by project name, ID, agency or district"
          aria-label="Search projects"
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Select
          label="Implementing agency"
          value={filters.agency}
          options={facets.agencies}
          allLabel="All agencies"
          onChange={(v) => set("agency", v)}
        />
        <Select
          label="Status"
          value={filters.status}
          options={facets.statuses}
          allLabel="All statuses"
          onChange={(v) => set("status", v)}
        />
        <Select
          label="Fiscal year"
          value={filters.fiscalYear}
          options={facets.fiscalYears}
          allLabel="All fiscal years"
          onChange={(v) => set("fiscalYear", v)}
        />
        <Select
          label="Typology"
          value={filters.typology}
          options={facets.typologies}
          allLabel="All typologies"
          onChange={(v) => set("typology", v)}
        />
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
          {activeCount > 0
            ? `${activeCount} filter${activeCount > 1 ? "s" : ""} applied`
            : "No filters applied"}
        </span>
        {activeCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold text-blue-700 transition hover:bg-blue-50"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            Clear all
          </button>
        )}
      </div>
    </div>
  );
}

function Select({
  label,
  value,
  options,
  allLabel,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  allLabel: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className={selectClass}
      >
        <option value="ALL">{allLabel}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
