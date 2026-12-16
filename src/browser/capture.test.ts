import type { WebViewRef } from "nsh";
import { expect, test } from "nsh/test";

import { addChatTab, addKindPane, browserState, captureError, space } from "../app/store";
import { initialState } from "../app/model";
import { capturePageText, handleCaptureMessage } from "./capture";
import { pendingCaptures, webRefs } from "./refs";

function reset() {
  browserState.set(initialState());
  captureError.set("");
  webRefs.clear();
  pendingCaptures.clear();
}

test("chat capture reads the Web pane beside pane 0", async () => {
  reset();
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

  const page = await capturePageText();

  expect(page?.text).toBe("Web pane text for askWiki");
  expect(page?.url).toBe("https://example.com/");
  expect(captureError()).toBe("");
  webRefs.clear();
});

test("page capture refuses a Web pane beside the active non-Web pane", async () => {
  reset();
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
  expect(addKindPane("chat", "chat-1")).toBe(true);
  addChatTab("chat-1", "Research");

  const page = await capturePageText();

  expect(page).toBe(null);
  expect(captureError()).toBe("");
});
