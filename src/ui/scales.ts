// Shared type, spacing, radius, control, and motion scales. Components consume these values;
// pages do not invent one-off sizes.
import { reduceMotion } from "nsh";

export const typeScale = {
  caption: { fontSize: 12, lineHeight: 16 },
  small: { fontSize: 13, lineHeight: 18 },
  body: { fontSize: 14, lineHeight: 20 },
  reading: { fontSize: 16, lineHeight: 28 },
  section: { fontSize: 20, lineHeight: 28 },
  title: { fontSize: 24, lineHeight: 32 },
  display: { fontSize: 30, lineHeight: 36 },
  code: { fontSize: 14, lineHeight: 22 },
} as const;

export const space = {
  hairline: 1,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  pill: 9999,
} as const;

export const control = {
  xs: 24,
  sm: 28,
  md: 32,
  lg: 36,
  toolbar: 52,
  compactToolbar: 44,
} as const;

export const motion = {
  press: 100,
  hover: 120,
  reveal: 160,
  layout: 180,
  switch: 200,
  slow: 260,
  easing: "ease-out",
  pressScale: 0.97,
  iconPressScale: 0.95,
  rise: 6,
} as const;

/** Returns no duration when the user requests reduced motion. */
export function motionDuration(ms: number): number | undefined {
  return reduceMotion() ? undefined : ms;
}
