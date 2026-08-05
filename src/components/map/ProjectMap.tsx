"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet.markercluster";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";

import type { Project } from "@/lib/types";
import { escapeHtml, formatPeso } from "@/lib/format";
import {
  clusterStep,
  PIN_HEIGHT,
  PIN_WIDTH,
  pinSvg,
} from "@/lib/mapStyles";

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

interface Props {
  projects: Project[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onBoundsChange?: (bounds: MapBounds | null) => void;
}

/** Region VIII (Eastern Visayas) — the initial frame and the "reset view" target. */
const REGION_BOUNDS = L.latLngBounds([9.55, 123.6], [12.95, 126.1]);

/**
 * One L.DivIcon per distinct pin colour, shared by every marker using it.
 * Leaflet is happy to reuse icon instances, and 10k markers over ~8 colours
 * means 8 objects instead of 10,000.
 */
const iconCache = new Map<string, L.DivIcon>();

function iconFor(color: string, selected = false): L.DivIcon {
  const key = selected ? `sel:${color}` : color;
  let icon = iconCache.get(key);
  if (!icon) {
    const scale = selected ? 1.35 : 1;
    const w = PIN_WIDTH * scale;
    const h = PIN_HEIGHT * scale;
    icon = L.divIcon({
      className: `rdc-pin-wrap${selected ? " rdc-pin-wrap--selected" : ""}`,
      html: pinSvg(color, selected),
      iconSize: [w, h],
      // Anchored at the tip, so the pin points at the actual coordinate.
      iconAnchor: [w / 2, h],
      popupAnchor: [0, -h + 4],
    });
    iconCache.set(key, icon);
  }
  return icon;
}

function popupHtml(p: Project): string {
  const rows: Array<[string, string]> = [
    ["Implementing agency", p.agencyName || p.agency],
    ["Indicative cost", p.costValue > 0 ? formatPeso(p.costValue) : p.cost],
    ["Fiscal year", p.fiscalYear || "—"],
    ["Tier", p.tierType || "—"],
    ["Typology", p.typology || "—"],
    ...((p.classification
      ? [["Classification", p.classification]]
      : []) as Array<[string, string]>),
    ...((p.district ? [["District / office", p.district]] : []) as Array<
      [string, string]
    >),
    ["Location", `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`],
  ];

  return `
    <div class="rdc-popup">
      <p class="rdc-popup__id">Project ID ${escapeHtml(p.id)}</p>
      <h3 class="rdc-popup__title">${escapeHtml(p.name)}</h3>
      <dl class="rdc-popup__grid">
        ${rows
          .map(
            ([label, value]) =>
              `<dt>${label}</dt><dd>${escapeHtml(String(value))}</dd>`,
          )
          .join("")}
      </dl>
      <p class="rdc-popup__status">
        <span class="rdc-popup__dot" style="background:${p.pinColor}"></span>
        ${escapeHtml(p.status)}
      </p>
    </div>`;
}

function clusterIcon(cluster: L.MarkerCluster): L.DivIcon {
  const count = cluster.getChildCount();
  const step = clusterStep(count);
  const label = count >= 1000 ? `${(count / 1000).toFixed(1)}k` : String(count);

  return L.divIcon({
    className: "rdc-cluster-wrap",
    html: `<span class="rdc-cluster" style="width:${step.size}px;height:${step.size}px;background:${step.fill};color:${step.text}">${label}</span>`,
    iconSize: L.point(step.size, step.size),
    iconAnchor: [step.size / 2, step.size / 2],
  });
}

export default function ProjectMap({
  projects,
  selectedId,
  onSelect,
  onBoundsChange,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const clusterRef = useRef<L.MarkerClusterGroup | null>(null);
  const markersRef = useRef(new Map<string, L.Marker>());
  /** Pin colour per project id, so a highlighted pin can be restored. */
  const colorsRef = useRef(new Map<string, string>());
  const highlightedRef = useRef<{ id: string; color: string } | null>(null);
  const hintTimer = useRef<number | undefined>(undefined);
  const [hint, setHint] = useState(false);

  // Callbacks live in refs so changing them never tears down the map.
  const selectRef = useRef(onSelect);
  const boundsRef = useRef(onBoundsChange);

  useEffect(() => {
    selectRef.current = onSelect;
    boundsRef.current = onBoundsChange;
  });

  /* --- map lifecycle: created once ---------------------------------- */
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const container = containerRef.current;
    const map = L.map(container, {
      center: REGION_BOUNDS.getCenter(),
      zoom: 8,
      preferCanvas: true,
      zoomControl: false,
      attributionControl: true,
      maxZoom: 18,
      minZoom: 6,
      worldCopyJump: false,
      // The map sits mid-page; letting it eat the wheel would trap the reader.
      scrollWheelZoom: false,
    });

    // The panel can still be laying out when Leaflet mounts; fitting the region
    // before the container has a real size lands the map on an empty ocean tile.
    let framed = false;
    const resize = new ResizeObserver(() => {
      if (container.clientWidth === 0 || container.clientHeight === 0) return;
      map.invalidateSize({ animate: false });
      if (!framed) {
        framed = true;
        map.fitBounds(REGION_BOUNDS, { padding: [16, 16], animate: false });
      }
    });
    resize.observe(container);

    const streets = L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        maxZoom: 19,
        crossOrigin: true,
      },
    ).addTo(map);

