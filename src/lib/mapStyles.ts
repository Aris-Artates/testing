/**
 * Marker and cluster styling shared by the map and the legend. Kept free of any
 * Leaflet import so server components and the legend can read it too.
 */

export interface ClusterStep {
  /** Inclusive lower bound on the child count. */
  min: number;
  label: string;
  fill: string;
  /** Label colour, chosen for contrast against `fill`. */
  text: string;
  /** Diameter in px. */
  size: number;
}

/**
 * Merged pins are coloured by how many projects they hold — a warm sequential
 * ramp, so denser areas read hotter at a glance. The two light steps carry dark
 * labels to stay legible.
 */
export const CLUSTER_SCALE: ClusterStep[] = [
  { min: 0, label: "2 – 9", fill: "#fcd34d", text: "#422006", size: 36 },
  { min: 10, label: "10 – 49", fill: "#fbbf24", text: "#422006", size: 42 },
  { min: 50, label: "50 – 199", fill: "#f97316", text: "#ffffff", size: 50 },
  { min: 200, label: "200 – 999", fill: "#ea580c", text: "#ffffff", size: 58 },
  { min: 1000, label: "1,000+", fill: "#b91c1c", text: "#ffffff", size: 66 },
];

export function clusterStep(count: number): ClusterStep {
  let step = CLUSTER_SCALE[0];
  for (let i = 1; i < CLUSTER_SCALE.length; i++) {
    if (count >= CLUSTER_SCALE[i].min) step = CLUSTER_SCALE[i];
    else break;
  }
  return step;
}

export const PIN_WIDTH = 26;
export const PIN_HEIGHT = 38;

/**
 * Teardrop pin, tinted from the record's pin_color. Built as a string so a
 * single DivIcon instance can be shared by every marker of that colour — no
 * per-marker image request, and nothing to ship in an assets folder.
 */
export function pinSvg(color: string, selected = false): string {
  const scale = selected ? 1.35 : 1;
  const w = PIN_WIDTH * scale;
  const h = PIN_HEIGHT * scale;

  return `<svg class="rdc-pin${selected ? " rdc-pin--selected" : ""}" width="${w}" height="${h}" viewBox="0 0 26 38" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    ${selected ? '<circle cx="13" cy="13" r="12.4" fill="none" stroke="#f5b301" stroke-width="2.6"/>' : ""}
    <path d="M13 37.2C13 37.2 25 22.6 25 13A12 12 0 1 0 1 13c0 9.6 12 24.2 12 24.2z" fill="${color}" stroke="#ffffff" stroke-width="2"/>
    <circle cx="13" cy="13" r="4.4" fill="#ffffff" fill-opacity="0.92"/>
  </svg>`;
}
