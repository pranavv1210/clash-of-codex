"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { buildingSpec, type Archetype } from "./model";
import { createRng } from "../rng";
import { energyColor, worldPalette } from "../palette";

export type BuildingActivity = "idle" | "active" | "completed";

export function Building({
  archetype,
  seed,
  night = false,
  simplified = false,
  activity = "idle",
}: {
  archetype: Archetype;
  seed: string;
  night?: boolean;
  simplified?: boolean;
  activity?: BuildingActivity;
}) {
  const spec = buildingSpec(archetype, seed);
  const width = Math.min(spec.width, archetype === "hq" ? 6.8 : 4.8);
  const depth = Math.min(spec.depth, archetype === "hq" ? 5.8 : 4.2);
  const wallHeight = archetype === "hq" ? 7.2 : Math.max(2.5, Math.min(spec.height * 0.68, 5.1));
  const roofHeight = archetype === "hq" ? 3.9 : archetype === "home" ? 2.0 : 1.6;
  const base = archetype === "library"
    ? worldPalette.library
    : archetype === "studio"
      ? worldPalette.studio
      : archetype === "workshop" || archetype === "home"
        ? worldPalette.brick
        : archetype === "data" || archetype === "grid"
          ? worldPalette.strata
          : worldPalette.rockLight;
  const activeGlow = useRef<THREE.Group>(null);
  const banner = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (activeGlow.current) {
      const pulse = activity === "active" ? 1 + Math.sin(t * 3.2) * 0.075 : activity === "completed" ? 1 : 0.9;
      activeGlow.current.scale.setScalar(pulse);
    }
    if (banner.current) banner.current.rotation.z = Math.sin(t * 1.65 + seed.length) * 0.055;
  });

  if (simplified) {
    return (
      <group>
        <mesh position={[0, wallHeight / 2 + 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[width, wallHeight, depth]} />
          <meshStandardMaterial color={base} roughness={0.68} />
        </mesh>
        <mesh position={[0, wallHeight + 1, 0]} castShadow>
          <coneGeometry args={[Math.max(width, depth) * 0.68, roofHeight, 4]} />
          <meshStandardMaterial color={worldPalette.brick} roughness={0.75} />
        </mesh>
      </group>
    );
  }

  return (
    <group name={`building:${archetype}:${seed}`}>
      <mesh position={[0, 0.22, 0]} receiveShadow castShadow>
        <boxGeometry args={[width + 0.95, 0.44, depth + 0.95]} />
        <meshStandardMaterial color={worldPalette.rockDark} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.46, 0]} receiveShadow castShadow>
        <boxGeometry args={[width + 0.72, 0.16, depth + 0.72]} />
        <meshStandardMaterial color={worldPalette.paving} roughness={0.92} />
      </mesh>

      {archetype === "test" ? (
        <ArenaBody width={width} depth={depth} />
      ) : (
        <>
          <mesh position={[0, wallHeight / 2 + 0.48, 0]} castShadow receiveShadow>
            <boxGeometry args={[width, wallHeight, depth]} />
            <meshStandardMaterial color={base} roughness={0.72} metalness={archetype === "data" ? 0.18 : 0.04} />
          </mesh>
          <CornerStone x={-width / 2 + 0.18} z={-depth / 2 + 0.18} height={wallHeight} />
          <CornerStone x={width / 2 - 0.18} z={-depth / 2 + 0.18} height={wallHeight} />
          <CornerStone x={-width / 2 + 0.18} z={depth / 2 - 0.18} height={wallHeight} />
          <CornerStone x={width / 2 - 0.18} z={depth / 2 - 0.18} height={wallHeight} />

          <Door width={width} wallHeight={wallHeight} depth={depth} />
          <WindowGrid width={width} depth={depth} height={wallHeight} night={night} seed={seed} />
          <TrimBands width={width} depth={depth} height={wallHeight} />

          {archetype === "hq" ? (
            <CastleKeep width={width} depth={depth} wallHeight={wallHeight} banner={banner} />
          ) : archetype === "home" ? (
            <CottageRoof width={width} depth={depth} wallHeight={wallHeight} />
          ) : archetype === "workshop" ? (
            <ForgeRoof width={width} depth={depth} wallHeight={wallHeight} />
          ) : archetype === "library" ? (
            <LibraryRoof width={width} depth={depth} wallHeight={wallHeight} />
          ) : archetype === "data" || archetype === "grid" ? (
            <CrystalRoof width={width} depth={depth} wallHeight={wallHeight} />
          ) : archetype === "comms" || archetype === "control" ? (
            <SpireRoof width={width} depth={depth} wallHeight={wallHeight} />
          ) : archetype === "studio" ? (
            <StudioRoof width={width} depth={depth} wallHeight={wallHeight} />
          ) : (
            <WorkshopRoof width={width} depth={depth} wallHeight={wallHeight} />
          )}
        </>
      )}

      {activity === "active" && (
        <group ref={activeGlow} position={[0, wallHeight + roofHeight + 0.2, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[Math.max(width, depth) * 0.58, 0.075, 8, 48]} />
            <meshBasicMaterial color={worldPalette.amber} transparent opacity={0.82} />
          </mesh>
          <mesh position={[0, 0.65, 0]}>
            <octahedronGeometry args={[0.26]} />
            <meshStandardMaterial color={worldPalette.sun} emissive={worldPalette.amber} emissiveIntensity={2.4} />
          </mesh>
        </group>
      )}
      {activity === "completed" && (
        <group position={[0, wallHeight + roofHeight + 0.3, 0]}>
          <mesh>
            <octahedronGeometry args={[0.23]} />
            <meshStandardMaterial color={worldPalette.success} emissive={worldPalette.success} emissiveIntensity={1.8} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function CornerStone({ x, z, height }: { x: number; z: number; height: number }) {
  return (
    <mesh position={[x, height / 2 + 0.48, z]} castShadow>
      <boxGeometry args={[0.34, height + 0.08, 0.34]} />
      <meshStandardMaterial color={worldPalette.rock} roughness={0.94} />
    </mesh>
  );
}

function Door({ width, wallHeight, depth }: { width: number; wallHeight: number; depth: number }) {
  const doorWidth = Math.max(0.58, Math.min(0.92, width * 0.2));
  const doorHeight = Math.max(1.35, Math.min(1.8, wallHeight * 0.28));
  return (
    <group position={[0, 0.46, depth / 2 + 0.035]}>
      <mesh position={[0, 0.86, 0]}>
        <boxGeometry args={[doorWidth, doorHeight, 0.12]} />
        <meshStandardMaterial color={worldPalette.wood} roughness={0.92} />
      </mesh>
      <mesh position={[0, doorHeight, 0]}>
        <sphereGeometry args={[doorWidth / 2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={worldPalette.wood} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.84, 0.072]}>
        <boxGeometry args={[0.06, doorHeight * 0.86, 0.025]} />
        <meshStandardMaterial color={worldPalette.amber} metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0.25, 0.9, 0.1]}>
        <sphereGeometry args={[0.055, 10, 8]} />
        <meshStandardMaterial color={worldPalette.sun} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.12, 0.16]} receiveShadow>
        <boxGeometry args={[1.25, 0.22, 0.48]} />
        <meshStandardMaterial color={worldPalette.rockLight} roughness={0.9} />
      </mesh>
    </group>
  );
}

