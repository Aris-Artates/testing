/**
 * Builds a 10,000-record demo dataset at public/data/projects.json so the
 * portal can be developed and load-tested before the real IMS export is wired
 * in. Deterministic — the same seed always produces the same file.
 *
 *   node scripts/generate-dataset.mjs [count]
 *
 * Replace the output with a real export by running scripts/convert-export.mjs.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "data", "projects.json");
const COUNT = Number.parseInt(process.argv[2] ?? "10000", 10);

/* Deterministic PRNG so regenerating never churns the diff. */
function mulberry32(seed) {
  return function rand() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20250808);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

/* Real municipal centres across the six provinces of Eastern Visayas. */
const SITES = [
  ["Tacloban City", "Leyte", 11.2444, 125.0048, "1st District"],
  ["Ormoc City", "Leyte", 11.0064, 124.6075, "4th District"],
  ["Baybay City", "Leyte", 10.6785, 124.8005, "5th District"],
  ["Palo", "Leyte", 11.1575, 124.9917, "1st District"],
  ["Carigara", "Leyte", 11.2986, 124.6819, "2nd District"],
  ["Abuyog", "Leyte", 10.7469, 125.0128, "5th District"],
  ["Burauen", "Leyte", 11.05, 124.9, "3rd District"],
  ["Kananga", "Leyte", 11.0619, 124.6244, "4th District"],
  ["Alangalang", "Leyte", 11.2064, 124.8489, "2nd District"],
  ["Dulag", "Leyte", 10.95, 125.033, "3rd District"],
  ["Hilongos", "Leyte", 10.3745, 124.746, "5th District"],
  ["Tanauan", "Leyte", 11.1092, 125.0157, "1st District"],
  ["Isabel", "Leyte", 10.926, 124.43, "4th District"],
  ["Villaba", "Leyte", 11.2, 124.4, "4th District"],
  ["Maasin City", "Southern Leyte", 10.133, 124.845, "1st District"],
  ["Sogod", "Southern Leyte", 10.38, 124.99, "2nd District"],
  ["Liloan", "Southern Leyte", 10.14, 125.13, "2nd District"],
  ["Malitbog", "Southern Leyte", 10.16, 125.0, "1st District"],
  ["Naval", "Biliran", 11.561, 124.397, "Lone District"],
  ["Caibiran", "Biliran", 11.57, 124.58, "Lone District"],
  ["Almeria", "Biliran", 11.62, 124.38, "Lone District"],
  ["Catbalogan City", "Samar", 11.775, 124.886, "2nd District"],
  ["Calbayog City", "Samar", 12.0668, 124.596, "1st District"],
  ["Basey", "Samar", 11.281, 125.068, "2nd District"],
  ["Gandara", "Samar", 12.01, 124.82, "1st District"],
  ["Santa Rita", "Samar", 11.36, 125.0, "2nd District"],
  ["Paranas", "Samar", 11.7, 125.0, "2nd District"],
  ["Catarman", "Northern Samar", 12.4989, 124.6377, "2nd District"],
  ["Laoang", "Northern Samar", 12.57, 125.01, "1st District"],
  ["Allen", "Northern Samar", 12.506, 124.28, "2nd District"],
  ["Bobon", "Northern Samar", 12.52, 124.55, "2nd District"],
  ["Palapag", "Northern Samar", 12.54, 125.11, "1st District"],
  ["Gamay", "Northern Samar", 12.38, 125.29, "1st District"],
  ["Borongan City", "Eastern Samar", 11.608, 125.431, "Lone District"],
  ["Guiuan", "Eastern Samar", 11.03, 125.725, "Lone District"],
  ["Dolores", "Eastern Samar", 12.035, 125.52, "Lone District"],
  ["Oras", "Eastern Samar", 12.14, 125.44, "Lone District"],
  ["Balangiga", "Eastern Samar", 11.11, 125.38, "Lone District"],
  ["Can-avid", "Eastern Samar", 11.83, 125.4, "Lone District"],
];

const AGENCIES = [
  ["DPWH", "12", "Department of Public Works and Highways"],
  ["DepEd", "18", "Department of Education"],
  ["DOH", "21", "Department of Health"],
  ["NIA", "34", "National Irrigation Administration"],
  ["DA", "09", "Department of Agriculture"],
  ["DOTr", "41", "Department of Transportation"],
  ["DILG", "27", "Department of the Interior and Local Government"],
  ["TESDA", "56", "Technical Education and Skills Development Authority"],
  ["UEP", "79", "University of Eastern Philippines"],
  ["EVSU", "81", "Eastern Visayas State University"],
  ["DENR", "15", "Department of Environment and Natural Resources"],
  ["DSWD", "23", "Department of Social Welfare and Development"],
  ["DOST", "31", "Department of Science and Technology"],
  ["NHA", "62", "National Housing Authority"],
  ["PPA", "67", "Philippine Ports Authority"],
  ["LGU", "90", "Local Government Unit"],
];

