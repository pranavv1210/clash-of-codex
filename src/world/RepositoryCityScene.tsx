"use client";

import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { Suspense, useMemo } from "react";
import * as THREE from "three";
import type { RepositoryCity } from "@/lib/github";
import { Building } from "./buildings/BuildingFactory";
import type { Archetype } from "./buildings/model";
import { Island } from "./islands/Island";
import type { IslandTheme } from "./islands/model";
import { Lighting } from "./lighting/Lighting";
import { Nature } from "./nature/Nature";
import { Airship, CargoDrone } from "./vehicles/Vehicles";
import { Sky } from "./sky/Sky";
import { worldPalette } from "./palette";
import {
  districtForPath,
  districtIslandPosition,
  districtIslandSize,
  filesForDistrict,
  layoutDistrictFiles,
} from "./repository-city-model";

type District = RepositoryCity["districts"][number];
type CityFile = RepositoryCity["files"][number];

function hash(value: string) {
  let n = 2166136261;
  for (let i = 0; i < value.length; i++) n = Math.imul(n ^ value.charCodeAt(i), 16777619);
  return n >>> 0;
}

function rngFor(seed: string) {
  let state = hash(seed) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function archetypeFor(file: CityFile, index: number): Archetype {
  const path = file.path.toLowerCase();
  const ext = file.extension.toLowerCase();
  if (/(^|[./_-])(test|tests|spec|specs|__tests__)([./_-]|$)/.test(path)) return "test";
  if (["tsx", "jsx", "html", "css", "scss", "vue", "svelte"].includes(ext)) return index % 4 === 0 ? "studio" : "dev";
  if (["json", "yaml", "yml", "toml", "sql", "prisma"].includes(ext)) return "data";
  if (["md", "mdx", "txt", "rst"].includes(ext) || path.endsWith("readme")) return "library";
  if (["sh", "bash", "dockerfile"].includes(ext) || path.endsWith("dockerfile")) return "workshop";
  if (["py", "ipynb"].includes(ext)) return index % 3 === 0 ? "control" : "dev";
  if (["go", "rs", "c", "cpp", "java", "kt"].includes(ext)) return "control";
  return index % 5 === 0 ? "comms" : "dev";
}

function themeFor(name: string): IslandTheme {
  const key = name.toLowerCase();
  if (["src", "app", "pages", "components", "lib"].some((v) => key === v || key.startsWith(v + "/"))) return "tech";
  if (["docs", "readme", "wiki"].some((v) => key.includes(v))) return "garden";
  if (["test", "spec", "qa", "__tests__"].some((v) => key.includes(v))) return "stone";
  if (["public", "assets", "static"].some((v) => key.includes(v))) return "paved";
  return "grass";
}

function FileBuilding({
  file,
  index,
  seed,
  district,
  onFile,
}: {
  file: CityFile;
  index: number;
  seed: string;
  district: string;
  onFile: (path: string, district: string) => void;
}) {
  const archetype = archetypeFor(file, index);
  return (
    <group
      name={`file-building:${file.path}`}
      onClick={(event) => {
        event.stopPropagation();
        onFile(file.path, district);
      }}
      onPointerOver={() => { document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { document.body.style.cursor = "auto"; }}
    >
      <Building archetype={archetype} seed={seed} night={false} />
    </group>
  );
}

function DistrictIsland({
  district,
  city,
  index,
  onDistrict,
  onFile,
}: {
  district: District;
  city: RepositoryCity;
  index: number;
  onDistrict: (name: string) => void;
  onFile: (path: string, district: string) => void;
}) {
  const files = useMemo(
    () => filesForDistrict(city.files, district.name),
    [city.files, district.name],
  );
  const layout = useMemo(() => layoutDistrictFiles(files), [files]);
  const position = districtIslandPosition(index, city.districts.length);
  const size = districtIslandSize(index, files.length);

  return (
    <group position={position}>
      <Island
        seed={`${city.fullName}:${district.name}:${city.scannedCommit}:terrain`}
        size={size}
        theme={themeFor(district.name)}
        tier="high"
      >
        {layout.map(({ file, index: fileIndex, x, z }) => (
          <group key={file.path} position={[x, 0, z]}>
            <FileBuilding
              file={file}
              index={fileIndex}
              seed={`${city.scannedCommit}:${file.path}`}
              district={district.name}
              onFile={onFile}
            />
          </group>
        ))}
        <group name="district-landscape">
          <Nature
            seed={`${city.fullName}:${district.name}:landscape`}
            count={index === 0 ? 12 : files.length > 5 ? 7 : 4}
            radius={index === 0 ? 8.5 : size === "L" ? 6.4 : size === "M" ? 4.8 : 3.2}
          />
        </group>
      </Island>
      <Html position={[0, size === "HQ" ? 15 : 12.5, 0]} center distanceFactor={42}>
        <button
          className={`repo-city-label ${index === 0 ? "repo-city-label-main" : ""}`}
          type="button"
          aria-label={`Inspect ${district.name}, ${district.files} files`}
          onClick={(event) => {
            event.stopPropagation();
            onDistrict(district.name);
          }}
        >
          <strong>{district.name}</strong>
          <span>{files.length} featured · {district.files.toLocaleString()} files</span>
        </button>
      </Html>
    </group>
  );
}

function CityConduit({ from, to }: { from: [number, number, number]; to: [number, number, number] }) {
  const curve = useMemo(() => {
    const start = new THREE.Vector3(from[0], 0.8, from[2]);
    const end = new THREE.Vector3(to[0], 0.8, to[2]);
    const control = new THREE.Vector3((start.x + end.x) / 2, 2.3, (start.z + end.z) / 2);
    return new THREE.QuadraticBezierCurve3(start, control, end);
  }, [from, to]);

  return (
    <mesh>
      <tubeGeometry args={[curve, 28, 0.12, 6, false]} />
      <meshStandardMaterial
        color={worldPalette.cyan}
        emissive={worldPalette.cyan}
        emissiveIntensity={0.55}
        transparent
        opacity={0.52}
        roughness={0.3}
      />
    </mesh>
  );
}

function RepositoryWorld({
  city,
  onDistrict,
  onFile,
}: {
  city: RepositoryCity;
  onDistrict: (name: string) => void;
  onFile: (path: string, district: string) => void;
}) {
  const districts = city.districts;
  const positions = useMemo(
    () => districts.map((_, index) => districtIslandPosition(index, districts.length)),
    [districts],
  );
  const conduits = positions.slice(1).filter((_, index) => index % 2 === 0);

  return (
    <>
      <Sky night={false} />
      <Lighting night={false} tier="high" />
      <mesh position={[0, -9.7, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[100, 128]} />
        <meshStandardMaterial color={worldPalette.water} roughness={0.28} metalness={0.22} transparent opacity={0.12} />
      </mesh>
      <mesh position={[0, -14, 0]} receiveShadow>
        <cylinderGeometry args={[112, 126, 8, 96]} />
        <meshStandardMaterial color={worldPalette.rockDark} roughness={0.98} />
      </mesh>
      {conduits.map((position, index) => (
        <CityConduit key={index} from={[0, 0, 0]} to={position} />
      ))}
      {districts.map((district, index) => (
        <DistrictIsland
          key={district.name}
          district={district}
          city={city}
          index={index}
          onDistrict={onDistrict}
          onFile={onFile}
        />
      ))}
      {districts.length === 0 && (
        <Html center position={[0, 6, 0]}>
          <div className="repo-city-empty">No source files found in this repository snapshot.</div>
        </Html>
      )}
      <Html position={[0, 19, 0]} center distanceFactor={54}>
        <div className="repo-city-world-title">
          <span>{city.fullName}</span>
          <small>{city.fileCount.toLocaleString()} indexed files · {city.districts.length} districts</small>
        </div>
      </Html>
      <Airship />
      <CargoDrone />
      <CargoDrone offset={2.4} />
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.075}
        target={[0, 1.5, 0]}
        minDistance={24}
        maxDistance={132}
        minPolarAngle={0.16}
        maxPolarAngle={Math.PI / 2.12}
        rotateSpeed={0.62}
        zoomSpeed={0.82}
        panSpeed={0.72}
      />
    </>
  );
}

export default function RepositoryCityScene({
  city,
  onDistrict,
  onFile,
}: {
  city: RepositoryCity;
  onDistrict: (name: string) => void;
  onFile: (path: string, district: string) => void;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [68, 78, 72], fov: 44, near: 0.1, far: 240 }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
    >
      <Suspense fallback={null}>
        <RepositoryWorld city={city} onDistrict={onDistrict} onFile={onFile} />
      </Suspense>
    </Canvas>
  );
}
