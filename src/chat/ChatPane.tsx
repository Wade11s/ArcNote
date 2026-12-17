// The Chat pane: context chips, messages with readable citations, fixed answer actions, and a
// single-field composer. The user's message appears before capture and model work begins.
import { Clipboard, computed, createMotion, reduceMotion, Scroll, signal, Text, View } from "nsh";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Icon,
  Input,
  Pressable,
  TextView,
} from "shadcn-nsh";

import { addChatTab, clearChat, openSourcesTab, openWikiPageTab, removeContextChip, space, startNewChat } from "../app/store";
import { domainOf, type ChatCitation, type ChatMessage } from "../app/model";
import { tokens } from "../ui/tokens";
import { X } from "../ui/icons";
import { PaneShell, TextButton } from "../ui/PaneShell";
import { activeNotePage, activeNotePath, activeWikiPage, loadWikiPage, sources } from "../wiki/vaultStore";
import {
  addChip,
  addUserChatMessage,
  askWiki,
  fileAnswer,
  filedAnswer,
  insertIntoNote,
  operationBusy,
  operationError,
  pendingNoteEdit,
  proposeNoteEdit,
} from "../wiki/operations";
import { sourceFileLabel } from "../wiki/pane-format";
import { captureChatPageText } from "../browser/capture";
import { citationLabel, latestAssistantIndex, questionBefore, threadCountLabel, withoutCitationMarkers } from "./chat-pane-utils";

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
  const assistantIndex = computed(() => latestAssistantIndex(messages()));
  const latestAnswer = computed(() => assistantIndex() >= 0 ? messages()[assistantIndex()] : null);
  const latestQuestion = computed(() => questionBefore(messages(), assistantIndex()));
  const waiting = computed(() => busy() && messages()[messages().length - 1]?.role === "user");
  const filing = signal(false);
  const copied = signal(false);

  async function fileLatest() {
    const answer = latestAnswer();
    if (!answer) return;
    filing.set(true);
    try {
      await fileAnswer(latestQuestion(), answer.content);
    } finally {
      filing.set(false);
    }
  }

  return (
    <PaneShell
      paneId={props.paneId}
      title={`Chat · ${thread()?.title ?? threadCountLabel(sp().chatThreads.length)}`}
      canClose={props.canClose}
      actions={() => (
        <>
          <TextButton label="Start new chat" text="New chat" onPress={() => { const id = startNewChat("New chat"); addChatTab(id, "New chat"); }} />
          <AlertDialog onAction={({ action }) => { if (action === "clear") clearChat(); }}>
            <AlertDialogTrigger variant="destructive" accessibilityLabel="Clear chat" disabled={messages().length === 0 || busy()}>
              Clear
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogTitle>Clear this chat?</AlertDialogTitle>
              <AlertDialogDescription>All messages in this thread will be removed. This cannot be undone.</AlertDialogDescription>
              <AlertDialogCancel>Keep chat</AlertDialogCancel>
              <AlertDialogAction id="clear" role="destructive">Clear chat</AlertDialogAction>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    >
      <View class="flex-1 flex-col" style={{ minWidth: 0, minHeight: 0 }}>
        <Scroll horizontal scrollbar={false} contentClass="flex-row items-center gap-1 px-3" style={{ height: 44, flexGrow: 0, flexShrink: 0, borderBottomWidth: 1, borderBottomColor: tokens().border }}>
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 12, fontWeight: 600 }}>Context</Text>
          <If when={sp().contextChips.length === 0}>
            <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>No pages added</Text>
          </If>
          <Each of={sp().contextChips}>
            {(chip) => (
              <Pressable
                accessibilityLabel={`Remove context ${chip().label}`}
                onPress={() => removeContextChip(chip())}
                class="flex-row items-center gap-1 rounded-full px-2"
                style={{ minHeight: 28, flexShrink: 0, backgroundColor: tokens()["wiki-tag"] }}
                hoverStyle={{ backgroundColor: tokens().accent }}
                activeStyle={{ backgroundColor: tokens().accent, opacity: 0.8 }}
                focusVisibleStyle={{ outlineWidth: 3, outlineColor: tokens().ring, outlineStyle: "solid", outlineOffset: 1 }}
              >
                <Text style={{ color: tokens().foreground, fontSize: 12 }}>{`${chip().kind}: ${chip().label}`}</Text>
                <Icon icon={X} size={12} tint={tokens()["muted-foreground"]} />
              </Pressable>
            )}
          </Each>
          <TextButton label="Add current Wiki page to context" text="Add Wiki" onPress={() => {
            const p = activeWikiPage();
            if (p && p.path.startsWith("wiki/")) addChip({ kind: "wiki", target: p.path, label: p.title });
          }} />
          <TextButton label="Add current page to context" text="Add page" onPress={() => {
            const current = sp();
            const tab = current.tabs.find((t) => t.id === current.activeTabId);
            const target = tab?.content.kind === "web" ? tab.content.url : "";
            if (target) addChip({ kind: "page", target, label: domainOf(target) });
          }} />
          <TextButton label="Add inbox source to context" text="Add Source" onPress={() => {
            const source = sources().find((item) => item.status === "inbox");
            if (source) addChip({ kind: "source", target: source.id, label: source.title });
          }} />
          <TextButton label="Add current Note to context" text="Add Note" disabled={!notePath()} onPress={() => {
            const p = activeNotePage();
            if (p) addChip({ kind: "note", target: p.path, label: p.title });
          }} />
        </Scroll>
        <Scroll class="flex-1" contentClass="p-3 gap-2">
          <If when={messages().length === 0}>
            <View class="items-center justify-center gap-1 p-6">
              <Text style={{ color: tokens().foreground, fontSize: 15, fontWeight: 600 }}>Ask the Wiki</Text>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Answers cite existing Wiki pages and Sources.</Text>
            </View>
          </If>
          <Each of={messages()}>
            {(message) => <MessageBubble message={message()} latest={message().id === latestAnswer()?.id} />}
          </Each>
          <If when={waiting()}>
            <View accessibilityLabel="Waiting for answer" class="rounded-lg border border-border bg-card p-3">
              <Text style={{ color: tokens().foreground, fontSize: 12 }}>Waiting for the Wiki answer…</Text>
            </View>
          </If>
          <If when={operationError() !== ""}>
            <Text style={{ color: tokens().destructive, fontSize: 12 }}>{operationError()}</Text>
          </If>
        </Scroll>
        <If when={latestAnswer() != null}>
          <View class="gap-2 border-t border-border bg-card px-3 py-2" style={{ flexShrink: 0 }}>
            <Scroll horizontal scrollbar={false} contentClass="flex-row gap-1" style={{ height: 36, flexGrow: 0, flexShrink: 0 }}>
              <TextButton label="File answer to Wiki" text={filing() ? "Filing…" : "File to Wiki"} loading={filing()} disabled={busy()} onPress={() => void fileLatest()} />
              <TextButton label="Insert answer into Note" text="Insert into Note" disabled={busy() || !notePath()} onPress={() => { if (latestAnswer()) insertIntoNote(latestAnswer()!.content); }} />
              <TextButton label="Copy answer" text={copied() ? "Copied" : "Copy"} onPress={() => {
                const answer = latestAnswer();
                if (answer) void Clipboard.writeText(answer.content).then(() => copied.set(true));
              }} />
            </Scroll>
            <If when={filedAnswer() !== ""}>
              <View class="flex-row flex-wrap items-center gap-2">
                <Text class="flex-1" style={{ color: tokens().success, fontSize: 12, minWidth: 0, numberOfLines: 1, textOverflow: "ellipsis" }}>{`Filed ${sourceFileLabel(filedAnswer())}`}</Text>
                <TextButton label="Open filed page" text="Open page" onPress={() => {
                  const path = filedAnswer();
                  if (path) {
                    loadWikiPage(path);
                    openWikiPageTab(path, activeWikiPage()?.title ?? "Wiki page");
                  }
                }} />
              </View>
            </If>
            <If when={pendingNoteEdit() != null}>
              <Text style={{ color: tokens().success, fontSize: 12 }}>Patch ready in the Note pane.</Text>
            </If>
          </View>
        </If>
        <View class="flex-col gap-2 border-t border-border p-3" style={{ flexShrink: 0 }}>
          <View class="rounded-xl border border-border px-3" style={{ minHeight: 40, backgroundColor: tokens()["chat-user"] }}>
            <ChatInput />
          </View>
          <View class="flex-row flex-wrap justify-end gap-2">
            <TextButton
              label="Edit Note"
              text="Edit Note"
              disabled={busy() || !notePath()}
              onPress={() => void proposeNoteEdit(chatInput() || "Improve this note")}
            />
            <TextButton
              label="Send chat message"
              text={waiting() ? "Sending…" : "Send"}
              primary
              loading={waiting()}
              disabled={busy() || !chatInput().trim()}
              onPress={() => void sendChat()}
            />
          </View>
        </View>
      </View>
    </PaneShell>
  );
}

