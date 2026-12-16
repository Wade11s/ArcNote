import { expect, test } from "nsh/test";

import { browserState, space } from "../app/store";
import { initialState } from "../app/model";
import { addUserChatMessage } from "../wiki/operations";

test("a sent question is visible before the model answer exists", () => {
  const previous = browserState();
  browserState.set(initialState());
  try {
    addUserChatMessage("Show this question now");
    expect(space().chat.map((message) => message.content)).toEqual(["Show this question now"]);
    expect(space().chatThreads[0]?.title).toBe("Show this question now");
    expect(space().chat.some((message) => message.role === "assistant")).toBe(false);
  } finally {
    browserState.set(previous);
  }
});
