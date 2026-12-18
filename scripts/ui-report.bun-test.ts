// Tests for ui-report.ts. Each case builds a before and an after evidence directory in a
// temporary folder, runs the report the way ui-run.sh does, and reads its stdout, exit code, and
// report.md. Run: bun test ./scripts/ui-report.bun-test.ts
// The name stops short of `.test.ts` because `nsh test` claims every `*.test.ts` file and cannot
// build `node:fs`.
import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dir, "ui-report.ts");
const dirs: string[] = [];

function evidence(metrics: string, drives: string): string {
  const dir = mkdtempSync(join(tmpdir(), "ui-report-test-"));
  dirs.push(dir);
  writeFileSync(join(dir, "metrics.txt"), metrics);
  writeFileSync(join(dir, "drives.log"), drives);
  return dir;
}

function report(before: string, after: string) {
  const run = Bun.spawnSync([process.execPath, "run", script, before, after], { stdout: "pipe", stderr: "pipe" });
  return { status: run.exitCode, stdout: run.stdout.toString(), stderr: run.stderr.toString(), markdown: readFileSync(join(after, "report.md"), "utf8") };
}

const passed = evidence(
  "METRIC light ready ms=480 presses=0 keys=0 ok=true retries=0\nMETRIC light note-keyboard ms=4459 presses=0 keys=2 ok=true retries=0\nMETRIC light TOTAL ms=4939 steps=2 ok=2 presses=0 keys=2\n",
  "MATRIX typical-light-1440x900-s200 overlay-space ok=true\n",
);

const before = evidence(
  "METRIC keyboard-light note-keyboard ms=44591 presses=0 keys=2 ok=false retries=0\nMETRIC keyboard-light palette-keyboard ms=5147 presses=0 keys=1 ok=false retries=0\nMETRIC keyboard-dark note-keyboard ms=45469 presses=0 keys=2 ok=false retries=0\nMETRIC keyboard-light TOTAL ms=49738 steps=2 ok=0 presses=0 keys=3\n",
  [
    "STEP FAIL note-keyboard: Error: Tab did not reach Save note; last=Note body",
    "METRIC keyboard-light note-keyboard ms=44591 presses=0 keys=2 ok=false retries=0",
    "STEP FAIL palette-keyboard: Error: `role:dialog` showing never happened in 5000 ms; on screen: []",
    "METRIC keyboard-light palette-keyboard ms=5147 presses=0 keys=1 ok=false retries=0",
    "STEP FAIL note-keyboard: Error: Tab did not reach Save note; last=Note body",
    "METRIC keyboard-dark note-keyboard ms=45469 presses=0 keys=2 ok=false retries=0",
    "MATRIX extreme-dark-1024x768-s200 overlay-space ok=false error=Error: `label:New Space` showing never happened in 8000 ms",
    "",
  ].join("\n"),
);

describe("ui-report failure count", () => {
  afterAll(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  test("counts a failed step once although its STEP FAIL line and METRIC row both repeat it", () => {
    const after = evidence(
      "METRIC light ready ms=480 presses=0 keys=0 ok=true retries=0\nMETRIC light note-keyboard ms=44591 presses=0 keys=2 ok=false retries=0\nMETRIC light TOTAL ms=45071 steps=2 ok=1 presses=0 keys=2\n",
      [
        "STEP FAIL note-keyboard: Error: Tab did not reach Save note; last=Note body",
        "METRIC light note-keyboard ms=44591 presses=0 keys=2 ok=false retries=0",
        "MATRIX extreme-light-1024x768-s200 overlay-space ok=false error=Error: `label:New Space` showing never happened in 8000 ms",
        "",
      ].join("\n"),
    );

    const run = report(before, after);

    expect(run.stderr).toBe("");
    expect(run.status).toBe(1);
    expect(run.stdout).toEndWith("2 after failures\n");
    expect(run.markdown).toContain("Before: 4 recorded failures. After: 2 recorded failures.");
    expect(run.markdown).toContain("- `light note-keyboard: Error: Tab did not reach Save note; last=Note body`");
    expect(run.markdown).toContain("- `MATRIX extreme-light-1024x768-s200 overlay-space ok=false");
    expect(run.markdown).not.toContain("- `STEP FAIL");
  });

  test("counts the same step name in two themes as two failures", () => {
    const run = report(before, passed);

    expect(run.status).toBe(0);
    expect(run.markdown).toContain("Before: 4 recorded failures. After: 0 recorded failures.");
  });

  test("exits nonzero for an incomplete after run that logged no failure line", () => {
    const after = evidence(
      "METRIC light ready ms=480 presses=0 keys=0 ok=true retries=0\nMETRIC light note-keyboard ms=44591 presses=0 keys=2 ok=false retries=1\nMETRIC light TOTAL ms=45071 steps=2 ok=1 presses=0 keys=2\n",
      "",
    );

    const run = report(passed, after);

    expect(run.status).toBe(1);
    expect(run.stdout).toEndWith("1 after failures\n");
    expect(run.markdown).toContain("The after total is incomplete.");
    expect(run.markdown).toContain("- `light note-keyboard`");
  });

  test("exits zero when every after step and matrix probe passed", () => {
    const run = report(passed, passed);

    expect(run.status).toBe(0);
    expect(run.stdout).toEndWith("0 after failures\n");
    expect(run.markdown).toContain("Before: 0 recorded failures. After: 0 recorded failures.");
    expect(run.markdown).toContain("All after steps completed.");
  });
});
