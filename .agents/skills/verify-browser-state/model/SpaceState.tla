---- MODULE SpaceState ----
(***************************************************************************)
(* A bounded model of one Space's browser state in src/app/store.ts and    *)
(* src/app/model.ts: its tabs, the active tab, its panes and the URL each  *)
(* pane is told to show (Pane.target).                                     *)
(*                                                                         *)
(* Every action mirrors one store function that the UI can call:           *)
(*   AddTab, CloseTab, SetActiveTab, NavigateActive, NavigatePane,         *)
(*   UpdateNav, AddPane, ClosePane, SetPaneTarget.                         *)
(*                                                                         *)
(* Bounds: TabId, PaneId and Url are the whole value universe. MaxPanes    *)
(* is MAX_WEBVIEWS_PER_SPLIT (4 in src/app/model.ts). layout stands for    *)
(* the number of entries in Split.layout; setLayout rewrites the fractions *)
(* and keeps the count. History, titles, accent, pane state and tab order  *)
(* are left out because no rule reads them. Space-level actions            *)
(* (addSpace, switchSpace, deleteSpace) only pick which Space is active    *)
(* and do not touch a Space's tabs or panes, so they are out of scope.     *)
(* parseState and hydrate (loading browser-state.json) are out of scope:   *)
(* the model starts from the shape newSpace makes.                         *)
(***************************************************************************)
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS TabId, PaneId, Url, MaxPanes

ASSUME Cardinality(TabId) >= 2 /\ Cardinality(PaneId) >= 1 /\ Cardinality(Url) >= 2

RemoveAt(seq, i) == SubSeq(seq, 1, i - 1) \o SubSeq(seq, i + 1, Len(seq))

VARIABLES tabs, activeTabId, tabUrl, panes, target, layout

vars == <<tabs, activeTabId, tabUrl, panes, target, layout>>

Init ==
  /\ tabs = << CHOOSE t \in TabId : TRUE >>
  /\ activeTabId = CHOOSE t \in TabId : TRUE
  /\ tabUrl = [t \in TabId |-> CHOOSE u \in Url : TRUE]
  /\ panes = << CHOOSE p \in PaneId : TRUE >>
  /\ target = [p \in PaneId |-> CHOOSE u \in Url : TRUE]
  /\ layout = 1

(* addTab(url) in src/app/store.ts. Append a fresh tab, make it active,    *)
(* and point pane 0 (activePane) at url.                                   *)
AddTab ==
  \E u \in Url :
    LET fresh == TabId \ {tabs[i] : i \in 1..Len(tabs)}
        t == CHOOSE x \in fresh : TRUE
    IN
      Cardinality(fresh) > 0 /\
      /\ tabs' = Append(tabs, t)
      /\ activeTabId' = t
      /\ tabUrl' = [tabUrl EXCEPT ![t] = u]
      /\ target' = [target EXCEPT ![panes[1]] = u]
      /\ panes' = panes
      /\ layout' = layout

(* closeTab(tabId) in src/app/store.ts, also reached through closeActiveTab. *)
(* Remove an existing tab when more than one remains, make the tab at the   *)
(* same index active (or the last one), and point pane 0 at its URL.        *)
CloseTab ==
  \E i \in 1..Len(tabs) :
    Len(tabs) > 1 /\
    LET remaining == RemoveAt(tabs, i)
        nextIdx == IF i <= Len(remaining) THEN i ELSE Len(remaining)
        nextTab == remaining[nextIdx]
    IN
      /\ tabs' = remaining
      /\ activeTabId' = nextTab
      /\ tabUrl' = tabUrl
      /\ target' = [target EXCEPT ![panes[1]] = tabUrl[nextTab]]
      /\ panes' = panes
      /\ layout' = layout

(* setActiveTab(tabId) in src/app/store.ts. Switch to an existing tab and   *)
(* point pane 0 at its URL.                                                *)
SetActiveTab ==
  \E i \in 1..Len(tabs) :
    LET t == tabs[i] IN
      /\ tabs' = tabs
      /\ activeTabId' = t
      /\ tabUrl' = tabUrl
      /\ target' = [target EXCEPT ![panes[1]] = tabUrl[t]]
      /\ panes' = panes
      /\ layout' = layout

(* navigate(input) in src/app/store.ts, called without a paneId by the      *)
(* omnibox, the sidebar history, and the command palette. The active tab   *)
(* URL and pane 0 target both become url.                                  *)
NavigateActive ==
  \E u \in Url :
    /\ tabs' = tabs
    /\ activeTabId' = activeTabId
    /\ tabUrl' = [tabUrl EXCEPT ![activeTabId] = u]
    /\ target' = [target EXCEPT ![panes[1]] = u]
    /\ panes' = panes
    /\ layout' = layout

(* navigate(input, paneId) in src/app/store.ts. The exported function takes *)
(* an optional paneId; no Phase 0 component passes one. It always rewrites  *)
(* the active tab URL, and points only the named pane at url.               *)
NavigatePane ==
  \E i \in 1..Len(panes), u \in Url :
    LET p == panes[i] IN
      /\ tabs' = tabs
      /\ activeTabId' = activeTabId
      /\ tabUrl' = [tabUrl EXCEPT ![activeTabId] = u]
      /\ target' = [target EXCEPT ![p] = u]
      /\ panes' = panes
      /\ layout' = layout

(* updateNav(paneId, info) in src/app/store.ts, called by WebPane.tsx for   *)
(* every pane's onNavigationStateChange. When the named pane's target       *)
(* differs from the reported URL, it points that pane at the URL and        *)
(* rewrites the active tab URL too. about:blank is not in Url.             *)
UpdateNav ==
  \E i \in 1..Len(panes), u \in Url :
    LET p == panes[i] IN
      IF target[p] # u
      THEN
        /\ tabs' = tabs
        /\ activeTabId' = activeTabId
        /\ tabUrl' = [tabUrl EXCEPT ![activeTabId] = u]
        /\ target' = [target EXCEPT ![p] = u]
        /\ panes' = panes
        /\ layout' = layout
      ELSE UNCHANGED vars

(* addPane(url) in src/app/store.ts. Append a fresh pane when the Split is  *)
(* below MaxPanes and give the new pane target url. The active tab and     *)
(* pane 0 are unchanged.                                                   *)
AddPane ==
  LET fresh == PaneId \ {panes[i] : i \in 1..Len(panes)} IN
  \E u \in Url :
    Len(panes) < MaxPanes /\ Cardinality(fresh) > 0 /\
    LET p == CHOOSE x \in fresh : TRUE IN
      /\ tabs' = tabs
      /\ activeTabId' = activeTabId
      /\ tabUrl' = tabUrl
      /\ panes' = Append(panes, p)
      /\ target' = [target EXCEPT ![p] = u]
      /\ layout' = layout + 1

(* closePane(paneId) in src/app/store.ts. Remove an existing pane when more *)
(* than one remains.                                                       *)
ClosePane ==
  \E i \in 1..Len(panes) :
    Len(panes) > 1 /\
    /\ tabs' = tabs
    /\ activeTabId' = activeTabId
    /\ tabUrl' = tabUrl
    /\ panes' = RemoveAt(panes, i)
    /\ target' = target
    /\ layout' = Len(panes) - 1

(* setPaneTarget(paneId, url) in src/app/store.ts, called by the WebPane    *)
(* error page's Try again button. Only the active pane (pane 0) syncs the   *)
(* active tab; another pane changes alone.                                 *)
SetPaneTarget ==
  \E i \in 1..Len(panes), u \in Url :
    LET p == panes[i] IN
      /\ tabs' = tabs
      /\ activeTabId' = activeTabId
      /\ panes' = panes
      /\ layout' = layout
      /\ target' = [target EXCEPT ![p] = u]
      /\ tabUrl' = IF p = panes[1]
                   THEN [tabUrl EXCEPT ![activeTabId] = u]
                   ELSE tabUrl

Next ==
  \/ AddTab \/ CloseTab \/ SetActiveTab
  \/ NavigateActive \/ NavigatePane \/ UpdateNav
  \/ AddPane \/ ClosePane \/ SetPaneTarget

Spec == Init /\ [][Next]_vars

(***************************************************************************)
(* ActiveTabMatchesPane: the active tab URL is the URL pane 0 is told to   *)
(* show. activePane is split.panes[0] and activeTab is the tab whose id is *)
(* activeTabId (src/app/model.ts).                                         *)
(*                                                                         *)
(* StateShape: one Space keeps 1..MaxPanes panes, one layout entry per     *)
(* pane, at least one tab, and an activeTabId that names a live tab.       *)
(***************************************************************************)

ActiveTabMatchesPane ==
  tabUrl[activeTabId] = target[panes[1]]

StateShape ==
  /\ 1 <= Len(tabs)
  /\ activeTabId \in {tabs[i] : i \in 1..Len(tabs)}
  /\ 1 <= Len(panes) /\ Len(panes) <= MaxPanes
  /\ layout = Len(panes)

====
