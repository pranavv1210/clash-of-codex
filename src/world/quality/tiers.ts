export type QualityTier = "low" | "medium" | "high" | "ultra";
export const qualityTiers = {
  low: { dpr: 1, shadows: 512, trees: 6, clouds: 3, post: false },
  medium: { dpr: 1.25, shadows: 1024, trees: 12, clouds: 5, post: true },
  high: { dpr: 1.5, shadows: 2048, trees: 20, clouds: 7, post: true },
  ultra: { dpr: 2, shadows: 4096, trees: 30, clouds: 9, post: true },
} as const;

export type RenderProfile = { tier: QualityTier; dpr: number; touch: boolean };

export function autoQuality(width: number, touch: boolean): QualityTier {
  return touch || width < 768 ? "low" : width < 1400 ? "medium" : "high";
}

export function selectRenderProfile(
  width: number,
  touch: boolean,
  deviceMemory = 8,
  cores = 8,
  pixelRatio = 1,
): RenderProfile {
  let tier = autoQuality(width, touch);
  if (cores <= 2 || (deviceMemory > 0 && deviceMemory <= 2)) {
    tier = "low";
  } else if (cores <= 4 || (deviceMemory > 0 && deviceMemory <= 4)) {
    if (tier === "high") tier = "medium";
  }
  const dpr = Math.min(qualityTiers[tier].dpr, Math.max(1, pixelRatio));
  return { tier, dpr, touch };
}
