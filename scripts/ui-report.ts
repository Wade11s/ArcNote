// Builds the before/after UI evidence table and fails on incomplete after runs.
// Run: bun run scripts/ui-report.ts [before-dir] [after-dir]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Row = { ms: number; ok: boolean; presses: number; keys: number; retries: number };
type Metric = { label: string; step: string; row: Row };

const beforeDir = process.argv[2] ?? "design/metrics/ui-refactor/before";
const afterDir = process.argv[3] ?? "design/metrics/ui-refactor/after";

function read(dir: string, name: string): string {
  const path = join(dir, name);
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

function parseMetric(line: string): Metric | null {
  const match = line.match(/^METRIC (\S+) (\S+) ms=(\d+)(?: steps=\d+ ok=\d+)? presses=(\d+) keys=(\d+)(?: ok=(true|false) retries=(\d+))?/);
  if (!match) return null;
  const [, label, step, ms, presses, keys, ok, retries] = match;
  return {
    label,
    step,
    row: {
      ms: Number(ms),
      presses: Number(presses),
      keys: Number(keys),
      ok: ok === "" ? true : ok === "true",
      retries: Number(retries ?? 0),
    },
  };
}

function metrics(dir: string): Map<string, Row> {
  const out = new Map<string, Row>();
  for (const line of read(dir, "metrics.txt").split("\n")) {
    const metric = parseMetric(line);
    if (metric) out.set(`${metric.label} ${metric.step}`, metric.row);
  }
  return out;
}

function failures(dir: string): string[] {
  const steps = new Map<string, string>();
  const errors = new Map<string, string>();
  const other = new Map<string, string>();
  const lines = [...read(dir, "metrics.txt").split("\n"), ...read(dir, "drives.log").split("\n")];
  for (const line of lines) {
    const metric = parseMetric(line);
    if (metric) {
      if (!metric.row.ok && metric.step !== "TOTAL") {
        const key = `${metric.label} ${metric.step}`;
        if (!steps.has(key)) steps.set(key, key);
      }
      continue;
    }
    const step = line.match(/^STEP FAIL (\S+)(?:: (.*))?$/);
    if (step) {
      if (!errors.has(step[1])) errors.set(step[1], step[2] ?? "");
      continue;
    }
    if (line.startsWith("LAYOUT FAIL") || line.startsWith("MATRIX FAIL") || /ok=false/.test(line)) {
      other.set(line, line);
    }
  }
  const out = new Map<string, string>();
  for (const [key, text] of steps) {
    const step = key.slice(key.indexOf(" ") + 1);
    const error = errors.get(step);
    out.set(key, error ? `${key}: ${error}` : text);
  }
  for (const [step, error] of errors) {
    if (![...steps.keys()].some((key) => key.endsWith(` ${step}`))) {
      out.set(`step ${step}`, error ? `${step}: ${error}` : step);
    }
  }
  for (const [key, text] of other) out.set(`log ${key}`, text);
  return [...out.values()];
}

function fps(dir: string): { samples: number; median: number; maxOver: number; maxMemory: number } {
  const rates: number[] = [];
  let maxOver = 0;
  let maxMemory = 0;
  for (const line of read(dir, "fps.txt").split("\n")) {
    const rate = line.match(/fps (\d+)\/60/);
    const over = line.match(/over (\d+)%/);
    const memory = line.match(/mem ([\d.]+) MB/);
    if (rate) rates.push(Number(rate[1]));
    if (over) maxOver = Math.max(maxOver, Number(over[1]));
    if (memory) maxMemory = Math.max(maxMemory, Number(memory[1]));
  }
  rates.sort((a, b) => a - b);
  return { samples: rates.length, median: rates.length ? rates[Math.floor(rates.length / 2)] : 0, maxOver, maxMemory };
}

function sceneFps(path: string): Map<string, { samples: number; median: number; medianP95: number; maxOver: number; maxMemory: number }> {
  const out = new Map<string, { rates: number[]; p95: number[]; maxOver: number; maxMemory: number }>();
  if (!existsSync(path)) return new Map();
  let scene = "startup";
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const marker = line.match(/info js FPS (light|dark-rm|extreme)/);
    if (marker) scene = marker[1];
    const rate = line.match(/fps (\d+)\/60/);
    const frame = line.match(/frame [\d.]+\/[\d.]+\/([\d.]+)\//);
    const over = line.match(/over (\d+)%/);
    const memory = line.match(/mem ([\d.]+) MB/);
    if (!rate) continue;
    const row = out.get(scene) ?? { rates: [], p95: [], maxOver: 0, maxMemory: 0 };
    row.rates.push(Number(rate[1]));
    if (frame) row.p95.push(Number(frame[1]));
    if (over) row.maxOver = Math.max(row.maxOver, Number(over[1]));
    if (memory) row.maxMemory = Math.max(row.maxMemory, Number(memory[1]));
    out.set(scene, row);
  }
  return new Map([...out].map(([name, row]) => {
    row.rates.sort((a, b) => a - b);
    row.p95.sort((a, b) => a - b);
    return [name, {
      samples: row.rates.length,
      median: row.rates[Math.floor(row.rates.length / 2)] ?? 0,
      medianP95: row.p95[Math.floor(row.p95.length / 2)] ?? 0,
      maxOver: row.maxOver,
      maxMemory: row.maxMemory,
    }];
  }));
}

const before = metrics(beforeDir);
const after = metrics(afterDir);
const labels = [...new Set([...after.keys()].map((key) => key.split(" ")[0]))].sort();
const lines = [
  "# UI refactor before and after report",
  "",
  "Generated by `bun run scripts/ui-report.ts`. Times include the real macOS test driver and NSH quiet-time waits. They are task timings, not isolated render benchmarks.",
  "A total is comparable only when every step completed. Failed steps and retries stay visible. One run per theme and input mode is reported, so run-to-run spread is not yet a significance estimate.",
  "",
];

for (const label of labels) {
  lines.push(`## ${label}`, "", "| Step | Before ms | After ms | Delta | Before state | After state | Presses before/after | Keys before/after |", "|---|---:|---:|---:|---|---|---:|---:|");
  const keys = [...after.keys()].filter((key) => key.startsWith(`${label} `) && !key.endsWith(" TOTAL") && !key.endsWith(" webviews"));
  for (const key of keys) {
    const a = after.get(key)!;
    const b = before.get(key);
    const step = key.slice(label.length + 1);
    const delta = b && b.ok && a.ok ? `${a.ms - b.ms >= 0 ? "+" : ""}${a.ms - b.ms}` : "n/a";
    lines.push(`| ${step} | ${b?.ms ?? "n/a"} | ${a.ms} | ${delta} | ${b ? (b.ok ? "ok" : "failed") : "missing"} | ${a.ok ? "ok" : "failed"} | ${b?.presses ?? "n/a"}/${a.presses} | ${b?.keys ?? "n/a"}/${a.keys} |`);
  }
  const total = after.get(`${label} TOTAL`);
  const oldTotal = before.get(`${label} TOTAL`);
  if (total && oldTotal) lines.push("", `Total: ${oldTotal.ms} ms before, ${total.ms} ms after. ${keys.every((key) => after.get(key)?.ok) ? "All after steps completed." : "The after total is incomplete."}`, "");
}

const afterFailures = failures(afterDir);
const failed = afterFailures.length;
lines.push("## Matrix and interaction failures", "", `Before: ${failures(beforeDir).length} recorded failures. After: ${afterFailures.length} recorded failures.`, "");
for (const line of afterFailures) lines.push(`- \`${line.replaceAll("`", "'")}\``);
lines.push("", "## Frame and memory samples", "", "| Phase | FPS samples | Median FPS | Maximum reported over-budget share | Maximum memory |", "|---|---:|---:|---:|---:|");
for (const [name, dir] of [["Before", beforeDir], ["After", afterDir]] as const) {
  const f = fps(dir);
  lines.push(`| ${name} | ${f.samples} | ${f.median} | ${f.maxOver}% | ${f.maxMemory.toFixed(1)} MB |`);
}
lines.push("", "FPS and memory aggregate the whole `--fps -v` drive. The samples include idle time, page switches, four WebViews, and application startup. They do not isolate animation cost.", "");
lines.push("## Per-scene frame samples", "", "| Scene | Run | Samples | Median FPS | Median p95 frame ms | Max over-budget share | Max memory MB |", "|---|---|---:|---:|---:|---:|---:|");
const frameRuns: Array<[string, string]> = [
  ["before-1", join(beforeDir, "drives.log")],
  ["before-2", join(beforeDir, "fps-repeat1.log")],
  ["before-3", join(beforeDir, "fps-repeat2.log")],
  ["after-1", join(afterDir, "drives.log")],
  ["after-2", join(afterDir, "fps-repeat1.log")],
  ["after-3", join(afterDir, "fps-repeat2.log")],
];
for (const [run, path] of frameRuns) {
  for (const [scene, row] of sceneFps(path)) {
    lines.push(`| ${scene} | ${run} | ${row.samples} | ${row.median} | ${row.medianP95.toFixed(2)} | ${row.maxOver}% | ${row.maxMemory.toFixed(1)} |`);
  }
}
lines.push("", "The before and after drives each have up to three runs when their logs exist. Long-frame outliers vary more between repeated runs than the before/after medians differ. They are not stable enough for a zero-drop or regression claim.", "");
const output = join(afterDir, "report.md");
writeFileSync(output, lines.join("\n"));
const zh = lines.map((line) => line
  .replace("# UI refactor before and after report", "# UI 重构 before/after 报告")
  .replace("Generated by `bun run scripts/ui-report.ts`. Times include the real macOS test driver and NSH quiet-time waits. They are task timings, not isolated render benchmarks.", "由 `bun run scripts/ui-report.ts` 生成。时间包含真实 macOS 测试驱动和 NSH 静默等待。它们是任务时间，不是独立渲染基准。")
  .replace("A total is comparable only when every step completed. Failed steps and retries stay visible. One run per theme and input mode is reported, so run-to-run spread is not yet a significance estimate.", "只有全部步骤完成时才比较总时间。失败与重试保留在表中。每种主题和输入方式各运行一次，因此运行间差异不能作为显著性估计。")
  .replace("## Matrix and interaction failures", "## 矩阵与交互失败")
  .replace("## Frame and memory samples", "## 帧率与内存样本")
  .replace("## Per-scene frame samples", "## 分场景帧率样本")
  .replace("FPS and memory aggregate the whole `--fps -v` drive. The samples include idle time, page switches, four WebViews, and application startup. They do not isolate animation cost.", "FPS 与内存汇总整个 `--fps -v` 驱动，包含空闲、Page 切换、四个 WebView 和启动过程，不能隔离动画成本。")
  .replace("The before and after drives each have up to three runs when their logs exist. Long-frame outliers vary more between repeated runs than the before/after medians differ. They are not stable enough for a zero-drop or regression claim.", "before 与 after 在日志存在时各包含最多三次运行。长帧离群值的运行间波动大于 before/after 中位数差值，不能据此宣称零掉帧或退化。")
  .replace(/^Before: (.*) After: (.*)$/, "Before：$1 After：$2")
  .replace("| Step | Before ms | After ms | Delta | Before state | After state | Presses before/after | Keys before/after |", "| 步骤 | Before ms | After ms | 差值 | Before 状态 | After 状态 | 点击 before/after | 按键 before/after |")
  .replace("| Scene | Run | Samples | Median FPS | Median p95 frame ms | Max over-budget share | Max memory MB |", "| 场景 | 运行 | 样本 | 中位 FPS | p95 帧时间中位数 ms | 最大超预算占比 | 最大内存 MB |")
  .replace("| Phase | FPS samples | Median FPS | Maximum reported over-budget share | Maximum memory |", "| 阶段 | FPS 样本 | 中位 FPS | 最大超预算占比 | 最大内存 |"),
);
const zhOutput = join(afterDir, "report_zh.md");
writeFileSync(zhOutput, zh.join("\n"));
console.log(`wrote ${output} and ${zhOutput}; ${failed} after failures`);
process.exit(failed === 0 ? 0 : 1);
