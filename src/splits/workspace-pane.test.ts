import { expect, test } from "nsh/test";

import { captureFileName } from "./Workspace";

test("capture feedback keeps the complete file name", () => {
  expect(captureFileName("raw/example-domain-2026-12-16T16-56-16.md")).toBe("example-domain-2026-12-16T16-56-16.md");
  expect(captureFileName("capture.md")).toBe("capture.md");
});