function TrimBands({ width, depth, height }: { width: number; depth: number; height: number }) {
  return (
    <group>
      {[0.7, Math.min(height - 0.45, height * 0.54)].map((y) => (
        <mesh key={y} position={[0, y + 0.48, 0]}>
          <boxGeometry args={[width + 0.1, 0.12, depth + 0.1]} />
          <meshStandardMaterial color={worldPalette.rockLight} roughness={0.82} />
        </mesh>
      ))}
      <mesh position={[0, height + 0.5, 0]}>
        <boxGeometry args={[width + 0.32, 0.24, depth + 0.32]} />
        <meshStandardMaterial color={worldPalette.rockDark} roughness={0.84} />
      </mesh>
    </group>
  );
}

function WindowGrid({ width, depth, height, night, seed }: { width: number; depth: number; height: number; night: boolean; seed: string }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const matrices = useMemo(() => {
    const random = createRng(seed + ":window-pattern");
    const item = new THREE.Object3D();
    const floors = Math.max(1, Math.min(4, Math.floor(height / 1.25)));
    const bays = Math.max(2, Math.min(5, Math.floor(width / 0.85)));
    const values: THREE.Matrix4[] = [];
    for (let floor = 0; floor < floors; floor++) {
      for (let bay = 0; bay < bays; bay++) {
        item.position.set((bay - (bays - 1) / 2) * (width / (bays + 0.4)), 0.9 + floor * 1.08, depth / 2 + 0.08);
        item.rotation.set(0, 0, 0);
        item.scale.set(0.36 + random() * 0.08, 0.42, 0.055);
        item.updateMatrix();
        values.push(item.matrix.clone());
      }
    }
    return values;
  }, [width, height, depth, seed]);
  useLayoutEffect(() => {
    if (!ref.current) return;
    matrices.forEach((matrix, index) => ref.current?.setMatrixAt(index, matrix));
    ref.current.instanceMatrix.needsUpdate = true;
  }, [matrices]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, matrices.length]} position={[0, 0.46, 0]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={worldPalette.windows} emissive={worldPalette.windows} emissiveIntensity={night ? 1.8 : 0.42} roughness={0.25} />
    </instancedMesh>
  );
}

