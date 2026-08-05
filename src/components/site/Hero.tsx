import { ArrowRight, MapPinned } from "lucide-react";
import HeroSlideshow from "./HeroSlideshow";
import { formatCount, formatPesoCompact } from "@/lib/format";
import type { SiteConfig } from "@/lib/types";

export interface HeroStats {
  projects: number;
  investment: number;
  agencies: number;
  fiscalYears: string;
}

export default function Hero({
  hero,
  stats,
}: {
  hero: SiteConfig["hero"];
  stats: HeroStats;
}) {
  return (
    <section
      id="top"
      className="relative overflow-hidden bg-[#0b3a6f] text-white"
    >
      <HeroSlideshow slides={hero.slides ?? []} />

      {/* subtle map-grid texture over the photography */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,.35) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
          maskImage:
            "radial-gradient(ellipse at 70% 20%, black 10%, transparent 70%)",
        }}
      />
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 pb-16 sm:px-6 lg:px-8 lg:py-20 lg:pb-20">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-300 ring-1 ring-white/15">
            <MapPinned className="h-3.5 w-3.5" aria-hidden />
            {hero.eyebrow}
          </p>
          <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight drop-shadow-sm sm:text-4xl lg:text-5xl">
            {hero.title}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-blue-50 drop-shadow-sm sm:text-lg">
            {hero.subtitle}
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href={hero.primaryCta.href}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-amber-300"
            >
              {hero.primaryCta.label}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </a>
            <a
              href={hero.secondaryCta.href}
              className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              {hero.secondaryCta.label}
            </a>
          </div>
        </div>

        <dl className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/20 shadow-lg shadow-slate-950/20 ring-1 ring-white/25 backdrop-blur-sm lg:grid-cols-4">
          <Stat label="Projects mapped" value={formatCount(stats.projects)} />
          <Stat
            label="Indicative investment"
            value={formatPesoCompact(stats.investment)}
          />
          <Stat
            label="Implementing agencies"
            value={formatCount(stats.agencies)}
          />
          <Stat label="Fiscal years covered" value={stats.fiscalYears} />
        </dl>
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#0b3a6f]/85 px-5 py-4">
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-blue-200">
        {label}
      </dt>
      <dd className="mt-1 text-2xl font-bold tabular-nums text-white sm:text-3xl">
        {value}
      </dd>
    </div>
  );
}
