import { describe, expect, it } from "vitest";
import { extensionOf, isIgnoredRepoPath } from "../../src/lib/repo-scan";

describe("repository scan path normalization", () => {
  it.each(["node_modules/react/index.js", "src/.next/cache/data", ".git/config", "dist/app.js", "vendor/lib.php", ".cache/tool", ".turbo/cache"])(
    "excludes generated path %s",
    (path) => expect(isIgnoredRepoPath(path)).toBe(true),
  );
  it.each(["package-lock.json", "src/package-lock.json", "yarn.lock", "pnpm-lock.yaml", "bun.lockb"])(
    "excludes lockfile %s",
    (path) => expect(isIgnoredRepoPath(path)).toBe(true),
  );
  it.each(["src/app/page.tsx", "README.md", "tests/city.spec.ts", "Cargo.toml"])(
    "keeps source path %s",
    (path) => expect(isIgnoredRepoPath(path)).toBe(false),
  );
  it("extracts case-normalized extensions", () => {
    expect(extensionOf("src/Widget.TSX")).toBe("tsx");
    expect(extensionOf("README.md")).toBe("md");
    expect(extensionOf("Dockerfile")).toBe("(no extension)");
    expect(extensionOf("folder/.env")).toBe("(no extension)");
  });
});
