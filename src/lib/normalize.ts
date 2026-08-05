import type { Dataset, Facets, Project, RawProject } from "./types";

const DEFAULT_PIN = "#1d4ed8";

/**
 * Pulls a number out of the IMS cost strings ("PHP30,000.00", "₱ 1,200,000",
 * "30000"). Returns 0 when there is nothing numeric in there.
 */
export function parseCost(raw: unknown): number {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : 0;
  if (typeof raw !== "string") return 0;
  const digits = raw.replace(/[^0-9.]/g, "");
  if (!digits) return 0;
  const value = Number.parseFloat(digits);
  return Number.isFinite(value) ? value : 0;
}

/** "12.5015, 124.6277" -> [12.5015, 124.6277]; null when unusable. */
export function parseGeolocation(raw: unknown): [number, number] | null {
  if (typeof raw !== "string") return null;
  const parts = raw.split(/[,;]/);
  if (parts.length < 2) return null;
  const lat = Number.parseFloat(parts[0].trim());
  const lng = Number.parseFloat(parts[1].trim());
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  if (lat === 0 && lng === 0) return null;
  return [lat, lng];
}

function str(value: unknown, fallback = ""): string {
  if (value === null || value === undefined) return fallback;
  const s = String(value).trim();
  return s.length ? s : fallback;
}

/**
 * Accepts the export in any of the shapes the IMS produces:
 *   { projects: [ ... ] }        flat array (preferred)
 *   { projects: { "14": {...} } } dictionary keyed by row index
 *   [ ... ]                       bare array
 * and returns a typed, coordinate-parsed dataset plus the facet lists the
 * filter controls need.
 */
export function normalizeDataset(payload: unknown): Dataset {
  const root = (payload ?? {}) as Record<string, unknown>;
  const rawProjects: RawProject[] = Array.isArray(payload)
    ? (payload as RawProject[])
    : Array.isArray(root.projects)
      ? (root.projects as RawProject[])
      : root.projects && typeof root.projects === "object"
        ? (Object.values(root.projects as object) as RawProject[])
        : [];

  const projects: Project[] = [];
  const agencies = new Set<string>();
  const statuses = new Set<string>();
  const fiscalYears = new Set<string>();
  const typologies = new Set<string>();
  const tiers = new Set<string>();
  const classifications = new Set<string>();
  const provinces = new Set<string>();
  let skipped = 0;

  for (let i = 0; i < rawProjects.length; i++) {
    const raw = rawProjects[i];
    if (!raw || typeof raw !== "object") {
      skipped++;
      continue;
    }

    let coords = parseGeolocation(raw.geolocation);
    if (!coords) {
      const lat = Number.parseFloat(str(raw.lat));
      const lng = Number.parseFloat(str(raw.lng));
      coords = Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
    }
    if (!coords) {
      skipped++;
      continue;
    }

    const agency = str(raw.agency, "Unspecified");
    const status = str(raw.status, "Unspecified");
    const fiscalYear = str(raw.fiscal_year);
    const typology = str(raw.typology);
    const tierType = str(raw.tier_type);
    const classification = str(raw.classification);
    const district = str(raw.district);
    const province = parseProvince(district);
    const name = str(raw.name, "Untitled project");
    const id = str(raw.id, `row-${i}`);

    agencies.add(agency);
    statuses.add(status);
    if (fiscalYear) fiscalYears.add(fiscalYear);
    if (typology) typologies.add(typology);
    if (tierType) tiers.add(tierType);
    if (classification && classification.toLowerCase() !== "none") {
      classifications.add(classification);
    }
    if (province) provinces.add(province);

    projects.push({
      id,
      name,
      agency,
      agencyId: str(raw.agency_id),
      classification,
      cost: str(raw.cost, "—"),
      costValue: parseCost(raw.cost),
      district,
      fiscalYear,
      lat: coords[0],
      lng: coords[1],
      status,
      targetDate: str(raw.target_date),
      tierType,
      typology,
      pinColor: str(raw.pin_color, DEFAULT_PIN),
      province,
      search: `${name} ${id} ${agency} ${district}`.toLowerCase(),
    });
  }

  // An explicit agency_list in the file wins, so the office can control ordering.
  const declaredAgencies = Array.isArray(root.agency_list)
    ? (root.agency_list as unknown[]).map((a) => str(a)).filter(Boolean)
    : [];

  const facets: Facets = {
    agencies: declaredAgencies.length ? declaredAgencies : sorted(agencies),
    statuses: sorted(statuses),
    fiscalYears: sorted(fiscalYears).reverse(),
    typologies: sorted(typologies),
    tiers: sorted(tiers),
    classifications: sorted(classifications),
    provinces: sorted(provinces),
  };

  return {
    projects,
    facets,
    skipped,
    meta: (root.meta as Dataset["meta"]) ?? {},
  };
}

function sorted(set: Set<string>): string[] {
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * District strings arrive as "Leyte — 1st District", "Samar - 2nd District", or
 * just "1st District". Only the first form carries a province.
 */
function parseProvince(district: string): string {
  if (!district) return "";
  const parts = district.split(/\s[—–-]\s/);
  if (parts.length < 2) return "";
  return parts[0].trim();
}
