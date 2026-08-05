import { readFile } from "node:fs/promises";
import path from "node:path";

import type { HeroStats } from "@/components/site/Hero";
import { normalizeDataset } from "./normalize";
import { UNSPECIFIED_AGENCY, type SiteConfig } from "./types";

const DATA_DIR = path.join(process.cwd(), "public", "data");

async function readJson<T>(file: string): Promise<T> {
  const raw = await readFile(path.join(DATA_DIR, file), "utf8");
  return JSON.parse(raw) as T;
}

export function getSiteConfig(): Promise<SiteConfig> {
  return readJson<SiteConfig>("site.json");
}

/**
 * Headline figures are computed on the server so the top of the page ships with
 * real numbers already in the HTML — the browser never waits on the 10k-record
 * fetch to see them.
 */
export async function getHeroStats(): Promise<HeroStats> {
  try {
    const dataset = normalizeDataset(await readJson<unknown>("projects.json"));
    let investment = 0;
    const agencies = new Set<string>();
    const years = new Set<string>();

    for (const project of dataset.projects) {
      investment += project.costValue;
      if (project.agency !== UNSPECIFIED_AGENCY) agencies.add(project.agency);
      if (project.fiscalYear) years.add(project.fiscalYear);
    }

    const sortedYears = Array.from(years).sort();
    const range =
      sortedYears.length === 0
        ? "—"
        : sortedYears.length === 1
          ? sortedYears[0]
          : `${sortedYears[0]}–${sortedYears[sortedYears.length - 1]}`;

    return {
      projects: dataset.projects.length,
      investment,
      agencies: agencies.size,
      fiscalYears: range,
    };
  } catch {
    // A missing dataset should degrade the banner, not break the front page.
    return { projects: 0, investment: 0, agencies: 0, fiscalYears: "—" };
  }
}
