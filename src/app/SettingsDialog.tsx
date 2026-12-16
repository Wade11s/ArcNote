// The Settings dialog: LLM provider, model, base URL and API key (in the platform secret store),
// the Vault path for the active Space, and the pi model list.
import { computed, signal, Text, View } from "nsh";
import { DataTable, Dialog, DialogContent, Input, Pressable } from "shadcn-nsh";

import { setVaultPath, space } from "../app/store";
import { tokens } from "../ui/tokens";
import { TextButton } from "../ui/PaneShell";
import { hydrateLlmSettings, llmError, llmSettings, piModels, readApiKey, saveLlmSettings, writeApiKey, type LlmProvider } from "../llm/settings";
import { openVault, vaultError, vaultRoot } from "../wiki/vaultStore";

export const settingsOpen = signal(false);
export const settingsProvider = signal<LlmProvider>("pi");
export const settingsModel = signal("");
export const settingsBaseUrl = signal("");
export const settingsKey = signal("");
export const settingsVaultPath = signal("");
export const settingsStatus = signal("");

export function openSettings() {
  const s = llmSettings();
  settingsProvider.set(s.provider);
  settingsModel.set(s.model);
  settingsBaseUrl.set(s.baseUrl);
  settingsKey.set("");
  settingsStatus.set("");
  const sp = space();
  settingsVaultPath.set(sp.vaultPath ?? "");
  settingsOpen.set(true);
}

/** The pi CLI prints its models as fixed-width columns; two or more spaces separate them. */
interface ModelTable {
  columns: string[];
  rows: Record<string, string>[];
}

function modelTable(): ModelTable {
  const lines = piModels();
  if (lines.length === 0) return { columns: [], rows: [] };
  const cells = (line: string) => line.split(/\s{2,}/).map((c) => c.trim());
  const columns = cells(lines[0]);
  // A list without columns is one model per line: name the single column for what it holds.
  if (columns.length === 1) return { columns: ["model"], rows: lines.map((l) => ({ model: l })) };
  const rows = lines.slice(1).map((line) => {
    const parts = cells(line);
    return Object.fromEntries(columns.map((key, i) => [key, parts[i] ?? ""]));
  });
  return { columns, rows };
}

export function SettingsDialog() {
  const provider = computed(() => settingsProvider());
  const table = computed(() => (provider() === "pi" ? modelTable() : { columns: [], rows: [] }));
  const root = computed(() => vaultRoot());
  /** The model column: the one named 'model', or the second one in a table named otherwise. */
  const modelKey = () => (table().columns.includes("model") ? "model" : table().columns[1] ?? "model");
  const selectedRow = computed(() => {
    const at = table().rows.findIndex((row) => row[modelKey()] === settingsModel());
    return at < 0 ? null : { row: at };
  });
  return (
    <Dialog open={settingsOpen()} onOpenChange={(open: boolean) => settingsOpen.set(open)}>
      <DialogContent width={520}>
        <View class="gap-3 p-3">
          <Text style={{ color: tokens().foreground, fontSize: 15, fontWeight: 700 }}>Settings</Text>
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>LLM provider</Text>
          <View class="flex-row gap-2">
            <Each of={["pi", "openai", "anthropic", "ollama"]}>
              {(p) => (
                <Pressable
                  accessibilityLabel={`Provider ${p()}`}
                  accessibilityState={{ selected: provider() === p() }}
                  onPress={() => settingsProvider.set(p() as LlmProvider)}
                  class="px-2"
                  style={{ height: 28, borderRadius: 8, justifyContent: "center", backgroundColor: provider() === p() ? tokens().primary : tokens().secondary }}
                >
                  <Text style={{ color: provider() === p() ? tokens()["primary-foreground"] : tokens()["secondary-foreground"], fontSize: 12 }}>{p()}</Text>
                </Pressable>
              )}
            </Each>
          </View>
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>Model (empty uses the provider default)</Text>
          <Input value={settingsModel()} onValueChange={(v: string) => settingsModel.set(v)} accessibilityLabel="LLM model" placeholder={provider() === "pi" ? "pi default" : "model id"} />
          <If when={table().rows.length > 0}>
            <View class="flex-row items-center gap-2">
              <Text class="flex-1" style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>
                Models
              </Text>
              <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>
                {settingsModel() ? `${settingsModel()} chosen` : "Provider default"}
              </Text>
            </View>
            <View
              style={{
                height: 180,
                borderWidth: 1,
                borderColor: tokens().border,
                borderRadius: 8,
                backgroundColor: tokens().card,
                overflow: "hidden",
              }}
            >
              <DataTable
                accessibilityLabel="pi models"
                columns={table().columns.slice(0, 3).map((key, i) => ({
                  key,
                  title: key,
                  width: i === 0 ? 104 : i === 1 ? 150 : 64,
                  grow: i === 1 ? 1 : null,
                  align: i === 1 || i === 0 ? "start" : "end",
                }))}
                data={table().rows}
                style={{ flex: 1 }}
                fontSize={12}
                rowHeight={26}
                headerHeight={24}
                stripe
                resizableColumns={false}
                movableColumns={false}
                horizontalScrollbar={false}
                selection={selectedRow()}
                onSelectionChange={(selection: { row?: number | null } | null) => {
                  const at = selection?.row;
                  if (at === null || at === undefined) return;
                  const model = table().rows[at]?.[modelKey()];
                  if (model) settingsModel.set(model);
                }}
              />
            </View>
          </If>
          <If when={provider() !== "pi"}>
            <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>Base URL (empty uses the provider default)</Text>
            <Input value={settingsBaseUrl()} onValueChange={(v: string) => settingsBaseUrl.set(v)} accessibilityLabel="LLM base URL" />
          </If>
          <If when={provider() !== "pi" && provider() !== "ollama"}>
            <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>API key (stored in the system keychain)</Text>
            <Input value={settingsKey()} onValueChange={(v: string) => settingsKey.set(v)} accessibilityLabel="LLM API key" masked />
          </If>
          <If when={provider() === "pi"}>
            <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>The pi provider runs the local pi CLI with your pi login. No key is stored here.</Text>
          </If>
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 11 }}>Vault folder for this Space (relative to the app data directory; empty uses vault/)</Text>
          <Input value={settingsVaultPath()} onValueChange={(v: string) => settingsVaultPath.set(v)} accessibilityLabel="Vault path" placeholder="vault" />
          <Text style={{ color: tokens()["muted-foreground"], fontSize: 10 }}>{root()}</Text>
          <If when={llmError() !== "" || vaultError() !== ""}>
            <Text style={{ color: tokens().destructive, fontSize: 11 }}>{llmError() || vaultError()}</Text>
          </If>
          <If when={settingsStatus() !== ""}>
            <Text style={{ color: tokens().success, fontSize: 11 }}>{settingsStatus()}</Text>
          </If>
          <View class="flex-row justify-end gap-2">
            <TextButton label="Cancel settings" text="Cancel" onPress={() => settingsOpen.set(false)} />
            <TextButton
              label="Save settings"
              text="Save"
              primary
              onPress={() => {
                saveLlmSettings({ provider: provider(), model: settingsModel(), baseUrl: settingsBaseUrl() });
                if (provider() !== "pi" && provider() !== "ollama" && settingsKey().trim()) {
                  void writeApiKey(provider(), settingsKey());
                }
                setVaultPath(settingsVaultPath());
                openVault();
                settingsStatus.set("Saved");
                settingsOpen.set(false);
              }}
            />
          </View>
        </View>
      </DialogContent>
    </Dialog>
  );
}
