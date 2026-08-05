/**
 * Cleaning rules for the quirks in the live IMS export. Every rule here exists
 * because of something observed in a real dump — the comments say what.
 */

/** Values the IMS writes to mean "nothing". */
const NULLISH = new Set(["", "none", "n/a", "na", "null", "undefined", "-", "0"]);

/**
 * The IMS hard-wraps long text for display by injecting `<br/>` every ~30
 * characters, which lands mid-word in most records ("Procurement Of Soil
 * Testing Ki<br/>t"). Removing the tag with no replacement is correct in both
 * cases: mid-word it rejoins the word, and where the wrap fell on a space the
 * space is still there.
 */
export function stripBreaks(value) {
  if (typeof value !== "string") return value;
  return value
    .replace(/<br\s*\/?>/gi, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function cleanText(value) {
  const text = stripBreaks(value == null ? "" : String(value));
  return NULLISH.has(text.toLowerCase()) ? "" : text;
}

/** Same, but keeps "0"-like values that are meaningful (e.g. a real cost). */
export function cleanRaw(value) {
  return stripBreaks(value == null ? "" : String(value));
}

/**
 * "Send to RDC" (5,495 records) and "Sent to RDC" (540) are the same status
 * spelled two ways. Left alone they split the legend and the filter in two.
 */
const STATUS_ALIASES = new Map([
  ["send to rdc", "Sent to RDC"],
  ["sent to rdc", "Sent to RDC"],
  ["submit to agency head", "For Agency Head approval"],
  ["endorsed to congress", "Endorsed to Congress"],
  ["draft", "Draft"],
]);

export function canonicalStatus(value) {
  const text = cleanText(value);
  if (!text) return "Unspecified";
  return STATUS_ALIASES.get(text.toLowerCase()) ?? text;
}

/** Statuses that mean "not yet endorsed by the agency". */
export const UNENDORSED_STATUSES = ["Draft", "For Agency Head approval"];

/**
 * Region VIII envelope. The dump contains 31 records with coordinates in Mexico
 * (24.13, -110.31), Nigeria (10.59, 10.59) and impossible longitudes (1565,
 * 14164). Left in, they either fail to plot or drag the map to world scale, so
 * they are reported as bad data rather than mapped.
 */
export const REGION_ENVELOPE = {
  minLat: 9.3,
  maxLat: 13.2,
  minLng: 123.3,
  maxLng: 126.4,
};

export function classifyCoordinates(record) {
  const parts = String(record.geolocation ?? "").split(/[,;]/);
  let lat = Number.parseFloat(parts[0]);
  let lng = Number.parseFloat(parts[1]);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    lat = Number.parseFloat(record.lat ?? record.latitude);
    lng = Number.parseFloat(record.lng ?? record.longitude);
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
    return { kind: "missing" };
  }

  const { minLat, maxLat, minLng, maxLng } = REGION_ENVELOPE;
  if (lat < minLat || lat > maxLat || lng < minLng || lng > maxLng) {
    return { kind: "out-of-region", lat, lng };
  }
  return { kind: "ok", lat, lng };
}

/**
 * `district` in the live data is the DPWH engineering district or the office
 * name ("Eastern Samar DEO", "Leyte 2nd DEO", "Tacloban City District"), not
 * "Province — District". Longest names first so "Southern Leyte" is not eaten
 * by "Leyte".
 */
const PROVINCE_PATTERNS = [
  ["Southern Leyte", ["southern leyte", "so. leyte", "maasin", "sogod"]],
  ["Northern Samar", ["northern samar", "no. samar", "catarman", "allen"]],
  ["Eastern Samar", ["eastern samar", "borongan", "guiuan"]],
  ["Biliran", ["biliran", "naval"]],
  ["Samar", ["western samar", "samar", "catbalogan", "calbayog"]],
  ["Leyte", ["leyte", "tacloban", "ormoc", "baybay", "palo", "carigara"]],
];

export function deriveProvince(district) {
  const text = cleanText(district).toLowerCase();
  if (!text) return "";
  for (const [province, needles] of PROVINCE_PATTERNS) {
    if (needles.some((needle) => text.includes(needle))) return province;
  }
  return "";
}

/** Grey for records whose typology carries no colour in the source. */
export const FALLBACK_PIN = "#94a3b8";
