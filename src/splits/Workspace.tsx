// The Split workspace: the Space's Split laid out as panes with draggable dividers. Web panes
// mount one WebView each; Chat, Note, Wiki, Sources, Lint and Graph panes render inside the same
// Split. A Split mounts at most four panes (R1).
import { computed, Text, View } from "nsh";
import { Pressable, ResizablePanel, ResizablePanelGroup } from "shadcn-nsh";

import { addKindPane, setLayout, space } from "../app/store";
import { activeTab } from "../app/store";
import { WebPane } from "../browser/WebPane";
import { ChatPane } from "../chat/ChatPane";
import { NotePane } from "../notes/NotePane";
import { GraphPane } from "../wiki/GraphPane";
import { LintPane } from "../wiki/LintPane";
import { SourcesPane } from "../wiki/SourcesPane";
import { WikiPane } from "../wiki/WikiPane";
import { tokens } from "../ui/tokens";
import { tabTitle, type Pane } from "../app/model";

export function Workspace() {
  const sp = computed(() => space());
  return (
    <View testID="workspace" class="flex-1" style={{ backgroundColor: tokens().background, minWidth: 0 }}>
      <ResizablePanelGroup
        axis="horizontal"
        onResize={(e: { sizes: number[] }) => {
          const total = e.sizes.reduce((a, b) => a + b, 0) || 1;
          setLayout(e.sizes.map((s) => s / total));
        }}
      >
        <Each of={sp().split.panes}>
          {(pane, index) => (
            <ResizablePanel minSize={180}>
              <View class="flex-1" style={{ paddingLeft: index() === 0 ? 0 : 1, paddingRight: index() === sp().split.panes.length - 1 ? 0 : 1 }}>
                <PaneHost pane={pane()} canClose={sp().split.panes.length > 1} first={index() === 0} />
              </View>
            </ResizablePanel>
          )}
        </Each>
      </ResizablePanelGroup>
    </View>
  );
}

function PaneHost(props: { pane: Pane; canClose: boolean; first: boolean }) {
  const currentTabTitle = computed(() => tabTitle(activeTab()));
  const kind = () => props.pane.kind;
  if (kind() === "web") {
    return (
      <WebPane
        pane={props.pane}
        chrome={{
          label: props.first ? currentTabTitle() || props.pane.target : props.pane.target,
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
    <View testID={`pane-${props.pane.id}`} class="flex-1 items-center justify-center p-8">
      <View class="flex-row gap-2">
        <Pressable accessibilityLabel="Open chat pane" onPress={() => addKindPane("chat")} class="px-3" style={{ height: 32, borderRadius: 8, backgroundColor: tokens().primary, justifyContent: "center" }}>
          <Text style={{ color: tokens()["primary-foreground"], fontSize: 12 }}>Chat</Text>
        </Pressable>
        <Pressable accessibilityLabel="Open wiki pane" onPress={() => addKindPane("wiki")} class="px-3" style={{ height: 32, borderRadius: 8, backgroundColor: tokens().secondary, justifyContent: "center" }}>
          <Text style={{ color: tokens()["secondary-foreground"], fontSize: 12 }}>Wiki</Text>
        </Pressable>
      </View>
    </View>
  );
}
