// The Split workspace: the Space's Split laid out as panes with draggable dividers. Web panes
// mount one WebView each; Chat, Note, Wiki, Sources, Lint and Graph panes render inside the same
// Split. A Split mounts at most four panes (R1).
import { computed, createMotion, reduceMotion, Text, View, type JSX } from "nsh";
import { Icon, Pressable, ResizablePanel, ResizablePanelGroup } from "shadcn-nsh";

import { addKindPane, captureError, commandPane, lastCapture, navByPane, setActivePane, setLayout, space } from "../app/store";
import { activeTab } from "../app/store";
import { WebPane } from "../browser/WebPane";
import { ChatPane } from "../chat/ChatPane";
import { NotePane } from "../notes/NotePane";
import { GraphPane } from "../wiki/GraphPane";
import { LintPane } from "../wiki/LintPane";
import { SourcesPane } from "../wiki/SourcesPane";
import { WikiPane } from "../wiki/WikiPane";
import { domainOf, tabTitle, type Pane } from "../app/model";
import { PaneShell } from "../ui/PaneShell";
import { TextButton } from "../ui/controls";
import { tokens } from "../ui/tokens";
import { motion, motionDuration } from "../ui/scales";
import { X } from "../ui/icons";
import { showSource } from "../wiki/vaultStore";
import { PageHost } from "../app/Pages";
import { diagMarker } from "../ui/diag";

export function Workspace() {
  const sp = computed(() => space());
  return (
    <View testID="workspace" onFocusIn={() => diagMarker("focus:workspace")} class="flex-1" style={{ backgroundColor: tokens().background, minWidth: 0 }}>
      <ResizablePanelGroup
        axis="horizontal"
        onResize={(e: { sizes: number[] }) => {
          const total = e.sizes.reduce((a, b) => a + b, 0) || 1;
          setLayout(e.sizes.map((s) => s / total));
        }}
      >
        <Each of={sp().split.panes}>
          {(pane, index) => (
            <ResizablePanel minSize={96}>
              <PaneEntrance kind={pane().kind}>
                <View
                  testID={`pane-frame-${index()}`}
                  accessibilityLabel={`Pane ${index() + 1}`}
                  accessibilityState={{ selected: commandPane().id === pane().id }}
                  role="group"
                  class="flex-1"
                  onPress={() => setActivePane(pane().id)}
                  onFocusIn={() => setActivePane(pane().id)}
                  style={{
                    paddingLeft: index() === 0 ? 0 : 1,
                    paddingRight: index() === sp().split.panes.length - 1 ? 0 : 1,
                    minWidth: 0,
                    borderWidth: 2,
                    borderColor: commandPane().id === pane().id ? tokens().primary : "transparent",
                  }}
                >
                  <PaneHost pane={pane()} canClose={sp().split.panes.length > 1} first={index() === 0} />
                </View>
              </PaneEntrance>
            </ResizablePanel>
          )}
        </Each>
      </ResizablePanelGroup>
      <CaptureResult />
    </View>
  );
}

function PaneEntrance(props: { kind: string; children: JSX.Element }) {
  const motion = createMotion({ enter: "fadeInUp", duration: 180 });
  return <View testID={`pane-entrance-${props.kind}`} class="flex-1" style={[{ minWidth: 0 }, reduceMotion() ? null : motion.style]}>{props.children}</View>;
}

export function captureFileName(path: string): string {
  return path.split("/").pop() || path;
}

