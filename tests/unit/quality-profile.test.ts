import { describe, expect, it } from "vitest";
import { autoQuality, qualityTiers, selectRenderProfile } from "../../src/world/quality/tiers";

describe("adaptive 3D render profile", () => {
  it("keeps touch devices on a lightweight profile", () => {
    const profile = selectRenderProfile(430, true, 8, 8, 3);
    expect(profile.tier).toBe("low");
    expect(profile.dpr).toBe(1);
    expect(profile.touch).toBe(true);
    expect(qualityTiers.low.post).toBe(false);
  });

  it("selects a balanced profile for average laptop widths", () => {
    const profile = selectRenderProfile(1366, false, 8, 8, 2);
    expect(profile.tier).toBe("medium");
    expect(profile.dpr).toBe(1.25);
  });

  it("uses rich desktop rendering without exceeding the configured pixel ratio", () => {
    const profile = selectRenderProfile(1920, false, 16, 12, 1.25);
    expect(profile.tier).toBe("high");
    expect(profile.dpr).toBe(1.25);
  });

  it("reduces quality for constrained hardware even on a large display", () => {
    expect(selectRenderProfile(1920, false, 2, 2, 2).tier).toBe("low");
    expect(selectRenderProfile(1920, false, 4, 4, 2).tier).toBe("medium");
  });

  it("keeps the non-touch small screen profile at low", () => {
    expect(autoQuality(390, false)).toBe("low");
  });
});
