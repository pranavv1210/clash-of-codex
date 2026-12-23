import * as THREE from "three";
import { createRng } from "../rng";

type Footprint = readonly [number, number][];

function footprintPoint(footprint: Footprint, segment: number, fraction: number, angle: number, fallbackRadius: number): [number, number] {
  if (footprint.length < 3) return [Math.cos(angle) * fallbackRadius, -Math.sin(angle) * fallbackRadius];
  const start = footprint[segment % footprint.length];
  const end = footprint[(segment + 1) % footprint.length];
  return [
    THREE.MathUtils.lerp(start[0], end[0], fraction),
    THREE.MathUtils.lerp(start[1], end[1], fraction),
  ];
}

/** A single watertight cliff shell that follows the island footprint and closes its underside. */
export function createCliffGeometry(seed: string, radius: number, footprint: Footprint = []) {
  const rng = createRng(seed + ":continuous-cliff");
  const samplesPerEdge = 4;
  const segments = footprint.length >= 3 ? footprint.length * samplesPerEdge : 72;
  const heights = [0.245, -0.08, -0.52, -1.18, -2.08, -3.18, -4.42, -5.72, -6.82];
  const radii = [1.012, 1.025, 1.012, 0.965, 0.875, 0.755, 0.59, 0.37, 0.14];
  const phaseA = rng() * Math.PI * 2;
  const phaseB = rng() * Math.PI * 2;
  const phaseC = rng() * Math.PI * 2;
  const positions: number[] = [];
  const colors: number[] = [];

  for (let ring = 0; ring < heights.length; ring++) {
    const depth = ring / (heights.length - 1);
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const edge = Math.floor(i / samplesPerEdge) % Math.max(1, footprint.length);
      const edgeFraction = (i % samplesPerEdge) / samplesPerEdge;
      const [baseX, baseZ] = footprintPoint(footprint, edge, edgeFraction, angle, radius);
      const broad = ring === 0 ? 0 : Math.sin(angle * 3 + phaseA) * (0.008 + depth * 0.018);
      const ridge = ring === 0 ? 0 : Math.sin(angle * 7 + phaseB + depth) * (0.004 + depth * 0.012);
      const chip = ring < 2 ? 0 : (rng() - 0.5) * 0.012 * depth;
      const scale = radii[ring] + broad + ridge + chip;
      const verticalWave = ring < 2 ? 0 : Math.sin(angle * 5 + phaseC + depth * 1.8) * (0.018 + depth * 0.035);

      positions.push(baseX * scale, heights[ring] + verticalWave, -baseZ * scale);
      const mineralShade = 0.86
        + Math.sin(angle * 2 + phaseA + depth * 0.8) * 0.045
        + Math.sin(angle * 9 + phaseC + depth * 0.5) * 0.025
        - depth * 0.12;
      colors.push(mineralShade, mineralShade, mineralShade);
    }
  }

  const indices: number[] = [];
  for (let ring = 0; ring < heights.length - 1; ring++) {
    for (let i = 0; i < segments; i++) {
      const next = (i + 1) % segments;
      const a = ring * segments + i;
      const b = ring * segments + next;
      const c = (ring + 1) * segments + i;
      const d = (ring + 1) * segments + next;
      indices.push(a, c, b, b, c, d);
    }
  }

  // Close the bottom with a center fan, so the landform is solid from every orbit angle.
  const bottomCenter = positions.length / 3;
  positions.push(0, heights[heights.length - 1] - 0.24, 0);
  colors.push(0.68, 0.68, 0.68);
  const bottomRing = (heights.length - 1) * segments;
  for (let i = 0; i < segments; i++) {
    const next = (i + 1) % segments;
    indices.push(bottomCenter, bottomRing + next, bottomRing + i);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
