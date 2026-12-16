// ArcNote's Dia theme, in shadcn-nsh's theme format: a sparse patch over the `shadcn` theme
// (flat surfaces, hairline edges), carrying the Dia palette from design/THEME.md and the light
// sidebar gradient. Colors come from theme/palette.ts, generated from the same hex values.
import { defineTheme, selectTheme } from "shadcn-nsh/theme";
import { shadcn } from "shadcn-nsh/themes/shadcn";

import { dark, light } from "./palette";

/** Dia's sidebar: a vertical gradient in Light, one flat charcoal in Dark. */
const sidebarGradient = {
  light: `linear-gradient(to bottom, ${light["browser-sidebar-top"]}, ${light["browser-sidebar-bottom"]})`,
  dark: `linear-gradient(to bottom, ${dark["browser-sidebar-top"]}, ${dark["browser-sidebar-bottom"]})`,
};

/** The slice's theme: the library palette plus the chrome surfaces the browser shell paints. */
export const dia = defineTheme({
  id: "dia",
  label: "Dia",
  extends: shadcn.spec,
  tokens: {
    light: {
      background: light.background,
      card: light.card,
      popover: light.popover,
      muted: light.muted,
      foreground: light.foreground,
      "muted-foreground": light["muted-foreground"],
      primary: light.primary,
      "primary-foreground": light["primary-foreground"],
      "primary-ink": light["primary-ink"],
      secondary: light.secondary,
      accent: light.accent,
      border: light.border,
      line: light.line,
      input: light.input,
      ring: light.ring,
      info: light.info,
      success: light.success,
      warning: light.warning,
      destructive: light.destructive,
    },
    dark: {
      background: dark.background,
      card: dark.card,
      popover: dark.popover,
      muted: dark.muted,
      foreground: dark.foreground,
      "muted-foreground": dark["muted-foreground"],
      primary: dark.primary,
      "primary-foreground": dark["primary-foreground"],
      "primary-ink": dark["primary-ink"],
      secondary: dark.secondary,
      accent: dark.accent,
      border: dark.border,
      line: dark.line,
      input: dark.input,
      ring: dark.ring,
      info: dark.info,
      success: dark.success,
      warning: dark.warning,
      destructive: dark.destructive,
    },
    tintAlpha: { light: 0.12, dark: 0.14 },
  },
  surfaces: {
    // The window's chrome: the sidebar and the band beside the traffic lights.
    chrome: {
      light: {
        background: light["browser-sidebar-top"],
        gradient: sidebarGradient.light,
        border: light.border,
      },
      dark: {
        background: dark["browser-sidebar-top"],
        gradient: sidebarGradient.dark,
        border: dark.border,
      },
    },
    // The toolbar keeps a hairline under it in both appearances.
    inset: {
      light: { background: light.muted, border: light.border },
      dark: { background: dark.muted, border: dark.border },
    },
  },
  meta: {
    overview:
      "Dia's blue Light chrome and charcoal Dark chrome over shadcn's flat surfaces: hairlines instead of shadows, 12px control corners, a gradient sidebar.",
    dos: ["Keep toolbars dark in both appearances and put light ink on them."],
    donts: ["Do not add drop shadows to the browser chrome or the sidebar."],
  },
});

selectTheme(dia);

export default dia;
