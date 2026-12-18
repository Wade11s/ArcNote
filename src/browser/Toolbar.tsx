// The browser toolbar: 52px, dark in Light and Dark. Back, forward, reload or stop, the omnibox,
// a capture button, and the + Add pill that opens the Add menu. Every page control acts on the
// active pane and shows what that pane can do.
import { computed, Text, View } from "nsh";
import { Icon, Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger, Pressable } from "shadcn-nsh";

import {
  addNoteTab,
  addPane,
  addSpace,
  addTab,
  nav,
  commandPane,
  openActiveChatTab,
  openGraphTab,
  openLintTab,
  openSourcesTab,
  openWikiIndexTab,
  space,
} from "../app/store";
import { captureToVault } from "../wiki/vaultStore";
import { focusOmnibox, Omnibox } from "./Omnibox";
import { webRefs } from "./refs";
import { activePageControls as activeControls, canCapturePage, paneStatus, reloadControl, setPaneStatus } from "./status";
import { ChromeIconButton, ChromeIcon } from "../ui/primitives";
import { focusRing, tokens } from "../ui/tokens";
import { motion, motionDuration } from "../ui/scales";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  FileText,
  Globe,
  Inbox,
  Layers,
  ListChecks,
  MessageSquare,
  Minus,
  Network,
  Pencil,
  Plus,
  Reload,
  SquareSplitHorizontal,
} from "../ui/icons";
import { createPage, loadNote, runLint } from "../wiki/vaultStore";
import { diagMarker } from "../ui/diag";

function newNote() {
  const path = createPage("note", "New note", "# New note");
  if (!path) return;
  loadNote(path);
  addNoteTab(path, "New note");
}

function reloadOrRetry() {
  const current = commandPane();
  // The error view replaces the WebView, so a retry brings it back rather than reloading it.
  if (paneStatus(current.id).error !== "") setPaneStatus(current.id, { error: "" });
  else webRefs.get(current.id)?.reload();
}

export function Toolbar() {
  const currentPane = computed(() => commandPane());
  const paneNumber = () => space().split.panes.findIndex((p) => p.id === currentPane().id) + 1;
  const canBack = () => !!nav()?.canGoBack;
  const canForward = () => !!nav()?.canGoForward;

  return (
    <View
      testID="toolbar"
      onFocusIn={() => diagMarker("focus:toolbar")}
      class="flex-row items-center gap-2 px-3"
      desktop={{ windowDrag: true }}
      style={{ height: 52, backgroundColor: tokens()["browser-chrome"], flexShrink: 0 }}
    >
      <ChromeIconButton
        label="Back"
        icon={ArrowLeft}
        disabled={!canBack()}
        onPress={() => webRefs.get(currentPane().id)?.goBack()}
      />
      <ChromeIconButton
        label="Forward"
        icon={ArrowRight}
        disabled={!canForward()}
        onPress={() => webRefs.get(currentPane().id)?.goForward()}
      />
      <If when={reloadControl(activeControls()) === "stop"}>
        <ChromeIconButton
          label="Stop loading"
          icon={Minus}
          onPress={() => webRefs.get(currentPane().id)?.stopLoading()}
        />
      </If>
      <If when={reloadControl(activeControls()) !== "stop"}>
        <ChromeIconButton
          label="Reload"
          icon={Reload}
          disabled={reloadControl(activeControls()) === "none"}
          onPress={reloadOrRetry}
        />
      </If>
      <Text accessibilityLabel={`Active pane ${paneNumber()}`} style={{ color: tokens()["browser-chrome-muted"], fontSize: 12, flexShrink: 0 }}>
        {`Pane ${paneNumber()} of ${space().split.panes.length}`}
      </Text>
      <Omnibox />
      <View style={{ width: 1, height: 20, backgroundColor: tokens()["browser-divider"] }} />
      <CaptureButton />
      <AddMenu />
    </View>
  );
}

