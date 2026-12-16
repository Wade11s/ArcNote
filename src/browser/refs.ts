// Live WebView refs and pending page captures, keyed by pane id.
import type { WebViewRef } from "nsh";

export const webRefs = new Map<string, WebViewRef>();

interface PendingCapture {
  resolve: (value: { title: string; url: string; text: string; selection: string }) => void;
  reject: (reason: Error) => void;
  timer: number;
}

export const pendingCaptures = new Map<string, PendingCapture>();

export function registerWeb(paneId: string, ref: WebViewRef | null) {
  if (ref) webRefs.set(paneId, ref);
  else webRefs.delete(paneId);
}