function ChatInput() {
  return (
    <Input
      value={chatInput()}
      onValueChange={(value: string) => chatInput.set(value)}
      placeholder="Ask the Wiki…"
      accessibilityLabel="Chat message"
      role="textbox"
      variant="ghost"
      class="flex-1"
      style={{ minWidth: 0 }}
      onSubmit={() => void sendChat()}
    />
  );
}

function MessageBubble(props: { message: ChatMessage; latest: boolean }) {
  const message = props.message;
  const isUser = message.role === "user";
  const motion = createMotion({ enter: "fadeInUp", duration: 160 });
  return (
    <View class="flex-col gap-1" style={[{ alignItems: isUser ? "flex-end" : "flex-start" }, reduceMotion() ? null : motion.style]}>
      <View
        testID={!isUser && props.latest ? "chat-assistant-answer" : `chat-${message.role}-${message.id}`}
        class="rounded-xl border border-border p-3"
        style={{
          maxWidth: "100%",
          backgroundColor: isUser ? tokens()["chat-user"] : tokens()["chat-assistant"],
          borderColor: isUser ? tokens().border : tokens()["chat-assistant-border"],
        }}
      >
        <If when={isUser} else={<TextView markdown={withoutCitationMarkers(message.content)} selectable links="report" />}>
          <Text style={{ color: tokens().foreground, fontSize: 13 }}>{message.content}</Text>
        </If>
      </View>
      <If when={!isUser && message.citations.length > 0}>
        <View class="flex-row flex-wrap items-center gap-1">
          <Each of={message.citations}>
            {(citation) => <CitationChip citation={citation()} />}
          </Each>
        </View>
      </If>
    </View>
  );
}

