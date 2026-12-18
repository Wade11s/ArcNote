// Identical-task comparisons for switchable UI variants. Every run uses the same typical fixture,
// viewport, and input sequence. Prints EXPERIMENT rows for the evidence report.
import { expect, test } from "nsh/test";

import { openFixture, runCommand, waitText } from "./ui-helpers";

const RAW = ".pstack/ui-refactor/raw/current";

async function densityTask(variant: "standard" | "compact") {
  const app = await openFixture({ scenario: "typical", scheme: "light", width: 720, height: 480, variant });
  await app.waitFor("id:workspace", { timeout: 15000 });
  const started = Date.now();
  await runCommand(app, "Open Sources");
  await waitText(app, "Sources · ");
  const ms = Date.now() - started;
  const button = app.layout("label:All sources");
  const row = app.layout("id:tab-1");
  console.log(`EXPERIMENT density variant=${variant} task=open-sources ms=${ms} buttonHeight=${button?.height ?? 0} sidebarRowHeight=${row?.height ?? 0}`);
  await app.screenshot(`${RAW}/experiment-density-${variant}.png`);
  expect(app.shows("label:All sources")).toBe(true);
}

test("experiment: standard density", async () => densityTask("standard"), 90000);
test("experiment: compact density", async () => densityTask("compact"), 90000);

async function libraryTask(variant: "sections" | "grid") {
  const app = await openFixture({ scenario: "typical", scheme: "light", width: 720, height: 480, variant });
  await app.waitFor("id:workspace", { timeout: 15000 });
  await runCommand(app, "Open Library");
  await waitText(app, "Work Space");
  const started = Date.now();
  let scrolls = 0;
  try {
    await app.press("label:Library Settings");
  } catch {
    scrolls++;
    await app.scroll("id:library-scroll", 900);
    await app.press("label:Library Settings");
  }
  await waitText(app, "Appearance");
  const ms = Date.now() - started;
  console.log(`EXPERIMENT library variant=${variant} task=open-settings ms=${ms} scrolls=${scrolls}`);
  await app.screenshot(`${RAW}/experiment-library-${variant}-settings.png`);
  expect(app.shows("label:Theme Dark")).toBe(true);
}

test("experiment: Library sections", async () => libraryTask("sections"), 90000);
test("experiment: Library grid", async () => libraryTask("grid"), 90000);
