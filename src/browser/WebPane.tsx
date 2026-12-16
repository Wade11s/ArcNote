// One web pane: a pane header, the WebView, and the error page. The pane mounts exactly one
// WebView; hidden tabs unmount theirs.
import { signal, Text, View, WebView, type WebViewRef } from "nsh";
import { Icon, Pressable } from "shadcn-nsh";

import { recordDownload, setPaneTarget, updateNav, closePane } from "../app/store";
import type { Pane } from "../app/model";
import { domainOf } from "../app/model";
import { handleCaptureMessage } from "./capture";
import { registerWeb } from "./refs";
import { tokens } from "../ui/tokens";
import { CircleAlert, FileText, Minus, Reload, X } from "../ui/icons";

export interface PaneChrome {
  label: string;
  canClose: boolean;
}

export function WebPane(props: { pane: Pane; chrome: PaneChrome }) {
  const error = signal("");
  const loading = signal(false);
  let web: WebViewRef | undefined;

  return (
    <View
      testID={`pane-${props.pane.id}`}
      class="flex-1 flex-col"
      style={{ minWidth: 0 }}
    >
      <View
        class="flex-row items-center gap-2 px-3"
        style={{ height: 30, backgroundColor: tokens().card, borderBottomWidth: 1, borderBottomColor: tokens().border }}
      >
        <Text class="flex-1" style={{ color: tokens()["muted-foreground"], fontSize: 11, numberOfLines: 1, textOverflow: "ellipsis" }}>
          {props.chrome.label || domainOf(props.pane.target)}
        </Text>
        <If when={loading()}>
          <Pressable
            accessibilityLabel="Stop loading"
            onPress={() => web?.stopLoading()}
            class="items-center justify-center"
            style={{ width: 20, height: 20, borderRadius: 6 }}
          >
            <Icon icon={Minus} size={12} tint={tokens()["muted-foreground"]} />
          </Pressable>
        </If>
        <If when={!loading()}>
          <Pressable
            accessibilityLabel="Reload pane"
            onPress={() => { error.set(""); web?.reload(); }}
            class="items-center justify-center"
            style={{ width: 20, height: 20, borderRadius: 6 }}
          >
            <Icon icon={Reload} size={12} tint={tokens()["muted-foreground"]} />
          </Pressable>
        </If>
        <If when={props.chrome.canClose}>
          <Pressable
            accessibilityLabel="Minimize pane"
            onPress={() => closePane(props.pane.id)}
            class="items-center justify-center"
            style={{ width: 20, height: 20, borderRadius: 6 }}
          >
            <Icon icon={X} size={12} tint={tokens()["muted-foreground"]} />
          </Pressable>
        </If>
      </View>
      <View class="flex-1" style={{ backgroundColor: tokens().card }}>
        <If
          when={error() !== ""}
          else={
            <WebView
              ref={(r: WebViewRef) => {
                web = r;
                registerWeb(props.pane.id, r);
              }}
              src={props.pane.target}
              class="flex-1"
              style={{ flex: 1 }}
              onNavigationStateChange={(n) => {
                loading.set(n.loading);
                updateNav(props.pane.id, n);
                if (n.url && n.url !== "about:blank") error.set("");
              }}
              onLoad={() => loading.set(false)}
              onError={(e) => {
                loading.set(false);
                error.set(e.message || "The page could not be loaded");
              }}
              onMessage={(e) => {
                handleCaptureMessage(props.pane.id, e.data);
              }}
              onDownload={(e) => {
                recordDownload({
                  id: e.id,
                  filename: e.filename,
                  url: e.url,
                  path: e.path,
                  state: e.state,
                  bytes: e.bytes,
                  message: e.message,
                });
              }}
            />
          }
        >
          <View class="flex-1 items-center justify-center gap-3 p-8" style={{ backgroundColor: tokens().background }}>
            <Icon icon={CircleAlert} size={28} tint={tokens().destructive} />
            <Text style={{ color: tokens().foreground, fontSize: 18, fontWeight: 600 }}>
              This page could not be loaded
            </Text>
            <Text style={{ color: tokens()["muted-foreground"], fontSize: 13 }}>{error()}</Text>
            <Text style={{ color: tokens()["muted-foreground"], fontSize: 12 }}>{props.pane.target}</Text>
            <Pressable
              accessibilityLabel="Try again"
              onPress={() => { error.set(""); setPaneTarget(props.pane.id, props.pane.target); web?.reload(); }}
              class="px-3"
              style={{ height: 32, borderRadius: 8, backgroundColor: tokens().primary, alignItems: "center", justifyContent: "center" }}
            >
              <Text style={{ color: tokens()["primary-foreground"], fontSize: 13 }}>Try again</Text>
            </Pressable>
          </View>
        </If>
      </View>
    </View>
  );
}
