import type {
  Agency,
  Dataset,
  Facets,
  Legend,
  Project,
  RawProject,
} from "./types";

const DEFAULT_PIN = "#94a3b8";

/**
 * A dropdown stops being a usable control past this many options. The live data
 * has 173 distinct `classification` values, so that facet is folded into the
 * free-text search instead of being offered as a select.
 */
const MAX_FACET_OPTIONS = 40;

/** Values the IMS writes to mean "nothing". */
const NULLISH = new Set(["", "none", "n/a", "na", "null", "undefined", "-"]);

/**
 * The IMS hard-wraps long text with `<br/>` every ~30 characters for display,
 * usually mid-word. Removing the tag with no replacement rejoins the word, and
 * where the wrap landed on a space the space is still present.
 */
function clean(value: unknown, fallback = ""): string {
  if (value === null || value === undefined) return fallback;
  const text = String(value)
    .replace(/<br\s*\/?>/gi, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text || NULLISH.has(text.toLowerCase())) return fallback;
  return text;
}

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

/**
 * Accepts the export in any of the shapes the IMS produces:
 *   { projects: [ ... ] }        flat array (preferred)
 *   { projects: { "14": {...} } } dictionary keyed by row index
 *   [ ... ]                       bare array
 * and returns a typed, coordinate-parsed dataset plus the facet lists and
 * legend the UI needs.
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

  /**
   * If the file already carries a `province` field, it came from the importer,
   * which resolves engineering-district names properly. The dash-splitting
   * fallback below must not run in that case — on office names such as
   * "Department of Health - Eastern Visayas Center for Health Development" it
   * would invent "Department of Health" as a province.
   */
  const hasProvinceField = rawProjects.some(
    (raw) => raw && typeof raw === "object" && clean(raw.province) !== "",
  );

  const projects: Project[] = [];
  const agencyCodes = new Set<string>();
  const statuses = new Set<string>();
  const fiscalYears = new Set<string>();
  const typologies = new Set<string>();
  const tiers = new Set<string>();
  const classifications = new Set<string>();
  const provinces = new Set<string>();
  /** pin colour -> the typology and status values seen with it. */
  const colourUsage = new Map<
    string,
    { typologies: Set<string>; statuses: Set<string> }
  >();
  let skipped = 0;

  for (let i = 0; i < rawProjects.length; i++) {
    const raw = rawProjects[i];
    if (!raw || typeof raw !== "object") {
      skipped++;
      continue;
    }

    let coords = parseGeolocation(raw.geolocation);
    if (!coords) {
      const lat = Number.parseFloat(clean(raw.lat));
      const lng = Number.parseFloat(clean(raw.lng));
      coords = Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
    }
    if (!coords) {
      skipped++;
      continue;
    }

    const agency = clean(raw.agency, "Unspecified");
    const status = clean(raw.status, "Unspecified");
    const fiscalYear = clean(raw.fiscal_year);
    const typology = clean(raw.typology);
    const tierType = clean(raw.tier_type);
    const classification = clean(raw.classification);
    const district = clean(raw.district);
    const province = hasProvinceField
      ? clean(raw.province)
      : parseProvince(district);
    const name = clean(raw.name, "Untitled project");
    const id = clean(raw.id, `row-${i}`);
    const pinColor = clean(raw.pin_color, DEFAULT_PIN);

    agencyCodes.add(agency);
    statuses.add(status);
    if (fiscalYear) fiscalYears.add(fiscalYear);
    if (typology) typologies.add(typology);
    if (tierType) tiers.add(tierType);
    if (classification) classifications.add(classification);
    if (province) provinces.add(province);

    let usage = colourUsage.get(pinColor);
    if (!usage) {
      usage = { typologies: new Set(), statuses: new Set() };
      colourUsage.set(pinColor, usage);
    }
    if (typology) usage.typologies.add(typology);
    usage.statuses.add(status);

    projects.push({
      id,
      name,
      agency,
      agencyName: agency,
      agencyId: clean(raw.agency_id),
      classification,
      cost: clean(raw.cost, "—"),
      costValue: parseCost(raw.cost),
      district,
      fiscalYear,
      lat: coords[0],
      lng: coords[1],
      status,
      targetDate: clean(raw.target_date),
      tierType,
      typology,
      pinColor,
      province,
      // Classification is not a dropdown (too many values), so it must stay
      // findable through search.
      search:
        `${name} ${id} ${agency} ${district} ${classification}`.toLowerCase(),
    });
  }

  const agencies = readAgencies(root, agencyCodes);
  const agencyLabels: Record<string, string> = {};
  for (const agency of agencies) {
    if (agency.name && agency.name !== agency.code) {
      agencyLabels[agency.code] = agency.name;
    }
  }

  // Stamp the full name onto each record so popups and cards can show it
  // without threading the directory through the map component.
  if (Object.keys(agencyLabels).length > 0) {
    for (let i = 0; i < projects.length; i++) {
      const full = agencyLabels[projects[i].agency];
      if (full) projects[i].agencyName = full;
    }
  }

  // An explicit agency_list in the file wins, so the office controls ordering.
  const declaredAgencies = Array.isArray(root.agency_list)
    ? (root.agency_list as unknown[]).map((a) => clean(a)).filter(Boolean)
    : [];

  // Any code appearing on a project but missing from the declared list is
  // appended, otherwise those records would be unreachable through the filter.
  // The live data has two rows with no agency at all.
  if (declaredAgencies.length > 0) {
    const declared = new Set(declaredAgencies);
    for (const code of sorted(agencyCodes)) {
      if (!declared.has(code)) declaredAgencies.push(code);
    }
  }

  const facets: Facets = {
    agencies: capFacet(
      declaredAgencies.length ? declaredAgencies : sorted(agencyCodes),
      // Agencies are the primary filter — never hide them, however many.
      Number.POSITIVE_INFINITY,
    ),
    statuses: capFacet(sorted(statuses)),
    fiscalYears: capFacet(sorted(fiscalYears).reverse()),
    typologies: capFacet(sorted(typologies)),
    tiers: capFacet(sorted(tiers)),
    classifications: capFacet(sorted(classifications)),
    provinces: capFacet(sorted(provinces)),
    agencyLabels,
  };

  return {
    projects,
    facets,
    agencies,
    legend: buildLegend(colourUsage),
    skipped,
    meta: (root.meta as Dataset["meta"]) ?? {},
  };
}

