/**
 * Shape of the data the portal reads. Everything the front page shows comes from
 * `public/data/projects.json` and `public/data/site.json` — no code changes needed
 * to publish new figures.
 */

/** A record exactly as it comes out of the IMS export (all fields optional/loose). */
export interface RawProject {
  id?: string | number;
  name?: string;
  agency?: string;
  agency_id?: string | number;
  classification?: string;
  cost?: string | number;
  district?: string;
  fiscal_year?: string | number;
  geolocation?: string;
  lat?: number | string;
  lng?: number | string;
  status?: string;
  target_date?: string;
  tier_type?: string;
  typology?: string;
  pin_color?: string;
  [key: string]: unknown;
}

/** A record after normalisation — numbers are numbers, coordinates are split out. */
export interface Project {
  id: string;
  name: string;
  agency: string;
  /** Full agency name from the directory; falls back to the acronym. */
  agencyName: string;
  agencyId: string;
  classification: string;
  cost: string;
  /** Peso value parsed out of `cost`, 0 when unparseable. */
  costValue: number;
  district: string;
  fiscalYear: string;
  lat: number;
  lng: number;
  status: string;
  targetDate: string;
  tierType: string;
  typology: string;
  pinColor: string;
  /** Province parsed off `district` ("Leyte — 1st District" -> "Leyte"). */
  province: string;
  /** Pre-lowercased haystack so filtering never calls toLowerCase() in a hot loop. */
  search: string;
}

export interface Facets {
  agencies: string[];
  statuses: string[];
  fiscalYears: string[];
  typologies: string[];
  tiers: string[];
  classifications: string[];
  provinces: string[];
  /** Agency code -> full agency name, for the filter labels. */
  agencyLabels: Record<string, string>;
}

/** An entry from the agency directory the importer recovers. */
export interface Agency {
  id: string;
  code: string;
  name: string;
  logo?: string;
}

/**
 * What the pin colours actually encode. Derived from the data rather than
 * assumed — in the live export `pin_color` tracks typology, not status.
 */
export interface Legend {
  field: "typology" | "status";
  items: Array<{ label: string; color: string }>;
}

export interface Dataset {
  projects: Project[];
  facets: Facets;
  agencies: Agency[];
  legend: Legend;
  /** Records dropped because they had no usable coordinates. */
  skipped: number;
  meta: DatasetMeta;
}

export interface DatasetMeta {
  region?: string;
  source?: string;
  generated_at?: string;
  as_of?: string;
  /** Records in the source register, including those that could not be mapped. */
  records_in_source?: number;
  /** Whether draft / not-yet-endorsed records were withheld. */
  excludes_unendorsed?: boolean;
  [key: string]: unknown;
}

export interface Filters {
  search: string;
  agency: string;
  status: string;
  fiscalYear: string;
  typology: string;
  tier: string;
  classification: string;
  province: string;
  /** Id from COST_RANGES, or "ALL". */
  costRange: string;
  /** Id from SORT_OPTIONS — orders the results panel, not the map. */
  sort: string;
}

/**
 * Placeholder the loader assigns to records with no agency, so they stay
 * filterable. Excluded from "implementing agencies" counts — it is not one.
 */
export const UNSPECIFIED_AGENCY = "Unspecified";

export const EMPTY_FILTERS: Filters = {
  search: "",
  agency: "ALL",
  status: "ALL",
  fiscalYear: "ALL",
  typology: "ALL",
  tier: "ALL",
  classification: "ALL",
  province: "ALL",
  costRange: "ALL",
  sort: "default",
};

export const EMPTY_FACETS: Facets = {
  agencies: [],
  statuses: [],
  fiscalYears: [],
  typologies: [],
  tiers: [],
  classifications: [],
  provinces: [],
  agencyLabels: {},
};

/* ------------------------------------------------------------------ */
/* site.json — the editorial content of the front page                  */
/* ------------------------------------------------------------------ */

export interface SiteLink {
  label: string;
  href: string;
  description?: string;
  external?: boolean;
}

export interface Announcement {
  id: string;
  date: string;
  category: string;
  title: string;
  summary: string;
  href?: string;
}

export interface HeroSlide {
  src: string;
  /** Describes the photograph for screen readers. */
  alt: string;
  /** Optional credit line shown under the slide indicators. */
  caption?: string;
  /** CSS object-position, e.g. "50% 35%" — keeps faces out of the crop. */
  position?: string;
}

export interface SiteConfig {
  agency: {
    short: string;
    name: string;
    tagline: string;
    region: string;
    portalUrl: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: SiteLink;
    secondaryCta: SiteLink;
    slides?: HeroSlide[];
  };
  announcements: Announcement[];
  services: SiteLink[];
  transparency: SiteLink[];
  contact: {
    office: string;
    address: string;
    phone: string;
    email: string;
    hours: string;
  };
  footerLinks: SiteLink[];
}
