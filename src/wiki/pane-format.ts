const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Removes citation constructs without changing the surrounding Markdown. */
export function markdownWithoutCitations(content: string): string {
  const citation = String.raw`\[(?:wiki|src|source|web):[^\]\r\n]+\]`;
  const citationOnly = new RegExp(`^${citation}$`, "i");
  const construct = new RegExp(
    "(`+)([\\s\\S]*?)\\1" +
      `|\\(\\s*${citation}\\s*\\)` +
      `|(\\*\\*|__)${citation}\\3` +
      `|${citation}(?:\\([^)\\r\\n]*\\))?`,
    "gi",
  );
  return content.replace(construct, (match: string, ticks: string | undefined, code: string | undefined) => {
    if (!ticks) return "";
    return citationOnly.test(code?.trim() ?? "") ? "" : match;
  });
}

/** Renders wikilinks as Markdown links while leaving code spans and citation cleanup intact. */
export function wikiReadableMarkdown(content: string, title?: string): string {
  let source = markdownWithoutCitations(content);
  if (title) source = source.replace(new RegExp(`^\\s*#\\s+${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*(?:\\r?\\n)+`), "");
  return source.replace(/(`+)([\s\S]*?)\1|\[\[([^\]\r\n]+)\]\]/g, (match, ticks: string | undefined, _code: string | undefined, inner: string | undefined) => {
    if (ticks || !inner) return match;
    const separator = inner.indexOf("|");
    const target = separator >= 0 ? inner.slice(0, separator) : inner;
    const label = separator >= 0 ? inner.slice(separator + 1) : inner;
    return `[${label}](<${target}>)`;
  });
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
