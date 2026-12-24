"use client";

import { useRef, useState } from "react";
import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { worldPalette } from "../palette";

export type CrewRole = "Architect" | "Builder" | "Engineer" | "Researcher" | "Tester" | "Reviewer" | "DevOps";

const colors: Record<CrewRole, string> = {
  Architect: worldPalette.glass,
  Builder: worldPalette.brick,
  Engineer: worldPalette.brick,
  Researcher: worldPalette.studio,
  Tester: worldPalette.success,
  Reviewer: worldPalette.rockDark,
  DevOps: worldPalette.cyan,
};

export function CrewStandIn({
  role,
  position,
  workPosition,
  name = role,
  onSelect,
  activityStatus = "available",
  missionTitle,
}: {
  role: CrewRole;
  position: [number, number, number];
  workPosition?: [number, number, number];
  name?: string;
  onSelect?: () => void;
  activityStatus?: "working" | "available" | "needs_setup" | "disabled";
  missionTitle?: string | null;
}) {
  const root = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const tool = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const phase = role.length * 0.71;
  const color = colors[role];
  const workTarget = workPosition ?? position;

  useFrame(({ clock }, delta) => {
    if (!root.current) return;
    const t = clock.elapsedTime + phase;
    const target = activityStatus === "working" ? workTarget : position;
    const dx = target[0] - root.current.position.x;
    const dz = target[2] - root.current.position.z;
    const distance = Math.hypot(dx, dz);
    const walking = distance > 0.16;
    if (walking) {
      const step = Math.min(distance, delta * 2.8);
      root.current.position.x += (dx / distance) * step;
      root.current.position.z += (dz / distance) * step;
      root.current.position.y = THREE.MathUtils.damp(root.current.position.y, target[1] + Math.abs(Math.sin(t * 8.5)) * 0.075, 7, delta);
      const heading = Math.atan2(dx, dz);
      root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, heading, 9, delta);
    } else {
      root.current.position.y = THREE.MathUtils.damp(root.current.position.y, target[1] + Math.sin(t * 1.9) * 0.025, 4, delta);
      if (activityStatus === "working") {
        root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, Math.sin(t * 0.45) * 0.08, 2, delta);
      }
    }

    const walkSwing = walking ? Math.sin(t * 8.5) * 0.54 : activityStatus === "working" ? Math.sin(t * 4.8) * 0.18 : Math.sin(t * 1.8) * 0.025;
    if (leftLeg.current) leftLeg.current.rotation.x = walkSwing;
    if (rightLeg.current) rightLeg.current.rotation.x = -walkSwing;
    if (leftArm.current) {
      leftArm.current.rotation.x = walking ? -walkSwing * 0.9 : activityStatus === "working" ? Math.sin(t * 4.8) * 0.1 : 0;
      leftArm.current.rotation.z = activityStatus === "working" ? -0.16 : 0.04;
    }
    if (rightArm.current) {
      rightArm.current.rotation.x = walking ? walkSwing * 0.9 : activityStatus === "working" ? -0.48 + Math.sin(t * 5.3) * 0.12 : 0;
      rightArm.current.rotation.z = activityStatus === "working" ? 0.18 : -0.04;
    }
    if (tool.current) {
      tool.current.rotation.z = activityStatus === "working" && !walking ? Math.sin(t * 5.3) * 0.18 : 0;
    }
  });

  return (
    <group
      ref={root}
      position={position}
      scale={0.68}
      onClick={(event) => { event.stopPropagation(); onSelect?.(); }}
      onPointerOver={() => { setHovered(true); document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = "auto"; }}
    >
      <mesh position={[0, 0.13, 0]} receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.52, 24]} />
        <meshBasicMaterial color={activityStatus === "working" ? worldPalette.success : activityStatus === "needs_setup" ? worldPalette.amber : worldPalette.cyan} transparent opacity={0.2} depthWrite={false} />
      </mesh>

      <group ref={leftLeg} position={[-0.11, 0.43, 0]}>
        <mesh position={[0, -0.15, 0]} castShadow>
          <capsuleGeometry args={[0.075, 0.26, 4, 8]} />
          <meshStandardMaterial color={worldPalette.rockDark} roughness={0.88} />
        </mesh>
        <mesh position={[0, -0.31, 0.07]} castShadow>
          <boxGeometry args={[0.19, 0.1, 0.25]} />
          <meshStandardMaterial color={worldPalette.wood} roughness={0.86} />
        </mesh>
      </group>
      <group ref={rightLeg} position={[0.11, 0.43, 0]}>
        <mesh position={[0, -0.15, 0]} castShadow>
          <capsuleGeometry args={[0.075, 0.26, 4, 8]} />
          <meshStandardMaterial color={worldPalette.rockDark} roughness={0.88} />
        </mesh>
        <mesh position={[0, -0.31, 0.07]} castShadow>
          <boxGeometry args={[0.19, 0.1, 0.25]} />
          <meshStandardMaterial color={worldPalette.wood} roughness={0.86} />
        </mesh>
      </group>

      <mesh position={[0, 0.83, 0]} castShadow>
        <capsuleGeometry args={[0.24, 0.52, 6, 10]} />
        <meshStandardMaterial color={color} roughness={0.74} />
      </mesh>
      <mesh position={[0, 0.6, 0.02]} castShadow>
        <torusGeometry args={[0.22, 0.045, 6, 16]} />
        <meshStandardMaterial color={worldPalette.amber} metalness={0.52} roughness={0.42} />
      </mesh>

      <group ref={leftArm} position={[-0.25, 1.03, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <capsuleGeometry args={[0.085, 0.34, 4, 8]} />
          <meshStandardMaterial color={color} roughness={0.76} />
        </mesh>
        <mesh position={[0, -0.42, 0.04]}>
          <sphereGeometry args={[0.085, 10, 8]} />
          <meshStandardMaterial color={worldPalette.rockLight} roughness={0.85} />
        </mesh>
      </group>
      <group ref={rightArm} position={[0.25, 1.03, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <capsuleGeometry args={[0.085, 0.34, 4, 8]} />
          <meshStandardMaterial color={color} roughness={0.76} />
        </mesh>
        <mesh position={[0, -0.42, 0.04]}>
          <sphereGeometry args={[0.085, 10, 8]} />
          <meshStandardMaterial color={worldPalette.rockLight} roughness={0.85} />
        </mesh>
      </group>

      <mesh position={[0, 1.38, 0]} castShadow>
        <sphereGeometry args={[0.235, 16, 12]} />
        <meshStandardMaterial color={worldPalette.rockLight} roughness={0.88} />
      </mesh>
      <mesh position={[0, 1.31, 0.19]}>
        <boxGeometry args={[0.22, 0.045, 0.025]} />
        <meshStandardMaterial color={worldPalette.rockDark} />
      </mesh>
      <group position={[0, 1.38, 0.215]}>
        {[-0.075, 0.075].map((x) => (
          <group key={x} position={[x, 0.02, 0]}>
            <mesh><sphereGeometry args={[0.047, 10, 8]} /><meshStandardMaterial color={worldPalette.white} /></mesh>
            <mesh position={[0, 0, 0.036]}><sphereGeometry args={[0.023, 10, 8]} /><meshStandardMaterial color={worldPalette.rockDark} /></mesh>
          </group>
        ))}
        <mesh position={[0, -0.09, 0.006]} scale={[0.06, 0.02, 0.016]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color={worldPalette.brick} />
        </mesh>
      </group>

      {role === "Architect" && (
        <group position={[0, 1.62, 0]}>
          <mesh><coneGeometry args={[0.29, 0.42, 5]} /><meshStandardMaterial color={worldPalette.glass} roughness={0.72} /></mesh>
          <mesh position={[0, -0.2, 0]}><cylinderGeometry args={[0.31, 0.34, 0.07, 12]} /><meshStandardMaterial color={worldPalette.amber} /></mesh>
        </group>
      )}
      {role === "Builder" && (
        <group ref={tool} position={[0.42, 0.86, 0.08]}>
          <mesh rotation={[0, 0, -0.18]}><boxGeometry args={[0.075, 0.68, 0.075]} /><meshStandardMaterial color={worldPalette.wood} /></mesh>
          <mesh position={[0, 0.28, 0]}><boxGeometry args={[0.34, 0.16, 0.2]} /><meshStandardMaterial color={worldPalette.metal} metalness={0.55} /></mesh>
          <mesh position={[0, 0.59, 0]}><cylinderGeometry args={[0.25, 0.22, 0.1, 12]} /><meshStandardMaterial color={worldPalette.amber} /></mesh>
        </group>
      )}
      {role === "Researcher" && (
        <group position={[0, 1.65, 0]}>
          <mesh><coneGeometry args={[0.32, 0.6, 7]} /><meshStandardMaterial color={worldPalette.studio} roughness={0.68} /></mesh>
          <mesh position={[0, -0.28, 0]}><cylinderGeometry args={[0.37, 0.37, 0.07, 16]} /><meshStandardMaterial color={worldPalette.amber} /></mesh>
        </group>
      )}
      {role === "Tester" && (
        <mesh position={[0.34, 0.84, 0.12]} rotation={[0, 0, -0.12]} castShadow>
          <boxGeometry args={[0.32, 0.44, 0.12]} />
          <meshStandardMaterial color={worldPalette.success} metalness={0.18} roughness={0.62} />
        </mesh>
      )}
      {role === "Reviewer" && (
        <group position={[0.36, 1.32, 0.17]}>
          <mesh><torusGeometry args={[0.16, 0.035, 8, 18]} /><meshStandardMaterial color={worldPalette.amber} metalness={0.6} /></mesh>
          <mesh position={[0.14, -0.14, 0]} rotation={[0, 0, -0.4]}><cylinderGeometry args={[0.025, 0.025, 0.28, 7]} /><meshStandardMaterial color={worldPalette.wood} /></mesh>
        </group>
      )}
      {role === "DevOps" && (
        <group>
          <mesh position={[0, 0.86, -0.22]} castShadow><boxGeometry args={[0.35, 0.5, 0.19]} /><meshStandardMaterial color={worldPalette.metal} metalness={0.28} roughness={0.7} /></mesh>
          <mesh position={[0, 1.64, 0]}><boxGeometry args={[0.42, 0.1, 0.34]} /><meshStandardMaterial color={worldPalette.amber} /></mesh>
        </group>
      )}

      {activityStatus === "working" && (
        <group position={[0, 1.95, 0]}>
          <mesh>
            <octahedronGeometry args={[0.13]} />
            <meshStandardMaterial color={worldPalette.sun} emissive={worldPalette.amber} emissiveIntensity={1.8} />
          </mesh>
        </group>
      )}

      {(hovered || activityStatus === "working" || activityStatus === "needs_setup") && (
        <Html position={[0, 2.18, 0]} center distanceFactor={82} zIndexRange={[20, 0]}>
          <button
            className="repo-city-worker-label"
            type="button"
            onClick={(event) => { event.stopPropagation(); onSelect?.(); }}
            title={missionTitle || name}
          >
            <span className={"repo-city-worker-state state-" + activityStatus} />
            <strong>{hovered ? name : activityStatus === "working" ? "AT WORK" : "SETUP"}</strong>
            {activityStatus === "working" && hovered && missionTitle && <small>{missionTitle}</small>}
          </button>
        </Html>
      )}
    </group>
  );
}
