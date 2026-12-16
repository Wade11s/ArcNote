// Page capture without an LLM: read the page through an injected script (CSP-safe) and write
// Markdown with frontmatter to vault/raw/ through the Rust core.
import { Capture } from "arcnote-native";

import { lastCapture, pane, captureError } from "../app/store";
import { pendingCaptures, webRefs } from "./refs";

const EXTRACT = `(() => {
  try {
    const root = document.querySelector("article, main, [role=main]") || document.body;
    const text = root ? (root.innerText || "") : "";
    window.nsh.postMessage(JSON.stringify({
      kind: "capture",
      title: document.title || "",
      url: location.href,
      text,
    }));
  } catch (e) {
    window.nsh.postMessage(JSON.stringify({ kind: "capture", error: String(e) }));
  }
})()`;

export function handleCaptureMessage(paneId: string, data: string): boolean {
  let msg: { kind?: string; title?: string; url?: string; text?: string; error?: string };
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
  else pending.resolve({ title: msg.title ?? "", url: msg.url ?? "", text: msg.text ?? "" });
  return true;
}

export async function capturePage(): Promise<string | null> {
  captureError.set("");
  const p = pane();
  const web = webRefs.get(p.id);
  if (!web) {
    captureError.set("No page is open to capture");
    return null;
  }
  const page = await new Promise<{ title: string; url: string; text: string }>((resolve, reject) => {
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
  const url = page.url || p.target;
  const title = page.title || url;
  const body = `# ${title}\n\nSource: ${url}\n\n${page.text.trim()}\n`;
  try {
    const path = await Capture.write(url, title, new Date().toISOString(), body);
    lastCapture.set({ path, title });
    return path;
  } catch (e) {
    captureError.set(String(e));
    return null;
  }
}
