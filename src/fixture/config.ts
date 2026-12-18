// Test and evidence fixture configuration, passed in by the test host as `host.params.fixture`.
// Absent in normal runs, so every fixture hook is off unless a drive asks for it.
import { host } from "nsh";

export type FixtureScenario = "empty" | "typical" | "extreme";

export interface FixtureConfig {
  scenario?: FixtureScenario;
  /** Records focus, WebView count, and page timings to app storage under `diag.*`. */
  diag?: boolean;
  /** Answers LLM calls with the deterministic fake in src/llm/fake.ts. */
  fakeLlm?: boolean;
  /** Extra milliseconds each fake LLM call waits, to show loading states. */
  llmDelayMs?: number;
  /** Optional switchable UI variant used by the design experiments. */
  variant?: string;
}

let cached: FixtureConfig | null | undefined;

export function fixture(): FixtureConfig | null {
  if (cached === undefined) {
    try {
      const params = host.params as { fixture?: FixtureConfig } | undefined;
      cached = params && params.fixture ? params.fixture : null;
    } catch {
      cached = null;
    }
  }
  return cached;
}

export function fixtureOn(): boolean {
  return fixture() != null;
}