function CastleKeep({ width, depth, wallHeight, banner }: { width: number; depth: number; wallHeight: number; banner: React.RefObject<THREE.Group | null> }) {
  return (
    <group position={[0, wallHeight + 0.58, 0]}>
      <mesh position={[0, 1.55, 0]} castShadow>
        <coneGeometry args={[Math.max(width, depth) * 0.63, 3.3, 6]} />
        <meshStandardMaterial color={worldPalette.brick} roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.18, 0]}>
        <octahedronGeometry args={[0.36]} />
        <meshStandardMaterial color={worldPalette.sun} emissive={worldPalette.amber} emissiveIntensity={1.5} metalness={0.4} />
      </mesh>
      {[-1, 1].flatMap((x) => [-1, 1].map((z) => (
        <Tower key={x + ":" + z} x={x * width * 0.34} z={z * depth * 0.32} />
      )))}
      <group ref={banner} position={[0, 4.1, 0]}>
        <mesh position={[0, 0.55, 0]}>
          <cylinderGeometry args={[0.045, 0.055, 1.6, 8]} />
          <meshStandardMaterial color={worldPalette.amber} metalness={0.7} />
        </mesh>
        <mesh position={[0.36, 0.96, 0]} rotation={[0, 0, -0.04]}>
          <planeGeometry args={[0.75, 0.48]} />
          <meshStandardMaterial color={worldPalette.brick} side={THREE.DoubleSide} roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

function Tower({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.18, z]}>
      <mesh position={[0, 0.86, 0]} castShadow>
        <cylinderGeometry args={[0.66, 0.78, 1.8, 8]} />
        <meshStandardMaterial color={worldPalette.rockLight} roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.86, 0]}>
        <cylinderGeometry args={[0.77, 0.77, 0.22, 8]} />
        <meshStandardMaterial color={worldPalette.rockDark} roughness={0.84} />
      </mesh>
      <mesh position={[0, 2.58, 0]} castShadow>
        <coneGeometry args={[0.8, 1.35, 6]} />
        <meshStandardMaterial color={worldPalette.brick} roughness={0.72} />
      </mesh>
      <mesh position={[0, 3.28, 0]}>
        <sphereGeometry args={[0.13, 10, 8]} />
        <meshStandardMaterial color={worldPalette.sun} emissive={worldPalette.amber} emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

function CottageRoof({ width, depth, wallHeight }: { width: number; depth: number; wallHeight: number }) {
  return (
    <group position={[0, wallHeight + 0.48, 0]}>
      <mesh position={[0, 0.65, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[Math.max(width, depth) * 0.72, 2.0, 4]} />
        <meshStandardMaterial color={worldPalette.brick} roughness={0.8} />
      </mesh>
      <Chimney x={width * 0.28} z={-depth * 0.18} />
      <mesh position={[0, 0.3, depth / 2 + 0.1]}>
        <boxGeometry args={[0.28, 0.48, 0.06]} />
        <meshStandardMaterial color={worldPalette.windows} emissive={worldPalette.amber} emissiveIntensity={0.22} />
      </mesh>
    </group>
  );
}

function ForgeRoof({ width, depth, wallHeight }: { width: number; depth: number; wallHeight: number }) {
  return (
    <group position={[0, wallHeight + 0.48, 0]}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <coneGeometry args={[Math.max(width, depth) * 0.7, 1.65, 4]} />
        <meshStandardMaterial color={worldPalette.wood} roughness={0.82} />
      </mesh>
      <Chimney x={width * 0.28} z={-depth * 0.12} />
      <mesh position={[0, 0.45, depth / 2 + 0.11]}>
        <boxGeometry args={[0.72, 0.82, 0.07]} />
        <meshStandardMaterial color={worldPalette.rockDark} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.52, depth / 2 + 0.16]}>
        <circleGeometry args={[0.23, 16]} />
        <meshBasicMaterial color={worldPalette.amber} />
      </mesh>
    </group>
  );
}

function Chimney({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 1.0, z]}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[0.48, 1.35, 0.48]} />
        <meshStandardMaterial color={worldPalette.rockDark} roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[0.62, 0.16, 0.62]} />
        <meshStandardMaterial color={worldPalette.rockLight} roughness={0.84} />
      </mesh>
    </group>
  );
}