function CaptureResult() {
  const capture = computed(() => lastCapture());
  const error = computed(() => captureError());
  const motion = createMotion({ enter: "fadeInUp", duration: 160 });
  const failed = () => error() !== "";
  return (
    <If when={failed() || capture() != null}>
      <View
        accessibilityLabel="Capture result"
        class="gap-2 rounded-xl border border-border bg-popover p-3 shadow-lg"
        style={[
          {
            position: "absolute",
            top: 40,
            right: 12,
            width: 280,
            maxWidth: "80%",
          },
          reduceMotion() ? null : motion.style,
        ]}
      >
        <View class="flex-row items-start gap-2">
          <View class="flex-1 gap-1" style={{ minWidth: 0 }}>
            <If when={failed()}>
              <Text testID="capture-error" style={{ color: tokens().destructive, fontSize: 12, numberOfLines: 3 }}>{`Capture failed: ${error()}`}</Text>
            </If>
            <If when={!failed()}>
              <Text style={{ color: tokens().foreground, fontSize: 13, fontWeight: 600 }}>Captured {capture()?.title ?? "page"}</Text>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 12, numberOfLines: 2 }}>{captureFileName(capture()?.path ?? "")}</Text>
            </If>
          </View>
          <Pressable
            accessibilityLabel="Dismiss capture result"
            onPress={() => {
              lastCapture.set(null);
              captureError.set("");
            }}
            class="items-center justify-center"
            style={{ width: 24, height: 24, borderRadius: 6, flexShrink: 0 }}
            hoverStyle={{ backgroundColor: tokens().accent }}
            activeStyle={{ backgroundColor: tokens().accent, opacity: 0.8 }}
            focusVisibleStyle={{ outlineWidth: 3, outlineColor: tokens().ring, outlineStyle: "solid", outlineOffset: 1 }}
          >
            <Icon icon={X} size={14} tint={tokens()["muted-foreground"]} />
          </Pressable>
        </View>
        <If when={!failed()}>
          <TextButton label="Show captured Sources" text="Show Sources" onPress={() => showSource(capture()?.path ?? "")} />
        </If>
      </View>
    </If>
  );
}

function PaneHost(props: { pane: Pane; canClose: boolean; first: boolean }) {
  const currentTabTitle = computed(() => tabTitle(activeTab()));
  const navTitle = computed(() => navByPane()[props.pane.id]?.title ?? "");
  const paneTabTitle = computed(() => {
    const match = space().tabs.find((tab) => tab.paneId === props.pane.id && tab.content.kind === "web" && tab.content.url === props.pane.target);
    return match ? tabTitle(match) : "";
  });
  const pageTitle = computed(() => navTitle() || paneTabTitle());
  const kind = () => props.pane.kind;
  if (kind() === "page") {
    return <PageHost paneId={props.pane.id} canClose={props.canClose} />;
  }
  if (kind() === "web") {
    return (
      <WebPane
        pane={props.pane}
        chrome={{
          label: props.first ? currentTabTitle() || domainOf(props.pane.target) : `${domainOf(props.pane.target)}${pageTitle() ? ` · ${pageTitle()}` : ""}`,
          canClose: props.canClose,
        }}
      />
    );
  }
  return <OtherPane pane={props.pane} canClose={props.canClose} />;
}

function OtherPane(props: { pane: Pane; canClose: boolean }) {
  const kind = () => props.pane.kind;
  if (kind() === "chat") return <ChatPane paneId={props.pane.id} canClose={props.canClose} />;
  if (kind() === "note") return <NotePane paneId={props.pane.id} canClose={props.canClose} />;
  if (kind() === "wiki") return <WikiPane paneId={props.pane.id} canClose={props.canClose} />;
  if (kind() === "sources") return <SourcesPane paneId={props.pane.id} canClose={props.canClose} />;
  if (kind() === "lint") return <LintPane paneId={props.pane.id} canClose={props.canClose} />;
  if (kind() === "graph") return <GraphPane paneId={props.pane.id} canClose={props.canClose} />;
  return (
    <PaneShell paneId={props.pane.id} title="Add a pane" canClose={props.canClose}>
      <View class="flex-1 items-center justify-center gap-2 p-4">
        <TextButton label="Open chat pane" text="Chat" primary onPress={() => addKindPane("chat")} />
        <TextButton label="Open wiki pane" text="Wiki" onPress={() => addKindPane("wiki")} />
      </View>
    </PaneShell>
  );
}
