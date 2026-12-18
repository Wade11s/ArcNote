# Independent blind visual review

Chinese version: [blind-review_zh.md](blind-review_zh.md)

## Method

An independent Pi subagent with handle `c014a8` compared six anonymous A/B image pairs. It used `zhipu/glm-5.4` through the configured role model. The agent had read-only image access and did not see the branch, implementation, or mapping file. Its Rex tab was stopped and removed after the result was read.

The pairs cover Home, Library, Wiki page, Sources, Note, and Settings in the typical Light 720 × 480 scenario. Variant A was the baseline and variant B was the refactor. The mapping was hidden from the reviewer and revealed after the report.

## Result

The reviewer preferred B on all six pages. Its main evidence was the visible selected outline, Library destinations, readable Wiki links, denser Sources cards, and the Note Title and Tags row. Confidence was high overall and medium for Home and Settings.

| Page | Preference | Main visible reason |
|---|---|---|
| Home | B | Distinct Home icon and wider composer |
| Library | B | Eleven reachable destinations, including Settings |
| Wiki page | B | Clear selected tab, rendered links, one details tab strip |
| Sources | B | Three complete cards, selected filter, title-row status |
| Note | B | Title and Tags share a row, larger editor, `⌘S` hint |
| Settings | B, lean | Clear selected theme and grouped Vault card |

## Issues and disposition

- Wiki links with spaces still rendered raw Markdown. Confirmed and fixed with angle-bracket destinations. A duplicate leading H1 is removed from the reading view when it repeats the page title.
- Auto-archive looked like a toggle. It is an immediate action, now labelled **Archive tabs older than 14 days**.
- Note Save looked unavailable. This was the correct disabled state for a clean draft, not a defect. Existing tests check that Save enables after an edit.
- Repeated icons made scanning harder. Sources now use Inbox, Notes use FileText, Home uses House, and Save Split uses the Save glyph.
- Wiki rollback overflow was found during a later four-pane proof. The details inspector now has a fixed 116px height, and history messages ellipsize without moving Rollback offscreen.

The reviewer preferred B despite noting that its Library shows fewer Wiki rows above the fold and drops the raw Source path. Those are accepted tradeoffs. The Source domain, capture time, and ingest action remain visible.

## Limits

The reviewer called the images non-narrow, but they were 720 × 480 logical pixels captured at scale factor 2. Its alternative narrow-window inference was therefore rejected. The actual matrix checks 720 × 480 and four panes separately.

This was one independent AI visual review of static Light images. It was not a target-user study, and no SEQ or SUS score was collected. It does not replace VoiceOver, target-user testing, or independent human design review.