function LibraryRoof({ width, depth, wallHeight }: { width: number; depth: number; wallHeight: number }) {
  return (
    <group position={[0, wallHeight + 0.45, 0]}>
      <mesh position={[0, 1.0, 0]}>
        <coneGeometry args={[Math.max(width, depth) * 0.6, 2.2, 6]} />
        <meshStandardMaterial color={worldPalette.studio} roughness={0.64} />
      </mesh>
      <mesh position={[0, 2.25, 0]}>
        <octahedronGeometry args={[0.48]} />
        <meshStandardMaterial color={worldPalette.cyan} emissive={worldPalette.cyan} emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0, 0.1, depth / 2 + 0.15]}>
        <boxGeometry args={[0.75, 0.9, 0.06]} />
        <meshStandardMaterial color={worldPalette.brick} roughness={0.86} />
      </mesh>
    </group>
  );
}

function CrystalRoof({ width, depth, wallHeight }: { width: number; depth: number; wallHeight: number }) {
  return (
    <group position={[0, wallHeight + 0.42, 0]}>
      <mesh position={[0, 1.1, 0]} rotation={[0, Math.PI / 4, 0]}>
        <octahedronGeometry args={[1.25]} />
        <meshStandardMaterial color={worldPalette.cyan} emissive={worldPalette.cyan} emissiveIntensity={0.72} metalness={0.28} roughness={0.18} transparent opacity={0.9} />
      </mesh>
      {[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, z]) => (
        <mesh key={x + ":" + z} position={[x * width * 0.34, 0.6, z * depth * 0.34]}>
          <cylinderGeometry args={[0.13, 0.2, 1.1, 8]} />
          <meshStandardMaterial color={worldPalette.amber} metalness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

function SpireRoof({ width, depth, wallHeight }: { width: number; depth: number; wallHeight: number }) {
  return (
    <group position={[0, wallHeight + 0.45, 0]}>
      <mesh position={[0, 0.9, 0]}>
        <coneGeometry args={[Math.max(width, depth) * 0.55, 2.2, 5]} />
        <meshStandardMaterial color={worldPalette.glass} roughness={0.34} metalness={0.22} />
      </mesh>
      <mesh position={[0, 2.1, 0]}>
        <sphereGeometry args={[0.18, 12, 10]} />
        <meshStandardMaterial color={worldPalette.sun} emissive={worldPalette.amber} emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[0, 2.7, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 1.1, 8]} />
        <meshStandardMaterial color={worldPalette.metal} metalness={0.75} />
      </mesh>
    </group>
  );
}

function StudioRoof({ width, depth, wallHeight }: { width: number; depth: number; wallHeight: number }) {
  return (
    <group position={[0, wallHeight + 0.45, 0]}>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[width * 0.84, 0.45, depth * 0.84]} />
        <meshStandardMaterial color={worldPalette.glass} metalness={0.5} roughness={0.22} />
      </mesh>
      {[-0.65, 0, 0.65].map((x) => (
        <mesh key={x} position={[x, 0.84, 0]} rotation={[0, 0, -0.58]}>
          <boxGeometry args={[0.9, 0.13, depth * 0.82]} />
          <meshStandardMaterial color={worldPalette.studio} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function WorkshopRoof({ width, depth, wallHeight }: { width: number; depth: number; wallHeight: number }) {
  return (
    <group position={[0, wallHeight + 0.45, 0]}>
      <mesh position={[0, 0.5, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[Math.max(width, depth) * 0.68, 1.7, 4]} />
        <meshStandardMaterial color={worldPalette.wood} roughness={0.86} />
      </mesh>
      <Chimney x={width * 0.26} z={-depth * 0.2} />
    </group>
  );
}

function ArenaBody({ width, depth }: { width: number; depth: number }) {
  return (
    <group>
      <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[Math.max(width, depth) * 0.61, Math.max(width, depth) * 0.7, 2.3, 10]} />
        <meshStandardMaterial color={worldPalette.rockLight} roughness={0.88} />
      </mesh>
      <mesh position={[0, 2.5, 0]}>
        <torusGeometry args={[Math.max(width, depth) * 0.57, 0.18, 8, 32]} />
        <meshStandardMaterial color={worldPalette.amber} metalness={0.35} roughness={0.42} />
      </mesh>
      {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((angle) => (
        <mesh key={angle} position={[Math.sin(angle) * 1.35, 2.8, Math.cos(angle) * 1.35]}>
          <cylinderGeometry args={[0.16, 0.2, 1.05, 8]} />
          <meshStandardMaterial color={worldPalette.rockDark} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}
