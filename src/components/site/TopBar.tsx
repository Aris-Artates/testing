import { Landmark, Lock } from "lucide-react";

/** The "this is an official government site" strip that sits above everything. */
export default function TopBar() {
  return (
    <div className="bg-slate-900 text-slate-200">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-[11px] sm:px-6 lg:px-8">
        <p className="inline-flex items-center gap-1.5">
          <Landmark className="h-3.5 w-3.5 text-amber-400" aria-hidden />
          Official website of the Regional Development Council VIII, Republic of
          the Philippines
        </p>
        <p className="inline-flex items-center gap-1.5 text-slate-400">
          <Lock className="h-3.5 w-3.5 text-emerald-400" aria-hidden />
          Secure connection
        </p>
      </div>
    </div>
  );
}
