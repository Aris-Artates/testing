const peso = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

const plain = new Intl.NumberFormat("en-PH");

export function formatCount(n: number): string {
  return plain.format(n);
}

/** Compact peso figure for stat cards: ₱1.24 B, ₱850.0 M, ₱12.5 K. */
export function formatPesoCompact(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "₱0";
  if (value >= 1e12) return `₱${(value / 1e12).toFixed(2)} T`;
  if (value >= 1e9) return `₱${(value / 1e9).toFixed(2)} B`;
  if (value >= 1e6) return `₱${(value / 1e6).toFixed(1)} M`;
  if (value >= 1e3) return `₱${(value / 1e3).toFixed(1)} K`;
  return peso.format(value);
}

export function formatPeso(value: number): string {
  return peso.format(value);
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** Escapes text before it goes into a Leaflet popup (which takes raw HTML). */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
