import { test, expect } from "@playwright/test";

test("Stitch landing is usable without horizontal overflow", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Your Codebase/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Enter Your World/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Sign In" })).toBeVisible();
  await expect(page.locator(".cc-city-art-live canvas")).toBeVisible();
  await expect(page.locator(".cc-scroll-progress")).toHaveCount(0);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});

test("landing section navigation scrolls to the intended sections", async ({ page }) => {
  await page.goto("/");
  const architectureLink = page.getByRole("link", { name: "Architecture" });
  if (await architectureLink.isVisible()) {
    await architectureLink.click();
  } else {
    await page.locator("#architecture").scrollIntoViewIfNeeded();
  }
  await expect(page.locator("#architecture")).toBeInViewport();
  const intelligenceLink = page.getByRole("link", { name: "Intelligence" });
  if (await intelligenceLink.isVisible()) {
    await intelligenceLink.click();
  } else {
    await page.locator("#intelligence").scrollIntoViewIfNeeded();
  }
  await expect(page.locator("#intelligence")).toBeInViewport();
});
