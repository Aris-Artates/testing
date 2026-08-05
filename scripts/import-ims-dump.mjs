/**
 * Imports a raw IMS dashboard dump into the portal's data file.
 *
 *   node scripts/import-ims-dump.mjs "path/to/dump.txt" [--exclude-unendorsed]
 *
 * Handles the dump exactly as the IMS emits it: a `{agency_list, projects}`
 * object where `projects` is keyed by row index and `agency_list` is a blob of
 * rendered HTML agency cards. Any preamble before the first `{` is ignored, so a
 * copied-out console dump works.
 *
 * Everything it cleans is reported at the end — nothing is silently dropped.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  canonicalStatus,
  classifyCoordinates,
  cleanRaw,
  cleanText,
  deriveProvince,
  FALLBACK_PIN,
  UNENDORSED_STATUSES,
} from "./lib/clean.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "data", "projects.json");

const args = process.argv.slice(2);
const input = args.find((a) => !a.startsWith("--"));
const excludeUnendorsed = args.includes("--exclude-unendorsed");

if (!input) {
  console.error(
    'Usage: node scripts/import-ims-dump.mjs "path/to/dump.txt" [--exclude-unendorsed]',
  );
  process.exit(1);
}

const text = readFileSync(resolve(input), "utf8");
const brace = text.indexOf("{");
if (brace === -1) {
  console.error("No JSON object found in that file.");
  process.exit(1);
}
const dump = JSON.parse(text.slice(brace));

/* ------------------------------------------------------------------ */
/* Agency directory, recovered from the rendered HTML cards            */
/* ------------------------------------------------------------------ */

/**
 * The dump ships `agency_list` as rendered markup rather than data, but it is
 * the only place the full agency names and logos appear — the project rows carry
 * acronyms only. Pulling them out turns "DPWH VIII" into "Department of Public
 * Works and Highways VIII" in the filter.
 */
