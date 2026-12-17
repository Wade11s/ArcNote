// The Wiki pane: one page with breadcrumb, properties, Markdown body, backlinks, sources and
// history tabs, plus the index and log views.
import { computed, createMotion, effect, reduceMotion, Scroll, signal, Text, View } from "nsh";
import { Badge, Editor, Input, TextView } from "shadcn-nsh";

import { addContextChip, openActiveChatTab, openLintTab, openSourcesTab } from "../app/store";
import { tokens } from "../ui/tokens";
import { PaneShell, TextButton } from "../ui/PaneShell";
import { activeWikiPage, loadWikiPage, readIndex, rollbackCommit, runLint, saveIndex, savePage, sources, vaultError, vaultHistory, wikiBacklinks, wikiHistory, wikiPages } from "./vaultStore";
import { humanTime, markdownWithoutCitations } from "./pane-format";

export const wikiTab = signal<"page" | "index" | "log" | "history">("page");
export const wikiEditing = signal(false);
export const wikiDraftTitle = signal("");
export const wikiDraftBody = signal("");

export function WikiPane(props: { paneId: string; canClose: boolean }) {
  const page = computed(() => activeWikiPage());
  const tab = computed(() => wikiTab());
  return (
    <PaneShell
      paneId={props.paneId}
      title={`Wiki · ${page()?.title ?? "Index"}`}
      canClose={props.canClose}
      actions={() => (
        <>
          <TextButton label="Wiki page tab" text="Page" selected={tab() === "page"} onPress={() => wikiTab.set("page")} />
          <TextButton label="Wiki index tab" text="Index" selected={tab() === "index"} onPress={() => wikiTab.set("index")} />
          <TextButton label="Wiki log tab" text="Log" selected={tab() === "log"} onPress={() => wikiTab.set("log")} />
          <TextButton label="Wiki history tab" text="History" selected={tab() === "history"} onPress={() => wikiTab.set("history")} />
        </>
      )}
    >
      <If when={vaultError() !== ""}>
        <Text class="px-3 py-1" style={{ color: tokens().destructive, fontSize: 11 }}>{vaultError()}</Text>
      </If>
      <If when={tab() === "index"}>
        <IndexView />
      </If>
      <If when={tab() === "log"}>
        <LogView />
      </If>
      <If when={tab() === "history"}>
        <HistoryView />
      </If>
      <If when={tab() === "page"}>
        <View class="flex-1 flex-col" style={{ minHeight: 0 }}>
          <If when={page() == null}>
            <EmptyWiki />
          </If>
          <If when={page() != null}>
            <PageView paneId={props.paneId} />
          </If>
        </View>
      </If>
    </PaneShell>
  );
}

function EmptyWiki() {
  return (
    <View class="flex-1 items-center justify-center gap-2 p-8">
      <Text style={{ color: tokens().foreground, fontSize: 16, fontWeight: 600 }}>No Wiki page open</Text>
      <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Ingest a captured Source or pick a page in Library.</Text>
    </View>
  );
}

