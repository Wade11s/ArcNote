// Measurement hooks for the evidence drives. Off unless the fixture config sets `diag: true`.
// Values land in app storage (`Storage`) where the test reads them with `app.storage()`.
import { Storage } from "nsh";

import { fixture } from "../fixture/config";

let trace: string[] = [];
let pageSwitches: Array<{ page: string; at: number }> = [];
let webviews = 0;
let maxWebviews = 0;

function enabled(): boolean {
  return !!fixture()?.diag;
}

function saveTrace() {
  Storage.setItem("diag.focus", JSON.stringify(trace)).catch(() => {});
}

/** Appends one focused control label to the focus trace. */
export function diagFocus(label: string) {
  if (!enabled() || !label) return;
  trace.push(label);
  saveTrace();
}

/** Records a named event marker (overlay open, page switch, focus return) in order. */
export function diagMarker(label: string) {
  if (!enabled()) return;
  trace.push(`[${label}]`);
  saveTrace();
}

/** Records a page switch at the given timestamp (ms since epoch) for interval analysis. */
export function diagPageSwitch(page: string) {
  if (!enabled()) return;
  pageSwitches.push({ page, at: Date.now() });
  Storage.setItem("diag.pageSwitches", JSON.stringify(pageSwitches)).catch(() => {});
}

/** Records a WebView mount (+1) or unmount (-1) and the high-water count. */
export function diagWebView(delta: 1 | -1) {
  if (!enabled()) return;
  webviews += delta;
  if (webviews > maxWebviews) maxWebviews = webviews;
  Storage.setItem("diag.webviews", JSON.stringify({ current: webviews, max: maxWebviews })).catch(() => {});
}