/**
 * pin_color in the live data maps one-to-one onto typology, not status — so the
 * legend has to say which. Prefer typology when every colour resolves to a
 * single typology; otherwise fall back to status.
 */
function buildLegend(
  colourUsage: Map<string, { typologies: Set<string>; statuses: Set<string> }>,
): Legend {
  const usages = [...colourUsage.values()];
  // Colours whose records carry no typology at all (the live data has 662 such
  // rows, typology "N/A") must not disqualify the mapping — they are simply
  // labelled as unspecified.
  const typed = usages.filter((u) => u.typologies.size > 0);
  const byTypology =
    typed.length > 0 && typed.every((u) => u.typologies.size === 1);

  if (byTypology) {
    const items = [...colourUsage].map(([color, usage]) => ({
      label: usage.typologies.size === 1 ? [...usage.typologies][0] : "Not specified",
      color,
    }));
    return { field: "typology", items: dedupeByLabel(items) };
  }

  const byStatus = [...colourUsage].flatMap(([color, usage]) =>
    usage.statuses.size === 1 ? [{ label: [...usage.statuses][0], color }] : [],
  );
  return { field: "status", items: dedupeByLabel(byStatus) };
}

function dedupeByLabel(items: Array<{ label: string; color: string }>) {
  const seen = new Map<string, string>();
  for (const item of items) {
    if (item.label && !seen.has(item.label)) seen.set(item.label, item.color);
  }
  return [...seen]
    .map(([label, color]) => ({ label, color }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/**
 * The importer publishes an `agencies` directory carrying the full names, which
 * the project rows only have acronyms for.
 */
function readAgencies(
  root: Record<string, unknown>,
  codes: Set<string>,
): Agency[] {
  if (Array.isArray(root.agencies)) {
    return (root.agencies as Record<string, unknown>[])
      .map((entry) => ({
        id: clean(entry.id),
        code: clean(entry.code),
        name: clean(entry.name),
        logo: clean(entry.logo) || undefined,
      }))
      .filter((entry) => entry.code || entry.name);
  }
  return sorted(codes).map((code) => ({ id: "", code, name: code }));
}

/** Facets past the cap are dropped, so the UI hides the control. */
function capFacet(values: string[], cap = MAX_FACET_OPTIONS): string[] {
  return values.length > cap ? [] : values;
}

function sorted(set: Set<string> | string[]): string[] {
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

/**
 * Handles the "Leyte — 1st District" form. The live data uses engineering
 * district names instead, which the importer resolves; this is only the
 * fallback for a raw file dropped straight in.
 */
function parseProvince(district: string): string {
  if (!district) return "";
  const parts = district.split(/\s[—–-]\s/);
  if (parts.length < 2) return "";
  return parts[0].trim();
}
