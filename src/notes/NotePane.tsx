// The Note pane: labelled frontmatter fields, a Markdown editor, and a Read mode. Save follows
// the draft's actual changes, and Undo is limited to Note operations.
import { computed, effect, Scroll, signal, Text, View } from "nsh";
import { Editor, Input, TextView, type EditorRef } from "shadcn-nsh";

import { tokens } from "../ui/tokens";
import { PaneShell } from "../ui/PaneShell";
import { EmptyState, Notice, TextButton } from "../ui/controls";
import { activeNotePage, activeNotePath, lastOperation, loadNote, savePage, vaultError, wikiPages } from "../wiki/vaultStore";
import { sourceFileLabel } from "../wiki/pane-format";
import { commandPane, setNoteTabTitle, space } from "../app/store";
import { activePane } from "../app/model";
import { applyNoteEdit, cancelNoteEdit, pendingNoteEdit, undoLastOperation } from "../wiki/operations";
import { isNoteChange, noteChanged, parseNoteTags } from "./note-pane-utils";
import { diagFocus, diagMarker } from "../ui/diag";
import { FileText } from "../ui/icons";

export const noteMode = signal<"write" | "read">("write");
export const noteDraftTitle = signal("");
export const noteDraftBody = signal("");
export const noteDraftTags = signal("");
export const noteLoadedPath = signal("");

function persistNote(path: string, openReadMode: boolean) {
  if (!path) return false;
  const page = activeNotePage();
  if (!noteChanged(page, { title: noteDraftTitle(), body: noteDraftBody(), tags: noteDraftTags() })) return false;
  const ok = savePage(path, noteDraftTitle(), noteDraftBody(), "note", "user", parseNoteTags(noteDraftTags()));
  if (ok) {
    setNoteTabTitle(path, noteDraftTitle());
    if (openReadMode) noteMode.set("read");
  }
  return ok;
}

/** ⌘S saves the active Note and leaves the Tab-consuming editor by opening Read mode. */
export function saveActiveNote() {
  const pane = commandPane();
  const path = pane.kind === "note" && pane.target ? pane.target : activeNotePath() ?? "";
  if (path && activeNotePage()?.path !== path) loadNote(path);
  return persistNote(path, true);
}

