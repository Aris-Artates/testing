/**
 * Shared export → portal-format conversion, used by both
 * scripts/convert-export.mjs (a file on disk) and scripts/sync-from-ims.mjs
 * (a live endpoint). Keeping one implementation means the two paths can never
 * drift apart.
 */

/** Fields the front page actually renders. Everything else is dropped. */
export const FIELDS = [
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

/** Accepts an array, a `{projects: [...]}`, or the index-keyed dictionary. */
export function extractProjects(raw) {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.projects)) return raw.projects;
  if (raw?.projects && typeof raw.projects === "object") {
    return Object.values(raw.projects);
  }
  if (Array.isArray(raw?.data)) return raw.data;
  return [];
}

/**
 * Slims each record down to FIELDS and drops anything without usable
 * coordinates. The `divIcon` blob the IMS attaches per record is discarded —
 * the portal builds its own pins from `pin_color`.
 */
export function flattenExport(raw) {
  const source = extractProjects(raw);
  const projects = [];
  let dropped = 0;

  for (const record of source) {
    if (!record || typeof record !== "object") {
      dropped++;
      continue;
    }

    const geo = String(record.geolocation ?? "").split(/[,;]/);
    let lat = Number.parseFloat(geo[0]);
    let lng = Number.parseFloat(geo[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      lat = Number.parseFloat(record.lat ?? record.latitude);
      lng = Number.parseFloat(record.lng ?? record.longitude);
    }
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      (lat === 0 && lng === 0) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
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
    // Normalise coordinates onto one canonical field.
    slim.geolocation = `${lat}, ${lng}`;
    projects.push(slim);
  }

  const agencies =
    Array.isArray(raw?.agency_list) && typeof raw.agency_list[0] === "string"
      ? raw.agency_list
      : Array.from(
          new Set(projects.map((p) => p.agency).filter(Boolean)),
        ).sort();

  return { projects, agencies, dropped };
}

export function buildPayload({ projects, agencies, meta = {} }) {
  return {
    meta: {
      region: "Region VIII — Eastern Visayas",
      source: "RDC 8 Investment Monitoring System",
      generated_at: new Date().toISOString(),
      count: projects.length,
      ...meta,
    },
    agency_list: agencies,
    projects,
  };
}
