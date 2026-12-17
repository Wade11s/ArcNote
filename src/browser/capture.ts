// Page capture without an LLM: read the page through an injected script (CSP-safe) and write
// Markdown with frontmatter to vault/raw/ through the Rust core.
import { Capture } from "arcnote-native";

import { lastCapture, commandPane, space, captureError } from "../app/store";
import type { Pane } from "../app/model";
import { pendingCaptures, webRefs } from "./refs";

const EXTRACT = `(() => {
  try {
    const root = document.querySelector("article, main, [role=main]") || document.body;
    const text = root ? (root.innerText || "") : "";
    const sel = window.getSelection ? String(window.getSelection()) : "";
    window.nsh.postMessage(JSON.stringify({
      kind: "capture",
      title: document.title || "",
      url: location.href,
      text,
      selection: sel,
    }));
  } catch (e) {
    window.nsh.postMessage(JSON.stringify({ kind: "capture", error: String(e) }));
  }
})()`;

export interface CapturedPage {
  title: string;
  url: string;
  text: string;
  selection: string;
}

export function handleCaptureMessage(paneId: string, data: string): boolean {
  let msg: { kind?: string; title?: string; url?: string; text?: string; selection?: string; error?: string };
  try {
    msg = JSON.parse(data);
  } catch {
    return false;
  }
  if (msg.kind !== "capture") return false;
  const pending = pendingCaptures.get(paneId);
  if (!pending) return true;
  pendingCaptures.delete(paneId);
  clearTimeout(pending.timer);
  if (msg.error) pending.reject(new Error(msg.error));
  else pending.resolve({ title: msg.title ?? "", url: msg.url ?? "", text: msg.text ?? "", selection: msg.selection ?? "" });
  return true;
}

/** Reads the active Web pane's page text and selection through the injected script. */
export async function capturePageText(): Promise<CapturedPage | null> {
  const active = commandPane();
  return capturePaneText(active.kind === "web" ? active : null);
}

/** Reads the first Web pane for Chat's send context, including one beside the active Chat pane. */
export async function captureChatPageText(): Promise<CapturedPage | null> {
  return capturePaneText(space().split.panes.find((candidate) => candidate.kind === "web") ?? null);
}

async function capturePaneText(p: Pane | null): Promise<CapturedPage | null> {
  captureError.set("");
  if (!p) return null;
  const web = webRefs.get(p.id);
  if (!web) return null;
  const page = await new Promise<CapturedPage>((resolve, reject) => {
    const timer = setTimeout(() => {
      pendingCaptures.delete(p.id);
      reject(new Error("The page did not answer the capture script"));
    }, 6000) as unknown as number;
    pendingCaptures.set(p.id, { resolve, reject, timer });
    try {
      web.injectJavaScript(EXTRACT);
    } catch (e) {
      pendingCaptures.delete(p.id);
      clearTimeout(timer);
      reject(new Error(String(e)));
    }
  }).catch((e) => {
    captureError.set(String(e).replace(/^Error:\s*/, ""));
    return null;
  });
  if (!page) return null;
  return { ...page, url: page.url || p.target, title: page.title || page.url };
}

export function pageMarkdown(page: CapturedPage): string {
  return `# ${page.title}\n\nSource: ${page.url}\n\n${page.text.trim()}\n`;
}

export async function capturePage(): Promise<string | null> {
  captureError.set("");
  const p = commandPane();
  const web = webRefs.get(p.id);
  if (!web) {
    captureError.set("No page is open to capture");
    return null;
  }
  const page = await capturePageText();
  if (!page) return null;
  const body = pageMarkdown(page);
  try {
    const path = await Capture.write(page.url, page.title, new Date().toISOString(), body);
    lastCapture.set({ path, title: page.title });
    return path;
  } catch (e) {
    captureError.set(String(e));
    return null;
  }
}
