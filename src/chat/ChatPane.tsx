// The Chat pane: context chips for the current Split, message list with chat-user / chat-assistant
// surfaces, answers with citation chips (unverified ones marked), citation preview and actions:
// File to Wiki, Insert into Note, Copy. Input pill with Cmd+Enter send.
import { computed, Scroll, signal, Text, View } from "nsh";
import { Badge, HoverCard, HoverCardContent, HoverCardTrigger, Pressable, TextView } from "shadcn-nsh";

import { addChatTab, removeContextChip, space, startNewChat, clearChat, addKindPane } from "../app/store";
import { domainOf, type ChatCitation } from "../app/model";
import { tokens } from "../ui/tokens";
import { PaneShell, TextButton } from "../ui/PaneShell";
import { Clipboard } from "nsh";
import { activeNotePath, activeWikiPage, sources, vaultTree } from "../wiki/vaultStore";
import { askWiki, fileAnswer, operationBusy, operationError, pendingNoteEdit, proposeNoteEdit, llmCitations, addChip, insertIntoNote, filedAnswer } from "../wiki/operations";
import { readSourceBody } from "../wiki/operations";
import { capturePageText } from "../browser/capture";

export const chatInput = signal("");

export function ChatPane(props: { paneId: string; canClose: boolean }) {
  const sp = computed(() => space());
  const thread = computed(() => {
    const current = sp();
    const target = current.split.panes.find((p) => p.id === props.paneId)?.target;
    const id = target || current.activeChatId;
    return current.chatThreads.find((t) => t.id === id) ?? null;
  });
  const messages = computed(() => thread()?.messages ?? sp().chat);
  const busy = computed(() => operationBusy());
  const notePath = computed<string>(() => activeNotePath() ?? "");
  return (
    <PaneShell
      paneId={props.paneId}
      title={`Chat · ${thread()?.title ?? "New chat"}`}
      canClose={props.canClose}
      actions={() => (
        <View class="flex-row gap-1">
          <TextButton label="New chat" text="New chat" onPress={() => { const id = startNewChat("New chat"); addChatTab(id, "New chat"); }} />
          <TextButton label="Clear chat" text="Clear" onPress={() => clearChat()} />
        </View>
      )}
    >
      <View class="flex-1 flex-col" style={{ minHeight: 0 }}>
        <View class="flex-row flex-wrap items-center gap-1 px-3 py-2" style={{ borderBottomWidth: 1, borderBottomColor: tokens().border, flexShrink: 0 }}>
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 10, fontWeight: 600 }}>CONTEXT</Text>
          <If when={sp().contextChips.length === 0}>
            <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>No context chips. Add a Wiki page, Note or Source.</Text>
          </If>
          <Each of={sp().contextChips}>
            {(chip) => (
              <Pressable
                accessibilityLabel={`Remove context ${chip().label}`}
                onPress={() => removeContextChip(chip())}
                class="flex-row items-center gap-1 px-2"
                style={{ height: 22, borderRadius: 999, backgroundColor: tokens()["wiki-tag"] }}
              >
                <Text style={{ color: tokens().foreground, fontSize: 11 }}>{`${chip().kind}: ${chip().label}`}</Text>
                <Text style={{ color: tokens()["muted-foreground"], fontSize: 10 }}>×</Text>
              </Pressable>
            )}
          </Each>
          <View class="flex-1" />
          <TextButton label="Add current Wiki page to context" text="+ Wiki page" onPress={() => {
            const p = activeWikiPage();
            if (p && p.path.startsWith("wiki/")) addChip({ kind: "wiki", target: p.path, label: p.title });
          }} />
          <TextButton label="Add current page to context" text="+ Page" onPress={() => {
            const spc = sp();
            const tab = spc.tabs.find((t) => t.id === spc.activeTabId);
            const target = tab?.content.kind === "web" ? tab.content.url : "";
            if (target) addChip({ kind: "page", target, label: domainOf(target) });
          }} />
          <TextButton label="Add inbox source to context" text="+ Source" onPress={() => {
            const s = sources().find((x) => x.status === "inbox");
            if (s) addChip({ kind: "source", target: s.id, label: s.title });
          }} />
          <TextButton label="Add current Note to context" text="+ Note" onPress={() => {
            const p = activeWikiPage();
            if (p && p.path.startsWith("notes/")) addChip({ kind: "note", target: p.path, label: p.title });
          }} />
        </View>
        <Scroll class="flex-1" contentClass="p-3 gap-2">
          <If when={messages().length === 0}>
            <View class="items-center justify-center gap-1 p-6">
              <Text style={{ color: tokens().foreground, fontSize: 15, fontWeight: 600 }}>Ask the Wiki</Text>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Answers cite existing Wiki pages and Sources.</Text>
            </View>
          </If>
          <Each of={messages()}>
            {(m, index) => <MessageBubble message={m()} notePath={notePath()} question={previousQuestion(index())} />}
          </Each>
          <If when={filedAnswer() !== ""}>
            <Text style={{ color: tokens().success, fontSize: 11 }}>{"Filed " + filedAnswer()}</Text>
          </If>
          <If when={operationError() !== ""}>
            <Text style={{ color: tokens().destructive, fontSize: 11 }}>{operationError()}</Text>
          </If>
        </Scroll>
        <View class="flex-row items-center gap-2 p-3" style={{ flexShrink: 0 }}>
          <Pressable
            accessibilityLabel="Chat input"
            onPress={() => {}}
            class="flex-1 flex-row items-center px-3"
            style={{ height: 36, borderRadius: 999, backgroundColor: tokens()["chat-user"], borderWidth: 1, borderColor: tokens().border }}
          >
            <ChatInput />
          </Pressable>
          <TextButton
            label="Send chat message"
            text={busy() ? "…" : "Send"}
            primary
            disabled={busy()}
            onPress={() => void sendChat()}
          />
          <TextButton
            label="Ask about Note"
            text="Edit Note"
            disabled={busy() || !notePath()}
            onPress={() => void proposeNoteEdit(chatInput() || "Improve this note")}
          />
        </View>
      </View>
    </PaneShell>
  );
}

