"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { createRng } from "../rng";
import { worldPalette } from "../palette";
import type { QualityTier } from "../quality/tiers";

type Point = [number, number];
type MatrixSets = {
  trunks: THREE.Matrix4[];
  canopies: THREE.Matrix4[];
  shrubs: THREE.Matrix4[];
  rocks: THREE.Matrix4[];
  lampPosts: THREE.Matrix4[];
  lampHeads: THREE.Matrix4[];
  pavers: THREE.Matrix4[];
  crystals: THREE.Matrix4[];
};

function compose(
  dummy: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  rotationY = 0,
  rotationX = 0,
) {
  dummy.position.set(x, y, z);
  dummy.rotation.set(rotationX, rotationY, 0);
  dummy.scale.set(sx, sy, sz);
  dummy.updateMatrix();
  return dummy.matrix.clone();
}

export function IslandLife({
  seed,
  radius,
  occupied,
  density,
  quality,
}: {
  seed: string;
  radius: number;
  occupied: Point[];
  density: number;
  quality: QualityTier;
}) {
  const trunksRef = useRef<THREE.InstancedMesh>(null);
  const canopiesRef = useRef<THREE.InstancedMesh>(null);
  const shrubsRef = useRef<THREE.InstancedMesh>(null);
  const rocksRef = useRef<THREE.InstancedMesh>(null);
  const lampPostsRef = useRef<THREE.InstancedMesh>(null);
  const lampHeadsRef = useRef<THREE.InstancedMesh>(null);
  const paversRef = useRef<THREE.InstancedMesh>(null);
  const crystalsRef = useRef<THREE.InstancedMesh>(null);

  const detail = useMemo<MatrixSets>(() => {
    const rng = createRng(seed + ":island-life");
    const dummy = new THREE.Object3D();
    const sets: MatrixSets = {
      trunks: [], canopies: [], shrubs: [], rocks: [],
      lampPosts: [], lampHeads: [], pavers: [], crystals: [],
    };
    const placed: Point[] = [];
    const clearOfBuildings = (x: number, z: number, minimum: number) =>
      occupied.every(([ox, oz]) => Math.hypot(x - ox, z - oz) > minimum);
    const findSpot = (minimum: number, minRadius: number, maxRadius: number) => {
      for (let attempt = 0; attempt < 44; attempt++) {
        const angle = rng() * Math.PI * 2;
        const distance = radius * (minRadius + rng() * (maxRadius - minRadius));
        const x = Math.cos(angle) * distance;
        const z = Math.sin(angle) * distance;
        if (!clearOfBuildings(x, z, minimum)) continue;
        if (placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < minimum * 0.72)) continue;
        placed.push([x, z]);
        return { x, z, angle };
      }
      return null;
    };

    const treeCount = quality === "low"
      ? Math.max(2, Math.round(density * 0.24))
      : quality === "medium"
        ? Math.max(3, Math.round(density * 0.4))
        : Math.max(4, Math.round(density * 0.58));

    for (let index = 0; index < treeCount; index++) {
      const spot = findSpot(2.7, 0.72, 0.91);
      if (!spot) continue;
      const height = 1.1 + rng() * 0.42;
      const spread = 0.82 + rng() * 0.38;
      sets.trunks.push(compose(dummy, spot.x, height * 0.5, spot.z, 0.82, height, 0.82, spot.angle));
      sets.canopies.push(compose(dummy, spot.x, height + 0.48, spot.z, spread, 1.12 + rng() * 0.25, spread, spot.angle));
      sets.canopies.push(compose(dummy, spot.x + Math.cos(spot.angle) * 0.2, height + 1.02, spot.z + Math.sin(spot.angle) * 0.2, spread * 0.72, 0.9, spread * 0.72, spot.angle));
    }

    const shrubCount = quality === "low" ? 5 : quality === "medium" ? 9 : 14;
    for (let index = 0; index < shrubCount; index++) {
      const spot = findSpot(1.8, 0.58, 0.94);
      if (!spot) continue;
      const size = 0.34 + rng() * 0.24;
      sets.shrubs.push(compose(dummy, spot.x, size * 0.52, spot.z, size * 1.15, size, size, spot.angle));
    }

    const rockCount = quality === "low" ? 7 : quality === "medium" ? 12 : 18;
    for (let index = 0; index < rockCount; index++) {
      const angle = rng() * Math.PI * 2;
      const distance = radius * (0.84 + rng() * 0.1);
      const x = Math.cos(angle) * distance;
      const z = Math.sin(angle) * distance;
      if (!clearOfBuildings(x, z, 1.8)) continue;
      const size = 0.18 + rng() * 0.36;
      sets.rocks.push(compose(dummy, x, size * 0.42, z, size * 1.45, size, size, angle, rng() * 0.3));
    }

    const lampCount = quality === "low" ? 1 : quality === "medium" ? 2 : 4;
    for (let index = 0; index < lampCount; index++) {
      const spot = findSpot(2.5, 0.56, 0.76);
      if (!spot) continue;
      sets.lampPosts.push(compose(dummy, spot.x, 0.82, spot.z, 0.72, 1.62, 0.72, spot.angle));
      sets.lampHeads.push(compose(dummy, spot.x, 1.68, spot.z, 0.22, 0.22, 0.22, spot.angle));
    }

    const paverCount = quality === "low" ? 8 : quality === "medium" ? 14 : 22;
    for (let index = 0; index < paverCount; index++) {
      const spot = findSpot(1.35, 0.48, 0.82);
      if (!spot) continue;
      const width = 0.22 + rng() * 0.18;
      sets.pavers.push(compose(dummy, spot.x, 0.025, spot.z, width, 0.09, width * 1.5, spot.angle));
    }

    const crystalCount = quality === "low" ? 1 : quality === "medium" ? 2 : 3;
    for (let index = 0; index < crystalCount; index++) {
      const spot = findSpot(2.1, 0.68, 0.9);
      if (!spot) continue;
      const height = 0.55 + rng() * 0.5;
      sets.crystals.push(compose(dummy, spot.x, height * 0.5, spot.z, 0.32, height, 0.32, spot.angle, -0.12 + rng() * 0.24));
    }

    for (const key of Object.keys(sets) as (keyof MatrixSets)[]) {
      if (!sets[key].length) sets[key].push(compose(dummy, 0, -1000, 0, 0.001, 0.001, 0.001));
    }
    return sets;
  }, [density, occupied, quality, radius, seed]);

  useLayoutEffect(() => {
    const refs = {
      trunks: trunksRef.current,
      canopies: canopiesRef.current,
      shrubs: shrubsRef.current,
      rocks: rocksRef.current,
      lampPosts: lampPostsRef.current,
      lampHeads: lampHeadsRef.current,
      pavers: paversRef.current,
      crystals: crystalsRef.current,
    };
    for (const key of Object.keys(refs) as (keyof MatrixSets)[]) {
      const mesh = refs[key];
      if (!mesh) continue;
      detail[key].forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      mesh.instanceMatrix.needsUpdate = true;
    }
  }, [detail]);

  return (
    <group name="island-civilization-details">
      <instancedMesh ref={trunksRef} args={[undefined, undefined, detail.trunks.length]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 1, 7]} />
        <meshStandardMaterial color={worldPalette.wood} roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={canopiesRef} args={[undefined, undefined, detail.canopies.length]} castShadow>
        <icosahedronGeometry args={[0.68, 1]} />
        <meshStandardMaterial color={worldPalette.grass} roughness={0.96} />
      </instancedMesh>
      <instancedMesh ref={shrubsRef} args={[undefined, undefined, detail.shrubs.length]} castShadow>
        <dodecahedronGeometry args={[0.52, 1]} />
        <meshStandardMaterial color={worldPalette.success} roughness={1} />
      </instancedMesh>
      <instancedMesh ref={rocksRef} args={[undefined, undefined, detail.rocks.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.55, 0]} />
        <meshStandardMaterial color={worldPalette.rockLight} roughness={0.98} />
      </instancedMesh>
      <instancedMesh ref={lampPostsRef} args={[undefined, undefined, detail.lampPosts.length]}>
        <cylinderGeometry args={[0.035, 0.055, 1, 7]} />
        <meshStandardMaterial color={worldPalette.metal} metalness={0.72} roughness={0.32} />
      </instancedMesh>
      <instancedMesh ref={lampHeadsRef} args={[undefined, undefined, detail.lampHeads.length]}>
        <sphereGeometry args={[0.16, 9, 7]} />
        <meshStandardMaterial color={worldPalette.windows} emissive={worldPalette.windows} emissiveIntensity={1.7} roughness={0.22} />
      </instancedMesh>
      <instancedMesh ref={paversRef} args={[undefined, undefined, detail.pavers.length]} receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={worldPalette.paving} roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={crystalsRef} args={[undefined, undefined, detail.crystals.length]}>
        <octahedronGeometry args={[0.48, 0]} />
        <meshStandardMaterial color={worldPalette.cyan} emissive={worldPalette.cyan} emissiveIntensity={0.85} metalness={0.22} roughness={0.22} />
      </instancedMesh>
    </group>
  );
}
