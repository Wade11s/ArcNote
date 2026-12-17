// Shared chrome for non-web panes. The title owns its row so actions never consume its width.
import { computed, reduceMotion, Text, View, type JSX } from "nsh";
import { Icon, Pressable } from "shadcn-nsh";

import { closePane, space } from "../app/store";
import { tokens } from "../ui/tokens";
import { X } from "../ui/icons";

export function PaneShell(props: {
  paneId: string;
  title: string;
  canClose: boolean;
  actions?: () => JSX.Element;
  children?: JSX.Element;
}) {
  const splitTheme = computed(() => space().split.theme);
  const accent = computed(() => {
    const theme = splitTheme();
    return theme ? tokens()[theme] : null;
  });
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
            style={{ color: tokens().foreground, fontSize: 12, fontWeight: 600, numberOfLines: 1, textOverflow: "ellipsis", minWidth: 0 }}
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

/** A compact text action with shared selected, loading, hover, pressed, and focus states. */
export function TextButton(props: {
  label: string;
  text: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
  selected?: boolean;
  loading?: boolean;
  destructive?: boolean;
}) {
  const inactive = () => !!props.disabled || !!props.loading;
  const fill = () => {
    if (props.destructive) return tokens().destructive;
    if (props.primary) return tokens().primary;
    if (props.selected) return tokens().accent;
    return tokens().secondary;
  };
  const ink = () => {
    if (props.destructive || props.primary) return tokens()["primary-foreground"];
    return tokens().foreground;
  };
  return (
    <Pressable
      accessibilityLabel={props.label}
      accessibilityState={{ selected: !!props.selected, busy: !!props.loading, disabled: inactive() }}
      onPress={props.onPress}
      disabled={inactive()}
      class="items-center justify-center px-2"
      style={{
        minHeight: 28,
        borderRadius: 6,
        backgroundColor: fill(),
        opacity: inactive() ? 0.55 : 1,
        flexShrink: 0,
        transitionProperty: "background-color, opacity",
        transitionDuration: reduceMotion() ? 0 : 120,
      }}
      hoverStyle={inactive() ? {} : { backgroundColor: props.primary ? tokens().primary : props.destructive ? tokens().destructive : tokens().accent, opacity: 0.9 }}
      activeStyle={inactive() || reduceMotion() ? { opacity: 0.85 } : { backgroundColor: props.primary ? tokens().primary : props.destructive ? tokens().destructive : tokens().accent, transform: [{ scale: 0.97 }] }}
      focusVisibleStyle={{ outlineWidth: 3, outlineColor: tokens().ring, outlineStyle: "solid", outlineOffset: 1 }}
    >
      <Text style={{ color: ink(), fontSize: 12, fontWeight: 600, numberOfLines: 1 }}>
        {props.text}
      </Text>
    </Pressable>
  );
}
