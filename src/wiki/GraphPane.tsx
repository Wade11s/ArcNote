// The Wiki Graph pane: the link graph over wiki/ and notes/ drawn with nsh-graph. Double-clicking
// a node opens its page in the Wiki pane; selection adds the page to the Split context.
import { computed, Text, View } from "nsh";
import { GraphLegend, GraphView, createGraphController, type GraphNode } from "nsh-graph";

import { addContextChip } from "../app/store";
import { tokens } from "../ui/tokens";
import { PaneShell, TextButton } from "../ui/PaneShell";
import { loadWikiPage, wikiGraph } from "../wiki/vaultStore";

export function GraphPane(props: { paneId: string; canClose: boolean }) {
  const graph = computed(() => wikiGraph());
  const controller = createGraphController();
  const data = computed(() => ({
    nodes: graph().nodes.map((n) => ({ id: n.id, caption: n.caption, category: n.category })),
    edges: graph().edges.map((e, i) => ({ id: `e-${i}`, from: e.from, to: e.to })),
  }));
  const colors = computed(() => {
    const t = tokens();
    return {
      background: t.background,
      text: t.foreground,
      surface: t.card,
      edge: t["graph-edge"],
      edgeHighlight: t["graph-node"],
      edgeText: t["muted-foreground"],
      selection: t["graph-node"],
      palette: [t["graph-node"], t.info, t.success, t.warning, t.destructive, t["chart-4"], t["chart-5"]].filter((c) => typeof c === "string" && c.length > 0),
      other: t["muted-foreground"],
    };
  });
  return (
    <PaneShell
      paneId={props.paneId}
      title={`Wiki Graph · ${graph().nodes.length} pages, ${graph().edges.length} links`}
      canClose={props.canClose}
      actions={() => (
        <View class="flex-row gap-1">
          <TextButton label="Fit graph" text="Fit" onPress={() => controller.fit()} />
        </View>
      )}
    >
      <View class="flex-1" style={{ minHeight: 0, backgroundColor: tokens().background }}>
        <If when={graph().nodes.length === 0}>
          <View class="flex-1 items-center justify-center p-8">
            <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>No Wiki pages yet. Ingest a source to build the graph.</Text>
          </View>
        </If>
        <If when={graph().nodes.length > 0}>
          <GraphView
            data={data()}
            controller={controller}
            layout="force"
            arrows
            tooltips
            colors={colors()}
            style={{ flex: 1 }}
            onNodeActivate={(node: GraphNode) => {
              if (node.id.startsWith("wiki/") || node.id.startsWith("notes/")) loadWikiPage(node.id);
            }}
            onSelectionChange={(sel: { kind: string; node?: { id: string; caption?: string } } | null) => {
              if (sel && sel.kind === "node" && sel.node) {
                addContextChip({ kind: sel.node.id.startsWith("notes/") ? "note" : "wiki", target: sel.node.id, label: sel.node.caption ?? sel.node.id });
              }
            }}
          />
          <View style={{ position: "absolute", right: 12, bottom: 12 }}>
            <GraphLegend controller={controller} />
          </View>
        </If>
      </View>
    </PaneShell>
  );
}
