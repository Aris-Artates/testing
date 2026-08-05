/**
 * Pulls the live project register from the IMS and republishes it as
 * public/data/projects.json.
 *
 *   IMS_EXPORT_URL=https://evims.rdc8ims.online/api/projects_export.php \
 *   IMS_API_KEY=... \
 *   node scripts/sync-from-ims.mjs
 *
 * Why a sync instead of querying MySQL from the portal:
 *   - No database credentials live on the public web server.
 *   - A public map that hits the database on every visit is a denial-of-service
 *     waiting to happen; a static JSON file is served from cache/CDN.
 *   - If the IMS is down or mid-migration, the portal keeps serving the last
 *     good snapshot instead of erroring.
 *
 * Safety: the new file is written to a temp path and only moved into place once
 * it parses and passes the sanity checks below, so a truncated or empty response
 * can never blank out the public map.
 */
import {
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildPayload, flattenExport } from "./lib/flatten.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "data", "projects.json");
const TMP = `${OUT}.tmp`;

const url = process.env.IMS_EXPORT_URL;
const apiKey = process.env.IMS_API_KEY;
const revalidateUrl = process.env.REVALIDATE_URL;
const revalidateSecret = process.env.REVALIDATE_SECRET;

/** Refuse a snapshot that lost more than this share of the previous record count. */
const MAX_SHRINK = Number.parseFloat(process.env.IMS_MAX_SHRINK ?? "0.5");
const TIMEOUT_MS = Number.parseInt(process.env.IMS_TIMEOUT_MS ?? "60000", 10);

if (!url) {
  console.error(
    "IMS_EXPORT_URL is not set. Point it at the IMS JSON export endpoint.",
  );
  process.exit(1);
}

function previousCount() {
  try {
    const previous = JSON.parse(readFileSync(OUT, "utf8"));
    return Array.isArray(previous?.projects) ? previous.projects.length : 0;
  } catch {
    return 0;
  }
}

async function main() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let raw;
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
      },
    });
    if (!response.ok) {
      throw new Error(`IMS responded ${response.status} ${response.statusText}`);
    }
    raw = await response.json();
  } finally {
    clearTimeout(timer);
  }

  const { projects, agencies, dropped } = flattenExport(raw);

  if (projects.length === 0) {
    throw new Error(
      "The export contained no plottable projects — refusing to overwrite the published file.",
    );
  }

  const before = previousCount();
  if (before > 0 && projects.length < before * (1 - MAX_SHRINK)) {
    throw new Error(
      `The export has ${projects.length} projects but the published file has ${before}. ` +
        `That is more than a ${Math.round(MAX_SHRINK * 100)}% drop, so it looks like a partial ` +
        `export. Re-run with IMS_MAX_SHRINK=1 if the drop is real.`,
    );
  }

  const payload = buildPayload({ projects, agencies });

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(TMP, JSON.stringify(payload));
  // Parse it back before publishing — cheap insurance against a bad write.
  JSON.parse(readFileSync(TMP, "utf8"));
  renameSync(TMP, OUT);

  console.log(`Published ${projects.length} projects -> ${OUT}`);
  if (dropped) {
    console.log(`Skipped ${dropped} record(s) without usable coordinates.`);
  }
  if (before) {
    const delta = projects.length - before;
    console.log(`Change since last sync: ${delta >= 0 ? "+" : ""}${delta}`);
  }

  if (revalidateUrl && revalidateSecret) {
    const response = await fetch(revalidateUrl, {
      method: "POST",
      headers: { "x-revalidate-secret": revalidateSecret },
    });
    console.log(
      response.ok
        ? "Portal revalidated — the new figures are live."
        : `Revalidation failed (${response.status}); the page will refresh on its own within the hour.`,
    );
  }
}

main().catch((error) => {
  try {
    rmSync(TMP, { force: true });
  } catch {}
  console.error(`Sync failed: ${error.message}`);
  console.error("The previously published file was left untouched.");
  process.exit(1);
});
