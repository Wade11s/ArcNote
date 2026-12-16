// The Settings dialog: LLM provider, model, base URL and API key (in the platform secret store),
// the Vault path for the active Space, and the pi model list.
import { computed, signal, Text, View } from "nsh";
import { Dialog, DialogContent, Input, Pressable } from "shadcn-nsh";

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

export function SettingsDialog() {
  const provider = computed(() => settingsProvider());
  const models = computed(() => (provider() === "pi" ? piModels().slice(0, 12) : []));
  const root = computed(() => vaultRoot());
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
          <If when={models().length > 0}>
            <View class="flex-row flex-wrap gap-1">
              <Each of={models()}>
                {(m) => (
                  <Pressable accessibilityLabel={`Use model ${m()}`} onPress={() => settingsModel.set(m())} class="px-2" style={{ height: 22, borderRadius: 999, backgroundColor: tokens()["wiki-tag"], justifyContent: "center" }}>
                    <Text style={{ color: tokens().foreground, fontSize: 10 }}>{m()}</Text>
                  </Pressable>
                )}
              </Each>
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
