// @vitest-environment node
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";

const { resolveAsset } = createRequire(import.meta.url)("../resolve-asset.js") as {
  resolveAsset: (pathname: string, root: string) => string | null;
};

const root = path.resolve("/tmp/out");
const at = (...p: string[]) => path.join(root, ...p);

describe("resolveAsset (protocollo app://)", () => {
  it("mappa la root e le route sulle index.html", () => {
    expect(resolveAsset("/", root)).toBe(at("index.html"));
    expect(resolveAsset("/rosa/", root)).toBe(at("rosa", "index.html"));
    expect(resolveAsset("/storico", root)).toBe(at("storico", "index.html"));
  });

  it("serve i file statici così come sono", () => {
    expect(resolveAsset("/_next/static/chunks/app.js", root)).toBe(at("_next", "static", "chunks", "app.js"));
    expect(resolveAsset("/favicon.ico", root)).toBe(at("favicon.ico"));
  });

  it("decodifica i percorsi percent-encoded", () => {
    expect(resolveAsset("/a%20b.txt", root)).toBe(at("a b.txt"));
  });

  it("blocca il path traversal", () => {
    expect(resolveAsset("/../secret.txt", root)).toBeNull();
    expect(resolveAsset("/%2e%2e/%2e%2e/etc/passwd", root)).toBeNull();
    expect(resolveAsset("/rosa/..%2F..%2Fsecret.txt", root)).toBeNull();
  });

  it("rifiuta encoding non validi e byte nulli", () => {
    expect(resolveAsset("/%E0%A4%A", root)).toBeNull();
    expect(resolveAsset("/x%00.html", root)).toBeNull();
  });
});