function CitationChip(props: { citation: ChatCitation }) {
  const citation = props.citation;
  const label = () => citationLabel(citation, sources());
  return (
    <HoverCard openDelay={120} closeDelay={60}>
      <HoverCardTrigger>
        <Pressable
          accessibilityLabel={`${citation.verified === false ? "Unverified " : "Open "}citation ${label()}`}
          onPress={() => {
            if (citation.kind === "wiki") {
              loadWikiPage(citation.target);
              openWikiPageTab(citation.target, activeWikiPage()?.title ?? "Wiki page");
            } else if (citation.kind === "source") {
              openSourcesTab(citation.target);
            } else {
              addChip({ kind: "page", target: citation.target, label: label() });
            }
          }}
          class="rounded-full px-2"
          style={{ minHeight: 28, justifyContent: "center", flexShrink: 0, backgroundColor: tokens()["wiki-tag"] }}
          hoverStyle={{ backgroundColor: tokens().accent }}
          activeStyle={{ backgroundColor: tokens().accent, opacity: 0.8 }}
          focusVisibleStyle={{ outlineWidth: 3, outlineColor: tokens().ring, outlineStyle: "solid", outlineOffset: 1 }}
        >
          <Text style={{ color: citation.verified === false ? tokens().destructive : tokens()["wiki-link"], fontSize: 12 }}>
            {`${citation.verified === false ? "Unverified: " : ""}${label()}`}
          </Text>
        </Pressable>
      </HoverCardTrigger>
      <HoverCardContent>
        <View class="max-w-72 gap-1 p-2">
          <Text style={{ color: tokens().foreground, fontSize: 12, fontWeight: 600 }}>{label()}</Text>
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{citation.kind === "web" ? "Web citation" : citation.verified === false ? "Target not found in the Vault" : "Verified in the Vault"}</Text>
        </View>
      </HoverCardContent>
    </HoverCard>
  );
}

export async function sendChat() {
  const question = chatInput().trim();
  if (!question || operationBusy()) return;
  chatInput.set("");
  addUserChatMessage(question);
  operationBusy.set(true);
  let web = "";
  try {
    const page = await captureChatPageText();
    if (page) web = page.text;
  } catch {
    // A chat can use Vault context without a Web page.
  }
  await askWiki(question, web, true);
}
