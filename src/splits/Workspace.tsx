// The Split workspace: the Space's Split laid out as panes with draggable dividers. Phase 0
// mounts web panes only. A Split mounts at most four WebViews (R1).
import { computed, View } from "nsh";
import { ResizablePanel, ResizablePanelGroup } from "shadcn-nsh";

import { setLayout, space } from "../app/store";
import { activeTab } from "../app/store";
import { WebPane } from "../browser/WebPane";
import { tokens } from "../ui/tokens";

export function Workspace() {
  const sp = computed(() => space());
  const sizes = computed(() => {
    const layout = sp().split.layout;
    const total = layout.reduce((a, b) => a + b, 0) || 1;
    return layout.map((v) => (v / total) * 100);
  });
  const tabTitle = computed(() => {
    const t = activeTab();
    return t?.title || "";
  });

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
                <WebPane
                  pane={pane()}
                  chrome={{
                    label: index() === 0 ? tabTitle() || pane().target : pane().target,
                    canClose: sp().split.panes.length > 1,
                  }}
                />
              </View>
            </ResizablePanel>
          )}
        </Each>
      </ResizablePanelGroup>
    </View>
  );
}
