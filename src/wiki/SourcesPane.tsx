// The Sources pane: captured pages in raw/ with their Source metadata, the Ingest flow
// (preview plan, confirm, cancel) and the source status.
import { computed, createMotion, effect, reduceMotion, Scroll, signal, Text, View } from "nsh";
import { Badge } from "shadcn-nsh";
import type { Source } from "arcnote-core";

import { tokens } from "../ui/tokens";
import { PaneShell, TextButton } from "../ui/PaneShell";
import { captureToVault, sources, vaultError } from "./vaultStore";
import { space } from "../app/store";
import { cancelIngest, confirmIngest, operationBusy, operationError, pendingIngest, planIngest } from "./operations";
import { humanTime, markdownWithoutCitations, pageLabel, sourceFileLabel } from "./pane-format";

export const sourcesFilter = signal<"all" | "inbox" | "ingested">("all");

export function SourcesPane(props: { paneId: string; canClose: boolean; selectedPath?: string }) {
  const list = computed(() => {
    const f = sourcesFilter();
    return sources().filter((s) => f === "all" || s.status === f);
  });
  const plan = computed(() => pendingIngest());
  const selectedPath = computed(() => props.selectedPath ?? space().split.panes.find((p) => p.id === props.paneId)?.target ?? "");
  const planning = signal<string | null>(null);
  const capturing = signal(false);

  effect(() => {
    if (selectedPath()) sourcesFilter.set("all");
  });

  async function capture() {
    capturing.set(true);
    try {
      await captureToVault();
    } finally {
      capturing.set(false);
    }
  }

  async function startPlanning(source: Source) {
    planning.set(source.id);
    try {
      await planIngest(source);
    } finally {
      planning.set(null);
    }
  }

  return (
    <PaneShell
      paneId={props.paneId}
      title={`Sources · ${sources().length}`}
      canClose={props.canClose}
      actions={() => (
        <>
          <TextButton label="All sources" text="All" selected={sourcesFilter() === "all"} onPress={() => sourcesFilter.set("all")} />
          <TextButton label="Inbox sources" text="Inbox" selected={sourcesFilter() === "inbox"} onPress={() => sourcesFilter.set("inbox")} />
          <TextButton label="Ingested sources" text="Ingested" selected={sourcesFilter() === "ingested"} onPress={() => sourcesFilter.set("ingested")} />
          <TextButton label="Capture page to raw" text={capturing() ? "Capturing…" : "Capture"} loading={capturing()} onPress={() => void capture()} />
        </>
      )}
    >
      <Scroll class="flex-1" contentClass="p-3 gap-2">
        <If when={vaultError() !== "" || operationError() !== ""}>
          <Text style={{ color: tokens().destructive, fontSize: 12 }}>{vaultError() || operationError()}</Text>
        </If>
        <If when={plan() != null}>
          <IngestCard />
        </If>
        <If when={list().length === 0}>
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>No sources in this filter. Capture a page or choose All.</Text>
        </If>
        <Each of={list()}>
          {(s) => (
            <View
              accessibilityLabel={`Source ${s().title}`}
              accessibilityState={{ selected: selectedPath() === s().markdownPath }}
              role="group"
              class="gap-1 rounded-lg border border-border bg-card p-2"
              style={{ borderColor: selectedPath() === s().markdownPath ? tokens().primary : tokens().border }}
            >
              <View class="flex-col items-start gap-1">
                <Text style={{ color: tokens().foreground, fontSize: 13, fontWeight: 600, numberOfLines: 2, minWidth: 0 }}>{s().title}</Text>
                <Badge tone={s().status === "ingested" ? "success" : "info"} size="sm">{s().status}</Badge>
              </View>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 12, numberOfLines: 2 }}>{s().url}</Text>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 12, numberOfLines: 2 }}>{`${sourceFileLabel(s().markdownPath)} · ${humanTime(s().capturedAt)}`}</Text>
              <If when={s().selection != null}>
                <Text style={{ color: tokens()["muted-foreground"], fontSize: 12, numberOfLines: 2 }}>{`Selection: ${s().selection ?? ""}`}</Text>
              </If>
              <View class="flex-row flex-wrap gap-2 pt-1">
                <TextButton
                  label={`Ingest ${s().title}`}
                  text={planning() === s().id ? "Planning…" : s().status === "ingested" ? "Ingest again" : "Ingest to Wiki"}
                  disabled={operationBusy() || capturing()}
                  loading={planning() === s().id}
                  onPress={() => void startPlanning(s())}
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
  const motion = createMotion({ enter: "fadeInUp", duration: 200 });
  return (
    <View class="gap-2 rounded-xl border border-border bg-card p-3" style={reduceMotion() ? null : motion.style}>
      <Text style={{ color: tokens().foreground, fontSize: 13, fontWeight: 600 }}>Ingest plan</Text>
      <Text style={{ color: tokens().foreground, fontSize: 12 }}>{markdownWithoutCitations(plan()?.summary ?? "")}</Text>
      <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{`Source: ${plan()?.source.title ?? ""}`}</Text>
      <View class="gap-1">
        <Each of={plan()?.pages ?? []}>
          {(p) => <Text style={{ color: tokens()["wiki-link"], fontSize: 12 }}>{`Page: ${pageLabel(p())}`}</Text>}
        </Each>
      </View>
      <View class="flex-row flex-wrap gap-2">
        <TextButton label="Confirm ingest" text="Confirm ingest" primary disabled={operationBusy()} onPress={() => confirmIngest()} />
        <TextButton label="Cancel ingest" text="Cancel" disabled={operationBusy()} onPress={() => cancelIngest()} />
      </View>
    </View>
  );
}