function PageView(props: { paneId: string }) {
  const page = computed(() => activeWikiPage());
  const links = computed(() => wikiBacklinks());
  const history = computed(() => wikiHistory());
  const subTab = signal<"backlinks" | "history" | "sources">("backlinks");
  const motion = createMotion();
  effect(() => {
    const path = page()?.path;
    if (path && !reduceMotion()) void motion.play("fadeIn", { duration: 150 });
  });
  return (
    <View class="flex-1 flex-col" style={[{ minWidth: 0, minHeight: 0 }, reduceMotion() ? null : motion.style]}>
      <View class="flex-col gap-2 px-4 pb-1 pt-3" style={{ flexShrink: 0 }}>
        <Text style={{ color: tokens()["muted-foreground"], fontSize: 12, numberOfLines: 1, textOverflow: "ellipsis" }}>
          {`Wiki / ${page()?.pageType ?? "concept"} / ${page()?.title ?? ""}`}
        </Text>
        <View class="flex-row flex-wrap gap-1">
          <TextButton label="Add to context" text="Add to context" onPress={() => {
            const p = page();
            if (p) addContextChip({ kind: "wiki", target: p.path, label: p.title });
          }} />
          <TextButton label="Ask about this page" text="Ask" onPress={() => {
            const p = page();
            if (p) {
              addContextChip({ kind: "wiki", target: p.path, label: p.title });
              openActiveChatTab();
            }
          }} />
          <TextButton label="Lint this page" text="Lint" onPress={() => { runLint(); openLintTab(); }} />
          <TextButton label="Open source" text="Open source" onPress={() => openSourcesTab()} />
          <TextButton
            label={wikiEditing() ? "Save page" : "Edit page"}
            text={wikiEditing() ? "Save" : "Edit"}
            primary
            onPress={() => {
              const p = page();
              if (!p) return;
              if (wikiEditing()) {
                const ok = savePage(p.path, wikiDraftTitle(), wikiDraftBody(), "wiki", "user");
                if (ok) wikiEditing.set(false);
              } else {
                wikiDraftTitle.set(p.title);
                wikiDraftBody.set(p.body);
                wikiEditing.set(true);
              }
            }}
          />
        </View>
      </View>
      <View class="flex-col gap-2 px-4 pb-2" style={{ flexShrink: 0 }}>
        <Text style={{ color: tokens().foreground, fontFamily: "Georgia", fontSize: 24, lineHeight: 32, fontWeight: 400, numberOfLines: 2 }}>{page()?.title ?? ""}</Text>
        <View class="flex-row flex-wrap gap-1">
          <Badge tone="info">{page()?.pageType ?? "concept"}</Badge>
          <Badge>{page()?.status ?? "current"}</Badge>
          <Each of={page()?.tags ?? []}>{(tag) => <Badge size="sm">{tag()}</Badge>}</Each>
        </View>
      </View>
      <View class="flex-row flex-wrap gap-2 px-4 pb-2" style={{ flexShrink: 0 }}>
        <TextButton label="Backlinks tab" text={`Backlinks ${links().length}`} selected={subTab() === "backlinks"} onPress={() => subTab.set("backlinks")} />
        <TextButton label="Sources tab" text={`Sources ${page()?.sources.length ?? 0}`} selected={subTab() === "sources"} onPress={() => subTab.set("sources")} />
        <TextButton label="History tab" text={`History ${history().length}`} selected={subTab() === "history"} onPress={() => subTab.set("history")} />
      </View>
      <View class="flex-1" style={{ minHeight: 0 }}>
        <If when={wikiEditing()}>
          <View class="flex-1 flex-col gap-2 p-4">
            <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Title</Text>
            <Input value={wikiDraftTitle()} onValueChange={(v: string) => wikiDraftTitle.set(v)} accessibilityLabel="Page title" role="textbox" />
            <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>Markdown body</Text>
            <View class="flex-1" style={{ minHeight: 0, borderWidth: 1, borderColor: tokens().border, borderRadius: 8 }}>
              <Editor
                value={wikiDraftBody()}
                language="markdown"
                softWrap
                accessibilityLabel="Page body"
                role="textbox"
                onValueChange={(v: string) => wikiDraftBody.set(v)}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </If>
        <If when={!wikiEditing()}>
          <Scroll class="flex-1" contentClass="p-4" style={{ backgroundColor: tokens()["wiki-paper"] }}>
            <View style={{ maxWidth: 760, width: "100%" }}>
              <TextView markdown={markdownWithoutCitations(page()?.body ?? "")} links="report" selectable onLinkPress={(e: { url: string }) => {
                const target = e.url.replace(/^\[\[|\]\]$/g, "");
                const hit = wikiPages().find((p) => p.title.toLowerCase() === target.toLowerCase() || p.path.includes(target.toLowerCase()));
                if (hit) loadWikiPage(hit.path);
              }} />
            </View>
          </Scroll>
        </If>
      </View>
      <View class="flex-row gap-2 px-4 py-2" style={{ borderTopWidth: 1, borderTopColor: tokens().border, maxHeight: 160, flexShrink: 0 }}>
        <If when={subTab() === "backlinks"}>
          <View class="flex-1 flex-row flex-wrap gap-2">
            <If when={links().length === 0}>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>No backlinks</Text>
            </If>
            <Each of={links()}>
              {(b) => (
                <TextButton label={`Open ${b().title}`} text={b().title} onPress={() => loadWikiPage(b().path)} />
              )}
            </Each>
          </View>
        </If>
        <If when={subTab() === "sources"}>
          <View class="flex-1 flex-row flex-wrap gap-2">
            <If when={(page()?.sources.length ?? 0) === 0}>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>No sources cited</Text>
            </If>
            <Each of={page()?.sources ?? []}>
              {(sourceId) => (
                <View class="rounded-full px-2 py-1" style={{ backgroundColor: tokens()["wiki-tag"] }}>
                  <Text style={{ color: tokens().foreground, fontSize: 12 }}>
                    {`Source: ${sources().find((source) => source.id === sourceId())?.title ?? "Unavailable source"}`}
                  </Text>
                </View>
              )}
            </Each>
          </View>
        </If>
        <If when={subTab() === "history"}>
          <Scroll class="flex-1">
            <Each of={history()}>
              {(c) => (
                <View class="flex-row items-center gap-2 py-1">
                  <Text class="flex-1" style={{ color: tokens().foreground, fontSize: 11 }}>{c().message}</Text>
                  <Text style={{ color: tokens()["muted-foreground"], fontSize: 10 }}>{c().sha.slice(0, 7)}</Text>
                  <TextButton label={`Rollback ${c().sha.slice(0, 7)}`} text="Rollback" onPress={() => rollbackCommit(c().sha)} />
                </View>
              )}
            </Each>
          </Scroll>
        </If>
      </View>
    </View>
  );
}

