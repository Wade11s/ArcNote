// Deterministic fake LLM for the evidence drives. It reads the prompt builders' output and
// returns valid JSON for ingest, query, file-answer, lint, and note-edit so the core loop runs
// without a model, network, or login. Selected by `host.params.fixture.fakeLlm`.

function between(text: string, start: string, end: string): string {
  const at = text.indexOf(start);
  if (at < 0) return "";
  const from = at + start.length;
  const to = text.indexOf(end, from);
  return (to < 0 ? text.slice(from) : text.slice(from, to)).trim();
}

function slug(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "page"
  );
}

function titleFromPath(path: string): string {
  const stem = (path.split("/").pop() || path).replace(/\.md$/, "");
  return stem
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function frontmatter(fields: Record<string, string | string[]>, body: string): string {
  const lines = ["---"];
  for (const [key, value] of Object.entries(fields)) {
    if (Array.isArray(value)) lines.push(`${key}: [${value.map((v) => `"${v.replace(/"/g, "'")}"`).join(", ")}]`);
    else lines.push(`${key}: "${value.replace(/"/g, "'")}"`);
  }
  lines.push("---", "", body.trim(), "");
  return lines.join("\n");
}

function firstSection(prompt: string): { title: string; path: string; body: string } | null {
  const match = prompt.match(/### ([^\n]+?) \(([^)\n]+)\)\n\n([\s\S]*?)(?=\n\n### |\n\n## |$)/);
  if (!match) return null;
  return { title: match[1].trim(), path: match[2].trim(), body: match[3].trim() };
}

function pageSections(prompt: string): Array<{ title: string; path: string; body: string }> {
  const out: Array<{ title: string; path: string; body: string }> = [];
  const re = /### ([^\n]+?) \(([^)\n]+)\)\n\n([\s\S]*?)(?=\n\n### |\n\n## |$)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(prompt))) {
    out.push({ title: match[1].trim(), path: match[2].trim(), body: match[3].trim() });
  }
  return out;
}

function ingest(prompt: string): unknown {
  const id = between(prompt, "id: ", "\ntitle:").trim();
  const title = between(prompt, "title: ", "\nurl:").trim() || "Ingested Source";
  const url = between(prompt, "url: ", "\n").trim();
  const body = between(prompt, "## New Source", "## Output");
  const excerpt = body
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && !line.startsWith("id:") && !line.startsWith("title:") && !line.startsWith("url:"))
    .slice(0, 3)
    .join(" ");
  const path = `wiki/${slug(title)}.md`;
  const content = frontmatter(
    {
      title,
      type: "source",
      tags: ["fixture", "source"],
      sources: id ? [id] : [],
      status: "current",
    },
    `# ${title}\n\nSource: ${url}\n\n${excerpt}\n\nCall init() before reading. This summary was produced by the deterministic fixture model.\n\n[src:${id}]\n`,
  );
  return {
    summary: `Summarized ${title} and created one Wiki page.`,
    writes: [{ path, kind: "write", content, patch: "" }],
    log: `ingest | ${title}: created ${path}`,
  };
}

function query(prompt: string): unknown {
  const question = between(prompt, "## Question", "## Output") || "the question";
  const section = firstSection(prompt);
  const path = section?.path ?? "wiki/index.md";
  const bodyLine = (section?.body ?? "")
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.startsWith("Call init()") || line.startsWith("Source:") || line.length > 20) ?? "The Wiki has no matching claim.";
  const answer = `${bodyLine} [wiki:${path}]\n\nThis answer cites the page opened for the question: ${question.trim().slice(0, 80)}.`;
  return {
    answer,
    citations: [{ kind: "wiki", target: path }],
  };
}

function fileAnswer(prompt: string): unknown {
  const question = between(prompt, "## Question", "## Answer") || "Filed answer";
  const answer = between(prompt, "## Answer", "## Output");
  const title = question.trim().slice(0, 48).replace(/[?.!]+$/, "") || "Filed answer";
  const path = `wiki/${slug(title)}.md`;
  const content = frontmatter(
    {
      title,
      type: "synthesis",
      tags: ["fixture", "answer"],
      status: "current",
    },
    `# ${title}\n\n${answer.trim()}\n`,
  );
  return {
    title,
    path,
    content,
    log: `query | ${title}: filed a chat answer`,
  };
}

function lint(prompt: string): unknown {
  const section = firstSection(prompt);
  const path = section?.path ?? "";
  return {
    items: [
      {
        severity: "warning",
        kind: "stale",
        pages: path ? [path] : [],
        evidence: `Fixture lint: ${titleFromPath(path)} has an old status marker`,
        suggestedFix: "Mark the page current after reviewing its claims.",
        write: null,
      },
    ],
  };
}

function noteEdit(prompt: string): unknown {
  const note = between(prompt, "## Note", "## Instruction");
  const lines = note.split("\n");
  const target = lines.find((line) => line.startsWith("Call init()") || line.startsWith("# ")) ?? lines.find((line) => line.trim().length > 0) ?? "note";
  const replacement = target.startsWith("# ") ? `${target} (edited)` : `${target} (edited by fixture model)`;
  return {
    patch: `${target} >>> ${replacement}`,
    summary: "Added a fixture note edit",
  };
}

/** Answers one prompt pair with deterministic JSON, waiting `delayMs` first. */
export async function fakeCompleteJson(system: string, prompt: string, delayMs = 0): Promise<string> {
  if (delayMs > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
  const s = `${system}\n${prompt}`.toLowerCase();
  let value: unknown;
  if (s.includes("## new source") || s.includes("ingest the source below")) value = ingest(prompt);
  else if (s.includes("file a chat answer")) value = fileAnswer(prompt);
  else if (s.includes("lint a markdown wiki")) value = lint(prompt);
  else if (s.includes("edit one markdown note")) value = noteEdit(prompt);
  else if (s.includes("question") || s.includes("wiki")) value = query(prompt);
  else throw new Error("Unrecognized fixture prompt");
  return JSON.stringify(value);
}
