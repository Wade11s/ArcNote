---- MODULE SpaceState ----
(***************************************************************************)
(* A bounded model of one Space's browser state in src/app/store.ts and    *)
(* src/app/model.ts. Tabs contain Web, Note, Chat, or Page content. Pane 0 *)
(* shows the active tab's kind and target.                                 *)
(*                                                                         *)
(* Bounds: TabId, PaneId and Url are the whole value universe. Url also    *)
(* stands for note paths and conversation ids. MaxPanes is                 *)
(* MAX_WEBVIEWS_PER_SPLIT (4 in src/app/model.ts). layout stands for the   *)
(* number of entries in Split.layout. History, titles, pane state and tab  *)
(* order are left out because no rule reads them. Space actions and        *)
(* parseState are out of scope.                                            *)
(***************************************************************************)
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS TabId, PaneId, Url, MaxPanes

ASSUME Cardinality(TabId) >= 2 /\ Cardinality(PaneId) >= 1 /\ Cardinality(Url) >= 2

RemoveAt(seq, i) == SubSeq(seq, 1, i - 1) \o SubSeq(seq, i + 1, Len(seq))
MoveToFront(seq, i) == <<seq[i]>> \o RemoveAt(seq, i)

VARIABLES tabs, activeTabId, tabKind, tabTarget, panes, paneKind, target, layout, command

vars == <<tabs, activeTabId, tabKind, tabTarget, panes, paneKind, target, layout, command>>

Init ==
  LET t1 == CHOOSE x \in TabId : TRUE
      t2 == CHOOSE x \in TabId \ {t1} : TRUE
      u1 == CHOOSE x \in Url : TRUE
      u2 == CHOOSE x \in Url \ {u1} : TRUE
      p == CHOOSE x \in PaneId : TRUE
  IN
    /\ tabs = <<t1, t2>>
    /\ activeTabId = t2
    /\ tabKind = [x \in TabId |-> "page"]
    /\ tabTarget = [x \in TabId |-> IF x = t1 THEN u1 ELSE u2]
    /\ panes = <<p>>
    /\ paneKind = [x \in PaneId |-> "page"]
    /\ target = [x \in PaneId |-> u2]
    /\ layout = 1
    /\ command = p

(* Render t in pane 0. Web replaces pane 0. Note and Chat reuse a matching *)
(* pane by moving it and its layout position to the front, or replace pane *)
(* 0 when no match exists. nextKinds and nextTargets permit callers to add *)
(* a tab in the same action.                                               *)
ShowTab(t, nextTabs, nextKinds, nextTargets, basePanes) ==
  LET matches == {i \in 1..Len(basePanes) :
                    nextKinds[t] # "web" /\
                    paneKind[basePanes[i]] = nextKinds[t] /\
                    target[basePanes[i]] = nextTargets[t]}
  IN
    /\ tabs' = nextTabs
    /\ activeTabId' = t
    /\ tabKind' = nextKinds
    /\ tabTarget' = nextTargets
    /\ layout' = Len(basePanes)
    /\ IF nextKinds[t] = "web" \/ matches = {}
       THEN
         /\ panes' = basePanes
         /\ command' = basePanes[1]
         /\ paneKind' = [paneKind EXCEPT ![basePanes[1]] = nextKinds[t]]
         /\ target' = [target EXCEPT ![basePanes[1]] = nextTargets[t]]
       ELSE
         LET i == CHOOSE x \in matches : TRUE IN
           /\ panes' = MoveToFront(basePanes, i)
           /\ command' = basePanes[i]
           /\ paneKind' = paneKind
           /\ target' = target

AddTab ==
  \E u \in Url :
    LET fresh == TabId \ {tabs[i] : i \in 1..Len(tabs)}
        t == CHOOSE x \in fresh : TRUE
    IN
      Cardinality(fresh) > 0 /\
      ShowTab(t, Append(tabs, t), [tabKind EXCEPT ![t] = "web"], [tabTarget EXCEPT ![t] = u], panes)

AddPageTab ==
  \E u \in Url :
    LET existing == {i \in 1..Len(tabs) : tabKind[tabs[i]] = "page" /\ tabTarget[tabs[i]] = u}
        fresh == TabId \ {tabs[i] : i \in 1..Len(tabs)}
    IN
      IF existing # {}
      THEN
        LET i == CHOOSE x \in existing : TRUE IN
          ShowTab(tabs[i], tabs, tabKind, tabTarget, panes)
      ELSE
        LET t == CHOOSE x \in fresh : TRUE IN
          Cardinality(fresh) > 0 /\
          ShowTab(t, Append(tabs, t), [tabKind EXCEPT ![t] = "page"], [tabTarget EXCEPT ![t] = u], panes)

AddContentTab(k) ==
  \E u \in Url :
    LET existing == {i \in 1..Len(tabs) : tabKind[tabs[i]] = k /\ tabTarget[tabs[i]] = u}
        fresh == TabId \ {tabs[i] : i \in 1..Len(tabs)}
    IN
      IF existing # {}
      THEN
        LET i == CHOOSE x \in existing : TRUE IN
          ShowTab(tabs[i], tabs, tabKind, tabTarget, panes)
      ELSE
        LET t == CHOOSE x \in fresh : TRUE IN
          Cardinality(fresh) > 0 /\
          ShowTab(t, Append(tabs, t), [tabKind EXCEPT ![t] = k], [tabTarget EXCEPT ![t] = u], panes)

CloseTab ==
  \E i \in 1..Len(tabs) :
    Len(tabs) > 1 /\
    LET remaining == RemoveAt(tabs, i)
        nextIdx == IF i <= Len(remaining) THEN i ELSE Len(remaining)
        nextTab == remaining[nextIdx]
    IN
      IF tabs[i] = activeTabId
      THEN ShowTab(nextTab, remaining, tabKind, tabTarget, panes)
      ELSE
        /\ tabs' = remaining
        /\ activeTabId' = activeTabId
        /\ tabKind' = tabKind
        /\ tabTarget' = tabTarget
        /\ command' = command
        /\ UNCHANGED <<panes, paneKind, target, layout>>

SetActiveTab ==
  \E i \in 1..Len(tabs) :
    ShowTab(tabs[i], tabs, tabKind, tabTarget, panes)

(* The selected command pane receives navigation without an explicit id. *)
(* A non-Web command pane adds a Web tab and returns commands to pane 0.   *)
NavigateActive ==
  \E u \in Url :
    IF paneKind[command] = "web"
    THEN
      /\ tabs' = tabs
      /\ activeTabId' = activeTabId
      /\ command' = command
      /\ tabKind' = tabKind
      /\ tabTarget' = IF command = panes[1]
                       THEN [tabTarget EXCEPT ![activeTabId] = u]
                       ELSE tabTarget
      /\ panes' = panes
      /\ paneKind' = paneKind
      /\ target' = [target EXCEPT ![command] = u]
      /\ layout' = layout
    ELSE
      LET fresh == TabId \ {tabs[i] : i \in 1..Len(tabs)}
          t == CHOOSE x \in fresh : TRUE
      IN
        Cardinality(fresh) > 0 /\
        ShowTab(t, Append(tabs, t), [tabKind EXCEPT ![t] = "web"], [tabTarget EXCEPT ![t] = u], panes)

SelectCommandPane ==
  \E i \in 1..Len(panes) :
    /\ command' = panes[i]
    /\ UNCHANGED <<tabs, activeTabId, tabKind, tabTarget, panes, paneKind, target, layout>>

NavigatePane ==
  \E i \in 1..Len(panes), u \in Url :
    paneKind[panes[i]] = "web" /\
    LET p == panes[i] IN
      /\ tabs' = tabs
      /\ activeTabId' = activeTabId
      /\ command' = command
      /\ tabKind' = tabKind
      /\ tabTarget' = IF i = 1 THEN [tabTarget EXCEPT ![activeTabId] = u] ELSE tabTarget
      /\ panes' = panes
      /\ paneKind' = paneKind
      /\ target' = [target EXCEPT ![p] = u]
      /\ layout' = layout

UpdateNav ==
  \E i \in 1..Len(panes), u \in Url :
    paneKind[panes[i]] = "web" /\
    LET p == panes[i] IN
      /\ tabs' = tabs
      /\ activeTabId' = activeTabId
      /\ command' = command
      /\ tabKind' = tabKind
      /\ tabTarget' = IF i = 1 THEN [tabTarget EXCEPT ![activeTabId] = u] ELSE tabTarget
      /\ panes' = panes
      /\ paneKind' = paneKind
      /\ target' = [target EXCEPT ![p] = u]
      /\ layout' = layout

AddPane ==
  LET fresh == PaneId \ {panes[i] : i \in 1..Len(panes)} IN
  \E u \in Url :
    Len(panes) < MaxPanes /\ Cardinality(fresh) > 0 /\
    LET p == CHOOSE x \in fresh : TRUE IN
      /\ tabs' = tabs
      /\ activeTabId' = activeTabId
      /\ tabKind' = tabKind
      /\ tabTarget' = tabTarget
      /\ panes' = Append(panes, p)
      /\ paneKind' = [paneKind EXCEPT ![p] = "web"]
      /\ target' = [target EXCEPT ![p] = u]
      /\ layout' = layout + 1
      /\ command' = command

AddKindPane(k) ==
  LET fresh == PaneId \ {panes[i] : i \in 1..Len(panes)} IN
  \E u \in Url :
    k \in {"note", "chat"} /\
    Len(panes) < MaxPanes /\ Cardinality(fresh) > 0 /\
    LET p == CHOOSE x \in fresh : TRUE IN
      /\ tabs' = tabs
      /\ activeTabId' = activeTabId
      /\ tabKind' = tabKind
      /\ tabTarget' = tabTarget
      /\ panes' = Append(panes, p)
      /\ paneKind' = [paneKind EXCEPT ![p] = k]
      /\ target' = [target EXCEPT ![p] = u]
      /\ layout' = layout + 1
      /\ command' = command

ClosePane ==
  \E i \in 1..Len(panes) :
    Len(panes) > 1 /\
    LET remaining == RemoveAt(panes, i) IN
      IF i = 1
      THEN ShowTab(activeTabId, tabs, tabKind, tabTarget, remaining)
      ELSE
        /\ tabs' = tabs
        /\ activeTabId' = activeTabId
        /\ tabKind' = tabKind
        /\ tabTarget' = tabTarget
        /\ panes' = remaining
        /\ paneKind' = paneKind
        /\ target' = target
        /\ layout' = Len(remaining)
        /\ command' = IF command = panes[i] THEN remaining[1] ELSE command

SetPaneTarget ==
  \E i \in 1..Len(panes), u \in Url :
    paneKind[panes[i]] = "web" /\
    LET p == panes[i] IN
      /\ tabs' = tabs
      /\ activeTabId' = activeTabId
      /\ command' = command
      /\ tabKind' = tabKind
      /\ tabTarget' = IF i = 1 THEN [tabTarget EXCEPT ![activeTabId] = u] ELSE tabTarget
      /\ panes' = panes
      /\ paneKind' = paneKind
      /\ target' = [target EXCEPT ![p] = u]
      /\ layout' = layout

Next ==
  \/ AddTab \/ AddPageTab \/ AddContentTab("note") \/ AddContentTab("chat")
  \/ CloseTab \/ SetActiveTab
  \/ NavigateActive \/ NavigatePane \/ UpdateNav
  \/ AddPane \/ AddKindPane("note") \/ AddKindPane("chat")
  \/ ClosePane \/ SetPaneTarget \/ SelectCommandPane

Spec == Init /\ [][Next]_vars

ActiveTabMatchesPane ==
  /\ tabKind[activeTabId] = paneKind[panes[1]]
  /\ tabTarget[activeTabId] = target[panes[1]]

StateShape ==
  /\ 1 <= Len(tabs)
  /\ activeTabId \in {tabs[i] : i \in 1..Len(tabs)}
  /\ 1 <= Len(panes) /\ Len(panes) <= MaxPanes
  /\ command \in {panes[i] : i \in 1..Len(panes)}
  /\ layout = Len(panes)
  /\ \A i \in 1..Len(tabs) : tabKind[tabs[i]] \in {"web", "note", "chat", "page"}
  /\ \A i \in 1..Len(panes) : paneKind[panes[i]] \in {"web", "note", "chat", "page"}

====