function IndexView() {
  const draft = signal(readIndex());
  const index = computed(() => wikiPages());
  return (
    <View class="flex-1 flex-col p-4 gap-2" style={{ minHeight: 0 }}>
      <View class="flex-row items-center gap-2">
        <Text style={{ color: tokens().foreground, fontSize: 16, fontWeight: 700 }}>index.md</Text>
        <View class="flex-1" />
        <TextButton label="Reload index" text="Reload" onPress={() => draft.set(readIndex())} />
        <TextButton label="Save index" text="Save" primary onPress={() => saveIndex(draft())} />
      </View>
      <View class="flex-1" style={{ minHeight: 0, borderWidth: 1, borderColor: tokens().border, borderRadius: 8 }}>
        <Editor value={draft()} language="markdown" softWrap accessibilityLabel="Index text" onValueChange={(v: string) => draft.set(v)} style={{ flex: 1 }} />
      </View>
      <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>{`${index().length} wiki pages`}</Text>
    </View>
  );
}

function LogView() {
  const entries = computed(() => vaultHistory());
  return (
    <Scroll class="flex-1" contentClass="p-4">
      <Text style={{ color: tokens().foreground, fontSize: 16, fontWeight: 700 }}>log.md</Text>
      <View class="gap-1 pt-2">
        <Each of={entries()}>
          {(c) => (
            <View class="flex-row items-center gap-2">
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>{humanTime(c().time)}</Text>
              <Text class="flex-1" style={{ color: tokens().foreground, fontSize: 12 }}>{c().message}</Text>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 10 }}>{c().sha.slice(0, 7)}</Text>
            </View>
          )}
        </Each>
      </View>
    </Scroll>
  );
}

function HistoryView() {
  const entries = computed(() => vaultHistory());
  return (
    <Scroll class="flex-1" contentClass="p-4">
      <Text style={{ color: tokens().foreground, fontSize: 16, fontWeight: 700 }}>Vault history</Text>
      <View class="gap-1 pt-2">
        <Each of={entries()}>
          {(c) => (
            <View class="flex-row items-center gap-2 py-1">
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>{humanTime(c().time)}</Text>
              <Text class="flex-1" style={{ color: tokens().foreground, fontSize: 12 }}>{c().message}</Text>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 10 }}>{c().sha.slice(0, 7)}</Text>
              <TextButton label={`Rollback ${c().sha.slice(0, 7)}`} text="Rollback" onPress={() => rollbackCommit(c().sha)} />
            </View>
          )}
        </Each>
      </View>
    </Scroll>
  );
}


