// One web pane: a pane header, the WebView, and the error page. The pane mounts exactly one
// WebView; hidden tabs unmount theirs.
import { cleanup, computed, Text, View, WebView, type WebViewRef } from "nsh";
import { Icon, Pressable } from "shadcn-nsh";

import { recordDownload, setPaneTarget, updateNav, closePane, space } from "../app/store";
import type { Pane } from "../app/model";
import { domainOf } from "../app/model";
import { handleCaptureMessage } from "./capture";
import { registerWeb } from "./refs";
import { clearPaneStatus, paneStatus, setPaneStatus } from "./status";
import { splitAccentColor, tokens } from "../ui/tokens";
import { CircleAlert, FileText, Minus, Reload, X } from "../ui/icons";
import { fixturePage } from "../fixture/pages";
import { diagWebView } from "../ui/diag";

export interface PaneChrome {
  label: string;
  canClose: boolean;
}

export function WebPane(props: { pane: Pane; chrome: PaneChrome }) {
  // The pane reports to the shared status the toolbar reads, so Reload, Stop and Capture describe
  // this pane rather than a guess.
  const error = computed(() => {
    const local = fixturePage(props.pane.target);
    if (local?.kind === "error") return local.message;
    return paneStatus(props.pane.id).error;
  });
  const accent = computed(() => splitAccentColor(space().split.theme));
  const loading = computed(() => paneStatus(props.pane.id).loading);
  const setError = (message: string) => setPaneStatus(props.pane.id, { error: message });
  const setLoading = (value: boolean) => setPaneStatus(props.pane.id, { loading: value });
  cleanup(() => clearPaneStatus(props.pane.id));
  let web: WebViewRef | undefined;
  const local = computed(() => fixturePage(props.pane.target));
  const htmlPage = computed(() => {
    const page = local();
    return page?.kind === "html" ? page : null;
  });
  diagWebView(1);
  cleanup(() => diagWebView(-1));

  return (
    <View
      testID={`pane-${props.pane.id}`}
      class="flex-1 flex-col"
      style={{ minWidth: 0 }}
    >
      <View
        testID="web-pane-header"
        class="flex-row items-center gap-2 px-3"
        style={{ height: 30, backgroundColor: tokens().card, borderBottomWidth: 1, borderBottomColor: accent() ?? tokens().border }}
      >
        <Text class="flex-1" style={{ color: accent() ?? tokens()["muted-foreground"], fontSize: 11, numberOfLines: 1, textOverflow: "ellipsis" }}>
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
            onPress={() => { setError(""); web?.reload(); }}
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
              src={htmlPage() ? undefined : props.pane.target}
              html={htmlPage()?.html}
              baseUrl={htmlPage() ? props.pane.target : undefined}
              class="flex-1"
              style={{ flex: 1 }}
              onNavigationStateChange={(n) => {
                const page = local();
                const titled = page?.kind === "html" && n.url && !n.title ? { ...n, title: page.title } : n;
                updateNav(props.pane.id, titled);
                setLoading(titled.loading);
                if (titled.url && titled.url !== "about:blank") setError("");
              }}
              onLoad={() => {
                setLoading(false);
                const page = local();
                if (page?.kind === "html") {
                  updateNav(props.pane.id, { url: props.pane.target, title: page.title, loading: false, canGoBack: false, canGoForward: false });
                }
              }}
              onError={(e) => {
                setPaneStatus(props.pane.id, { loading: false, error: e.message || "The page could not be loaded" });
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
              onPress={() => { setError(""); setPaneTarget(props.pane.id, props.pane.target); web?.reload(); }}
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
