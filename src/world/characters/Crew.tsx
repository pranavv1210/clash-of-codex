"use client";
import { useRef } from "react";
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
  name = role,
  onSelect,
  activityStatus = "available",
  missionTitle,
}: {
  role: CrewRole;
  position: [number, number, number];
  name?: string;
  onSelect?: () => void;
  activityStatus?: "working" | "available" | "needs_setup" | "disabled";
  missionTitle?: string | null;
}) {
  const root = useRef<THREE.Group>(null);
  const phase = role.length * 0.71;
  const workPositions: Record<CrewRole, [number, number, number]> = {
    Architect: [-8, 0.55, -13],
    Builder: [8, 0.55, 0],
    Engineer: [8, 0.55, 0],
    Researcher: [-12, 0.55, -3],
    Tester: [3, 0.55, 12],
    Reviewer: [11, 0.55, -8],
    DevOps: [-10, 0.55, 7],
  };
  useFrame(({ clock }, delta) => {
    if (!root.current) return;
    const time = clock.elapsedTime + phase;
    const target = activityStatus === "working" ? workPositions[role] : position;
    const ease = 1 - Math.exp(-delta * 2.2);
    root.current.position.x = THREE.MathUtils.lerp(root.current.position.x, target[0], ease);
    root.current.position.z = THREE.MathUtils.lerp(root.current.position.z, target[2], ease);
    root.current.position.y = THREE.MathUtils.lerp(root.current.position.y, target[1] + Math.sin(time * 1.8) * 0.045, ease);
    root.current.rotation.y = THREE.MathUtils.lerp(
      root.current.rotation.y,
      activityStatus === "working" ? Math.sin(time * 1.15) * 0.2 : Math.sin(time * 0.55) * 0.035,
      ease
    );
  });
  const color = colors[role];
  return (
    <group ref={root} position={position} scale={0.78} onClick={(event) => { event.stopPropagation(); onSelect?.(); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = "auto"; }}>
      <mesh position={[0, 0.16, 0]} receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.43, 20]} />
        <meshBasicMaterial color={activityStatus === "working" ? worldPalette.success : activityStatus === "needs_setup" ? worldPalette.amber : worldPalette.glass} transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.65, 0]} castShadow>
        <capsuleGeometry args={[0.2, 0.58, 6, 10]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.22, 0]} castShadow>
        <sphereGeometry args={[0.23, 16, 12]} />
        <meshStandardMaterial color={worldPalette.rockLight} roughness={0.88} />
      </mesh>
      <mesh position={[0, 1.13, 0.18]}>
        <boxGeometry args={[0.22, 0.055, 0.035]} />
        <meshStandardMaterial color={worldPalette.rockDark} roughness={0.8} />
      </mesh>
      <group position={[0, 1.22, 0.205]}>
        {[-0.082, 0.082].map((x) => (
          <group key={x} position={[x, 0.025, 0]}>
            <mesh><sphereGeometry args={[0.052, 10, 8]} /><meshStandardMaterial color={worldPalette.white} roughness={0.4} /></mesh>
            <mesh position={[0, 0, 0.039]}><sphereGeometry args={[0.026, 10, 8]} /><meshStandardMaterial color={worldPalette.rockDark} roughness={0.25} /></mesh>
            <mesh position={[-0.008, 0.012, 0.06]}><sphereGeometry args={[0.009, 8, 6]} /><meshBasicMaterial color={worldPalette.white} /></mesh>
          </group>
        ))}
        <mesh position={[0, -0.1, 0.015]} scale={[0.065, 0.022, 0.018]}>
          <sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color={worldPalette.wood} />
        </mesh>
      </group>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.23, 0.8, 0]} rotation={[0, 0, side * -0.28]}>
          <mesh castShadow><capsuleGeometry args={[0.075, 0.34, 4, 8]} /><meshStandardMaterial color={color} roughness={0.76} /></mesh>
          <mesh position={[0, -0.22, 0.025]}><sphereGeometry args={[0.085, 8, 8]} /><meshStandardMaterial color={worldPalette.rockLight} roughness={0.8} /></mesh>
        </group>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.105, 0.21, 0.02]}>
          <mesh castShadow><capsuleGeometry args={[0.075, 0.2, 4, 8]} /><meshStandardMaterial color={worldPalette.rockDark} roughness={0.86} /></mesh>
          <mesh position={[0, -0.13, 0.065]} castShadow><boxGeometry args={[0.18, 0.11, 0.26]} /><meshStandardMaterial color={worldPalette.wood} roughness={0.82} /></mesh>
        </group>
      ))}
      {role === "Architect" && (
        <group position={[0, 1.46, 0]}>
          <mesh><coneGeometry args={[0.3, 0.48, 5]} /><meshStandardMaterial color={worldPalette.glass} roughness={0.72} /></mesh>
          <mesh position={[0, -0.23, 0]}><cylinderGeometry args={[0.31, 0.34, 0.08, 12]} /><meshStandardMaterial color={worldPalette.amber} /></mesh>
        </group>
      )}
      {role === "Builder" && (
        <group>
          <mesh position={[0, 1.47, 0]}><cylinderGeometry args={[0.3, 0.27, 0.12, 12]} /><meshStandardMaterial color={worldPalette.amber} /></mesh>
          <mesh position={[0.31, 0.72, 0.08]} rotation={[0, 0, -0.2]}><boxGeometry args={[0.09, 0.56, 0.09]} /><meshStandardMaterial color={worldPalette.wood} /></mesh>
          <mesh position={[0.31, 1.02, 0.08]}><boxGeometry args={[0.3, 0.14, 0.18]} /><meshStandardMaterial color={worldPalette.metal} metalness={0.5} /></mesh>
        </group>
      )}
      {role === "Researcher" && (
        <group position={[0, 1.48, 0]}>
          <mesh><coneGeometry args={[0.34, 0.65, 7]} /><meshStandardMaterial color={worldPalette.studio} roughness={0.68} /></mesh>
          <mesh position={[0, -0.3, 0]}><cylinderGeometry args={[0.38, 0.38, 0.07, 16]} /><meshStandardMaterial color={worldPalette.amber} /></mesh>
        </group>
      )}
      {role === "Tester" && (
        <mesh position={[0.34, 0.64, 0.1]} rotation={[0, 0, -0.1]} castShadow>
          <boxGeometry args={[0.32, 0.43, 0.12]} /><meshStandardMaterial color={worldPalette.success} metalness={0.18} roughness={0.62} />
        </mesh>
      )}
      {role === "Reviewer" && (
        <group position={[0.33, 1.19, 0.15]}>
          <mesh><torusGeometry args={[0.16, 0.035, 8, 18]} /><meshStandardMaterial color={worldPalette.amber} metalness={0.6} /></mesh>
          <mesh position={[0.15, -0.14, 0]} rotation={[0, 0, -0.4]}><cylinderGeometry args={[0.025, 0.025, 0.28, 7]} /><meshStandardMaterial color={worldPalette.wood} /></mesh>
        </group>
      )}
      {role === "DevOps" && (
        <group>
          <mesh position={[0, 0.78, -0.24]} castShadow><boxGeometry args={[0.34, 0.5, 0.19]} /><meshStandardMaterial color={worldPalette.metal} metalness={0.28} roughness={0.7} /></mesh>
          <mesh position={[0, 1.46, 0]}><boxGeometry args={[0.4, 0.1, 0.34]} /><meshStandardMaterial color={worldPalette.amber} /></mesh>
        </group>
      )}
      <Html position={[0, 1.92, 0]} center distanceFactor={24} zIndexRange={[20, 0]}>
        <button className="repo-city-worker-label" type="button" onClick={(event) => { event.stopPropagation(); onSelect?.(); }}>
          <span className={"repo-city-worker-state state-" + activityStatus} aria-label={activityStatus.replaceAll("_", " ")} />
          <strong>{name}</strong>
          <span>{activityStatus === "working" ? "WORKING" : activityStatus === "needs_setup" ? "NEEDS SETUP" : role.toUpperCase()}</span>
          {activityStatus === "working" && missionTitle && <small>{missionTitle}</small>}
        </button>
      </Html>
    </group>
  );
}
