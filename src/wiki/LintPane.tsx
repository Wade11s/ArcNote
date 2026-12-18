// The Lint pane: deterministic findings from the Vault plus the LLM Lint pass, with one-click
// fixes and a rollback of the fix commit.
import { computed, Scroll, signal, Text, View } from "nsh";
import { Badge } from "shadcn-nsh";

import { tokens } from "../ui/tokens";
import { PaneShell } from "../ui/PaneShell";
import { EmptyState, Notice, TextButton } from "../ui/controls";
import { lintItems, loadWikiPage, vaultError } from "./vaultStore";
import { applyDeterministicFix, applyLintFix, canAutoFix, llmLintFixes, operationBusy, operationError, runLlmLint } from "./operations";

export function LintPane(props: { paneId: string; canClose: boolean }) {
  const items = computed(() => lintItems());
  const llm = computed(() => llmLintFixes());
  return (
    <PaneShell
      paneId={props.paneId}
      title={`Lint · ${items().length + llm().length} issues`}
      canClose={props.canClose}
      actions={() => (
        <View class="flex-row gap-1">
          <TextButton label="Run LLM lint" text={operationBusy() ? "Running…" : "Run LLM lint"} disabled={operationBusy()} onPress={() => void runLlmLint()} />
        </View>
      )}
    >
      <Scroll class="flex-1" contentClass="p-3 gap-2">
        <If when={vaultError() !== "" || operationError() !== ""}>
          <Notice tone="error" text={vaultError() || operationError()} />
        </If>
        <If when={items().length === 0 && llm().length === 0}>
          <EmptyState title="No Lint issues" body="The deterministic checks found no problems. Run LLM lint for contradictions." actionLabel="Run LLM lint" onAction={() => void runLlmLint()} />
        </If>
        <Each of={llm()}>
          {(fix) => (
            <View class="gap-1 p-2" style={{ borderRadius: 10, backgroundColor: tokens().card, borderWidth: 1, borderColor: tokens().border }}>
              <View class="flex-row items-center gap-2">
                <Badge tone={fix().item.severity === "warning" ? "warning" : "info"} size="sm">{fix().item.kind}</Badge>
                <Text class="flex-1" style={{ color: tokens().foreground, fontSize: 12, numberOfLines: 1 }}>{fix().item.suggestedFix}</Text>
              </View>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{fix().item.evidence}</Text>
              <View class="flex-row gap-2 pt-1">
                <TextButton label={`Apply fix ${fix().item.id}`} text={fix().write ? "Apply fix" : "No auto fix"} disabled={!fix().write} primary onPress={() => applyLintFix(fix())} />
                <TextButton label={`Open ${fix().item.pages[0] ?? ""}`} text="Open page" disabled={!fix().item.pages[0]} onPress={() => { const p = fix().item.pages[0]; if (p) loadWikiPage(p); }} />
              </View>
            </View>
          )}
        </Each>
        <Each of={items()}>
          {(item) => (
            <View class="gap-1 p-2" style={{ borderRadius: 10, backgroundColor: tokens().card, borderWidth: 1, borderColor: tokens().border }}>
              <View class="flex-row items-center gap-2">
                <Badge tone={item().severity === "warning" ? "warning" : item().severity === "info" ? "info" : "neutral"} size="sm">{item().kind}</Badge>
                <Text class="flex-1" style={{ color: tokens().foreground, fontSize: 12 }}>{item().evidence}</Text>
              </View>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{item().suggestedFix}</Text>
              <View class="flex-row gap-2 pt-1">
                <TextButton label={`Fix ${item().id}`} text={canAutoFix(item()) ? "One-click fix" : "No auto fix"} disabled={!canAutoFix(item())} primary onPress={() => applyDeterministicFix(item())} />
                <TextButton label={`Open ${item().pages[0] ?? ""}`} text="Open page" disabled={!item().pages[0]} onPress={() => { const p = item().pages[0]; if (p) loadWikiPage(p); }} />
              </View>
            </View>
          )}
        </Each>
      </Scroll>
    </PaneShell>
  );
}
