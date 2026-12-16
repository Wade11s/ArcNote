// Shared chrome for non-web panes: a 30px header with a title and a close button, matching the
// web pane header.
import { Text, View, type JSX } from "nsh";
import { Icon, Pressable } from "shadcn-nsh";

import { closePane, space } from "../app/store";
import { tokens } from "../ui/tokens";
import { X } from "../ui/icons";

function splitAccent(): string {
  const t = tokens() as Record<string, string>;
  const theme = space().split.theme;
  return (theme && t[theme]) || t["muted-foreground"];
}

export function PaneShell(props: {
  paneId: string;
  title: string;
  canClose: boolean;
  actions?: () => JSX.Element;
  children?: JSX.Element;
}) {
  return (
    <View testID={`pane-${props.paneId}`} class="flex-1 flex-col" style={{ minWidth: 0, backgroundColor: tokens().background }}>
      <View
        class="flex-row items-center gap-2 px-3"
        style={{ height: 30, backgroundColor: tokens().card, borderBottomWidth: 1, borderBottomColor: splitAccent(), flexShrink: 0 }}
      >
        <Text class="flex-1" style={{ color: splitAccent(), fontSize: 11, fontWeight: 600, numberOfLines: 1, textOverflow: "ellipsis" }}>
          {props.title}
        </Text>
        {props.actions ? props.actions() : null}
        <If when={props.canClose}>
          <Pressable
            accessibilityLabel="Close pane"
            onPress={() => closePane(props.paneId)}
            class="items-center justify-center"
            style={{ width: 20, height: 20, borderRadius: 6 }}
          >
            <Icon icon={X} size={12} tint={tokens()["muted-foreground"]} />
          </Pressable>
        </If>
      </View>
      <View class="flex-1" style={{ minHeight: 0 }}>
        {props.children}
      </View>
    </View>
  );
}

/** A small text action in the pane header or a row. */
export function TextButton(props: { label: string; text: string; onPress: () => void; disabled?: boolean; primary?: boolean }) {
  return (
    <Pressable
      accessibilityLabel={props.label}
      onPress={props.onPress}
      disabled={props.disabled}
      class="items-center justify-center px-2"
      style={{
        height: 24,
        borderRadius: 6,
        backgroundColor: props.primary ? tokens().primary : tokens().secondary,
        opacity: props.disabled ? 0.5 : 1,
      }}
    >
      <Text style={{ color: props.primary ? tokens()["primary-foreground"] : tokens()["secondary-foreground"], fontSize: 11, fontWeight: 600 }}>
        {props.text}
      </Text>
    </Pressable>
  );
}
