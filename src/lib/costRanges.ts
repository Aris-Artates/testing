export interface CostRange {
  id: string;
  label: string;
  /** Inclusive lower bound, in pesos. */
  min: number;
  /** Exclusive upper bound, in pesos. */
  max: number;
}

/**
 * Budget bands sized to how regional projects actually cluster — most of the
 * register sits under ₱200 M, with a long tail of big-ticket infrastructure.
 */
export const COST_RANGES: CostRange[] = [
  { id: "u10", label: "Under ₱10 M", min: 1, max: 10_000_000 },
  { id: "10-50", label: "₱10 M – ₱50 M", min: 10_000_000, max: 50_000_000 },
  { id: "50-200", label: "₱50 M – ₱200 M", min: 50_000_000, max: 200_000_000 },
  { id: "200-1b", label: "₱200 M – ₱1 B", min: 200_000_000, max: 1_000_000_000 },
  { id: "o1b", label: "Over ₱1 B", min: 1_000_000_000, max: Infinity },
  { id: "none", label: "No indicated cost", min: 0, max: 1 },
];

const BY_ID = new Map(COST_RANGES.map((range) => [range.id, range]));

export function costRangeById(id: string): CostRange | undefined {
  return BY_ID.get(id);
}

export const SORT_OPTIONS = [
  { id: "default", label: "Default order" },
  { id: "cost-desc", label: "Budget: highest first" },
  { id: "cost-asc", label: "Budget: lowest first" },
  { id: "name", label: "Project name (A–Z)" },
] as const;
