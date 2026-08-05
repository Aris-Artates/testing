import { ArrowUpRight, CalendarDays } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { Announcement } from "@/lib/types";

export default function Announcements({ items }: { items: Announcement[] }) {
  if (!items.length) return null;

  return (
    <section id="announcements" className="scroll-mt-24">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
            Newsroom
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Announcements &amp; Issuances
          </h2>
        </div>
        <a
          href="#announcements"
          className="hidden text-sm font-semibold text-blue-700 hover:underline sm:inline"
        >
          View archive
        </a>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {items.slice(0, 6).map((item) => (
          <article
            key={item.id}
            className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
          >
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide">
              <span className="rounded bg-blue-50 px-2 py-0.5 text-blue-700">
                {item.category}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-400">
                <CalendarDays className="h-3 w-3" aria-hidden />
                {formatDate(item.date)}
              </span>
            </div>
            <h3 className="mt-3 text-base font-semibold leading-snug text-slate-900">
              {item.title}
            </h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
              {item.summary}
            </p>
            {item.href && (
              <a
                href={item.href}
                className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-blue-700 group-hover:underline"
              >
                Read more
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </a>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
