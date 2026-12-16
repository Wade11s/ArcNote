export interface NoteDraft {
  title: string;
  body: string;
  tags: string;
}

export function parseNoteTags(value: string): string[] {
  return value.split(",").map((tag) => tag.trim()).filter(Boolean);
}

export function noteChanged(page: { title: string; body: string; tags: string[] } | null, draft: NoteDraft): boolean {
  if (!page) return false;
  return page.title !== draft.title || page.body !== draft.body || page.tags.join(", ") !== parseNoteTags(draft.tags).join(", ");
}

/** Undo belongs to Note edits, not unrelated Vault operations such as filing an answer. */
export function isNoteChange(message: string): boolean {
  return message.startsWith("edit:") || message.startsWith("note:") || message.startsWith("note edit:") || message.startsWith("Insert chat");
}
