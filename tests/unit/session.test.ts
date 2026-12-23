import { describe, expect, it } from "vitest";
import { COOKIE, SESSION_DAYS, cookieOptions, digest, isExpired, shouldRefresh } from "../../src/lib/session";
describe("session policy", () => {
  const now = new Date("2026-11-07T12:00:00Z");
  it("recognizes expiry", () => {
    expect(isExpired(new Date("2026-11-07T11:59:59Z"), now)).toBe(true);
    expect(isExpired(new Date("2026-11-07T12:00:01Z"), now)).toBe(false);
  });
  it("renews no more than hourly", () => {
    expect(shouldRefresh(new Date("2026-11-07T10:59:59Z"), now)).toBe(true);
    expect(shouldRefresh(new Date("2026-11-07T11:30:00Z"), now)).toBe(false);
  });
  it("keeps a remembered app session for 30 rolling days", () => {
    expect(SESSION_DAYS).toBe(30);
    expect(cookieOptions.maxAge).toBe(30 * 24 * 60 * 60);
    expect(cookieOptions.httpOnly).toBe(true);
    expect(cookieOptions.sameSite).toBe("lax");
    expect(COOKIE).toBe("coc_session");
  });
  it("hashes opaque ids", () => expect(digest("session")).toHaveLength(64));
});
