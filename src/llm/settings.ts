// LLM settings: provider, model, base URL and API keys. The default provider is the local pi CLI.
// API keys live in the platform secret store through nsh-secure-storage.
import { signal, Storage } from "nsh";
import { Llm, type LlmRequest, type LlmResponse } from "arcnote-llm";
import { fixture } from "../fixture/config";
import { fakeCompleteJson } from "./fake";
import { SecureStorage } from "nsh-secure-storage";
import { rustBackend } from "nsh-secure-storage/rust";

export type LlmProvider = "pi" | "openai" | "anthropic" | "ollama";

export interface LlmSettings {
  provider: LlmProvider;
  model: string;
  baseUrl: string;
}

export const llmSettings = signal<LlmSettings>({ provider: "pi", model: "", baseUrl: "" });
export const llmError = signal("");
export const llmBusy = signal(false);

const SETTINGS_KEY = "arcnote.llm.settings";

export function hydrateLlmSettings() {
  Storage.getItem(SETTINGS_KEY)
    .then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw) as Partial<LlmSettings>;
        const provider: LlmProvider = parsed.provider === "openai" || parsed.provider === "anthropic" || parsed.provider === "ollama" ? parsed.provider : "pi";
        llmSettings.set({ provider, model: parsed.model ?? "", baseUrl: parsed.baseUrl ?? "" });
      } catch {
        // keep defaults on a malformed value
      }
    })
    .catch(() => {});
}

export function saveLlmSettings(next: LlmSettings) {
  llmSettings.set(next);
  Storage.setItem(SETTINGS_KEY, JSON.stringify(next)).catch(() => {});
}

let secure: SecureStorage | null = null;
let secureReady = false;
function store(): SecureStorage {
  if (!secure) {
    try {
      secure = new SecureStorage({ backend: rustBackend });
      secureReady = true;
    } catch {
      secure = SecureStorage.memory();
      secureReady = false;
    }
  }
  return secure;
}

const keyFor = (provider: LlmProvider) => `llm.${provider}.key`;

export async function readApiKey(provider: LlmProvider): Promise<string> {
  if (provider === "pi" || provider === "ollama") return "";
  try {
    return (await store().read({ key: keyFor(provider) })) ?? "";
  } catch {
    return "";
  }
}

export async function writeApiKey(provider: LlmProvider, value: string): Promise<void> {
  if (provider === "pi" || provider === "ollama") return;
  try {
    await store().write({ key: keyFor(provider), value: value.trim() ? value.trim() : null });
  } catch (e) {
    llmError.set(`Could not save the key: ${String(e)}`);
  }
}

export async function complete(system: string, prompt: string, timeoutMs?: number): Promise<string> {
  const s = llmSettings();
  const request: LlmRequest = {
    provider: s.provider,
    model: s.model.trim() ? s.model.trim() : null,
    apiKey: (await readApiKey(s.provider)) || null,
    baseUrl: s.baseUrl.trim() ? s.baseUrl.trim() : null,
    system,
    prompt,
    maxTokens: null,
    temperature: null,
    timeoutMs: timeoutMs ?? 180000,
  };
  const response: LlmResponse = await Llm.complete(request);
  return response.text;
}

export async function completeJson(system: string, prompt: string, timeoutMs?: number): Promise<unknown> {
  const fake = fixture();
  if (fake?.fakeLlm) {
    return JSON.parse(await fakeCompleteJson(system, prompt, fake.llmDelayMs ?? 0));
  }
  const request = async () => Llm.completeJson({
    provider: llmSettings().provider,
    model: llmSettings().model.trim() ? llmSettings().model.trim() : null,
    apiKey: (await readApiKey(llmSettings().provider)) || null,
    baseUrl: llmSettings().baseUrl.trim() ? llmSettings().baseUrl.trim() : null,
    system,
    prompt,
    maxTokens: null,
    temperature: null,
    timeoutMs: timeoutMs ?? 180000,
  });
  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return JSON.parse(await request());
    } catch (e) {
      lastError = String(e);
    }
  }
  throw new Error(lastError);
}

export function piModels(): string[] {
  try {
    return Llm.piModels();
  } catch {
    return [];
  }
}
