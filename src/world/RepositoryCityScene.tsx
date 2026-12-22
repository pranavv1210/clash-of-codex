"use client";

import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { Suspense, useMemo } from "react";
import * as THREE from "three";
import type { RepositoryCity } from "@/lib/github";
import { Building } from "./buildings/BuildingFactory";
import type { Archetype } from "./buildings/model";
import { Island } from "./islands/Island";
import type { IslandTheme, IslandSize } from "./islands/model";
import { Lighting } from "./lighting/Lighting";
import { Nature } from "./nature/Nature";
import { Airship, CargoDrone } from "./vehicles/Vehicles";
import { Sky } from "./sky/Sky";
import { worldPalette } from "./palette";

type District = RepositoryCity["districts"][number];
type CityFile = RepositoryCity["files"][number];

function hash(value: string) {
  let n = 2166136261;
  for (let i = 0; i < value.length; i++) n = Math.imul(n ^ value.charCodeAt(i), 16777619);
  return n >>> 0;
}
function rngFor(seed: string) {
  let state = hash(seed) || 1;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}
function root(path: string) { return path.includes("/") ? path.split("/")[0] : "Root"; }
function archetypeFor(file: CityFile, index: number): Archetype {
  const ext = file.extension.toLowerCase();
  if (["tsx", "jsx", "html", "css", "scss"].includes(ext)) return index % 4 === 0 ? "studio" : "dev";
  if (["json", "yaml", "yml", "toml", "sql"].includes(ext)) return "data";
  if (["test", "spec"].some((suffix) => file.path.toLowerCase().includes(suffix))) return "test";
  if (["md", "mdx", "txt"].includes(ext)) return "library";
  if (["sh", "bash", "dockerfile"].includes(ext)) return "workshop";
  if (["py", "ipynb"].includes(ext)) return index % 3 === 0 ? "control" : "dev";
  return index % 5 === 0 ? "comms" : "dev";
}
function themeFor(name: string): IslandTheme {
  const key = name.toLowerCase();
  if (["src", "app", "pages", "components"].some((v) => key.includes(v))) return "tech";
  if (["docs", "readme", "wiki"].some((v) => key.includes(v))) return "garden";
  if (["test", "spec", "qa"].some((v) => key.includes(v))) return "stone";
  if (["public", "assets", "static"].some((v) => key.includes(v))) return "paved";
  return "grass";
}

function FileBuilding({ file, index, seed, district, onFile }: {
  file: CityFile; index: number; seed: string; district: string;
  onFile: (path: string, district: string) => void;
}) {
  const archetype = archetypeFor(file, index);
  return (
    <group
      name={`file-building:${file.path}`}
      onClick={(event) => { event.stopPropagation(); onFile(file.path, district); }}
      onPointerOver={() => { document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { document.body.style.cursor = "auto"; }}
    >
      <Building archetype={archetype} seed={seed} night={false} />
    </group>
  );
}

function DistrictIsland({ district, city, index, onDistrict, onFile }: {
  district: District; city: RepositoryCity; index: number;
  onDistrict: (name: string) => void; onFile: (path: string, district: string) => void;
}) {
  const files = useMemo(
    () => city.files.filter((file) => root(file.path) === district.name).slice(0, district.name === "Root" ? 5 : 8),
    [city.files, district.name],
  );
  const layout = useMemo(() => {
    const random = rngFor(`${city.fullName}:${district.name}:layout`);
    return files.map((file, i) => {
      const cols = files.length > 5 ? 3 : 2;
      const row = Math.floor(i / cols), col = i % cols;
      return {
        file,
        index: i,
        x: (col - (cols - 1) / 2) * 4.3 + (random() - 0.5) * 0.22,
        z: (row - (Math.ceil(files.length / cols) - 1) / 2) * 4.1 + (random() - 0.5) * 0.22,
      };
    });
  }, [city.fullName, district.name, files]);
  const position = useMemo(() => {
    const count = Math.min(city.districts.length, 7);
    const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
    const radius = index === 0 ? 0 : 32 + (index % 2) * 3;
    return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius] as [number, number, number];
  }, [index, city.districts.length]);
  const size: IslandSize = index === 0 ? "HQ" : files.length > 5 ? "M" : "S";
  return (
    <group position={position}>
      <Island seed={`${city.fullName}:${district.name}:terrain`} size={size} theme={themeFor(district.name)} tier="high">
        {layout.map(({ file, index: fileIndex, x, z }) => (
          <group key={file.path} position={[x, 0, z]}>
            <FileBuilding file={file} index={fileIndex} seed={`${city.scannedCommit}:${file.path}`} district={district.name} onFile={onFile} />
          </group>
        ))}
        <group name="district-landscape">
          <Nature seed={`${city.fullName}:${district.name}:trees`} count={index === 0 ? 10 : 5} radius={index === 0 ? 8 : 5} />
        </group>
      </Island>
      <Html position={[0, 12, 0]} center distanceFactor={40}>
        <button className={`repo-city-label ${index === 0 ? "repo-city-label-main" : ""}`} onClick={(event) => { event.stopPropagation(); onDistrict(district.name); }}>
          {district.name}
          <span>{district.files.toLocaleString()} files · inspect district</span>
        </button>
      </Html>
    </group>
  );
}

function RepositoryWorld({ city, onDistrict, onFile }: {
  city: RepositoryCity; onDistrict: (name: string) => void; onFile: (path: string, district: string) => void;
}) {
  const districts = city.districts.slice(0, 7);
  return (
    <>
      <color attach="background" args={[worldPalette.skyZenith]} />
      <fog attach="fog" args={[worldPalette.skyZenith, 68, 145]} />
      <Sky night={false} />
      <Lighting night={false} tier="high" />
      <mesh position={[0, -14, 0]} receiveShadow>
        <cylinderGeometry args={[112, 126, 8, 96]} />
        <meshStandardMaterial color={worldPalette.rockDark} roughness={0.98} />
      </mesh>
      {districts.map((district, index) => (
        <DistrictIsland key={district.name} district={district} city={city} index={index} onDistrict={onDistrict} onFile={onFile} />
      ))}
      <Airship />
      <CargoDrone />
      <CargoDrone offset={2.4} />
      <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={18} maxDistance={115} maxPolarAngle={Math.PI / 2.05} />
    </>
  );
}

export default function RepositoryCityScene({ city, onDistrict, onFile }: {
  city: RepositoryCity; onDistrict: (name: string) => void; onFile: (path: string, district: string) => void;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [60, 43, 66], fov: 42, near: 0.1, far: 220 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
    >
      <Suspense fallback={null}>
        <RepositoryWorld city={city} onDistrict={onDistrict} onFile={onFile} />
      </Suspense>
    </Canvas>
  );
}
