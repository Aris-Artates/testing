import { FileText, ShieldCheck } from "lucide-react";
import type { SiteLink } from "@/lib/types";

export default function Transparency({ items }: { items: SiteLink[] }) {
  if (!items.length) return null;

  return (
    <section id="transparency" className="scroll-mt-24">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50 px-6 py-4">
          <ShieldCheck className="h-6 w-6 text-emerald-600" aria-hidden />
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Transparency Seal
            </h2>
            <p className="text-xs text-slate-600">
              Published in compliance with the Full Disclosure Policy and the
              Freedom of Information program.
            </p>
          </div>
        </div>

        <ul className="grid gap-px bg-slate-200 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <li key={item.label} className="bg-white">
              <a
                href={item.href}
                {...(item.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="flex h-full items-start gap-3 px-6 py-4 transition hover:bg-blue-50/50"
              >
                <FileText
                  className="mt-0.5 h-4 w-4 shrink-0 text-blue-700"
                  aria-hidden
                />
                <span>
                  <span className="block text-sm font-semibold text-slate-900">
                    {item.label}
                  </span>
                  {item.description && (
                    <span className="mt-0.5 block text-xs text-slate-600">
                      {item.description}
                    </span>
                  )}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
