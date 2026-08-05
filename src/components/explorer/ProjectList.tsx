"use client";

import { MapPin } from "lucide-react";
import { useVirtualList } from "@/hooks/useVirtualList";
import { formatPeso } from "@/lib/format";
import type { Project } from "@/lib/types";

const ROW_HEIGHT = 116;

interface Props {
  projects: Project[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export default function ProjectList({ projects, selectedId, onSelect }: Props) {
  const { ref, onScroll, start, end, totalHeight, offsetTop } =
    useVirtualList<HTMLDivElement>({
      count: projects.length,
      rowHeight: ROW_HEIGHT,
    });

  if (projects.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 p-6 text-center">
        <MapPin className="h-6 w-6 text-slate-300" aria-hidden />
        <p className="text-sm font-medium text-slate-600">No matching projects</p>
        <p className="text-xs text-slate-500">
          Adjust the filters or widen the map view to see results.
        </p>
      </div>
    );
  }

  const rows = [];
  for (let i = start; i < end; i++) {
    const project = projects[i];
    rows.push(
      <ProjectCard
        key={project.id}
        project={project}
        selected={project.id === selectedId}
        onSelect={onSelect}
      />,
    );
  }

  return (
    <div
      ref={ref}
      onScroll={onScroll}
      className="rdc-scroll flex-1 overflow-y-auto pr-1"
      role="list"
      aria-label={`${projects.length} matching projects`}
    >
      {/* Spacer keeps the scrollbar honest while only ~20 cards exist in the DOM. */}
      <div style={{ height: totalHeight, position: "relative" }}>
        <div
          style={{
            position: "absolute",
            top: offsetTop,
            left: 0,
            right: 0,
          }}
        >
          {rows}
        </div>
      </div>
    </div>
  );
}

function ProjectCard({
  project,
  selected,
  onSelect,
}: {
  project: Project;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <div style={{ height: ROW_HEIGHT }} className="pb-2" role="listitem">
      <button
        type="button"
        onClick={() => onSelect(project.id)}
        aria-current={selected}
        className={`h-full w-full rounded-xl border p-3 text-left transition ${
          selected
            ? "border-blue-600 bg-blue-50/70 ring-1 ring-blue-600/30"
            : "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/40"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-700">
            {project.agency}
          </span>
          <span className="shrink-0 font-mono text-[10px] text-slate-400">
            #{project.id}
          </span>
        </div>

        <h3 className="mt-1.5 line-clamp-2 text-[13px] font-semibold leading-snug text-slate-800">
          {project.name}
        </h3>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold text-slate-700">
            {project.costValue > 0 ? formatPeso(project.costValue) : project.cost}
          </span>
          <span className="inline-flex items-center gap-1 truncate text-slate-500">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: project.pinColor }}
              aria-hidden
            />
            {project.status}
          </span>
        </div>
      </button>
    </div>
  );
}
