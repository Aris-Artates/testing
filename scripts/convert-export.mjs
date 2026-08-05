/**
 * Converts a raw IMS export file into the format the portal reads.
 *
 *   node scripts/convert-export.mjs <raw-export.json> [public/data/projects.json]
 *
 * Use this for a one-off, hand-downloaded export. For a scheduled refresh
 * straight from the IMS, use scripts/sync-from-ims.mjs instead.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { buildPayload, flattenExport } from "./lib/flatten.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const input = process.argv[2];
const output = resolve(
  process.argv[3] ?? join(ROOT, "public", "data", "projects.json"),
);

if (!input) {
  console.error(
    "Usage: node scripts/convert-export.mjs <raw-export.json> [out.json]",
  );
  process.exit(1);
}

const raw = JSON.parse(readFileSync(resolve(input), "utf8"));
const { projects, agencies, dropped } = flattenExport(raw);

if (projects.length === 0) {
  console.error(
    "No plottable projects found in that file — nothing was written.",
  );
  process.exit(1);
}

const payload = buildPayload({
  projects,
  agencies,
  meta: {
    region: raw?.meta?.region,
    source: raw?.meta?.source,
  },
});

mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, JSON.stringify(payload));

console.log(`Converted ${projects.length} projects -> ${output}`);
if (dropped) {
  console.log(`Skipped ${dropped} record(s) without usable coordinates.`);
}
