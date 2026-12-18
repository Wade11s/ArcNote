// The address bar: unfocused it shows the domain and page title; focused it becomes an input that
// takes a URL or a search query, with suggestions from open tabs and history. The suggestion list
// is an Overlay, not a view inside the bar: the 52pt toolbar would clip it.
import { computed, Overlay, signal, Text, View } from "nsh";
import type { ViewRef } from "nsh";
import { Icon, Input, Pressable } from "shadcn-nsh";

import { navigate, nav, setActiveTab, space } from "../app/store";
import { browserState } from "../app/store";
import { domainOf, tabKind, tabTarget, tabTitle } from "../app/model";
import { focusRing, tokens } from "../ui/tokens";
import { motion, motionDuration } from "../ui/scales";
import { Globe, History, Search } from "../ui/icons";
import { resolveDraft, suggestionRows, type Suggestion } from "./suggest";
import { diagFocus } from "../ui/diag";

export const omniboxFocus = signal(false);
export const omniboxDraft = signal("");

let inputRef: ViewRef | undefined;
const barRef = signal<ViewRef | undefined>(undefined);
const barWidth = signal(0);
/** How long a blur waits for a suggestion's press to land before it drops the draft. */
const BLUR_GRACE_MS = 150;
let blurTimer: number | undefined;

export function focusOmnibox() {
  clearTimeout(blurTimer);
  omniboxDraft.set(nav()?.url ?? "");
  omniboxFocus.set(true);
  setTimeout(() => inputRef?.focus(), 0);
}

/** Drops the draft and goes back to the address the page is on. */
export function cancelOmnibox() {
  clearTimeout(blurTimer);
  omniboxDraft.set("");
  omniboxFocus.set(false);
}

export function blurOmnibox() {
  cancelOmnibox();
}

function run(row: Suggestion) {
  if (row.id.startsWith("tab:")) setActiveTab(row.id.slice(4));
  else if (row.id.startsWith("url:")) navigate(row.id.slice(4));
  else navigate(row.detail);
}

function commit(text: string) {
  const decision = resolveDraft(text, rows());
  if (decision.kind === "row") run(decision.row);
  else if (decision.kind === "navigate") navigate(decision.address);
  cancelOmnibox();
}

const rows = computed<Suggestion[]>(() =>
  suggestionRows({
    draft: omniboxDraft(),
    tabs: space().tabs.map((tab) => ({
      id: tab.id,
      label: tabTitle(tab),
      target: tabTarget(tab),
    })),
    history: browserState().history,
  }),
);

const rowIcon = (row: Suggestion) => (row.kind === "search" ? Search : row.kind === "history" ? History : Globe);

export function Omnibox() {
  const p = computed(() => nav());
  const focused = computed(() => omniboxFocus());
  const list = computed(() => (focused() ? rows() : []));
  return (
    <View
      class="flex-1"
      style={{ position: "relative" }}
      ref={(r: ViewRef) => barRef.set(r)}
      onLayout={(e: { bounds: { size: { width: number } } }) => barWidth.set(e.bounds.size.width)}
    >
      <If
        when={focused()}
        else={
          <Pressable
            accessibilityLabel="Address bar"
            accessibilityHint="Opens the address bar to type a URL or a search"
            onPress={() => focusOmnibox()}
            scale={1}
            class="flex-row items-center gap-2 px-3"
            style={{
              height: 32,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: "transparent",
              backgroundColor: tokens()["browser-address"],
              transitionProperty: "border-color",
              transitionDuration: motionDuration(motion.hover),
            }}
            hoverStyle={{ borderColor: tokens()["browser-chrome-border"] }}
            activeStyle={{ borderColor: tokens()["browser-chrome-muted"] }}
            focusVisibleStyle={focusRing(2)}
          >
            <Text
              style={{ color: tokens()["browser-address-foreground"], fontSize: 13, numberOfLines: 1 }}
            >
              {domainOf(p()?.url ?? "")}
            </Text>
            <If when={barWidth() >= 180}>
              <Text
                class="flex-1"
                style={{ color: tokens()["browser-chrome-muted"], fontSize: 12, numberOfLines: 1, textOverflow: "ellipsis" }}
              >
                {p()?.title ?? ""}
              </Text>
            </If>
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
          accessibilityHint="Return opens the address. Escape puts the current address back"
          onFocus={() => diagFocus("Address")}
          submitBehavior="submit"
          class="w-full"
          style={{
            height: 32,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: tokens()["browser-chrome-border"],
            backgroundColor: tokens()["browser-address"],
            color: tokens()["browser-address-foreground"],
            placeholderColor: tokens()["browser-chrome-muted"],
            // The near-white address ink needs a selection that stays dark in both appearances;
            // `primary` is near-white in Dark, so the selection takes the chrome accent.
            selectionColor: tokens()["browser-add"],
            caretColor: tokens()["browser-address-foreground"],
            fontSize: 13,
            transitionProperty: "border-color",
            transitionDuration: motionDuration(motion.hover),
          }}
          onSubmit={(e: { text: string }) => {
            commit(e.text);
          }}
          onBlur={() => {
            clearTimeout(blurTimer);
            blurTimer = setTimeout(() => {
              if (omniboxFocus()) cancelOmnibox();
            }, BLUR_GRACE_MS);
          }}
        />
      </If>
      <If when={list().length > 0}>
        <Overlay
          anchor={barRef()}
          placement="bottom"
          align="start"
          offset={4}
          margin={8}
          onPressOutside={() => cancelOmnibox()}
          onCancel={() => cancelOmnibox()}
        >
          <View
            testID="omnibox-suggestions"
            accessibilityLabel="Address suggestions"
            role="list"
            style={{
              width: barWidth() || 420,
              backgroundColor: tokens().popover,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: tokens().border,
              padding: 4,
              gap: 2,
            }}
          >
            <Each of={list()}>
              {(row) => (
                <Pressable
                  testID={`omnibox-row-${row().kind}`}
                  accessibilityLabel={row().label}
                  accessibilityHint={row().detail}
                  role="button"
                  scale={1}
                  onPressDown={() => clearTimeout(blurTimer)}
                  onPress={() => { run(row()); cancelOmnibox(); }}
                  class="flex-row items-center gap-2 px-2"
                  style={{
                    height: 32,
                    borderRadius: 6,
                    transitionProperty: "background-color",
                    transitionDuration: motionDuration(motion.hover),
                  }}
                  hoverStyle={{ backgroundColor: tokens().accent }}
                  activeStyle={{ backgroundColor: tokens().secondary }}
                  focusVisibleStyle={focusRing(1)}
                >
                  <Icon icon={rowIcon(row())} size={14} tint={tokens()["muted-foreground"]} />
                  <Text class="flex-1" style={{ color: tokens().foreground, fontSize: 13, numberOfLines: 1, textOverflow: "ellipsis" }}>
                    {row().label}
                  </Text>
                  <Text style={{ color: tokens()["muted-foreground"], fontSize: 11, numberOfLines: 1 }}>
                    {row().note}
                  </Text>
                </Pressable>
              )}
            </Each>
          </View>
        </Overlay>
      </If>
    </View>
  );
}
