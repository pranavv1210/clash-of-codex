"use client";

import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { Suspense, useMemo } from "react";
import * as THREE from "three";
import type { RepositoryCity } from "@/lib/github";

type District = RepositoryCity["districts"][number];
type Block = { seed: string; path: string; x: number; z: number; height: number; width: number; depth: number; color: string; district: string };

const palettes = ["#253746", "#344451", "#3c4d58", "#243d48", "#46515a", "#2c3e50", "#4a4f54"];
function hash(value: string) { let n = 2166136261; for (let i = 0; i < value.length; i++) n = Math.imul(n ^ value.charCodeAt(i), 16777619); return n >>> 0; }
function random(seed: string) { let state = hash(seed) || 1; return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; }; }
function root(path: string) { return path.includes("/") ? path.split("/")[0] : "Root"; }

function BuildingBlock({ block, onFile }: { block: Block; onFile: (path: string, district: string) => void }) {
  const rng = useMemo(() => random(block.seed), [block.seed]);
  const floors = Math.max(2, Math.floor(block.height / 1.35));
  const windows = useMemo(() => Array.from({ length: floors * 4 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (block.width / 2 + 0.012), y: 0.55 + Math.floor(i / 2) * 1.25, z: (rng() - 0.5) * block.depth * 0.72, lit: rng() > 0.58 })), [floors, block.width, block.depth, rng]);
  return (
    <group position={[block.x, 0, block.z]} onClick={(event) => { event.stopPropagation(); onFile(block.path, block.district); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = "auto"; }}>
      <mesh castShadow receiveShadow position={[0, block.height / 2, 0]}><boxGeometry args={[block.width, block.height, block.depth]} /><meshStandardMaterial color={block.color} roughness={0.78} metalness={0.16} /></mesh>
      <mesh castShadow position={[0, block.height + 0.08, 0]}><boxGeometry args={[block.width + 0.12, 0.16, block.depth + 0.12]} /><meshStandardMaterial color="#687781" roughness={0.7} metalness={0.2} /></mesh>
      {windows.map((w, i) => <mesh key={i} position={[w.x, w.y, w.z]}><boxGeometry args={[0.035, 0.48, 0.32]} /><meshStandardMaterial color={w.lit ? "#b9d5d9" : "#182a34"} emissive={w.lit ? "#80c7d8" : "#07121a"} emissiveIntensity={w.lit ? 0.35 : 0.04} metalness={0.35} roughness={0.28} /></mesh>)}
      <mesh position={[0, block.height + 0.22, 0]}><boxGeometry args={[block.width * 0.52, 0.1, block.depth * 0.52]} /><meshStandardMaterial color="#151f29" roughness={0.9} /></mesh>
    </group>
  );
}

function DistrictBlock({ district, city, index, onDistrict, onFile }: { district: District; city: RepositoryCity; index: number; onDistrict: (name: string) => void; onFile: (path: string, district: string) => void }) {
  const layout = useMemo(() => {
    const files = city.files.filter(file => root(file.path) === district.name).slice(0, 28);
    const rng = random(city.fullName + district.name);
    return files.map((file, i) => {
      const cols = 7, row = Math.floor(i / cols), col = i % cols;
      return { seed: city.fullName + file.path, path: file.path, x: (col - (cols - 1) / 2) * 2.6 + (rng() - 0.5) * 0.35, z: (row - 1.5) * 3.2 + (rng() - 0.5) * 0.35, height: 3 + rng() * 11, width: 1.45 + rng() * 0.6, depth: 1.5 + rng() * 0.6, color: palettes[Math.floor(rng() * palettes.length)], district: district.name };
    }) as Block[];
  }, [city, district.name]);
  const position = useMemo(() => { const angle = index / Math.max(1, Math.min(city.districts.length, 7)) * Math.PI * 2; const radius = 38; return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius] as [number, number, number]; }, [index, city.districts.length]);
  return (
    <group position={position}>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.15, 0]}><circleGeometry args={[17, 64]} /><meshStandardMaterial color="#253b3c" roughness={0.96} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}><ringGeometry args={[15.5, 16.2, 64]} /><meshStandardMaterial color="#7fa7a2" emissive="#214a50" emissiveIntensity={0.28} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}><planeGeometry args={[31, 31]} /><meshStandardMaterial color="#29333a" roughness={0.95} /></mesh>
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.8, 31]} /><meshStandardMaterial color="#687277" roughness={0.9} /></mesh>
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[31, 3.8]} /><meshStandardMaterial color="#687277" roughness={0.9} /></mesh>
      {layout.map(block => <BuildingBlock key={block.seed} block={block} onFile={onFile} />)}
      <Html position={[0, 16, 0]} center distanceFactor={45}>
        <button className="repo-city-label" onClick={(event) => { event.stopPropagation(); onDistrict(district.name); }}>{district.name}<span>{district.files.toLocaleString()} files · enter district</span></button>
      </Html>
    </group>
  );
}

function UrbanWorld({ city, onDistrict, onFile }: { city: RepositoryCity; onDistrict: (name: string) => void; onFile: (path: string, district: string) => void }) {
  return (
    <>
      <color attach="background" args={["#101c27"]} />
      <fog attach="fog" args={["#101c27", 75, 155]} />
      <ambientLight intensity={0.65} />
      <hemisphereLight args={["#b7d7e8", "#202b2e", 1.15]} />
      <directionalLight position={[-35, 65, 25]} intensity={3.2} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-100} shadow-camera-right={100} shadow-camera-top={100} shadow-camera-bottom={-100} shadow-bias={-0.00015} />
      <directionalLight position={[28, 18, -32]} intensity={1.1} color="#83b4d1" />
      <mesh receiveShadow position={[0, -1.3, 0]}><cylinderGeometry args={[115, 125, 2, 96]} /><meshStandardMaterial color="#1b282e" roughness={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.28, 0]}><circleGeometry args={[110, 96]} /><meshStandardMaterial color="#17252d" roughness={1} /></mesh>
      {Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, r = 78; return <mesh key={i} position={[Math.cos(a) * r, 5 + (i % 5) * 3, Math.sin(a) * r]} castShadow><boxGeometry args={[4 + i % 3, 12 + (i % 7) * 5, 4 + i % 4]} /><meshStandardMaterial color={palettes[i % palettes.length]} roughness={0.85} /></mesh>; })}
      {city.districts.slice(0, 7).map((district, i) => <DistrictBlock key={district.name} district={district} city={city} index={i} onDistrict={onDistrict} onFile={onFile} />)}
      <OrbitControls makeDefault enableDamping dampingFactor={0.07} minDistance={24} maxDistance={125} maxPolarAngle={Math.PI / 2.05} />
    </>
  );
}

export default function RepositoryCityScene({ city, onDistrict, onFile }: { city: RepositoryCity; onDistrict: (name: string) => void; onFile: (path: string, district: string) => void }) {
  return <Canvas shadows dpr={[1, 1.75]} camera={{ position: [82, 58, 82], fov: 42, near: 0.1, far: 240 }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}><Suspense fallback={null}><UrbanWorld city={city} onDistrict={onDistrict} onFile={onFile} /></Suspense></Canvas>;
}
