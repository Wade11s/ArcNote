import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const evidence = process.argv[2];
if (!evidence) throw new Error("Usage: bun run wiki-loop.assert.ts <evidence directory>");

const directory = join(evidence, "vault", "wiki");
const matches: string[] = [];
for (const file of await readdir(directory)) {
  if (!file.endsWith(".md")) continue;
  const source = await readFile(join(directory, file), "utf8");
  if (source.includes("Call init() before reading.") && /\[(?:src|wiki):[^\]]+\]/.test(source)) {
    matches.push(file);
  }
  if (source.includes("Call init before reading.")) {
    throw new Error(`Stored Wiki page lost init() parentheses: vault/wiki/${file}`);
  }
}
if (matches.length !== 1) {
  throw new Error(`Expected one filed Wiki page with intact init() prose and citations, found ${matches.length}`);
}
console.log(`wiki-loop evidence: init() prose and citations are intact in vault/wiki/${matches[0]}`);