    const satellite = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Imagery &copy; Esri, Maxar, Earthstar Geographics",
        maxZoom: 18,
        crossOrigin: true,
      },
    );

    L.control
      .layers({ Basemap: streets, Satellite: satellite }, undefined, {
        position: "topright",
        collapsed: true,
      })
      .addTo(map);
    L.control.zoom({ position: "topright" }).addTo(map);
    L.control.scale({ position: "bottomleft", imperial: false }).addTo(map);

    const cluster = L.markerClusterGroup({
      chunkedLoading: true,
      chunkInterval: 120,
      chunkDelay: 24,
      maxClusterRadius: 56,
      disableClusteringAtZoom: 17,
      removeOutsideVisibleBounds: true,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      iconCreateFunction: clusterIcon,
    });
    cluster.addTo(map);

    map.on("popupclose", () => selectRef.current(null));

    // Ctrl/⌘ + wheel zooms; a plain wheel scrolls the page and shows a hint.
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        map.setZoom(map.getZoom() - Math.sign(event.deltaY));
        return;
      }
      setHint(true);
      window.clearTimeout(hintTimer.current);
      hintTimer.current = window.setTimeout(() => setHint(false), 1400);
    };
    container.addEventListener("wheel", onWheel, { passive: false });

    const report = () => {
      const b = map.getBounds();
      boundsRef.current?.({
        north: b.getNorth(),
        south: b.getSouth(),
        east: b.getEast(),
        west: b.getWest(),
      });
    };
    map.on("moveend", report);
    report();

    mapRef.current = map;
    clusterRef.current = cluster;
    const markers = markersRef.current;

    return () => {
      resize.disconnect();
      container.removeEventListener("wheel", onWheel);
      window.clearTimeout(hintTimer.current);
      map.remove();
      mapRef.current = null;
      clusterRef.current = null;
      markers.clear();
      boundsRef.current?.(null);
    };
  }, []);

  /* --- markers: rebuilt in bulk whenever the filtered set changes ---- */
  useEffect(() => {
    const cluster = clusterRef.current;
    if (!cluster) return;

    cluster.clearLayers();
    markersRef.current.clear();
    colorsRef.current.clear();
    highlightedRef.current = null;

    const markers: L.Marker[] = new Array(projects.length);
    for (let i = 0; i < projects.length; i++) {
      const p = projects[i];
      const marker = L.marker([p.lat, p.lng], {
        icon: iconFor(p.pinColor),
        title: p.name,
        riseOnHover: true,
        keyboard: false,
      });
      // Popup HTML is built on open, not for all 10k up front.
      marker.bindPopup(() => popupHtml(p), {
        className: "rdc-popup-shell",
        minWidth: 264,
        maxWidth: 300,
        closeButton: true,
      });
      marker.on("click", () => selectRef.current(p.id));
      markers[i] = marker;
      markersRef.current.set(p.id, marker);
      colorsRef.current.set(p.id, p.pinColor);
    }

    // addLayers() batches the whole set into one clustering pass.
    cluster.addLayers(markers);
  }, [projects]);

  /* --- selection from the results list ------------------------------ */
  useEffect(() => {
    const map = mapRef.current;
    const cluster = clusterRef.current;
    if (!map || !cluster) return;

    // Return the previously selected pin to its normal size first.
    const previous = highlightedRef.current;
    if (previous && previous.id !== selectedId) {
      const marker = markersRef.current.get(previous.id);
      marker?.setIcon(iconFor(previous.color));
      marker?.setZIndexOffset(0);
      highlightedRef.current = null;
    }

    if (!selectedId) return;
    const marker = markersRef.current.get(selectedId);
    const color = colorsRef.current.get(selectedId);
    if (!marker || !color) return;

    marker.setIcon(iconFor(color, true));
    marker.setZIndexOffset(1000);
    highlightedRef.current = { id: selectedId, color };

    cluster.zoomToShowLayer(marker, () => {
      marker.openPopup();
    });
  }, [selectedId]);

  return (
    <div className="relative h-full w-full">
      <div
        ref={containerRef}
        className="h-full w-full rounded-xl"
        role="application"
        aria-label="Map of regional development projects"
      />

      <div
        aria-hidden={!hint}
        className={`pointer-events-none absolute inset-0 z-[600] flex items-center justify-center rounded-xl bg-slate-900/45 transition-opacity duration-200 ${
          hint ? "opacity-100" : "opacity-0"
        }`}
      >
        <p className="rounded-lg bg-slate-900/85 px-4 py-2 text-sm font-semibold text-white">
          Hold Ctrl (or ⌘) and scroll to zoom the map
        </p>
      </div>

      <button
        type="button"
        onClick={() =>
          mapRef.current?.flyToBounds(REGION_BOUNDS, { padding: [16, 16] })
        }
        className="absolute bottom-4 right-3 z-[500] rounded-lg border border-slate-300 bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur transition hover:bg-white hover:text-blue-700"
      >
        Reset view
      </button>
    </div>
  );
}
