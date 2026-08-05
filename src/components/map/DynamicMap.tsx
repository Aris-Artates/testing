"use client";

import dynamic from "next/dynamic";

/**
 * Leaflet touches `window` at module scope, so the map is only ever loaded in
 * the browser. Everything above it in the page still renders on the server.
 */
const DynamicMap = dynamic(() => import("./ProjectMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-xl bg-slate-100">
      <div className="flex flex-col items-center gap-3 text-slate-500">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
        <p className="text-sm font-medium">Loading regional investment map…</p>
      </div>
    </div>
  ),
});

export default DynamicMap;