const STATUSES = [
  ["Sent to RDC", "#19b366", 22],
  ["Under Evaluation", "#f59e0b", 18],
  ["Endorsed to NEDA", "#2563eb", 17],
  ["Approved for Funding", "#7c3aed", 14],
  ["Ongoing Implementation", "#0d9488", 15],
  ["Completed", "#0891b2", 9],
  ["For Revision", "#ef4444", 5],
];

const TYPOLOGIES = [
  "Capital Investment",
  "Infrastructure",
  "Capacity Development",
  "Research and Development",
  "Social Services",
  "Environment and Natural Resources",
];

const CLASSIFICATIONS = ["Locally-Funded", "ODA", "LGU-Funded", "PPP", "none"];
const TIERS = ["Tier 1", "Tier 2"];
const FISCAL_YEARS = ["2024", "2025", "2026", "2027", "2028"];

const TEMPLATES = [
  (site) => `Construction of ${site} Diversion Road`,
  (site) => `Rehabilitation of ${site} Municipal Water System`,
  (site) => `Improvement of ${site} District Hospital`,
  (site) => `Construction of ${site} Evacuation Center`,
  (site) => `${site} Flood Control and Drainage Project`,
  (site) => `Establishment of ${site} Agri-Industrial Hub`,
  (site) => `${site} Coastal Road Concreting Project`,
  (site) => `Construction of ${site} Senior High School Building`,
  (site) => `${site} Farm-to-Market Road Network`,
  (site) => `${site} Solid Waste Management Facility`,
  (site) => `Upgrading of ${site} Port Facilities`,
  (site) => `${site} Rural Health Unit Modernization`,
  (site) => `${site} Irrigation System Restoration`,
  (site) => `Construction of ${site} Public Market`,
  (site) => `${site} Mangrove Rehabilitation Program`,
  (site) => `${site} Alumni and Sports Complex`,
  (site) => `${site} Community Housing Project`,
  (site) => `${site} Innovation and Livelihood Center`,
];

const PHASES = ["", "", "", " (Phase 1)", " (Phase 2)", " (Phase 3)"];

/* Weighted status draw keeps the legend representative. */
const STATUS_POOL = STATUSES.flatMap(([label, color, weight]) =>
  Array.from({ length: weight }, () => [label, color]),
);

const pesos = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function cost() {
  // Log-uniform between ₱1.5M and ₱2.4B — a realistic public-works spread.
  const value = Math.exp(Math.log(1.5e6) + rand() * (Math.log(2.4e9) - Math.log(1.5e6)));
  return `PHP${pesos.format(Math.round(value / 1000) * 1000)}`;
}

function targetDate(fy) {
  const month = String(1 + Math.floor(rand() * 12)).padStart(2, "0");
  const day = String(1 + Math.floor(rand() * 28)).padStart(2, "0");
  return `${fy}-${month}-${day}`;
}

const projects = [];
for (let i = 0; i < COUNT; i++) {
  const [siteName, province, lat, lng, district] = pick(SITES);
  const [agency, agencyId] = pick(AGENCIES);
  const [status, pinColor] = pick(STATUS_POOL);
  const fiscalYear = pick(FISCAL_YEARS);

  // Scatter within roughly 12 km of the municipal centre.
  const jitterLat = (rand() - 0.5) * 0.22;
  const jitterLng = (rand() - 0.5) * 0.22;

  projects.push({
    id: String(1000 + i),
    name: pick(TEMPLATES)(siteName) + pick(PHASES),
    agency,
    agency_id: agencyId,
    classification: pick(CLASSIFICATIONS),
    cost: cost(),
    district: `${province} — ${district}`,
    fiscal_year: fiscalYear,
    geolocation: `${(lat + jitterLat).toFixed(6)}, ${(lng + jitterLng).toFixed(6)}`,
    status,
    target_date: targetDate(fiscalYear),
    tier_type: pick(TIERS),
    typology: pick(TYPOLOGIES),
    pin_color: pinColor,
  });
}

const payload = {
  meta: {
    region: "Region VIII — Eastern Visayas",
    source: "RDC 8 Investment Monitoring System (sample dataset)",
    generated_at: "2026-08-05",
    count: projects.length,
    note: "Synthetic records for development and load testing. Replace with a real IMS export.",
  },
  agency_list: AGENCIES.map(([code]) => code),
  projects,
};

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(payload));
console.log(`Wrote ${projects.length} projects -> ${OUT}`);