function parseAgencyCards(html) {
  const pattern =
    /agency_id=(\d+)[\s\S]*?<img\s+src="([^"]+)"\s+alt="([^"]*?)\s*Logo"[\s\S]*?align-items-center">\s*([\s\S]*?)\s*<label class="font-15">\((\d+)\)/g;
  const agencies = new Map();
  for (const match of String(html ?? "").matchAll(pattern)) {
    const id = match[1];
    const name = cleanText(match[3]) || cleanText(match[4]);
    if (!name) continue;
    agencies.set(id, {
      id,
      name,
      logo: match[2],
      declaredCount: Number.parseInt(match[5], 10),
    });
  }
  return agencies;
}

const agencyCards = parseAgencyCards(dump.agency_list);

/* ------------------------------------------------------------------ */
/* Projects                                                            */
/* ------------------------------------------------------------------ */

const rows = Array.isArray(dump.projects)
  ? dump.projects
  : Object.values(dump.projects ?? {});

const projects = [];
const report = {
  total: rows.length,
  missingCoordinates: 0,
  outOfRegion: [],
  breaksStripped: 0,
  statusRenamed: 0,
  unendorsedKept: 0,
  unendorsedExcluded: 0,
  pinFallback: 0,
  noCost: 0,
};

const agencyCodeById = new Map();

for (const row of rows) {
  if (!row || typeof row !== "object") continue;

  const coords = classifyCoordinates(row);
  if (coords.kind === "missing") {
    report.missingCoordinates++;
    continue;
  }
  if (coords.kind === "out-of-region") {
    report.outOfRegion.push({
      id: String(row.id ?? "?"),
      name: cleanText(row.name).slice(0, 60),
      lat: coords.lat,
      lng: coords.lng,
    });
    continue;
  }

  const rawName = String(row.name ?? "");
  if (rawName.includes("<br")) report.breaksStripped++;

  const status = canonicalStatus(row.status);
  if (status !== cleanText(row.status)) report.statusRenamed++;

  if (UNENDORSED_STATUSES.includes(status)) {
    if (excludeUnendorsed) {
      report.unendorsedExcluded++;
      continue;
    }
    report.unendorsedKept++;
  }

  const agencyId = cleanText(row.agency_id);
  const agencyCode = cleanText(row.agency) || "Unspecified";
  if (agencyId) agencyCodeById.set(agencyId, agencyCode);

  const pinColor = cleanText(row.pin_color);
  if (!pinColor) report.pinFallback++;

  const cost = cleanRaw(row.cost);
  if (!Number.parseFloat(cost.replace(/[^0-9.]/g, ""))) report.noCost++;

  const district = cleanText(row.district);
  const project = {
    id: cleanText(row.id),
    name: cleanText(row.name) || "Untitled project",
    agency: agencyCode,
    agency_id: agencyId,
    status,
    fiscal_year: cleanText(row.fiscal_year),
    tier_type: cleanText(row.tier_type),
    typology: cleanText(row.typology),
    classification: cleanText(row.classification),
    district,
    province: deriveProvince(district),
    cost,
    target_date: cleanText(row.target_date),
    geolocation: `${coords.lat}, ${coords.lng}`,
    pin_color: pinColor || FALLBACK_PIN,
  };

  // Drop empty keys to keep the payload lean.
  for (const key of Object.keys(project)) {
    if (project[key] === "") delete project[key];
  }
  projects.push(project);
}

/* Only publish agencies that actually have plotted projects. */
const usedIds = new Set(projects.map((p) => p.agency_id).filter(Boolean));
const agencies = [...usedIds]
  .map((id) => ({
    id,
    code: agencyCodeById.get(id) ?? id,
    name: agencyCards.get(id)?.name ?? agencyCodeById.get(id) ?? id,
    logo: agencyCards.get(id)?.logo,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const payload = {
  meta: {
    region: "Region VIII — Eastern Visayas",
    source: "RDC 8 Investment Monitoring System",
    generated_at: new Date().toISOString(),
    count: projects.length,
    records_in_source: report.total,
    excludes_unendorsed: excludeUnendorsed,
  },
  agencies,
  agency_list: agencies.map((a) => a.code),
  projects,
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(payload));

/* ------------------------------------------------------------------ */
/* Report                                                             */
/* ------------------------------------------------------------------ */

const pct = (n) => `${((n / report.total) * 100).toFixed(1)}%`;

console.log(`\nPublished ${projects.length} of ${report.total} records -> ${OUT}`);
console.log(`Agencies: ${agencies.length} (${agencyCards.size} found in the card list)\n`);

console.log("Not plotted");
console.log(
  `  ${report.missingCoordinates} records have no coordinates (${pct(report.missingCoordinates)})`,
);
console.log(
  `  ${report.outOfRegion.length} records have coordinates outside Eastern Visayas`,
);
for (const bad of report.outOfRegion.slice(0, 8)) {
  console.log(`      #${bad.id}  ${bad.lat}, ${bad.lng}  ${bad.name}`);
}
if (report.outOfRegion.length > 8) {
  console.log(`      ... and ${report.outOfRegion.length - 8} more`);
}

console.log("\nCleaned");
console.log(`  ${report.breaksStripped} names had <br/> display-wrapping removed`);
console.log(`  ${report.statusRenamed} statuses normalised ("Send to RDC" -> "Sent to RDC")`);
console.log(`  ${report.pinFallback} records had no pin colour and use grey`);
console.log(`  ${report.noCost} records have no usable cost figure`);

if (report.unendorsedKept > 0) {
  console.log(
    `\n⚠  ${report.unendorsedKept} published records are NOT yet endorsed ` +
      `(${UNENDORSED_STATUSES.join(", ")}).`,
  );
  console.log(
    "   They will appear on the public map. Re-run with --exclude-unendorsed",
  );
  console.log("   if draft proposals should not be publicly visible.");
}
if (report.unendorsedExcluded > 0) {
  console.log(
    `\n${report.unendorsedExcluded} unendorsed records were excluded from the public file.`,
  );
}
console.log();
