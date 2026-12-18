// Switchable design variants for the measured NSH experiments. Normal runs use the recommended
// defaults. Drives select a variant through host.params.fixture.variant.
import { fixture } from "../fixture/config";

export function uiVariant(): string {
  return fixture()?.variant || "";
}

export function compactDensity(): boolean {
  return uiVariant() === "compact";
}

export function libraryGrid(): boolean {
  return uiVariant() !== "sections";
}