function ChatInput() {
  return (
    <Input
      value={chatInput()}
      onValueChange={(v: string) => chatInput.set(v)}
      placeholder="Ask the Wiki…"
      accessibilityLabel="Chat message"
      class="flex-1"
      style={{ backgroundColor: "transparent", borderWidth: 0 }}
      onSubmit={() => void sendChat()}
    />
  );
}

import { Input } from "shadcn-nsh";

function MessageBubble(props: { message: { role: string; content: string; citations: ChatCitation[] }; notePath: string; question?: string }) {
  const m = props.message;
  const isUser = m.role === "user";
  return (
    <View class="flex-col gap-1" style={{ alignItems: isUser ? "flex-end" : "flex-start" }}>
      <View style={{ maxWidth: "86%", padding: 10, borderRadius: 12, backgroundColor: isUser ? tokens()["chat-user"] : tokens()["chat-assistant"], borderWidth: 1, borderColor: tokens().border }}>
        <If when={isUser} else={<TextView markdown={m.content} selectable links="report" />}>
          <Text style={{ color: tokens().foreground, fontSize: 13 }}>{m.content}</Text>
        </If>
      </View>
      <If when={!isUser}>
        <View class="flex-row flex-wrap items-center gap-1">
          <Each of={m.citations}>
            {(c) => <CitationChip citation={c()} />}
          </Each>
        </View>
        <View class="flex-row gap-1">
          <TextButton label="File answer to Wiki" text="File to Wiki" onPress={() => void fileAnswer(props.question || "Question", m.content)} />
          <TextButton label="Insert answer into Note" text="Insert into Note" disabled={!props.notePath} onPress={() => insertIntoNote(m.content)} />
          <TextButton label="Copy answer" text="Copy" onPress={() => void Clipboard.writeText(m.content)} />
        </View>
      </If>
    </View>
  );
}

function CitationChip(props: { citation: ChatCitation }) {
  const c = props.citation;
  const label = c.kind === "wiki" ? c.target.split("/").pop()?.replace(".md", "") ?? c.target : c.kind === "source" ? `src:${c.target.slice(0, 6)}` : domainOf(c.target);
  return (
    <HoverCard openDelay={120} closeDelay={60}>
      <HoverCardTrigger>
        <Pressable
          accessibilityLabel={`Citation ${c.target}`}
          onPress={() => {
            if (c.kind === "wiki") addChip({ kind: "wiki", target: c.target, label });
          }}
          class="px-2"
          style={{ height: 22, borderRadius: 999, backgroundColor: tokens()["wiki-tag"], justifyContent: "center" }}
        >
          <Text style={{ color: c.verified === false ? tokens().destructive : tokens()["wiki-link"], fontSize: 10 }}>
            {`${c.verified === false ? "unverified " : ""}[${c.kind}:${label}]`}
          </Text>
        </Pressable>
      </HoverCardTrigger>
      <HoverCardContent>
        <View style={{ padding: 8, maxWidth: 280 }}>
          <Text style={{ color: tokens().foreground, fontSize: 12, fontWeight: 600 }}>{`${c.kind}: ${c.target}`}</Text>
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>{c.kind === "web" ? "Web link, not checked against the Vault" : c.verified === false ? "Target not found in the Vault" : "Verified in the Vault"}</Text>
        </View>
      </HoverCardContent>
    </HoverCard>
  );
}

function previousQuestion(index: number): string {
  const list = space().chat;
  for (let i = index - 1; i >= 0; i--) {
    if (list[i].role === "user") return list[i].content;
  }
  return "Question";
}

export async function sendChat() {
  const question = chatInput().trim();
  if (!question) return;
  chatInput.set("");
  let web = "";
  try {
    const page = await capturePageText();
    if (page) web = page.text;
  } catch {
    // no web context
  }
  await askWiki(question, web);
}
