// The Note pane: Write mode with the shadcn Editor (Markdown, wikilink completion) and Read mode
// with TextView. Frontmatter properties (title, tags) are edited above the body. Chat can propose a
// patch against the note; the patch is previewed and applied or undone from here.
import { computed, effect, Scroll, signal, Text, View } from "nsh";
import { Badge, Editor, Input, Pressable, TextView, type EditorRef } from "shadcn-nsh";

import { tokens } from "../ui/tokens";
import { PaneShell, TextButton } from "../ui/PaneShell";
import { activeNotePath, activeWikiPage, loadNote, savePage, vaultError, wikiPages, lastOperation } from "../wiki/vaultStore";
import { space } from "../app/store";
import { activePane } from "../app/model";
import { applyNoteEdit, cancelNoteEdit, pendingNoteEdit, undoLastOperation } from "../wiki/operations";

export const noteMode = signal<"write" | "read">("write");
export const noteDraftTitle = signal("");
export const noteDraftBody = signal("");
export const noteDraftTags = signal("");
export const noteLoadedPath = signal("");

function loadDraft(path: string) {
  const page = activeWikiPage();
  if (!page || page.path !== path) return;
  noteDraftTitle.set(page.title);
  noteDraftBody.set(page.body);
  noteDraftTags.set(page.tags.join(", "));
  noteLoadedPath.set(path);
}

export function NotePane(props: { paneId: string; canClose: boolean }) {
  const path = computed(() => {
    const current = space().split.panes.find((p) => p.id === props.paneId);
    return current?.kind === "note" && current.target ? current.target : activeNotePath() ?? "";
  });
  const primary = computed(() => activePane(space()).id === props.paneId);
  effect(() => {
    const target = path();
    if (primary() && target && activeWikiPage()?.path !== target) loadNote(target);
  });
  const page = computed(() => activeWikiPage());
  const proposal = computed(() => pendingNoteEdit());
  const last = computed(() => lastOperation());
  return (
    <PaneShell
      paneId={props.paneId}
      title={`Note · ${page()?.title ?? "none"}`}
      canClose={props.canClose}
      actions={() => (
        <View class="flex-row gap-1">
          <TextButton label="Write mode" text="Write" onPress={() => noteMode.set("write")} />
          <TextButton label="Read mode" text="Read" onPress={() => noteMode.set("read")} />
          <TextButton
            label="Save note"
            text="Save"
            primary
            disabled={!path()}
            onPress={() => {
              if (!path()) return;
              savePage(path(), noteDraftTitle(), noteDraftBody(), "user");
            }}
          />
        </View>
      )}
    >
      <View class="flex-1 flex-col" style={{ minHeight: 0 }}>
        <If when={vaultError() !== ""}>
          <Text class="px-3 py-1" style={{ color: tokens().destructive, fontSize: 11 }}>{vaultError()}</Text>
        </If>
        <If when={!path()}>
          <View class="flex-1 items-center justify-center gap-2 p-8">
            <Text style={{ color: tokens().foreground, fontSize: 16, fontWeight: 600 }}>No Note open</Text>
            <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Pick a Note in the sidebar or create one with New note.</Text>
          </View>
        </If>
        <If when={!!path()}>
          <View class="flex-1 flex-col" style={{ minHeight: 0 }}>
            <If when={noteLoadedPath() !== path()}>
              <LoadDraft path={path()} />
            </If>
            <View class="flex-row items-center gap-2 px-4 pt-3" style={{ flexShrink: 0 }}>
              <Input
                value={noteDraftTitle()}
                onValueChange={(v: string) => noteDraftTitle.set(v)}
                accessibilityLabel="Note title"
                class="flex-1"
              />
              <Input
                value={noteDraftTags()}
                onValueChange={(v: string) => noteDraftTags.set(v)}
                accessibilityLabel="Note tags"
                placeholder="tags, comma separated"
                class="flex-1"
              />
              <Badge tone="info" size="sm">note</Badge>
            </View>
            <If when={proposal() != null}>
              <View class="gap-1 mx-4 mt-2 p-2" style={{ borderRadius: 10, backgroundColor: tokens()["chat-assistant"], borderWidth: 1, borderColor: tokens().border, flexShrink: 0 }}>
                <Text style={{ color: tokens().foreground, fontSize: 12, fontWeight: 600 }}>{`Patch preview: ${proposal()?.summary ?? ""}`}</Text>
                <Text style={{ color: tokens()["muted-foreground"], fontSize: 10, numberOfLines: 3 }}>{proposal()?.patch ?? ""}</Text>
                <View class="flex-row gap-2 pt-1">
                  <TextButton label="Apply note patch" text="Apply patch" primary onPress={() => { applyNoteEdit(); noteMode.set("read"); }} />
                  <TextButton label="Cancel note patch" text="Cancel" onPress={() => cancelNoteEdit()} />
                </View>
              </View>
            </If>
            <View class="flex-1" style={{ minHeight: 0 }}>
              <If when={noteMode() === "write"}>
                <View class="flex-1 m-4" style={{ borderWidth: 1, borderColor: tokens().border, borderRadius: 8, minHeight: 0 }}>
                  <Editor
                    value={noteDraftBody()}
                    language="markdown"
                    softWrap
                    completion
                    accessibilityLabel="Note body"
                    onValueChange={(v: string) => noteDraftBody.set(v)}
                    onCompletionRequest={(e: { id: number; query: string }) => {
                      const q = (e.query ?? "").toLowerCase();
                      const items = wikiPages()
                        .filter((p) => !q || p.title.toLowerCase().includes(q))
                        .slice(0, 8)
                        .map((p) => ({ label: p.title, kind: "file" as const, detail: p.path }));
                      editorRef?.presentCompletions(e.id, items);
                    }}
                    ref={(r: EditorRef) => { editorRef = r; }}
                    style={{ flex: 1 }}
                  />
                </View>
              </If>
              <If when={noteMode() === "read"}>
                <Scroll class="flex-1" contentClass="p-4">
                  <View style={{ maxWidth: 760 }}>
                    <TextView markdown={noteDraftBody()} links="report" selectable />
                  </View>
                </Scroll>
              </If>
            </View>
            <If when={last() != null && last()?.commit != null}>
              <View class="flex-row items-center gap-2 px-4 pb-2">
                <Text class="flex-1" style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>{`Last change: ${last()?.message ?? ""}`}</Text>
                <TextButton label="Undo last note change" text="Undo" onPress={() => undoLastOperation(last()?.commit ?? null)} />
              </View>
            </If>
          </View>
        </If>
      </View>
    </PaneShell>
  );
}

let editorRef: EditorRef | null = null;

function isNoteChange(message: string): boolean {
  return message.startsWith("edit:") || message.startsWith("note:") || message.startsWith("note edit:") || message.startsWith("Insert chat");
}

function LoadDraft(props: { path: string }) {
  const page = activeWikiPage();
  if (page && page.path === props.path) {
    noteDraftTitle.set(page.title);
    noteDraftBody.set(page.body);
    noteDraftTags.set(page.tags.join(", "));
    noteLoadedPath.set(page.path);
  }
  return <View />;
}
