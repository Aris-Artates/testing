export interface CostRange {
  id: string;
  label: string;
  /** Inclusive lower bound, in pesos. */
  min: number;
  /** Exclusive upper bound, in pesos. */
  max: number;
}

/**
 * Budget bands tuned to the live register's actual distribution: median ₱20 M,
 * p90 ₱105 M, largest ₱3.6 B. Round thresholds, and each band holds 13–19% of
 * the register, so every option returns a useful slice.
 *
 * Retune these if the register's shape changes — a band nobody can usefully
 * pick is worse than no band. Check with:
 *   node -e "…" over public/data/projects.json
 */
export const COST_RANGES: CostRange[] = [
  { id: "u1", label: "Under ₱1 M", min: 1, max: 1_000_000 },
  { id: "1-10", label: "₱1 M – ₱10 M", min: 1_000_000, max: 10_000_000 },
  { id: "10-25", label: "₱10 M – ₱25 M", min: 10_000_000, max: 25_000_000 },
  { id: "25-50", label: "₱25 M – ₱50 M", min: 25_000_000, max: 50_000_000 },
  { id: "50-100", label: "₱50 M – ₱100 M", min: 50_000_000, max: 100_000_000 },
  { id: "100-200", label: "₱100 M – ₱200 M", min: 100_000_000, max: 200_000_000 },
  { id: "o200", label: "Over ₱200 M", min: 200_000_000, max: Infinity },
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
