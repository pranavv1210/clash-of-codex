import { describe, expect, it, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  clientIp: vi.fn(() => "203.0.113.10"),
  pkceChallenge: vi.fn(() => "derived-s256-challenge"),
  randomToken: vi.fn((bytes: number) => bytes === 24 ? "oauth-state-value" : "pkce-verifier-value"),
  rateLimit: vi.fn(async () => null as Response | null),
}));

vi.mock("@/lib/env", () => ({
  serverEnv: () => ({ GITHUB_CLIENT_ID: "github-client-id-for-test" }),
}));

vi.mock("@/lib/security", () => ({
  PKCE_COOKIE: "coc_pkce",
  ...mocks,
}));

import { GET } from "../../src/app/api/auth/github/start/route";

describe("GitHub OAuth initiation security", () => {
  beforeEach(() => {
    mocks.rateLimit.mockResolvedValue(null);
    mocks.randomToken.mockImplementation((bytes: number) =>
      bytes === 24 ? "oauth-state-value" : "pkce-verifier-value",
    );
  });

  it("rate-limits OAuth starts before redirecting to GitHub", async () => {
    const request = new NextRequest("https://codex.example/api/auth/github/start", {
      headers: { "x-forwarded-for": "203.0.113.10" },
    });
    const response = await GET(request);

    expect(mocks.rateLimit).toHaveBeenCalledWith("auth:start:203.0.113.10", 10, 60);
    expect(response.status).toBe(307);
    expect(new URL(response.headers.get("location")!).hostname).toBe("github.com");
  });

  it("uses one-time state and PKCE S256, then stores both in HttpOnly short-lived cookies", async () => {
    const request = new NextRequest("https://codex.example/api/auth/github/start");
    const response = await GET(request);
    const authorization = new URL(response.headers.get("location")!);

    expect(authorization.pathname).toBe("/login/oauth/authorize");
    expect(authorization.searchParams.get("client_id")).toBe("github-client-id-for-test");
    expect(authorization.searchParams.get("scope")).toBe("read:user user:email repo");
    expect(authorization.searchParams.get("state")).toBe("oauth-state-value");
    expect(authorization.searchParams.get("code_challenge")).toBe("derived-s256-challenge");
    expect(authorization.searchParams.get("code_challenge_method")).toBe("S256");
    expect(mocks.randomToken).toHaveBeenNthCalledWith(1, 24);
    expect(mocks.randomToken).toHaveBeenNthCalledWith(2, 48);
    expect(mocks.pkceChallenge).toHaveBeenCalledWith("pkce-verifier-value");

    const stateCookie = response.cookies.get("coc_oauth_state");
    const verifierCookie = response.cookies.get("coc_pkce");
    expect(stateCookie?.value).toBe("oauth-state-value");
    expect(verifierCookie?.value).toBe("pkce-verifier-value");
    expect(stateCookie?.httpOnly).toBe(true);
    expect(verifierCookie?.httpOnly).toBe(true);
    expect(stateCookie?.sameSite).toBe("lax");
    expect(verifierCookie?.sameSite).toBe("lax");
    expect(stateCookie?.maxAge).toBe(600);
    expect(verifierCookie?.maxAge).toBe(600);
    expect(stateCookie?.path).toBe("/");
    expect(verifierCookie?.path).toBe("/");
  });

  it("does not redirect to an OAuth provider when the start rate limit is exceeded", async () => {
    mocks.rateLimit.mockResolvedValueOnce(new Response("rate limited", { status: 429 }));
    const request = new NextRequest("https://codex.example/api/auth/github/start");
    const response = await GET(request);

    expect(response.status).toBe(429);
    expect(response.headers.get("location")).toBeNull();
  });
});
