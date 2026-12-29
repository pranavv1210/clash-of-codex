import { describe, expect, it } from "vitest";
import { GitHubReauthorizationRequired } from "../../src/lib/github";

describe("GitHub authorization recovery", () => {
  it("exposes a stable code for revoked-token handling", () => {
    const error = new GitHubReauthorizationRequired();
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("GitHubReauthorizationRequired");
    expect(error.code).toBe("GITHUB_REAUTH_REQUIRED");
    expect(error.message).toContain("Reconnect GitHub");
  });
});
