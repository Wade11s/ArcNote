// What the web panes are doing, held outside the pane itself: the toolbar acts on the active pane
// and needs its loading and error state, which the pane keeps nowhere else.
import { signal } from "nsh";

import { commandPane } from "../app/store";

export interface PaneStatus {
  loading: boolean;
  /** What the pane's last load failed with; empty while a page shows. */
  error: string;
}

const IDLE: PaneStatus = { loading: false, error: "" };

const statuses = signal<Record<string, PaneStatus>>({});

export function paneStatus(paneId: string): PaneStatus {
  return statuses()[paneId] ?? IDLE;
}

export function setPaneStatus(paneId: string, next: Partial<PaneStatus>): void {
  statuses.update((all) => ({ ...all, [paneId]: { ...(all[paneId] ?? IDLE), ...next } }));
}

export function clearPaneStatus(paneId: string): void {
  statuses.update((all) => {
    if (!(paneId in all)) return all;
    const next = { ...all };
    delete next[paneId];
    return next;
  });
}

/** The toolbar's page controls: which ones act, and what the reload control does. */
export interface PageControls {
  /** The pane shows a web page, so Back, Forward, Reload and Capture have an object. */
  web: boolean;
  /** The page is loading: Reload becomes Stop. */
  loading: boolean;
  /** The last load failed and the pane shows the error view. */
  failed: boolean;
}

/** The active pane's page controls. A Note or Chat pane has none. */
export function pageControls(kind: string, status: PaneStatus): PageControls {
  const web = kind === "web";
  return { web, loading: web && status.loading, failed: web && status.error !== "" };
}

/** Page controls for the pane that receives toolbar and keyboard page commands. */
export function activePageControls(): PageControls {
  const current = commandPane();
  return pageControls(current.kind, paneStatus(current.id));
}

/** Reload has a page to reload, Capture has a page to read: an error view has neither. */
export function canReload(controls: PageControls): boolean {
  return controls.web && !controls.loading;
}

export function canCapturePage(controls: PageControls): boolean {
  return controls.web && !controls.failed;
}

/**
 * What the reload control shows: Stop while a load runs, Reload on a page or on the error view
 * (pressing it there retries the same address), nothing without a web page.
 */
export function reloadControl(controls: PageControls): "stop" | "reload" | "none" {
  if (!controls.web) return "none";
  return controls.loading ? "stop" : "reload";
}
