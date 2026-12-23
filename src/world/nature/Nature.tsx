"use client";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { worldPalette } from "../palette";
import { createRng } from "../rng";

export function Nature({
  seed,
  count = 12,
  radius = 6,
  quality = "high",
}: {
  seed: string;
  count?: number;
  radius?: number;
  quality?: "low" | "medium" | "high" | "ultra";
}) {
  const grassCount = Math.max(24, Math.round(count * (quality === "low" ? 5 : quality === "medium" ? 7 : 9)));
  const ref = useRef<THREE.InstancedMesh>(null);
  const matrices = useMemo(() => {
    const rng = createRng(seed + ":ground-cover");
    const dummy = new THREE.Object3D();
    return Array.from({ length: grassCount }, () => {
      const angle = rng() * Math.PI * 2;
      const distance = radius * (0.32 + rng() * 0.58);
      dummy.position.set(Math.cos(angle) * distance, 0.08, Math.sin(angle) * distance);
      dummy.rotation.set(0, rng() * Math.PI, (rng() - 0.5) * 0.12);
      dummy.scale.set(0.7 + rng() * 0.7, 0.8 + rng() * 0.65, 1);
      dummy.updateMatrix();
      return dummy.matrix.clone();
    });
  }, [grassCount, radius, seed]);

  useLayoutEffect(() => {
    if (!ref.current) return;
    matrices.forEach((matrix, index) => ref.current?.setMatrixAt(index, matrix));
    ref.current.instanceMatrix.needsUpdate = true;
  }, [matrices]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, grassCount]} frustumCulled>
      <planeGeometry args={[0.11, 0.42, 1, 2]} />
      <meshStandardMaterial color={worldPalette.grass} side={THREE.DoubleSide} roughness={1} />
    </instancedMesh>
  );
}
