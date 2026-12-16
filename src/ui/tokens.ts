// The appearance's Dia tokens. The library palette is in src/theme/palette.ts; the browser chrome
// tokens live beside it so one source feeds the theme spec, the CSS variables and the views.
import { colorScheme } from "nsh";

import { dark, light } from "../theme/palette";

/** Every Dia color for the appearance on screen. Read inside style/text expressions only. */
export function tokens(): Record<string, string> {
  return colorScheme() === "dark" ? dark : light;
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
