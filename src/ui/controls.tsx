// Shared page controls. Every interactive control exposes its focus to the evidence drives and
// uses the same selected, loading, disabled, hover, pressed, and keyboard states.
import { reduceMotion, Scroll, Text, View, type JSX, type ViewStyle } from "nsh";
import { Icon, Pressable, Spinner, type IconNode } from "shadcn-nsh";

import { diagFocus } from "./diag";
import { control, motion, motionDuration, radius, typeScale } from "./scales";
import { focusRing, tokens } from "./tokens";
import { compactDensity } from "./variant";

export function TextButton(props: {
  label: string;
  text: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
  selected?: boolean;
  loading?: boolean;
  destructive?: boolean;
  compact?: boolean;
}) {
  const inactive = () => !!props.disabled || !!props.loading;
  const fill = () => {
    if (props.destructive) return tokens().destructive;
    if (props.primary) return tokens().primary;
    if (props.selected) return tokens().accent;
    return tokens().secondary;
  };
  const ink = () => (props.destructive || props.primary ? tokens()["primary-foreground"] : tokens().foreground);
  return (
    <View onFocusIn={() => diagFocus(props.label)} style={{ flexShrink: 0 }}>
      <Pressable
        accessibilityLabel={props.label}
        accessibilityState={{ selected: !!props.selected, busy: !!props.loading, disabled: inactive() }}
        onPress={props.onPress}
        disabled={inactive()}
        class="flex-row items-center justify-center gap-1 px-2"
        style={{
          minHeight: props.compact || compactDensity() ? control.xs : control.sm,
          maxWidth: props.compact ? 160 : 220,
          borderRadius: radius.sm,
          borderWidth: 1,
          borderColor: props.selected ? tokens().primary : "transparent",
          backgroundColor: fill(),
          opacity: inactive() ? 0.55 : 1,
          flexShrink: 0,
          transitionProperty: "background-color, opacity",
          transitionDuration: motionDuration(motion.hover),
        }}
        hoverStyle={inactive() ? {} : { backgroundColor: props.primary || props.destructive ? fill() : tokens().accent, opacity: 0.9 }}
        activeStyle={inactive() || reduceMotion() ? { opacity: 0.85 } : { backgroundColor: fill(), transform: [{ scale: motion.pressScale }] }}
        focusVisibleStyle={focusRing(1)}
      >
        {props.loading ? <Spinner diameter={12} tint={ink()} /> : null}
        <Text style={{ color: ink(), ...typeScale.caption, fontWeight: 600, numberOfLines: 1, textOverflow: "ellipsis" }}>{props.text}</Text>
      </Pressable>
    </View>
  );
}

export function ListRow(props: {
  label: string;
  accessibilityLabel?: string;
  detail?: string;
  icon?: IconNode;
  onPress: () => void;
  selected?: boolean;
}) {
  const label = props.accessibilityLabel ?? props.label;
  return (
    <View onFocusIn={() => diagFocus(label)} style={{ flexShrink: 0, minWidth: 0 }}>
      <Pressable
        accessibilityLabel={label}
        accessibilityState={{ selected: !!props.selected }}
        onPress={props.onPress}
        class="flex-row items-center gap-2 px-2"
        style={{
          minHeight: compactDensity() ? control.sm : control.md,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: props.selected ? tokens().primary : "transparent",
          backgroundColor: props.selected ? tokens().accent : "transparent",
          transitionProperty: "background-color",
          transitionDuration: motionDuration(motion.hover),
        }}
        hoverStyle={{ backgroundColor: tokens().accent }}
        activeStyle={{ backgroundColor: tokens().accent, opacity: 0.85 }}
        focusVisibleStyle={focusRing(1)}
      >
        {props.icon ? <Icon icon={props.icon} size={15} tint={tokens()["muted-foreground"]} /> : null}
        <Text class="flex-1" style={{ color: tokens().foreground, ...typeScale.small, numberOfLines: 1, textOverflow: "ellipsis", minWidth: 0 }}>{props.label}</Text>
        {props.detail ? <Text style={{ color: tokens()["muted-foreground"], ...typeScale.caption, maxWidth: 140, numberOfLines: 1, textOverflow: "ellipsis", flexShrink: 0 }}>{props.detail}</Text> : null}
      </Pressable>
    </View>
  );
}

export function SectionLabel(props: { label: string; count?: number }) {
  return (
    <View class="flex-row items-center gap-2" style={{ minHeight: 20 }}>
      <Text role="header" style={{ color: tokens()["muted-foreground"], ...typeScale.caption, fontWeight: 600 }}>{props.label}</Text>
      {props.count !== undefined ? <Text style={{ color: tokens()["muted-foreground"], ...typeScale.caption }}>{props.count}</Text> : null}
    </View>
  );
}

export function PageTitle(props: { title: string; detail?: string; fill?: boolean }) {
  return (
    <View class="flex-col gap-1" style={{ flexGrow: props.fill ? 1 : 0, minWidth: 0 }}>
      <View class="flex-row items-center gap-2">
        <Text class="flex-1" style={{ color: tokens().foreground, ...typeScale.section, fontWeight: 600, numberOfLines: 2, minWidth: 0 }}>{props.title}</Text>
      </View>
      {props.detail ? <Text style={{ color: tokens()["muted-foreground"], ...typeScale.caption }}>{props.detail}</Text> : null}
    </View>
  );
}

export function Card(props: { children: JSX.Element; style?: ViewStyle }) {
  return (
    <View
      class="flex-col gap-2 rounded-xl border p-3"
      style={[{ backgroundColor: tokens().card, borderColor: tokens().input }, props.style ?? null]}
    >
      {props.children}
    </View>
  );
}

export function EmptyState(props: { icon?: IconNode; title: string; body: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View class="flex-1 items-center justify-center gap-2 p-6" style={{ minHeight: 120 }}>
      {props.icon ? <Icon icon={props.icon} size={24} tint={tokens()["muted-foreground"]} /> : null}
      <Text style={{ color: tokens().foreground, ...typeScale.reading, fontWeight: 600, textAlign: "center" }}>{props.title}</Text>
      <Text style={{ color: tokens()["muted-foreground"], ...typeScale.small, textAlign: "center", maxWidth: 360 }}>{props.body}</Text>
      {props.actionLabel && props.onAction ? <TextButton label={`${props.actionLabel} from empty state`} text={props.actionLabel} primary onPress={props.onAction} /> : null}
    </View>
  );
}

export function Notice(props: { tone: "error" | "success" | "info"; text: string; actionLabel?: string; onAction?: () => void }) {
  const color = () => props.tone === "error" ? tokens().destructive : props.tone === "success" ? tokens().success : tokens().info;
  return (
    <View role="alert" class="flex-row flex-wrap items-center gap-2 rounded-lg border px-3 py-2" style={{ borderColor: color(), backgroundColor: tokens().card }}>
      <Text class="flex-1" style={{ color: color(), ...typeScale.caption, minWidth: 120 }}>{props.text}</Text>
      {props.actionLabel && props.onAction ? <TextButton label={props.actionLabel} text={props.actionLabel} onPress={props.onAction} compact /> : null}
    </View>
  );
}

export function PageScroll(props: { children: JSX.Element; compact?: boolean; testID?: string }) {
  return <Scroll testID={props.testID} class="flex-1" contentClass={props.compact ? "gap-2 p-2" : "gap-3 p-4"} style={{ backgroundColor: tokens().background }}>{props.children}</Scroll>;
}
