// The browser tab strip: one tab per Tab in the Space, a close button, a "+" and drag reorder.
// Background tabs keep their URL and title; only the active tab's URL is shown in the active pane.
import { computed, Text, View } from "nsh";
import { Icon, Pressable } from "shadcn-nsh";

import { activeTab, addTab, closeTab, moveTab, setActiveTab, tabs } from "../app/store";
import { domainOf } from "../app/model";
import { tokens } from "../ui/tokens";
import { Plus, X } from "../ui/icons";

const TAB_WIDTH = 176;

export function TabStrip() {
  const current = computed(() => activeTab()?.id ?? "");
  const list = computed(() => tabs());

  return (
    <View
      class="flex-row items-center gap-1 px-2"
      style={{ height: 36, backgroundColor: tokens().background, borderBottomWidth: 1, borderBottomColor: tokens().border }}
    >
      <Each of={list()}>
        {(tab, index) => (
          <TabItem tab={tab()} index={index()} active={current() === tab().id} />
        )}
      </Each>
      <Pressable
        accessibilityLabel="Open new tab"
        onPress={() => addTab()}
        class="items-center justify-center"
        style={{ width: 28, height: 28, borderRadius: 8 }}
      >
        <Icon icon={Plus} size={15} tint={tokens()["muted-foreground"]} />
      </Pressable>
    </View>
  );
}

function TabItem(props: { tab: { id: string; url: string; title: string }; index: number; active: boolean }) {
  let startX = 0;
  let dragging = false;
  return (
    <View
      testID={`tab-${props.index}`}
      accessibilityLabel={`Tab ${props.tab.title || domainOf(props.tab.url)}`}
      role="button"
      onPress={() => setActiveTab(props.tab.id)}
      onTouchStart={(e) => {
        startX = e.pageX;
        dragging = false;
      }}
      onTouchMove={(e) => {
        const dx = e.pageX - startX;
        if (!dragging && Math.abs(dx) > 24) dragging = true;
      }}
      onTouchEnd={(e) => {
        if (!dragging) return;
        const dx = e.pageX - startX;
        const shift = Math.round(dx / TAB_WIDTH);
        if (shift !== 0) moveTab(props.tab.id, props.index + shift);
        dragging = false;
      }}
      class="flex-row items-center gap-2 px-2"
      style={{
        width: TAB_WIDTH,
        height: 30,
        borderRadius: 8,
        backgroundColor: props.active ? tokens().card : "transparent",
        borderWidth: props.active ? 1 : 0,
        borderColor: tokens().border,
      }}
    >
      <Text
        class="flex-1"
        style={{
          color: props.active ? tokens().foreground : tokens()["muted-foreground"],
          fontSize: 12,
          numberOfLines: 1,
          textOverflow: "ellipsis",
        }}
      >
        {props.tab.title || domainOf(props.tab.url)}
      </Text>
      <Pressable
        testID={`close-tab-${props.index}`}
        accessibilityLabel={`Close ${props.tab.title || domainOf(props.tab.url)}`}
        onPress={() => closeTab(props.tab.id)}
        class="items-center justify-center"
        style={{ width: 20, height: 20, borderRadius: 6 }}
      >
        <Icon icon={X} size={12} tint={tokens()["muted-foreground"]} />
      </Pressable>
    </View>
  );
}
