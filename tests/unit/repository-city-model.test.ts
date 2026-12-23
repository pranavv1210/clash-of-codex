import { describe, expect, it } from "vitest";
import {
  districtForPath,
  districtIslandPosition,
  districtIslandSize,
  filesForDistrict,
  layoutDistrictFiles,
  MAX_VISIBLE_BUILDINGS_PER_DISTRICT,
} from "../../src/world/repository-city-model";

const files = Array.from({ length: 14 }, (_, index) => ({
  path: index === 0 ? "README.md" : `src/components/Component${index}.tsx`,
  size: index * 100,
  extension: index === 0 ? "md" : "tsx",
}));

describe("repository city mapping", () => {
  it("maps root-level files to the Root district and nested files to their top-level directory", () => {
    expect(districtForPath("README.md")).toBe("Root");
    expect(districtForPath("src/app/page.tsx")).toBe("src");
    expect(districtForPath("tests/unit/world.test.ts")).toBe("tests");
  });

  it("shows a deterministic, bounded set of representative buildings per district", () => {
    const first = filesForDistrict(files, "src");
    const second = filesForDistrict(files, "src");
    expect(first).toEqual(second);
    expect(first).toHaveLength(MAX_VISIBLE_BUILDINGS_PER_DISTRICT);
    expect(first.every((file) => districtForPath(file.path) === "src")).toBe(true);
  });

  it("uses an appropriately sized island for the visible building count", () => {
    expect(districtIslandSize(0, 8)).toBe("HQ");
    expect(districtIslandSize(1, 8)).toBe("L");
    expect(districtIslandSize(1, 4)).toBe("M");
    expect(districtIslandSize(1, 1)).toBe("S");
  });

  it("places every district on a finite, non-overlapping deterministic position", () => {
    const positions = Array.from({ length: 12 }, (_, index) =>
      districtIslandPosition(index, 12),
    );
    expect(positions[0]).toEqual([0, 0, 0]);
    expect(positions.every((point) => point.every(Number.isFinite))).toBe(true);
    for (let a = 0; a < positions.length; a++) {
      for (let b = a + 1; b < positions.length; b++) {
        expect(Math.hypot(positions[a][0] - positions[b][0], positions[a][2] - positions[b][2])).toBeGreaterThan(12);
      }
    }
  });

  it("fits all eight featured building anchors inside the large island footprint", () => {
    const layout = layoutDistrictFiles(filesForDistrict(files, "src"));
    expect(layout).toHaveLength(8);
    expect(layout.every((item) => Math.hypot(item.x, item.z) < 9)).toBe(true);
    expect(new Set(layout.map((item) => `${item.x}:${item.z}`)).size).toBe(layout.length);
  });
});