export function NotePane(props: { paneId: string; canClose: boolean }) {
  const path = computed(() => {
    const current = space().split.panes.find((p) => p.id === props.paneId);
    return current?.kind === "note" && current.target ? current.target : activeNotePath() ?? "";
  });
  const primary = computed(() => activePane(space()).id === props.paneId);
  const page = computed(() => activeNotePage());
  const proposal = computed(() => pendingNoteEdit());
  const last = computed(() => lastOperation());
  const dirty = computed(() => noteChanged(page(), { title: noteDraftTitle(), body: noteDraftBody(), tags: noteDraftTags() }));

  effect(() => {
    const target = path();
    const loaded = activeNotePage();
    if (primary() && target && loaded?.path !== target) {
      loadNote(target);
      return;
    }
    if (!target || !loaded || loaded.path !== target || noteLoadedPath() === target) return;
    noteDraftTitle.set(loaded.title);
    noteDraftBody.set(loaded.body);
    noteDraftTags.set(loaded.tags.join(", "));
    noteLoadedPath.set(loaded.path);
  });

  return (
    <PaneShell
      paneId={props.paneId}
      title={`Note · ${page()?.title ?? (path() ? sourceFileLabel(path()) : "none")}`}
      canClose={props.canClose}
      actions={() => (
        <>
          <TextButton label="Write mode" text="Write" selected={noteMode() === "write"} onPress={() => noteMode.set("write")} />
          <TextButton label="Read mode" text="Read" selected={noteMode() === "read"} onPress={() => noteMode.set("read")} />
          <TextButton
            label="Save note"
            text="Save"
            primary
            disabled={!path() || !dirty()}
            onPress={() => { if (dirty()) persistNote(path(), false); }}
          />
        </>
      )}
    >
      <View class="flex-1 flex-col" style={{ minWidth: 0, minHeight: 0 }}>
        <If when={vaultError() !== ""}>
          <View class="px-3 pt-2"><Notice tone="error" text={vaultError()} /></View>
        </If>
        <If when={!path()}>
          <EmptyState icon={FileText} title="No Note open" body="Open Library or create one with New note." />
        </If>
        <If when={!!path()}>
          <View class="flex-1 flex-col" style={{ minWidth: 0, minHeight: 0 }}>
            <View class="flex-row flex-wrap gap-2 px-3 pt-2" style={{ flexShrink: 0 }}>
              <View class="gap-1" style={{ flexGrow: 1, flexBasis: 160, minWidth: 0 }}>
                <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Title</Text>
                <Input
                  value={noteDraftTitle()}
                  onValueChange={(value: string) => noteDraftTitle.set(value)}
                  accessibilityLabel="Note title"
                  onFocus={() => diagMarker("focus:Note title")}
                  role="textbox"
                  placeholder="Note title"
                />
              </View>
              <View class="gap-1" style={{ flexGrow: 1, flexBasis: 160, minWidth: 0 }}>
                <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Tags</Text>
                <Input
                  value={noteDraftTags()}
                  onValueChange={(value: string) => noteDraftTags.set(value)}
                  accessibilityLabel="Note tags"
                  onFocus={() => diagMarker("focus:Note tags")}
                  role="textbox"
                  placeholder="Comma-separated tags"
                />
              </View>
            </View>
            <If when={proposal() != null}>
              <View class="mx-4 mt-2 gap-1 rounded-lg border border-border bg-card p-2" style={{ flexShrink: 0 }}>
                <Text style={{ color: tokens().foreground, fontSize: 12, fontWeight: 600 }}>{`Patch preview: ${proposal()?.summary ?? ""}`}</Text>
                <Text style={{ color: tokens()["muted-foreground"], fontSize: 12, numberOfLines: 3 }}>{proposal()?.patch ?? ""}</Text>
                <View class="flex-row flex-wrap gap-2 pt-1">
                  <TextButton label="Apply note patch" text="Apply patch" primary onPress={() => { applyNoteEdit(); noteMode.set("read"); }} />
                  <TextButton label="Cancel note patch" text="Cancel" onPress={() => cancelNoteEdit()} />
                </View>
              </View>
            </If>
            <View class="flex-1" style={{ minWidth: 0, minHeight: 0 }}>
              <If when={noteMode() === "write"}>
                <View class="m-4 flex-1 gap-1" style={{ minWidth: 0, minHeight: 0 }}>
                  <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Markdown body</Text>
                  <View
                    accessible
                    accessibilityLabel="Note body"
                    role="textbox"
                    onFocusIn={() => diagFocus("Note body")}
                    class="flex-1 rounded-lg border"
                    style={{ minWidth: 0, minHeight: 0, borderColor: tokens().input }}
                  >
                    <Editor
                      value={noteDraftBody()}
                      language="markdown"
                      softWrap
                      completion
                      accessibilityLabel={null}
                      onValueChange={(value: string) => noteDraftBody.set(value)}
                      onCompletionRequest={(event: { id: number; query: string }) => {
                        const query = (event.query ?? "").toLowerCase();
                        const items = wikiPages()
                          .filter((page) => !query || page.title.toLowerCase().includes(query))
                          .slice(0, 8)
                          .map((page) => ({ label: page.title, kind: "file" as const, detail: page.path }));
                        editorRef?.presentCompletions(event.id, items);
                      }}
                      ref={(ref: EditorRef) => { editorRef = ref; }}
                      style={{ flex: 1 }}
                    />
                  </View>
                  <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>⌘S saves and opens Read mode. Tab indents Markdown.</Text>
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
            <If when={last() != null && last()?.commit != null && isNoteChange(last())}>
              <View class="flex-col gap-1 px-4 pb-2" style={{ flexShrink: 0 }}>
                <Text style={{ color: tokens()["muted-foreground"], fontSize: 12, numberOfLines: 2 }}>Last Note change: {last()?.message ?? ""}</Text>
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
