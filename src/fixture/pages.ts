// Offline fixture pages for WebViews: `https://fixture.local/<slug>` renders local HTML through
// WebView `html` with the URL as baseUrl, so navigation, Capture, and page extraction work
// without the network. `https://offline.fixture.local/...` asks for the error view.
import { fixtureOn } from "./config";

export type FixturePage = { kind: "html"; html: string; title: string } | { kind: "error"; message: string };

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function titleOf(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function longParagraphs(topic: string, count: number): string {
  const out: string[] = [];
  for (let i = 1; i <= count; i++) {
    out.push(
      `<p>Section ${i} of the ${escapeHtml(topic)} reference explains how the render pipeline moves from parsing to layout and paint, why each stage owns its own data, and which measurements tell a regression from noise. Paragraph ${i} keeps the fixture deterministic.</p>`,
    );
  }
  return out.join("\n");
}

/** The fixture page for a URL, or null when the URL is a real network address. */
export function fixturePage(url: string): FixturePage | null {
  if (!fixtureOn()) return null;
  if (url.startsWith("https://offline.fixture.local") || url.startsWith("https://nonexistent.invalid")) {
    return { kind: "error", message: "The fixture host is offline." };
  }
  if (url.startsWith("https://duckduckgo.com/?q=")) {
    let q = url.split("?q=")[1] || "search";
    try {
      q = decodeURIComponent(q);
    } catch {
      // Keep a malformed query as literal text for the offline result page.
    }
    return {
      kind: "html",
      title: `Search: ${q}`,
      html: `<!doctype html><html><head><meta charset="utf-8"><title>Search: ${escapeHtml(q)}</title><style>:root{color-scheme:light dark}body{margin:0;padding:32px 40px;font:16px/1.6 -apple-system,sans-serif;background:Canvas;color:CanvasText}</style></head><body><h1>Search results for ${escapeHtml(q)}</h1><p>Deterministic fixture search page.</p></body></html>`,
    };
  }
  if (url.startsWith("https://example.com") || url.startsWith("https://example.org")) {
    const host = url.includes("example.org") ? "example.org" : "example.com";
    return {
      kind: "html",
      title: "Example Domain",
      html: `<!doctype html><html><head><meta charset="utf-8"><title>Example Domain</title><style>:root{color-scheme:light dark}body{margin:0;padding:32px 40px;font:16px/1.6 -apple-system,sans-serif;background:Canvas;color:CanvasText}h1{font-size:32px;margin:0 0 16px}</style></head><body><article><h1>Example Domain</h1><p>This domain is for use in documentation examples without needing permission. This is not a service; avoid relying on it for testing and monitoring purposes.</p><p>Call init() before reading. Source host: ${host}.</p></article></body></html>`,
    };
  }
  if (!url.startsWith("https://fixture.local/")) return null;
  const slug = url.slice("https://fixture.local/".length).split(/[/?#]/)[0] || "page";
  const title = slug === "example" ? "Example Domain" : titleOf(slug);
  const extra = slug === "long-article" ? longParagraphs(title, 24) : longParagraphs(title, 3);
  const body = `<article>
<h1>${escapeHtml(title)}</h1>
<p>Call init() before reading. This deterministic fixture page stands in for a captured web article.</p>
${extra}
<h2>Key points</h2>
<ul><li>Capture reads the page through the injected script.</li><li>Ingest cites the Source id in the Wiki page.</li><li>Ask answers with citations back to the Wiki.</li></ul>
</article>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>:root{color-scheme:light dark}body{margin:0;padding:32px 40px;font:16px/1.6 -apple-system,BlinkMacSystemFont,sans-serif;background:Canvas;color:CanvasText}h1{font-size:32px;line-height:1.2;margin:0 0 16px}h2{font-size:20px;margin:24px 0 8px}p{margin:0 0 12px;max-width:70ch}</style></head><body>${body}</body></html>`;
  return { kind: "html", html, title };
}
