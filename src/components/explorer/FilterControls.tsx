"use client";

import { ChevronDown, Search, SlidersHorizontal, Wallet, X } from "lucide-react";
import { COST_RANGES } from "@/lib/costRanges";
import type { Facets, Filters } from "@/lib/types";

interface Props {
  facets: Facets;
  filters: Filters;
  onChange: (next: Filters) => void;
  onReset: () => void;
  activeCount: number;
  /** How many of the active filters live in the collapsed section. */
  advancedCount: number;
}

const selectClass =
  "w-full appearance-none rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-8 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20";

export default function FilterControls({
  facets,
  filters,
  onChange,
  onReset,
  activeCount,
  advancedCount,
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
          // The project rows carry acronyms; the directory supplies the full
          // names, which is what a member of the public will recognise.
          labels={facets.agencyLabels}
        />
        <Select
          label="Status"
          value={filters.status}
          options={facets.statuses}
          allLabel="All statuses"
          onChange={(v) => set("status", v)}
        />
      </div>

      {/* Budget gets its own row — it is the figure the public asks about first. */}
      <label className="relative block">
        <span className="sr-only">Budget range</span>
        <Wallet
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden
        />
        <select
          value={filters.costRange}
          onChange={(e) => set("costRange", e.target.value)}
          aria-label="Budget range"
          className={`${selectClass} pl-9 font-medium`}
        >
          <option value="ALL">Any budget</option>
          {COST_RANGES.map((range) => (
            <option key={range.id} value={range.id}>
              {range.label}
            </option>
          ))}
        </select>
        <Chevron />
      </label>

      <details className="group rounded-lg border border-slate-200 bg-slate-50/60">
        <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700 [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" aria-hidden />
            More filters
            {advancedCount > 0 && (
              <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {advancedCount}
              </span>
            )}
          </span>
          <ChevronDown
            className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180"
            aria-hidden
          />
        </summary>

        <div className="grid grid-cols-2 gap-2 border-t border-slate-200 p-3">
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
          <Select
            label="Province"
            value={filters.province}
            options={facets.provinces}
            allLabel="All provinces"
            onChange={(v) => set("province", v)}
          />
          <Select
            label="Funding tier"
            value={filters.tier}
            options={facets.tiers}
            allLabel="All tiers"
            onChange={(v) => set("tier", v)}
          />
          <Select
            label="Fund source"
            value={filters.classification}
            options={facets.classifications}
            allLabel="All fund sources"
            onChange={(v) => set("classification", v)}
            className="col-span-2"
          />
        </div>
      </details>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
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
  className = "",
  labels,
}: {
  label: string;
  value: string;
  options: string[];
  allLabel: string;
  onChange: (value: string) => void;
  className?: string;
  labels?: Record<string, string>;
}) {
  // A facet with nothing in it — or one with too many values to be a usable
  // dropdown — would be a dead control. Hide it instead.
  if (options.length === 0) return null;

  return (
    <label className={`relative block ${className}`}>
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
            {labels?.[option] ?? option}
          </option>
        ))}
      </select>
      <Chevron />
    </label>
  );
}

function Chevron() {
  return (
    <ChevronDown
      className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
      aria-hidden
    />
  );
}