/** Capture as the active page: no page, or the error view, leaves it disabled with a reason. */
function CaptureButton() {
  const controls = () => activeControls();
  const enabled = () => canCapturePage(controls());
  const reason = () =>
    !controls().web
      ? "The active pane is not a web page"
      : controls().failed
        ? "The active page did not load, so there is nothing to capture"
        : "Capture the active page to the Vault";
  return (
    <Pressable
      accessibilityLabel="Capture page"
      accessibilityHint={reason()}
      accessibilityState={{ disabled: !enabled() }}
      disabled={!enabled()}
      onPress={() => void captureToVault()}
      class="flex-row items-center gap-1 px-2"
      style={{
        height: 32,
        borderRadius: 8,
        opacity: enabled() ? 1 : 0.45,
        transitionProperty: "background-color",
        transitionDuration: motionDuration(motion.hover),
      }}
      hoverStyle={enabled() ? { backgroundColor: tokens()["browser-chrome-border"] } : undefined}
      activeStyle={enabled() ? { backgroundColor: tokens()["browser-chrome-border"] } : undefined}
      focusVisibleStyle={focusRing(2)}
    >
      <ChromeIcon icon={FileText} size={15} muted={!enabled()} />
      <Text style={{ color: enabled() ? tokens()["browser-chrome-foreground"] : tokens()["browser-chrome-muted"], fontSize: 12 }}>
        Capture
      </Text>
    </Pressable>
  );
}

/** One Add menu row: an icon from the app's set, a label, and the command's name for a reader. */
function AddRow(props: {
  icon: typeof BookOpen;
  label: string;
  name: string;
  onSelect: () => void;
}) {
  return (
    <MenuItem accessibilityLabel={props.name} onSelect={props.onSelect}>
      <View class="flex-row items-center gap-2">
        <Icon icon={props.icon} size={14} tint={tokens()["muted-foreground"]} />
        <Text style={{ color: tokens().foreground, fontSize: 13 }}>{props.label}</Text>
      </View>
    </MenuItem>
  );
}

function AddMenu() {
  return (
    <Menu>
      <MenuTrigger>
        <View
          accessibilityLabel="Add"
          role="button"
          class="flex-row items-center gap-1"
          style={{
            height: 32,
            borderRadius: 999,
            backgroundColor: tokens()["browser-add"],
            paddingHorizontal: 12,
            transitionProperty: "opacity",
            transitionDuration: motionDuration(motion.hover),
          }}
          hoverStyle={{ opacity: 0.9 }}
          activeStyle={{ opacity: 0.8 }}
          focusVisibleStyle={focusRing(2)}
        >
          <Icon icon={Plus} size={14} tint={tokens()["browser-add-foreground"]} />
          <Text style={{ color: tokens()["browser-add-foreground"], fontSize: 13, fontWeight: 600 }}>Add</Text>
        </View>
      </MenuTrigger>
      <MenuContent minWidth={220}>
        <AddRow icon={Globe} label="Webpage" name="Webpage" onSelect={() => addTab("https://example.com")} />
        <AddRow icon={MessageSquare} label="Chat" name="Add Chat" onSelect={openActiveChatTab} />
        <AddRow icon={Pencil} label="Note" name="Add Note" onSelect={() => newNote()} />
        <MenuSeparator />
        <AddRow icon={BookOpen} label="Wiki page" name="Add Wiki page" onSelect={() => openWikiIndexTab()} />
        <AddRow icon={Inbox} label="Sources" name="Add Sources" onSelect={() => openSourcesTab()} />
        <AddRow icon={ListChecks} label="Lint" name="Add Lint" onSelect={() => { runLint(); openLintTab(); }} />
        <AddRow icon={Network} label="Graph" name="Add Graph" onSelect={() => openGraphTab()} />
        <MenuSeparator />
        <AddRow icon={Plus} label="New tab" name="Add a tab" onSelect={() => addTab()} />
        <AddRow icon={SquareSplitHorizontal} label="New Split" name="New Split" onSelect={() => addPane()} />
        <MenuSeparator />
        <AddRow icon={Layers} label="New Space" name="Add a Space" onSelect={() => addSpace("")} />
      </MenuContent>
    </Menu>
  );
}
