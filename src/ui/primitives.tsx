// The app's compositions over shadcn-nsh: a chrome icon button, a sidebar row, a section label.
// Library components stay the controls; these only apply the Dia chrome tokens the library's
// theme contract has no role for (dark toolbar ink on the toolbar, sidebar pills on the gradient).
import { reduceMotion, Text, View } from "nsh";
import { Icon, Pressable } from "shadcn-nsh";
import type { IconNode } from "shadcn-nsh";

import { focusRing, sidebarFocusRing, tokens } from "./tokens";
import { motion, motionDuration } from "./scales";
import { compactDensity } from "./variant";

/**
 * An icon-only toolbar button in the chrome ink. Icon-only controls always carry a label.
 *
 * The hover and press washes are chrome tokens, not the library's `accent` fill: the toolbar is
 * dark in both appearances, so a pale fill would erase the near-white icon. Press sinks to 95%
 * unless reduced motion is on (THEME section 7) and takes the same wash, which reads deeper once
 * the button shrinks.
 */
export function ChromeIconButton(props: {
  label: string;
  icon: IconNode;
  onPress: () => void;
  disabled?: boolean;
  size?: number;
}) {
  const side = props.size ?? 28;
  const wash = () => tokens()["browser-chrome-border"];
  return (
    <Pressable
      accessibilityLabel={props.label}
      onPress={props.onPress}
      disabled={props.disabled}
      accessibilityState={{ disabled: !!props.disabled }}
      scale={reduceMotion() ? 1 : 0.95}
      class="items-center justify-center"
      style={{
        width: side,
        height: side,
        borderRadius: 8,
        backgroundColor: "transparent",
        opacity: props.disabled ? 0.45 : 1,
        transitionProperty: "background-color",
        transitionDuration: motionDuration(motion.hover),
      }}
      hoverStyle={props.disabled ? undefined : { backgroundColor: wash() }}
      activeStyle={props.disabled ? undefined : { backgroundColor: wash() }}
      focusVisibleStyle={focusRing(2)}
    >
      <Icon icon={props.icon} size={16} tint={tokens()["browser-chrome-foreground"]} />
    </Pressable>
  );
}

/** An icon drawn in the chrome foreground; for inline glyphs inside buttons and the address bar. */
export function ChromeIcon(props: { icon: IconNode; size?: number; muted?: boolean }) {
  return <Icon icon={props.icon} size={props.size ?? 16} tint={props.muted ? tokens()["browser-chrome-muted"] : tokens()["browser-chrome-foreground"]} />;
}

/** A sidebar row: 28px or 32px high by density, 8px radius, a light pill when selected, a quieter wash on hover. */
export function SidebarRow(props: {
  label: string;
  detail?: string;
  icon?: IconNode;
  selected?: boolean;
  fill?: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      testID={props.testID}
      onPress={props.onPress}
      accessibilityLabel={props.label}
      accessibilityState={{ selected: !!props.selected }}
      scale={1}
      class="flex-row items-center gap-2 px-2"
      style={{
        flex: props.fill ? 1 : undefined,
        height: compactDensity() ? 28 : 32,
        borderRadius: 8,
        backgroundColor: props.selected ? tokens()["browser-sidebar-selected"] : "transparent",
        transitionProperty: "background-color",
        transitionDuration: motionDuration(motion.hover),
      }}
      hoverStyle={{
        backgroundColor: props.selected ? tokens()["browser-sidebar-selected"] : tokens()["browser-sidebar-hover"],
      }}
      // Rows deepen their fill on a press instead of scaling (THEME section 7).
      activeStyle={{ backgroundColor: tokens()["browser-sidebar-selected"] }}
      focusVisibleStyle={sidebarFocusRing(1)}
    >
      {props.icon ? (
        <Icon
          icon={props.icon}
          size={15}
          tint={props.selected ? tokens()["browser-sidebar-selected-foreground"] : tokens()["browser-sidebar-foreground"]}
        />
      ) : null}
      <Text
        class="flex-1"
        style={{
          color: props.selected
            ? tokens()["browser-sidebar-selected-foreground"]
            : tokens()["browser-sidebar-foreground"],
          fontSize: 13,
          numberOfLines: 1,
          textOverflow: "ellipsis",
        }}
      >
        {props.label}
      </Text>
      {props.detail ? (
        <Text style={{ color: tokens()["browser-sidebar-muted"], fontSize: 12 }}>{props.detail}</Text>
      ) : null}
    </Pressable>
  );
}

/** A sidebar section label in the muted sidebar ink. */
export function SidebarLabel(props: { label: string }) {
  return (
    <Text
      class="px-2 pt-3 pb-1"
      style={{ color: tokens()["browser-sidebar-muted"], fontSize: 11, fontWeight: 600, letterSpacing: 0.4 }}
    >
      {props.label.toUpperCase()}
    </Text>
  );
}

/** A plain section heading for panel headers and empty states. */
export function SectionLabel(props: { label: string }) {
  return (
    <Text class="text-muted-foreground" style={{ fontSize: 11, fontWeight: 600, letterSpacing: 0.4 }}>
      {props.label.toUpperCase()}
    </Text>
  );
}
