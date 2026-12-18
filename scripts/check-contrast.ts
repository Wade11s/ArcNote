// Contrast gate: computes WCAG 2.1 contrast ratios for the text and focus pairs the app uses,
// reading the source colors from design/THEME.md token tables. Exits non-zero when a pair is
// below AA (4.5:1 for text, 3:1 for focus rings and meaningful boundaries).
// Run: bun run scripts/check-contrast.ts [--verbose]
import { readFileSync } from "node:fs";

type Pair = { fg: string; bg: string; min: number; note: string };

const TEXT = 4.5;
const NON_TEXT = 3;

const PAIRS: Pair[] = [
  { fg: "foreground", bg: "background", min: TEXT, note: "body text on page" },
  { fg: "foreground", bg: "card", min: TEXT, note: "body text on cards" },
  { fg: "muted-foreground", bg: "background", min: TEXT, note: "secondary text on page" },
  { fg: "muted-foreground", bg: "card", min: TEXT, note: "secondary text on cards" },
  { fg: "muted-foreground", bg: "muted", min: TEXT, note: "secondary text on muted" },
  { fg: "muted-foreground", bg: "popover", min: TEXT, note: "secondary text on popovers" },
  { fg: "foreground", bg: "secondary", min: TEXT, note: "text on secondary controls" },
  { fg: "foreground", bg: "accent", min: TEXT, note: "text on accent/hover" },
  { fg: "primary-foreground", bg: "primary", min: TEXT, note: "primary button label" },
  { fg: "destructive", bg: "card", min: TEXT, note: "destructive text" },
  { fg: "success", bg: "card", min: TEXT, note: "success text" },
  { fg: "warning", bg: "card", min: TEXT, note: "warning text" },
  { fg: "browser-chrome-foreground", bg: "browser-chrome", min: TEXT, note: "toolbar icons" },
  { fg: "browser-chrome-muted", bg: "browser-chrome", min: TEXT, note: "toolbar secondary" },
  { fg: "browser-address-foreground", bg: "browser-address", min: TEXT, note: "address text" },
  { fg: "browser-add-foreground", bg: "browser-add", min: TEXT, note: "Add pill label" },
  { fg: "browser-sidebar-foreground", bg: "browser-sidebar-top", min: TEXT, note: "sidebar text top" },
  { fg: "browser-sidebar-foreground", bg: "browser-sidebar-bottom", min: TEXT, note: "sidebar text bottom" },
  { fg: "browser-sidebar-muted", bg: "browser-sidebar-top", min: TEXT, note: "sidebar secondary top" },
  { fg: "browser-sidebar-muted", bg: "browser-sidebar-bottom", min: TEXT, note: "sidebar secondary bottom" },
  { fg: "browser-sidebar-selected-foreground", bg: "browser-sidebar-selected", min: TEXT, note: "selected sidebar row" },
  { fg: "wiki-link", bg: "wiki-paper", min: TEXT, note: "wikilinks" },
  { fg: "foreground", bg: "wiki-tag", min: TEXT, note: "tag text" },
  { fg: "foreground", bg: "chat-user", min: TEXT, note: "user message" },
  { fg: "foreground", bg: "chat-assistant", min: TEXT, note: "assistant message" },
  { fg: "ring", bg: "background", min: NON_TEXT, note: "focus ring on page" },
  { fg: "ring", bg: "card", min: NON_TEXT, note: "focus ring on card" },
  { fg: "ring", bg: "browser-chrome", min: NON_TEXT, note: "focus ring on toolbar" },
  { fg: "browser-sidebar-ring", bg: "browser-sidebar-top", min: NON_TEXT, note: "focus ring on sidebar top" },
  { fg: "browser-sidebar-ring", bg: "browser-sidebar-bottom", min: NON_TEXT, note: "focus ring on sidebar bottom" },
  { fg: "border", bg: "background", min: NON_TEXT, note: "card boundary" },
  { fg: "input", bg: "card", min: NON_TEXT, note: "input boundary" },
];

function parseTheme(): Record<"light" | "dark", Record<string, string>> {
  const text = readFileSync(new URL("../design/THEME.md", import.meta.url), "utf8");
  const sections = text.split(/^### /m);
  const out: Record<string, Record<string, string>> = { light: {}, dark: {} };
  for (const section of sections) {
    const name = section.startsWith("Light") ? "light" : section.startsWith("Dark") ? "dark" : null;
    if (!name) continue;
    for (const line of section.split("\n")) {
      const m = line.match(/^\|\s*`([^`]+)`\s*\|\s*`(#[0-9A-Fa-f]{6})`/);
      if (m) out[name][m[1]] = m[2];
    }
  }
  // Section 4 holds the application tokens in one table with Light and Dark columns.
  const app = text.split(/^## 4\. /m)[1]?.split(/^## 5\. /m)[0] ?? "";
  for (const line of app.split("\n")) {
    const m = line.match(/^\|\s*`([^`]+)`\s*\|\s*`(#[0-9A-Fa-f]{6})`\s*\|\s*`(#[0-9A-Fa-f]{6})`/);
    if (m) {
      out.light[m[1]] = m[2];
      out.dark[m[1]] = m[3];
    }
  }
  return out as Record<"light" | "dark", Record<string, string>>;
}

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function ratio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

if (import.meta.main) {
  const theme = parseTheme();
  const verbose = process.argv.includes("--verbose");
  let failed = 0;
  for (const scheme of ["light", "dark"] as const) {
    for (const pair of PAIRS) {
      const fg = theme[scheme][pair.fg];
      const bg = theme[scheme][pair.bg];
      if (!fg || !bg) {
        console.log(`FAIL ${scheme} ${pair.fg} on ${pair.bg}: token missing in THEME.md`);
        failed++;
        continue;
      }
      const r = ratio(fg, bg);
      const ok = r >= pair.min;
      if (!ok || verbose) {
        console.log(`${ok ? "ok  " : "FAIL"} ${scheme.padEnd(5)} ${r.toFixed(2).padStart(5)}:1 (min ${pair.min}) ${pair.fg} on ${pair.bg} — ${pair.note}`);
      }
      if (!ok) failed++;
    }
  }
  console.log(failed === 0 ? `check-contrast: ok (${PAIRS.length * 2} pairs)` : `check-contrast: ${failed} pairs below AA`);
  process.exit(failed === 0 ? 0 : 1);
}
