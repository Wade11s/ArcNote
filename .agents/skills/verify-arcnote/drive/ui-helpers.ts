// Shared helpers for the ui-refactor drives. A test file imports these; this file declares no tests.
import { open } from "nsh/test";

export type App = Awaited<ReturnType<typeof open>>;
export type Scheme = "light" | "dark";
export type Scenario = "empty" | "typical" | "extreme";

export interface OpenFixtureOptions {
  scenario?: Scenario;
  width?: number;
  height?: number;
  scheme?: Scheme;
  reducedMotion?: boolean;
  fakeLlm?: boolean;
  llmDelayMs?: number;
  diag?: boolean;
  variant?: string;
  storage?: Record<string, string>;
}

export function openFixture(options: OpenFixtureOptions = {}): Promise<App> {
  return open("../../../../App.tsx", {
    width: options.width ?? 1440,
    height: options.height ?? 900,
    colorScheme: options.scheme ?? "light",
    reducedMotion: !!options.reducedMotion,
    storage: options.storage,
    host: {
      params: {
        fixture: {
          scenario: options.scenario ?? "typical",
          fakeLlm: options.fakeLlm ?? true,
          llmDelayMs: options.llmDelayMs ?? 0,
          diag: options.diag ?? true,
          variant: options.variant ?? "",
        },
      },
    },
  });
}

export function text(app: App): string {
  return app.texts().join(" | ");
}

export function findNamed(node: any, label: string): any {
  if (!node) return null;
  if (node.label === label) return node;
  for (const child of node.children ?? []) {
    const hit = findNamed(child, label);
    if (hit) return hit;
  }
  return null;
}

export function namedNode(app: App, label: string): any {
  return findNamed(app.accessibility(), label);
}

export function labelsOf(node: any, out: string[] = []): string[] {
  if (!node) return out;
  if (typeof node.label === "string" && node.label) out.push(node.label);
  for (const child of node.children ?? []) labelsOf(child, out);
  return out;
}

export async function waitText(app: App, needle: string, timeout = 15000) {
  await app.waitUntil(() => text(app).includes(needle), { timeout });
}

/** Presses a control and waits for a follow-up element, retrying on a late native menu. */
export async function pressUntil(app: App, trigger: string, ready: string, timeout = 6000) {
  for (let attempt = 0; attempt < 3; attempt++) {
    await app.press(trigger);
    try {
      await app.waitFor(ready, { timeout });
      return;
    } catch (e) {
      await app.keyboard.press("escape");
      await app.wait(200);
      if (attempt === 2) throw e;
    }
  }
}

/** Opens a native menu and picks one item, retrying when the menu opens late. */
export async function menuPress(app: App, trigger: string, item: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    await app.press(trigger);
    try {
      await app.waitFor(item, { timeout: 4000 });
      await app.press(item);
      return;
    } catch (e) {
      await app.keyboard.press("escape");
      await app.wait(200);
      if (attempt === 2) throw e;
    }
  }
}

/** Runs a command palette item by typing its label and pressing Enter. */
export async function runCommand(app: App, label: string) {
  await app.keyboard.press("mod+k");
  await app.waitFor("role:dialog");
  await app.type("text:Search commands, tabs and Spaces", label);
  await app.waitFor(`role:option[${label}]`);
  await app.keyboard.press("enter");
  await app.waitFor("role:dialog", { state: "gone" });
}

/** A step timer and counter for the core-loop metrics. */
export class MetricRun {
  rows: Array<{ step: string; ms: number; presses: number; keys: number; ok: boolean; retries: number }> = [];
  presses = 0;
  keys = 0;

  async step(app: App, name: string, fn: () => Promise<void>, retry?: () => Promise<void>): Promise<boolean> {
    const p0 = this.presses;
    const k0 = this.keys;
    const started = Date.now();
    let ok = true;
    let retries = 0;
    try {
      await fn();
    } catch (e) {
      ok = false;
      if (retry) {
        for (let i = 0; i < 2 && !ok; i++) {
          retries++;
          try {
            await retry();
            ok = true;
          } catch {
            ok = false;
          }
        }
      }
      if (!ok) console.log(`STEP FAIL ${name}: ${String(e).slice(0, 240)}`);
    }
    const ms = Date.now() - started;
    this.rows.push({ step: name, ms, presses: this.presses - p0, keys: this.keys - k0, ok, retries });
    return ok;
  }

  press(app: App, selector: string, options?: { position?: { x: number; y: number } }) {
    this.presses++;
    return app.press(selector, options);
  }

  key(app: App, keys: string) {
    this.keys++;
    return app.keyboard.press(keys);
  }

  type(app: App, selector: string, value: string) {
    this.keys++;
    return app.type(selector, value);
  }

  clear(app: App, selector: string) {
    this.keys++;
    return app.clear(selector);
  }

  report(label: string) {
    for (const r of this.rows) {
      console.log(`METRIC ${label} ${r.step} ms=${r.ms} presses=${r.presses} keys=${r.keys} ok=${r.ok} retries=${r.retries}`);
    }
    const total = this.rows.reduce((a, r) => a + r.ms, 0);
    const ok = this.rows.filter((r) => r.ok).length;
    console.log(`METRIC ${label} TOTAL ms=${total} steps=${this.rows.length} ok=${ok} presses=${this.rows.reduce((a, r) => a + r.presses, 0)} keys=${this.rows.reduce((a, r) => a + r.keys, 0)}`);
  }
}

/** Geometry of a selector within the window viewport, for clipping and overlap checks.
 * A probe that is wholly outside the viewport vertically sits in a scroll region below the fold;
 * it is reported as `offscreen` and is not a layout failure. A probe inside the viewport must
 * be visible, unclipped, and within the horizontal bounds. */
export function inViewport(app: App, selector: string, width: number, height: number): { ok: boolean; reason: string; box: any } {
  const box = app.layout(selector);
  if (!box) return { ok: false, reason: "not on screen", box: null };
  if (box.hidden) return { ok: false, reason: "hidden", box };
  if (box.width <= 0 || box.height <= 0) return { ok: false, reason: "zero size", box };
  const visibleY = box.y + box.height > 0 && box.y < height;
  if (!visibleY) return { ok: true, reason: `offscreen (y=${Math.round(box.y)})`, box };
  if (box.clipped) return { ok: false, reason: `clipped at y=${Math.round(box.y)} ${JSON.stringify(box)}`, box };
  if (box.x < -0.5 || box.x + box.width > width + 0.5 || box.y < -0.5 || box.y + box.height > height + 0.5) {
    return { ok: false, reason: `outside viewport ${JSON.stringify(box)}`, box };
  }
  return { ok: true, reason: "", box };
}
