const ignoredDirectories = new Set(["node_modules", ".git", "dist", "build", "coverage", ".next", "vendor", ".cache", ".turbo"]);
const ignoredLockfiles = new Set(["package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lockb"]);

export function isIgnoredRepoPath(path: string) {
  const segments = path.split("/");
  return segments.some((segment) => ignoredDirectories.has(segment)) || ignoredLockfiles.has(segments.at(-1)?.toLowerCase() || "");
}

export function extensionOf(path: string) {
  const name = path.split("/").pop() || path;
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "(no extension)";
}
