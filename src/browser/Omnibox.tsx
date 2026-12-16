// The address bar: unfocused it shows the domain and page title; focused it becomes an input that
// takes a URL or a search query, with suggestions from history and open tabs.
import { computed, signal, Text, View } from "nsh";
import { Input, Pressable } from "shadcn-nsh";
import type { ViewRef } from "nsh";

import { browserState, navigate, nav, setActiveTab, space } from "../app/store";
import { domainOf, searchUrl, tabKind, tabTarget, tabTitle } from "../app/model";
import { tokens } from "../ui/tokens";
import { Globe, Search } from "../ui/icons";

export const omniboxFocus = signal(false);
export const omniboxDraft = signal("");
let inputRef: ViewRef | undefined;

export function focusOmnibox() {
  const p = nav();
  omniboxDraft.set(p?.url ?? "");
  omniboxFocus.set(true);
  setTimeout(() => inputRef?.focus(), 0);
}

export function blurOmnibox() {
  omniboxFocus.set(false);
}

let committing = false;
function commit(text: string) {
  if (committing) return;
  committing = true;
  setTimeout(() => { committing = false; }, 0);
  const value = text.trim();
  if (value) {
    const match = suggestions().find(
      (x) => x.kind !== "search" && (x.detail === value || x.label === value),
    );
    if (match) match.run();
    else navigate(value);
  }
  omniboxFocus.set(false);
}

interface Suggestion {
  kind: "history" | "tab" | "search";
  label: string;
  detail: string;
  run: () => void;
}

const suggestions = computed<Suggestion[]>(() => {
  const q = omniboxDraft().trim().toLowerCase();
  const s = browserState();
  const sp = space();
  const out: Suggestion[] = [];
  const seen = new Set<string>();
  for (const tab of sp.tabs) {
    const label = tabTitle(tab);
    const target = tabTarget(tab);
    if (!q || label.toLowerCase().includes(q) || target.toLowerCase().includes(q)) {
      const key = `${tabKind(tab)}:${target}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ kind: "tab", label, detail: target, run: () => setActiveTab(tab.id) });
    }
  }
  for (const h of s.history) {
    if (out.length >= 6) break;
    if (seen.has(h.url)) continue;
    const label = h.title || domainOf(h.url);
    if (!q || label.toLowerCase().includes(q) || h.url.toLowerCase().includes(q)) {
      seen.add(h.url);
      out.push({ kind: "history", label, detail: h.url, run: () => navigate(h.url) });
    }
  }
  if (q) {
    out.push({ kind: "search", label: `Search for “${omniboxDraft().trim()}”`, detail: searchUrl(omniboxDraft().trim()), run: () => navigate(searchUrl(omniboxDraft().trim())) });
  }
  return out.slice(0, 8);
});

export function Omnibox() {
  const p = computed(() => nav());
  const focused = computed(() => omniboxFocus());
  return (
    <View class="flex-1" style={{ position: "relative" }}>
      <If
        when={focused()}
        else={
          <Pressable
            accessibilityLabel="Address bar"
            onPress={() => focusOmnibox()}
            class="flex-row items-center gap-2 px-3"
            style={{
              height: 32,
              borderRadius: 8,
              backgroundColor: tokens()["browser-address"],
            }}
          >
            <Text
              style={{ color: tokens()["browser-address-foreground"], fontSize: 13, numberOfLines: 1 }}
            >
              {domainOf(p()?.url ?? "")}
            </Text>
            <Text
              class="flex-1"
              style={{ color: tokens()["browser-chrome-muted"], fontSize: 12, numberOfLines: 1, textOverflow: "ellipsis" }}
            >
              {p()?.title ?? ""}
            </Text>
          </Pressable>
        }
      >
        <Input
          ref={(r: ViewRef) => { inputRef = r; }}
          autoFocus
          selectTextOnFocus
          value={omniboxDraft()}
          onValueChange={(v: string) => omniboxDraft.set(v)}
          placeholder="Search or enter a URL"
          accessibilityLabel="Address"
          class="w-full"
          style={{
            height: 32,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: tokens()["browser-chrome-border"],
            backgroundColor: tokens()["browser-address"],
            color: tokens()["browser-address-foreground"],
            placeholderColor: tokens()["browser-chrome-muted"],
            fontSize: 13,
          }}
          onSubmit={(e: { text: string }) => {
            commit(e.text);
          }}
          onBlur={() => {
            if (omniboxFocus()) commit(omniboxDraft());
          }}
        />
      </If>
      <If when={focused() && suggestions().length > 0}>
        <View
          style={{
            position: "absolute",
            top: 36,
            left: 0,
            right: 0,
            zIndex: 50,
            backgroundColor: tokens().popover,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: tokens().border,
            padding: 4,
            gap: 2,
          }}
        >
          <Each of={suggestions()}>
            {(s) => (
              <Pressable
                accessibilityLabel={s().label}
                onPress={() => { s().run(); blurOmnibox(); }}
                class="flex-row items-center gap-2 px-2"
                style={{ height: 32, borderRadius: 6 }}
              >
                <If when={s().kind === "search"} else={<View style={{ width: 14 }} />}>
                  <SearchGlyph />
                </If>
                <Text class="flex-1" style={{ color: tokens().foreground, fontSize: 13, numberOfLines: 1, textOverflow: "ellipsis" }}>
                  {s().label}
                </Text>
                <Text style={{ color: tokens()["muted-foreground"], fontSize: 11, numberOfLines: 1 }}>
                  {s().kind === "tab" ? "Tab" : s().kind === "history" ? "History" : ""}
                </Text>
              </Pressable>
            )}
          </Each>
        </View>
      </If>
    </View>
  );
}

function SearchGlyph() {
  return <GlobeGlyph />;
}

function GlobeGlyph() {
  return <View style={{ width: 14, height: 14 }} />;
}
