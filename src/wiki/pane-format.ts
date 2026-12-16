const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Removes serialized citations from Markdown. Readable chips name the same sources elsewhere. */
export function markdownWithoutCitations(content: string): string {
  return content
    .replace(/\[(?:wiki|src|source|web):[^\]\r\n]+\]/gi, "")
    .replace(/\s*\(\s*\)/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();
}

/** A readable file label without a Vault directory or Markdown extension. */
export function sourceFileLabel(path: string, maxLength = 40): string {
  const base = (path.split("/").pop() || path).replace(/\.md$/i, "");
  if (base.length <= maxLength) return base;
  return `${base.slice(0, Math.max(1, maxLength - 1))}…`;
}

/** A page title fallback for paths returned by an ingest plan. */
export function pageLabel(path: string): string {
  return sourceFileLabel(path).replace(/-/g, " ");
}

/** Formats an ISO timestamp for reading instead of exposing its serialization. */
export function humanTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown time";
  const hour = date.getHours();
  const minute = String(date.getMinutes()).padStart(2, "0");
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}, ${hour12}:${minute} ${suffix}`;
}
