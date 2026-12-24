import { describe, expect, it } from "vitest";
import { createRng, seededRange } from "../../src/world/rng";
import { createIslandPlan, planHash } from "../../src/world/islands/model";
import {
  buildingFitsPad,
  buildingSpec,
  type Archetype,
} from "../../src/world/buildings/model";
import { createCliffGeometry } from "../../src/world/islands/cliffGeometry";
import { showroomComposition } from "../../src/world/composition";
import { workerHomePosition, workerWorkPosition } from "../../src/world/repository-city-model";
describe("procedural world", () => {
  it("keeps all archetypes inside the pad with rim clearance", () => {
    const archetypes: Archetype[] = [
      "hq",
      "dev",
      "comms",
      "data",
      "test",
      "library",
      "control",
      "studio",
      "workshop",
      "home",
      "grid",
    ];
    for (const archetype of archetypes)
      expect(buildingFitsPad(archetype, `${archetype}:bounds`, 8)).toBe(true);
  });
  it("keeps the hero composition centers separated", () => {
    const points = [showroomComposition.hero, ...showroomComposition.orbit];
    for (let a = 0; a < points.length; a++)
      for (let b = a + 1; b < points.length; b++)
        expect(
          Math.hypot(points[a][0] - points[b][0], points[a][2] - points[b][2]),
        ).toBeGreaterThan(20);
  });
  it("repeats seeded random sequences", () => {
    expect(seededRange("city", 12)).toEqual(seededRange("city", 12));
    const a = createRng("a"),
      b = createRng("b");
    expect(a()).not.toBe(b());
  });
  it("produces identical island plans for the same seed", () => {
    expect(planHash(createIslandPlan("repo/docs", "M"))).toBe(
      planHash(createIslandPlan("repo/docs", "M")),
    );
  });
  it("exposes valid footprints, anchors and plots", () => {
    const p = createIslandPlan("hq", "HQ");
    expect(p.footprint.length).toBeGreaterThan(12);
    expect(p.anchors).toHaveLength(4);
    expect(p.plots.length).toBeGreaterThan(10);
    expect(
      p.footprint.every(([x, z]) => Number.isFinite(x) && Number.isFinite(z)),
    ).toBe(true);
  });
  it("joins the cliff to the exact island footprint and closes the underside", () => {
    const plan = createIslandPlan("continuous-island", "L");
    const geometry = createCliffGeometry("continuous-island", plan.radius, plan.footprint);
    const positions = geometry.attributes.position.array;
    const segments = Math.max(72, plan.footprint.length * 4);
    const firstFootprintRadius = Math.hypot(plan.footprint[0][0], plan.footprint[0][1]);
    const firstCliffRadius = Math.hypot(positions[0], positions[2]);

    expect(positions[1]).toBeCloseTo(0.26, 3);
    expect(firstCliffRadius).toBeCloseTo(firstFootprintRadius, 3);
    for (let edge = 0; edge < plan.footprint.length; edge++) {
      const vertex = edge * 4 * 3;
      expect(positions[vertex]).toBeCloseTo(plan.footprint[edge][0], 3);
      expect(positions[vertex + 2]).toBeCloseTo(-plan.footprint[edge][1], 3);
    }
    expect(positions.length / 3).toBe(segments * 9 + 1);
    expect(geometry.index?.count).toBe(8 * segments * 6 + segments * 3);

    const bottom = positions.length - 3;
    expect(positions[bottom]).toBe(0);
    expect(positions[bottom + 1]).toBeLessThan(-7);
    expect(positions[bottom + 2]).toBe(0);
    expect(Array.from(positions).every(Number.isFinite)).toBe(true);
    const normals = geometry.attributes.normal.array;
    const sideNormalDot = normals[0] * positions[0] + normals[2] * positions[2];
    expect(sideNormalDot).toBeGreaterThan(0);
    expect(normals[bottom + 1]).toBeLessThan(0);
    geometry.dispose();
  });
  it("builds deterministic finite cliff geometry", () => {
    const a = createCliffGeometry("repo/docs", 7);
    const b = createCliffGeometry("repo/docs", 7);
    expect(Array.from(a.attributes.position.array)).toEqual(
      Array.from(b.attributes.position.array),
    );
    expect(Array.from(a.attributes.position.array).every(Number.isFinite)).toBe(
      true,
    );
    expect(a.index?.count).toBeGreaterThan(1000);
    a.dispose();
    b.dispose();
  });
  it("places worker homes outside their workstations with stable walk routes", () => {
    const homes = Array.from({ length: 6 }, (_, index) => workerHomePosition(index, 6));
    const work = Array.from({ length: 6 }, (_, index) => workerWorkPosition(index, 6));
    for (let index = 0; index < homes.length; index++) {
      const distance = Math.hypot(homes[index][0] - work[index][0], homes[index][2] - work[index][2]);
      expect(distance).toBeGreaterThan(5);
      expect(distance).toBeLessThan(7);
      expect(homes[index].every(Number.isFinite)).toBe(true);
      expect(work[index].every(Number.isFinite)).toBe(true);
    }
  });
  it("keeps every building finite and bounded", () => {
    for (const kind of [
      "hq",
      "dev",
      "comms",
      "data",
      "test",
      "library",
      "control",
      "studio",
      "workshop",
      "home",
      "grid",
    ] as const) {
      const b = buildingSpec(kind, kind);
      expect([b.width, b.depth, b.height].every(Number.isFinite)).toBe(true);
      expect(b.width).toBeLessThanOrEqual(6);
      expect(b.depth).toBeLessThanOrEqual(5);
      expect(b.height).toBeGreaterThan(0);
    }
  });
});
