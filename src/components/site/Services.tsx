import { ArrowUpRight } from "lucide-react";
import type { SiteLink } from "@/lib/types";

export default function Services({ items }: { items: SiteLink[] }) {
  if (!items.length) return null;

  return (
    <section id="services" className="scroll-mt-24">
      <div className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">
          For the public
        </p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Citizen Services
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          The requests and records the council handles most often.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <a
            key={item.label}
            href={item.href}
            {...(item.external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
            className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-400 hover:shadow-md"
          >
            <span className="flex items-start justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">
                {item.label}
              </span>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:text-blue-600"
                aria-hidden
              />
            </span>
            {item.description && (
              <span className="mt-2 text-xs leading-relaxed text-slate-600">
                {item.description}
              </span>
            )}
          </a>
        ))}
      </div>
    </section>
  );
}
