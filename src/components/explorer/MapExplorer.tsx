"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowDownWideNarrow,
  Crosshair,
  Download,
  Layers,
  List,
  Map as MapIcon,
  Maximize2,
  Minimize2,
} from "lucide-react";

import DynamicMap from "@/components/map/DynamicMap";
import type { MapBounds } from "@/components/map/ProjectMap";
import FilterControls from "./FilterControls";
import ProjectList from "./ProjectList";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useFullscreen } from "@/hooks/useFullscreen";
import { costRangeById, SORT_OPTIONS } from "@/lib/costRanges";
import { CLUSTER_SCALE } from "@/lib/mapStyles";
import { normalizeDataset } from "@/lib/normalize";
import { formatCount, formatPesoCompact } from "@/lib/format";
import {
  EMPTY_FACETS,
  EMPTY_FILTERS,
  UNSPECIFIED_AGENCY,
  type Dataset,
  type Filters,
  type Project,
} from "@/lib/types";

const DATA_URL = "/data/projects.json";

export default function MapExplorer() {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [syncToView, setSyncToView] = useState(false);
  const [mobileView, setMobileView] = useState<"map" | "list">("map");
  const { expanded, toggle, exit } = useFullscreen();

  const debouncedSearch = useDebouncedValue(filters.search);

  useEffect(() => {
    let cancelled = false;
    fetch(DATA_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`Dataset request failed (${res.status})`);
        return res.json();
      })
      .then((json) => {
        if (!cancelled) setDataset(normalizeDataset(json));
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const projects = useMemo(() => dataset?.projects ?? [], [dataset]);

  /** Attribute filters — this is what the map plots. */
  const filtered = useMemo(() => {
    const needle = debouncedSearch.trim().toLowerCase();
    const {
      agency,
      status,
      fiscalYear,
      typology,
      tier,
      classification,
      province,
      costRange,
    } = filters;
    const band = costRange === "ALL" ? undefined : costRangeById(costRange);

    if (
      !needle &&
      !band &&
      agency === "ALL" &&
      status === "ALL" &&
      fiscalYear === "ALL" &&
      typology === "ALL" &&
      tier === "ALL" &&
      classification === "ALL" &&
      province === "ALL"
    ) {
      return projects;
    }

    const out: Project[] = [];
    for (let i = 0; i < projects.length; i++) {
      const p = projects[i];
      if (agency !== "ALL" && p.agency !== agency) continue;
      if (status !== "ALL" && p.status !== status) continue;
      if (fiscalYear !== "ALL" && p.fiscalYear !== fiscalYear) continue;
      if (typology !== "ALL" && p.typology !== typology) continue;
      if (tier !== "ALL" && p.tierType !== tier) continue;
      if (classification !== "ALL" && p.classification !== classification) continue;
      if (province !== "ALL" && p.province !== province) continue;
      if (band && (p.costValue < band.min || p.costValue >= band.max)) continue;
      if (needle && !p.search.includes(needle)) continue;
      out.push(p);
    }
    return out;
  }, [projects, debouncedSearch, filters]);

  /** What is currently on screen — drives the counter and the sync toggle. */
  const inView = useMemo(() => {
    if (!bounds) return filtered;
    const out: Project[] = [];
    for (let i = 0; i < filtered.length; i++) {
      const p = filtered[i];
      if (
        p.lat <= bounds.north &&
        p.lat >= bounds.south &&
        p.lng <= bounds.east &&
        p.lng >= bounds.west
      ) {
        out.push(p);
      }
    }
    return out;
  }, [filtered, bounds]);

  /** Sorting is a reading aid for the panel, so the map layer is left alone. */
  const listed = useMemo(() => {
    const base = syncToView ? inView : filtered;
    if (filters.sort === "default") return base;
    const copy = base.slice();
    switch (filters.sort) {
      case "cost-desc":
        return copy.sort((a, b) => b.costValue - a.costValue);
      case "cost-asc":
        return copy.sort((a, b) => a.costValue - b.costValue);
      case "name":
        return copy.sort((a, b) => a.name.localeCompare(b.name));
      default:
        return base;
    }
  }, [syncToView, inView, filtered, filters.sort]);

  const summary = useMemo(() => {
    let cost = 0;
    const agencies = new Set<string>();
    for (let i = 0; i < filtered.length; i++) {
      cost += filtered[i].costValue;
      const agency = filtered[i].agency;
      if (agency !== UNSPECIFIED_AGENCY) agencies.add(agency);
    }
    return { cost, agencies: agencies.size };
  }, [filtered]);

  const advancedFilterCount = useMemo(
    () =>
      (filters.fiscalYear !== "ALL" ? 1 : 0) +
      (filters.typology !== "ALL" ? 1 : 0) +
      (filters.province !== "ALL" ? 1 : 0) +
      (filters.tier !== "ALL" ? 1 : 0) +
      (filters.classification !== "ALL" ? 1 : 0),
    [filters],
  );

  const activeFilterCount =
    advancedFilterCount +
    (filters.search.trim() ? 1 : 0) +
    (filters.agency !== "ALL" ? 1 : 0) +
    (filters.status !== "ALL" ? 1 : 0) +
    (filters.costRange !== "ALL" ? 1 : 0);

  // What the pin colours encode is read off the data, not assumed — in the live
  // export pin_color tracks typology rather than status.
  const legend = dataset?.legend;

  /**
   * Records the register holds but the map cannot show. Stated plainly so the
   * map is not read as the complete register: 11% of the live export has no
   * usable coordinates.
   */
  const sourceCount = Math.max(
    dataset?.meta.records_in_source ?? 0,
    projects.length + (dataset?.skipped ?? 0),
  );
  const unmapped = sourceCount - projects.length;

  const handleSelect = useCallback((id: string) => {
    setSelectedId(id);
    setMobileView("map");
  }, []);

  const handleMapSelect = useCallback((id: string | null) => {
    setSelectedId(id);
  }, []);

  const handleBounds = useCallback((next: MapBounds | null) => {
    setBounds(next);
  }, []);

  const downloadCsv = useCsvDownload(filtered);

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
        <p className="font-semibold">The project dataset could not be loaded.</p>
        <p className="mt-1 text-red-700">{error}</p>
        <p className="mt-2 text-xs text-red-600">
          Expected a JSON file at <code>{DATA_URL}</code>.
        </p>
      </div>
    );
  }

  return (
    <section id="map" className="scroll-mt-24">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
            Interactive showcase
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Regional Investment Map
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Every project endorsed to the Regional Development Council, plotted by
            its actual site coordinates. Zoom in to break clusters apart, or use
            the filters to narrow the view.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={downloadCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-blue-500 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden />
            Download results (CSV)
          </button>
          <button
            type="button"
            onClick={toggle}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
          >
            <Maximize2 className="h-4 w-4" aria-hidden />
            Full screen
          </button>
        </div>
      </div>

      {/* Live figures for the current selection */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric
          label="Projects plotted"
          value={dataset ? formatCount(filtered.length) : "—"}
          hint={
            dataset && filtered.length !== projects.length
              ? `of ${formatCount(projects.length)} mapped`
              : unmapped > 0
                ? `of ${formatCount(sourceCount)} in the register`
                : "across Eastern Visayas"
          }
          accent
        />
        <Metric
          label="Indicative investment"
          value={dataset ? formatPesoCompact(summary.cost) : "—"}
          hint="sum of listed project costs"
        />
        <Metric
          label="Implementing agencies"
          value={dataset ? formatCount(summary.agencies) : "—"}
          hint="represented in results"
        />
        <Metric
          label="Within current view"
          value={dataset && bounds ? formatCount(inView.length) : "—"}
          hint={syncToView ? "results panel is synced" : "pan or zoom to update"}
        />
      </div>

      {/* In full screen the explorer becomes a viewport overlay; otherwise this
          wrapper disappears and the panels lay out inline. */}
      <div
        className={
          expanded
            ? "fixed inset-0 z-[1000] flex flex-col gap-3 bg-slate-100 p-3 sm:p-4"
            : "contents"
        }
        {...(expanded
          ? {
              role: "dialog" as const,
              "aria-modal": true,
              "aria-label": "Regional Investment Map, full screen",
            }
          : {})}
      >
        {expanded && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
            <div className="flex items-center gap-3">
              <p className="text-sm font-bold text-slate-900">
                Regional Investment Map
              </p>
              <p className="hidden text-xs text-slate-500 sm:block">
                {dataset ? formatCount(filtered.length) : "—"} projects plotted ·{" "}
                {dataset ? formatPesoCompact(summary.cost) : "—"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden text-[11px] text-slate-400 sm:inline">
                Press Esc to close
              </span>
              <button
                type="button"
                onClick={exit}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-500 hover:text-blue-700"
              >
                <Minimize2 className="h-3.5 w-3.5" aria-hidden />
                Exit full screen
              </button>
            </div>
          </div>
        )}

        {/* Mobile map/list switch */}
        <div className={`flex gap-2 lg:hidden ${expanded ? "" : "mb-3"}`}>
          <TabButton
            active={mobileView === "map"}
            onClick={() => setMobileView("map")}
            icon={<MapIcon className="h-4 w-4" aria-hidden />}
            label="Map"
          />
          <TabButton
            active={mobileView === "list"}
            onClick={() => setMobileView("list")}
            icon={<List className="h-4 w-4" aria-hidden />}
            label={`Results (${formatCount(listed.length)})`}
          />
        </div>

        <div
          className={`grid gap-4 lg:grid-cols-3 ${
            expanded ? "min-h-0 flex-1" : "lg:items-stretch"
          }`}
        >
          {/* Results panel */}
          <div
            className={`flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${
              expanded ? "min-h-0 h-full" : "h-[560px] lg:h-[660px]"
            } ${mobileView === "list" ? "flex" : "hidden lg:flex"}`}
          >
          <FilterControls
            facets={dataset?.facets ?? EMPTY_FACETS}
            filters={filters}
            onChange={setFilters}
            onReset={() => setFilters(EMPTY_FILTERS)}
            activeCount={activeFilterCount}
            advancedCount={advancedFilterCount}
          />

          <div className="my-3 space-y-2 border-y border-slate-100 py-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-600">
                {dataset ? formatCount(listed.length) : "—"} result
                {listed.length === 1 ? "" : "s"}
              </p>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={syncToView}
                  onChange={(e) => setSyncToView(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 accent-blue-600"
                />
                <Crosshair className="h-3.5 w-3.5 text-slate-400" aria-hidden />
                Match map view
              </label>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                {filtered.length > 0
                  ? `Total ${formatPesoCompact(summary.cost)}`
                  : "No budget in range"}
              </span>
              <label className="inline-flex items-center gap-1.5">
                <span className="sr-only">Sort results</span>
                <ArrowDownWideNarrow
                  className="h-3.5 w-3.5 text-slate-400"
                  aria-hidden
                />
                <select
                  value={filters.sort}
                  onChange={(e) =>
                    setFilters({ ...filters, sort: e.target.value })
                  }
                  aria-label="Sort results"
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600 outline-none focus:border-blue-600"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

            {dataset ? (
              <ProjectList
                projects={listed}
                selectedId={selectedId}
                onSelect={handleSelect}
              />
            ) : (
              <SkeletonList />
            )}
          </div>

          {/* Map */}
          <div
            className={`rounded-2xl border border-slate-200 bg-white p-2 shadow-sm lg:col-span-2 ${
              expanded ? "min-h-0 h-full" : "h-[560px] lg:h-[660px]"
            } ${mobileView === "map" ? "block" : "hidden lg:block"}`}
          >
            <DynamicMap
              projects={filtered}
              selectedId={selectedId}
              onSelect={handleMapSelect}
              onBoundsChange={handleBounds}
            />
          </div>
        </div>
      </div>

      <div className={`mt-4 grid gap-3 lg:grid-cols-2 ${expanded ? "hidden" : ""}`}>
        {legend && legend.items.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-sm">
            <p className="mb-2 inline-flex items-center gap-1.5 font-semibold text-slate-700">
              <Layers className="h-3.5 w-3.5" aria-hidden />
              Pin colour — project{" "}
              {legend.field === "typology" ? "typology" : "status"}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {legend.items.map((item) => (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1.5"
                >
                  <PinSwatch color={item.color} />
                  {item.label}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* The cluster ramp is read straight from the same scale the map uses. */}
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-sm">
          <p className="mb-2 font-semibold text-slate-700">
            Merged pin colour — projects in the group
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {CLUSTER_SCALE.map((step) => (
              <span key={step.min} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full border-2 border-white shadow-sm"
                  style={{ background: step.fill }}
                  aria-hidden
                />
                {step.label}
              </span>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Zoom in, or click a merged pin, to break it apart.
            {unmapped > 0 && (
              <>
                {" "}
                {formatCount(unmapped)} of {formatCount(sourceCount)} records in
                the register have no usable coordinates and are not plotted.
              </>
            )}
          </p>
        </div>
      </div>
    </section>
  );
}

/** Miniature of the map pin, so the legend matches what is on the map. */
function PinSwatch({ color }: { color: string }) {
  return (
    <svg
      width="11"
      height="16"
      viewBox="0 0 26 38"
      aria-hidden
      className="shrink-0"
    >
      <path
        d="M13 37.2C13 37.2 25 22.6 25 13A12 12 0 1 0 1 13c0 9.6 12 24.2 12 24.2z"
        fill={color}
        stroke="#ffffff"
        strokeWidth="2"
      />
      <circle cx="13" cy="13" r="4.4" fill="#ffffff" fillOpacity="0.92" />
    </svg>
  );
}

function Metric({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p
        className={`mt-1 text-xl font-bold tabular-nums sm:text-2xl ${
          accent ? "text-blue-700" : "text-slate-900"
        }`}
      >
        {value}
      </p>
      <p className="mt-0.5 truncate text-[11px] text-slate-500">{hint}</p>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
        active
          ? "border-blue-600 bg-blue-600 text-white"
          : "border-slate-300 bg-white text-slate-600"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function SkeletonList() {
  return (
    <div className="flex-1 space-y-2 overflow-hidden">
      {Array.from({ length: 5 }, (_, i) => (
        <div
          key={i}
          className="h-[108px] animate-pulse rounded-xl border border-slate-100 bg-slate-50"
        />
      ))}
    </div>
  );
}

/** Client-side CSV export of whatever the filters currently select. */
function useCsvDownload(projects: Project[]) {
  const ref = useRef(projects);

  useEffect(() => {
    ref.current = projects;
  }, [projects]);

  return useCallback(() => {
    const rows = ref.current;
    if (!rows.length) return;

    const header = [
      "id",
      "name",
      "agency",
      "status",
      "fiscal_year",
      "tier_type",
      "typology",
      "classification",
      "province",
      "district",
      "cost",
      "latitude",
      "longitude",
    ];
    const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const lines = [header.join(",")];
    for (const p of rows) {
      lines.push(
        [
          p.id,
          p.name,
          p.agency,
          p.status,
          p.fiscalYear,
          p.tierType,
          p.typology,
          p.classification,
          p.province,
          p.district,
          String(p.costValue),
          String(p.lat),
          String(p.lng),
        ]
          .map(escape)
          .join(","),
      );
    }

    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rdc8-projects.csv";
    a.click();
    URL.revokeObjectURL(url);
  }, []);
}
