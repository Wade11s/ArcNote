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

/** The sidebar's fill: the gradient in Light, one flat charcoal in Dark. */
export function sidebarFill() {
  const t = tokens();
  return {
    backgroundColor: t["browser-sidebar-top"],
    backgroundImage: `linear-gradient(to bottom, ${t["browser-sidebar-top"]}, ${t["browser-sidebar-bottom"]})`,
  };
}

/** Space accent: `browser-add` by default, or the Space's chosen token with its intensity. */
export function accentFill(accent: string, intensity: number) {
  const t = tokens() as Record<string, string>;
  const base = t[accent] ?? t["browser-add"];
  return {
    backgroundColor: base,
    opacity: 1,
    intensity,
  };
}
