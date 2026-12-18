import type { WebViewRef } from "nsh";
import { expect, test } from "nsh/test";

import { addChatTab, addKindPane, addTab, browserState, captureError, pane, setActivePane, space } from "../app/store";
import { initialState } from "../app/model";
import { captureChatPageText, capturePageText, handleCaptureMessage } from "./capture";
import { pendingCaptures, webRefs } from "./refs";

function reset() {
  browserState.set(initialState());
  captureError.set("");
  webRefs.clear();
  pendingCaptures.clear();
}

test("chat capture reads the Web pane beside pane 0", async () => {
  reset();
  addTab("https://example.com");
  expect(addKindPane("chat", "chat-1")).toBe(true);
  addChatTab("chat-1", "Research");
  expect(space().split.panes.map((p) => p.kind)).toEqual(["chat", "web"]);
  const webPane = space().split.panes[1];
  webRefs.set(webPane.id, {
    injectJavaScript: () => {
      handleCaptureMessage(webPane.id, JSON.stringify({
        kind: "capture",
        title: "Example Domain",
        url: "https://example.com/",
        text: "Web pane text for askWiki",
        selection: "",
      }));
    },
  } as unknown as WebViewRef);

  const page = await captureChatPageText();

  expect(page?.text).toBe("Web pane text for askWiki");
  expect(page?.url).toBe("https://example.com/");
  expect(captureError()).toBe("");
  webRefs.clear();
});

test("page capture reads pane 0 when another Web pane is beside it", async () => {
  reset();
  addTab("https://example.com");
  const active = pane();
  expect(addKindPane("web", "https://other.example/")).toBe(true);
  const other = space().split.panes[1];
  const mockPage = (p: typeof active, text: string) => webRefs.set(p.id, {
    injectJavaScript: () => handleCaptureMessage(p.id, JSON.stringify({
      kind: "capture",
      title: text,
      url: p.target,
      text,
      selection: "",
    })),
  } as unknown as WebViewRef);
  mockPage(active, "Active page");
  mockPage(other, "Other page");

  const page = await capturePageText();

  expect(page?.text).toBe("Active page");
  expect(page?.url).toBe(active.target);
});

test("page capture reads the selected Web pane", async () => {
  reset();
  addTab("https://example.com");
  const first = pane();
  expect(addKindPane("web", "https://other.example/")).toBe(true);
  const other = space().split.panes[1];
  const mockPage = (p: typeof first, text: string) => webRefs.set(p.id, {
    injectJavaScript: () => handleCaptureMessage(p.id, JSON.stringify({
      kind: "capture",
      title: text,
      url: p.target,
      text,
      selection: "",
    })),
  } as unknown as WebViewRef);
  mockPage(first, "First page");
  mockPage(other, "Selected page");
  setActivePane(other.id);

  const page = await capturePageText();

  expect(page?.text).toBe("Selected page");
  expect(page?.url).toBe(other.target);
});

test("page capture refuses a Web pane beside the active non-Web pane", async () => {
  reset();
  addTab("https://example.com");
  expect(addKindPane("chat", "chat-1")).toBe(true);
  addChatTab("chat-1", "Research");
  const webPane = space().split.panes[1];
  let injected = false;
  webRefs.set(webPane.id, {
    injectJavaScript: () => {
      injected = true;
      handleCaptureMessage(webPane.id, JSON.stringify({
        kind: "capture",
        title: "Example Domain",
        url: "https://example.com/",
        text: "The wrong pane",
        selection: "",
      }));
    },
  } as unknown as WebViewRef);

  const page = await capturePageText();

  expect(page).toBe(null);
  expect(injected).toBe(false);
  expect(captureError()).toBe("");
});

test("chat capture without a WebView returns null without a visible error", async () => {
  reset();
  addTab("https://example.com");
  expect(addKindPane("chat", "chat-1")).toBe(true);
  addChatTab("chat-1", "Research");

  const page = await captureChatPageText();

  expect(page).toBe(null);
  expect(captureError()).toBe("");
});
