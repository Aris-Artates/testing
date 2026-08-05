/**
 * Converts a raw IMS export into the flat file the portal reads.
 *
 *   node scripts/convert-export.mjs <raw-export.json> [public/data/projects.json]
 *
 * Handles the dictionary shape the IMS emits ({"projects": {"14": {...}}}),
 * drops the per-record `divIcon` blob (the portal builds its own icons, and it
 * is roughly a third of the payload), and keeps only the fields the front page
 * actually renders.
 */
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const input = process.argv[2];
const output = resolve(process.argv[3] ?? join(ROOT, "public", "data", "projects.json"));

if (!input) {
  console.error("Usage: node scripts/convert-export.mjs <raw-export.json> [out.json]");
  process.exit(1);
}

const raw = JSON.parse(readFileSync(resolve(input), "utf8"));

const source = Array.isArray(raw)
  ? raw
  : Array.isArray(raw.projects)
    ? raw.projects
    : raw.projects && typeof raw.projects === "object"
      ? Object.values(raw.projects)
      : [];

const FIELDS = [
  "id",
  "name",
  "agency",
  "agency_id",
  "classification",
  "cost",
  "district",
  "fiscal_year",
  "geolocation",
  "status",
  "target_date",
  "tier_type",
  "typology",
  "pin_color",
];

const projects = [];
let dropped = 0;

for (const record of source) {
  if (!record || typeof record !== "object") {
    dropped++;
    continue;
  }
  const geo = String(record.geolocation ?? "").split(",");
  const lat = Number.parseFloat(geo[0]);
  const lng = Number.parseFloat(geo[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    dropped++;
    continue;
  }

  const slim = {};
  for (const field of FIELDS) {
    const value = record[field];
    if (value !== undefined && value !== null && value !== "") {
      slim[field] = typeof value === "string" ? value.trim() : value;
    }
  }
  projects.push(slim);
}

const agencies = Array.isArray(raw.agency_list) && typeof raw.agency_list[0] === "string"
  ? raw.agency_list
  : Array.from(new Set(projects.map((p) => p.agency).filter(Boolean))).sort();

const payload = {
  meta: {
    region: raw?.meta?.region ?? "Region VIII — Eastern Visayas",
    source: raw?.meta?.source ?? "RDC 8 Investment Monitoring System",
    generated_at: new Date().toISOString().slice(0, 10),
    count: projects.length,
  },
  agency_list: agencies,
  projects,
};

mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(payload));

console.log(`Converted ${projects.length} projects -> ${output}`);
if (dropped) console.log(`Skipped ${dropped} record(s) without usable coordinates.`);
