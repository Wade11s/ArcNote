import type { WebViewRef } from "nsh";
import { expect, test } from "nsh/test";
import { Vault } from "arcnote-core";
import { Llm, type LlmRequest } from "arcnote-llm";

import { addChatTab, addKindPane, addTab, browserState, captureError, space } from "../app/store";
import { initialState } from "../app/model";
import { handleCaptureMessage } from "../browser/capture";
import { pendingCaptures, webRefs } from "../browser/refs";
import { operationError } from "../wiki/operations";
import { vaultRoot } from "../wiki/vaultStore";
import { chatInput, sendChat } from "./ChatPane";

test("Chat send includes text from the Web pane beside the active Chat tab", async () => {
  const previousState = browserState();
  const previousRoot = vaultRoot();
  const previousInput = chatInput();
  const originalCompleteJson = Llm.completeJson;
  const originalReadIndex = Vault.readIndex;
  const mockedLlm = Llm as unknown as { completeJson: (request: LlmRequest) => Promise<string> };
  const mockedVault = Vault as unknown as { readIndex: (root: string) => string };
  const webText = "UNIQUE_NEIGHBORING_WEB_PANE_TEXT";
  let sentPrompt = "";

  browserState.set(initialState());
  captureError.set("");
  operationError.set("");
  webRefs.clear();
  pendingCaptures.clear();
  vaultRoot.set("test-vault");
  mockedVault.readIndex = () => "# Index";
  addTab("https://example.com");
  expect(addKindPane("chat", "chat-1")).toBe(true);
  addChatTab("chat-1", "Research");
  const webPane = space().split.panes[1];
  expect(webPane.kind).toBe("web");
  webRefs.set(webPane.id, {
    injectJavaScript: () => {
      handleCaptureMessage(webPane.id, JSON.stringify({
        kind: "capture",
        title: "Example Domain",
        url: "https://example.com/",
        text: webText,
        selection: "",
      }));
    },
  } as unknown as WebViewRef);
  mockedLlm.completeJson = async (request) => {
    sentPrompt = request.prompt;
    return JSON.stringify({ answer: "Done", citations: [] });
  };

  try {
    chatInput.set("Summarize this page");
    await sendChat();

    expect(sentPrompt).toContain(webText);
    expect(captureError()).toBe("");
    expect(operationError()).toBe("");
  } finally {
    mockedLlm.completeJson = originalCompleteJson;
    mockedVault.readIndex = originalReadIndex;
    browserState.set(previousState);
    vaultRoot.set(previousRoot);
    chatInput.set(previousInput);
    captureError.set("");
    operationError.set("");
    webRefs.clear();
    pendingCaptures.clear();
  }
});
