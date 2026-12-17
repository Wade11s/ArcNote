// The appearance's Dia tokens. The library palette is in src/theme/palette.ts; the browser chrome
// tokens live beside it so one source feeds the theme spec, the CSS variables and the views.
import { colorScheme, reduceMotion } from "nsh";

import { dark, light } from "../theme/palette";

/** Every Dia color for the appearance on screen. Read inside style/text expressions only. */
export function tokens(): Record<string, string> {
  return colorScheme() === "dark" ? dark : light;
}

/** THEME section 7 durations, in milliseconds. Read them through `motionDuration`. */
export const motion = {
  /** A hover wash or a color change. */
  hover: 120,
  /** A press. */
  press: 100,
  /** A popup, a suggestion list, an entrance. */
  reveal: 150,
  /** A theme or Space switch. */
  switch: 200,
} as const;

/** A motion token with the user's setting applied: `undefined` drops the transition. */
export function motionDuration(ms: number): number | undefined {
  return reduceMotion() ? undefined : ms;
}

/** The focus ring every control draws: 3px in the theme ring, outside the control's edge. */
export function focusRing(offset = 2) {
  return { outlineWidth: 3, outlineColor: tokens().ring, outlineStyle: "solid" as const, outlineOffset: offset };
}

/** The four Space colors. Each maps to one sidebar gradient in Light and Dark. */
export const SPACE_ACCENTS = [
  { token: "chart-1", name: "Blue", key: "blue" },
  { token: "chart-2", name: "Rose", key: "rose" },
  { token: "chart-4", name: "Violet", key: "violet" },
  { token: "success", name: "Green", key: "green" },
] as const;

export type SpaceAccent = (typeof SPACE_ACCENTS)[number]["token"];

export function canonicalSpaceAccent(accent: string | null): SpaceAccent {
  if (accent === "chart-2" || accent === "chart-4" || accent === "success") return accent;
  return "chart-1";
}

export function spaceGradient(accent: string | null): string {
  const key = canonicalSpaceAccent(accent);
  const entry = SPACE_ACCENTS.find((item) => item.token === key)!;
  const t = tokens();
  return `linear-gradient(to bottom, ${t[`space-${entry.key}-top`]}, ${t[`space-${entry.key}-bottom`]})`;
}

/** The visible Split accent used by both Web and non-Web pane headers. */
export function splitAccentColor(theme: string | null): string | null {
  return theme ? tokens()[theme] : null;
}

/** The sidebar fill for a Space: a vertical gradient chosen by its accent. */
export function spaceSidebarFill(accent: string | null) {
  const key = canonicalSpaceAccent(accent);
  const entry = SPACE_ACCENTS.find((item) => item.token === key)!;
  const t = tokens();
  return {
    backgroundColor: t[`space-${entry.key}-top`],
    backgroundImage: spaceGradient(accent),
  };
}
