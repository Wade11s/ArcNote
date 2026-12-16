// The Sources pane: captured pages in raw/ with their Source metadata, the Ingest flow
// (preview plan, confirm, cancel) and the source status.
import { computed, Scroll, signal, Text, View } from "nsh";
import { Badge, Pressable } from "shadcn-nsh";

import { tokens } from "../ui/tokens";
import { PaneShell, TextButton } from "../ui/PaneShell";
import { captureToVault, sources, vaultError } from "./vaultStore";
import { cancelIngest, confirmIngest, operationBusy, operationError, pendingIngest, planIngest } from "./operations";

export const sourcesFilter = signal<"all" | "inbox" | "ingested">("all");

export function SourcesPane(props: { paneId: string; canClose: boolean }) {
  const list = computed(() => {
    const f = sourcesFilter();
    return sources().filter((s) => f === "all" || s.status === f);
  });
  const plan = computed(() => pendingIngest());
  return (
    <PaneShell
      paneId={props.paneId}
      title={`Sources · ${sources().length}`}
      canClose={props.canClose}
      actions={() => (
        <View class="flex-row gap-1">
          <TextButton label="All sources" text="All" onPress={() => sourcesFilter.set("all")} />
          <TextButton label="Inbox sources" text="Inbox" onPress={() => sourcesFilter.set("inbox")} />
          <TextButton label="Ingested sources" text="Ingested" onPress={() => sourcesFilter.set("ingested")} />
          <TextButton label="Capture page to raw" text="Capture" primary onPress={() => void captureToVault()} />
        </View>
      )}
    >
      <Scroll class="flex-1" contentClass="p-3 gap-2">
        <If when={vaultError() !== "" || operationError() !== ""}>
          <Text style={{ color: tokens().destructive, fontSize: 11 }}>{vaultError() || operationError()}</Text>
        </If>
        <If when={plan() != null}>
          <IngestCard />
        </If>
        <If when={list().length === 0}>
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>No sources yet. Capture a page from the toolbar or the Capture button above.</Text>
        </If>
        <Each of={list()}>
          {(s) => (
            <View class="gap-1 p-2" style={{ borderRadius: 10, backgroundColor: tokens().card, borderWidth: 1, borderColor: tokens().border }}>
              <View class="flex-row items-center gap-2">
                <Text class="flex-1" style={{ color: tokens().foreground, fontSize: 13, fontWeight: 600, numberOfLines: 1 }}>{s().title}</Text>
                <Badge tone={s().status === "ingested" ? "success" : "info"} size="sm">{s().status}</Badge>
              </View>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 11, numberOfLines: 1 }}>{s().url}</Text>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 10 }}>{`${s().markdownPath} · ${s().capturedAt}`}</Text>
              <If when={s().selection != null}>
                <Text style={{ color: tokens()["muted-foreground"], fontSize: 10, numberOfLines: 2 }}>{`Selection: ${s().selection ?? ""}`}</Text>
              </If>
              <View class="flex-row gap-2 pt-1">
                <TextButton
                  label={`Ingest ${s().title}`}
                  text={s().status === "ingested" ? "Ingest again" : "Ingest to Wiki"}
                  disabled={operationBusy()}
                  primary
                  onPress={() => void planIngest(s())}
                />
              </View>
            </View>
          )}
        </Each>
      </Scroll>
    </PaneShell>
  );
}

function IngestCard() {
  const plan = computed(() => pendingIngest());
  return (
    <View class="gap-2 p-3" style={{ borderRadius: 12, backgroundColor: tokens()["chat-assistant"], borderWidth: 1, borderColor: tokens().border }}>
      <Text style={{ color: tokens().foreground, fontSize: 13, fontWeight: 600 }}>Ingest plan</Text>
      <Text style={{ color: tokens().foreground, fontSize: 12 }}>{plan()?.summary}</Text>
      <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>{`Source: ${plan()?.source.title ?? ""}`}</Text>
      <View class="gap-1">
        <Each of={plan()?.pages ?? []}>
          {(p) => <Text style={{ color: tokens()["wiki-link"], fontSize: 11 }}>{p()}</Text>}
        </Each>
      </View>
      <Text style={{ color: tokens()["muted-foreground"], fontSize: 10 }}>{`Log: ${plan()?.log ?? ""}`}</Text>
      <View class="flex-row gap-2">
        <TextButton label="Confirm ingest" text="Confirm ingest" primary disabled={operationBusy()} onPress={() => confirmIngest()} />
        <TextButton label="Cancel ingest" text="Cancel" onPress={() => cancelIngest()} />
      </View>
    </View>
  );
}
