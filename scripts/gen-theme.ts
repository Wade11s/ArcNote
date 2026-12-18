// Turns the Dia colors from design/THEME.md into the two files shadcn-nsh reads:
// theme.json (CSS variables) and theme/palette.ts (the same values for the theme spec).
import { writeFileSync } from "node:fs";

type Hex = string;
type Palette = Record<string, Hex>;

const palette: Record<"light" | "dark", Palette> = {
  light: {
    background: "#F4FAFF",
    card: "#FFFFFF",
    popover: "#FFFFFF",
    muted: "#EEF9FF",
    foreground: "#181A1B",
    "muted-foreground": "#4F6573",
    primary: "#0977C0",
    "primary-foreground": "#FFFFFF",
    "primary-ink": "#0977C0",
    secondary: "#E6F5FD",
    accent: "#E0F4FD",
    border: "#6B8FA8",
    line: "#CDE6F7",
    input: "#6B8FA8",
    ring: "#0977C0",
    info: "#0977C0",
    success: "#1F7A4C",
    warning: "#8A5A00",
    destructive: "#C62828",
    "browser-chrome": "#181A1B",
    "browser-chrome-foreground": "#E8E9EA",
    "browser-chrome-muted": "#9EA0A1",
    "browser-chrome-border": "#2B2D2F",
    "browser-divider": "#2B2D2F",
    "browser-address": "#181A1B",
    "browser-address-foreground": "#E8E9EA",
    "browser-add": "#0977C0",
    "browser-add-foreground": "#FFFFFF",
    "browser-sidebar-top": "#78B4F2",
    "browser-sidebar-bottom": "#A6E4F7",
    "space-blue-top": "#78B4F2",
    "space-blue-bottom": "#A6E4F7",
    "space-rose-top": "#F4A7B9",
    "space-rose-bottom": "#F8D3DE",
    "space-violet-top": "#C7A6F2",
    "space-violet-bottom": "#E4D3F8",
    "space-green-top": "#8FD3B0",
    "space-green-bottom": "#C7EBD7",
    "browser-sidebar-foreground": "#181A1B",
    "browser-sidebar-muted": "#283B46",
    "browser-sidebar-hover": "#D3ECFD",
    "browser-sidebar-selected": "#E6F7FE",
    "browser-sidebar-selected-foreground": "#181A1B",
    "browser-sidebar-ring": "#0B3B5C",
    "split-divider": "#CDE6F7",
    "chart-1": "#0977C0",
    "chart-2": "#FA3D1D",
    "chart-3": "#FFB005",
    "chart-4": "#C679C4",
    "chart-5": "#7FB8F5",
    "wiki-paper": "#FFFFFF",
    "wiki-link": "#0977C0",
    "wiki-tag": "#E6F7FE",
    "chat-user": "#E0F4FD",
    "chat-assistant": "#FFFFFF",
    "chat-assistant-border": "#CDE6F7",
    "graph-node": "#0977C0",
    "graph-edge": "#A9CCE6",
  },
  dark: {
    background: "#121415",
    card: "#181A1B",
    popover: "#1D1F20",
    muted: "#1B1D1E",
    foreground: "#F2F1EE",
    "muted-foreground": "#9C9A95",
    primary: "#EDEBE6",
    "primary-foreground": "#131516",
    "primary-ink": "#7FA9FF",
    secondary: "#242728",
    accent: "#26292A",
    border: "#646A6D",
    line: "#2A2D2E",
    input: "#646A6D",
    ring: "#7FA9FF",
    info: "#6BA0FF",
    success: "#5CC98A",
    warning: "#FFB005",
    destructive: "#FF5A3D",
    "browser-chrome": "#1D1F20",
    "browser-chrome-foreground": "#EDEBE6",
    "browser-chrome-muted": "#9C9A95",
    "browser-chrome-border": "#2A2D2E",
    "browser-divider": "#2A2D2E",
    "browser-address": "#090A0A",
    "browser-address-foreground": "#EDEBE6",
    "browser-add": "#872D4B",
    "browser-add-foreground": "#FFFFFF",
    "browser-sidebar-top": "#17191A",
    "browser-sidebar-bottom": "#17191A",
    "space-blue-top": "#1B2632",
    "space-blue-bottom": "#111820",
    "space-rose-top": "#2C1B22",
    "space-rose-bottom": "#1A1014",
    "space-violet-top": "#231B2E",
    "space-violet-bottom": "#15101A",
    "space-green-top": "#18261F",
    "space-green-bottom": "#101814",
    "browser-sidebar-foreground": "#EDEBE6",
    "browser-sidebar-muted": "#9C9A95",
    "browser-sidebar-hover": "#1F2223",
    "browser-sidebar-selected": "#242728",
    "browser-sidebar-selected-foreground": "#F2F1EE",
    "browser-sidebar-ring": "#7FA9FF",
    "split-divider": "#2A2D2E",
    "chart-1": "#7FA9FF",
    "chart-2": "#FF7A63",
    "chart-3": "#FFC94D",
    "chart-4": "#F58BEF",
    "chart-5": "#C9A79F",
    "wiki-paper": "#181A1B",
    "wiki-link": "#7FA9FF",
    "wiki-tag": "#242728",
    "chat-user": "#242728",
    "chat-assistant": "#181A1B",
    "chat-assistant-border": "#646A6D",
    "graph-node": "#7FA9FF",
    "graph-edge": "#3A4A55",
  },
};

/** sRGB hex to oklch(), as the shadcn-nsh themes write colors. */
function oklch(hex: Hex): string {
  const n = parseInt(hex.slice(1), 16);
  const srgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
  const [r, g, b] = srgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(A, B);
  let H = (Math.atan2(B, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  const round = (v: number, d: number) => Number(v.toFixed(d));
  return `oklch(${round(L, 5)} ${round(C, 5)} ${round(H, 3)})`;
}

const compiled = {
  light: Object.fromEntries(Object.entries(palette.light).map(([k, v]) => [k, oklch(v)])),
  dark: Object.fromEntries(Object.entries(palette.dark).map(([k, v]) => [k, oklch(v)])),
};

const themeJson = {
  name: "ArcNote Dia",
  cssVars: {
    theme: {
      "font-sans": "system-ui",
      "font-mono": "ui-monospace",
      radius: "8px",
      "radius-md": "8px",
      "radius-lg": "12px",
      "radius-xl": "16px",
      scrim: "oklch(0 0 0 / 0.45)",
    },
    light: compiled.light,
    dark: compiled.dark,
  },
};

const paletteTs = `// Generated by scripts/gen-theme.ts from the Dia colors in design/THEME.md.
// Do not edit by hand: change the hex values in the script and run \`bun run scripts/gen-theme.ts\`.

export const light = ${JSON.stringify(compiled.light, null, 2)} as const;

export const dark = ${JSON.stringify(compiled.dark, null, 2)} as const;
`;

writeFileSync(new URL("../theme.json", import.meta.url), JSON.stringify(themeJson, null, 2) + "\n");
writeFileSync(new URL("../src/theme/palette.ts", import.meta.url), paletteTs);
console.log(`wrote theme.json and theme/palette.ts: ${Object.keys(compiled.light).length} light keys, ${Object.keys(compiled.dark).length} dark keys`);
