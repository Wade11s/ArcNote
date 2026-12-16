import { expect, test } from "nsh/test";
import { parseCitations, resolveCitation, resolveCitations } from "./src/wiki/citations";

test("citations parse only well-formed items", () => {
  const parsed = parseCitations([
    { kind: "wiki", target: "wiki/a.md" },
    { kind: "source", target: "abc123" },
    { kind: "web", target: "https://example.com/" },
    { kind: "bogus", target: "x" },
    { kind: "wiki" },
    null,
    "text",
  ]);
  expect(parsed.length).toBe(4);
  expect(parsed[3].kind).toBe("wiki");
  expect(parseCitations(undefined)).toEqual([]);
  expect(parseCitations({ target: "x" })).toEqual([]);
});

test("citations validate against the Vault", () => {
  const resolver = {
    hasPage: (p: string) => p === "wiki/a.md" || p === "notes/n.md",
    hasSource: (id: string) => id === "abc123",
  };
  expect(resolveCitation({ kind: "wiki", target: "wiki/a.md" }, resolver).verified).toBe(true);
  expect(resolveCitation({ kind: "wiki", target: "a" }, resolver).verified).toBe(true);
  expect(resolveCitation({ kind: "wiki", target: "missing" }, resolver).verified).toBe(false);
  expect(resolveCitation({ kind: "source", target: "abc123" }, resolver).verified).toBe(true);
  expect(resolveCitation({ kind: "source", target: "nope" }, resolver).verified).toBe(false);
  expect(resolveCitation({ kind: "web", target: "https://example.com/" }, resolver).verified).toBe(false);
  expect(resolveCitation({ kind: "web", target: "javascript:alert(1)" }, resolver).verified).toBe(false);
  const all = resolveCitations([
    { kind: "wiki", target: "a" },
    { kind: "wiki", target: "missing" },
  ], resolver);
  expect(all.length).toBe(2);
  expect(all[0].verified).toBe(true);
  expect(all[1].verified).toBe(false);
});
