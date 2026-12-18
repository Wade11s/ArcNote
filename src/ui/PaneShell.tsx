// Shared chrome for non-web panes. The title owns its row so actions never consume its width.
import { computed, Text, View, type JSX } from "nsh";
import { Icon, Pressable } from "shadcn-nsh";

import { closePane, space } from "../app/store";
import { splitAccentColor, tokens } from "../ui/tokens";
import { X } from "../ui/icons";

export function PaneShell(props: {
  paneId: string;
  title: string;
  canClose: boolean;
  actions?: () => JSX.Element;
  children?: JSX.Element;
}) {
  const splitTheme = computed(() => space().split.theme);
  const accent = computed(() => splitAccentColor(splitTheme()));
  return (
    <View testID={`pane-${props.paneId}`} class="flex-1 flex-col" style={{ minWidth: 0, backgroundColor: tokens().background }}>
      <View
        testID={`pane-header-${props.paneId}`}
        class="flex-col"
        style={{ backgroundColor: tokens().card, borderBottomWidth: 1, borderBottomColor: accent() ?? tokens().border, flexShrink: 0 }}
      >
        <View class="flex-row items-center gap-2 px-3" style={{ height: 32, flexShrink: 0 }}>
          <Text
            class="flex-1"
            style={{ color: accent() ?? tokens().foreground, fontSize: 12, fontWeight: 600, numberOfLines: 1, textOverflow: "ellipsis", minWidth: 0 }}
          >
            {props.title}
          </Text>
          <View class="items-center justify-center" style={{ width: 24, height: 24, flexShrink: 0 }}>
            <If when={props.canClose}>
              <Pressable
                accessibilityLabel="Close pane"
                onPress={() => closePane(props.paneId)}
                class="items-center justify-center"
                style={{ width: 24, height: 24, borderRadius: 6 }}
                hoverStyle={{ backgroundColor: tokens().accent }}
                activeStyle={{ backgroundColor: tokens().accent, opacity: 0.8 }}
                focusVisibleStyle={{ outlineWidth: 3, outlineColor: tokens().ring, outlineStyle: "solid", outlineOffset: 1 }}
              >
                <Icon icon={X} size={14} tint={tokens()["muted-foreground"]} />
              </Pressable>
            </If>
          </View>
        </View>
        {props.actions ? (
          <View class="flex-row flex-wrap items-center gap-1 px-3 pb-1" style={{ flexShrink: 0 }}>
            {props.actions()}
          </View>
        ) : null}
      </View>
      <View class="flex-1" style={{ minWidth: 0, minHeight: 0 }}>
        {props.children}
      </View>
    </View>
  );
}
