import { expect, test } from "nsh/test";
import { setColorScheme } from "nsh";

import { splitAccentColor } from "./tokens";
import { light } from "../theme/palette";

test("split accent maps the Split theme token and falls back to no override", () => {
  setColorScheme("light");
  expect(splitAccentColor("chart-1")).toBe(light["chart-1"]);
  expect(splitAccentColor("chart-2")).toBe(light["chart-2"]);
  expect(splitAccentColor("chart-4")).toBe(light["chart-4"]);
  expect(splitAccentColor("success")).toBe(light.success);
  expect(splitAccentColor(null)).toBe(null);
});
