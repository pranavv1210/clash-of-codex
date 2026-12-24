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
}: {
  role: CrewRole;
  position: [number, number, number];
  name?: string;
  onSelect?: () => void;
}) {
  const root = useRef<THREE.Group>(null);
  const phase = role.length * 0.71;
  useFrame(({ clock }) => {
    if (!root.current) return;
    const time = clock.elapsedTime + phase;
    root.current.position.y = position[1] + Math.sin(time * 1.8) * 0.045;
    root.current.rotation.y = Math.sin(time * 0.55) * 0.035;
  });
  const color = colors[role];
  return (
    <group ref={root} position={position} scale={0.78} onClick={(event) => { event.stopPropagation(); onSelect?.(); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = "auto"; }}>
      <mesh position={[0, 0.16, 0]} receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.43, 20]} />
        <meshBasicMaterial color={worldPalette.amber} transparent opacity={0.18} depthWrite={false} />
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
          <strong>{name}</strong>
          <span>{role}</span>
        </button>
      </Html>
    </group>
  );
}
