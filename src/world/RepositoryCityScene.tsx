"use client";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { Suspense, useMemo } from "react";
import { Island } from "@/world/islands/Island";
import { Building } from "@/world/buildings/BuildingFactory";
import type { RepositoryCity } from "@/lib/github";
import type { Archetype } from "@/world/buildings/model";
import { Lighting } from "@/world/lighting/Lighting";
import { Sky } from "@/world/sky/Sky";
import { createRng } from "@/world/rng";

const archetypes: Archetype[] = ["dev", "data", "test", "library", "workshop", "studio", "comms", "grid", "control", "home"];
const themes = ["grass", "tech", "garden", "paved", "stone"] as const;

function kindFor(name: string): Archetype {
  const value = name.toLowerCase();
  if (/test|spec|qa/.test(value)) return "test";
  if (/doc|wiki|readme/.test(value)) return "library";
  if (/api|server|backend|service/.test(value)) return "control";
  if (/ui|web|app|client|component/.test(value)) return "studio";
  if (/data|model|ml|ai|train/.test(value)) return "data";
  if (/infra|deploy|docker|kube|terraform|\.github/.test(value)) return "grid";
  return "dev";
}

export default function RepositoryCityScene({ city, onDistrict, onFile }: { city: RepositoryCity; onDistrict: (name: string) => void; onFile: (path: string, district: string) => void }) {
  const layout = useMemo(() => {
    const districts = city.districts.slice(0, 8);
    return districts.map((district, index) => {
      const angle = (index / Math.max(1, districts.length)) * Math.PI * 2 - Math.PI / 2;
      const radius = districts.length > 4 ? 27 : 22;
      const rng = createRng(`${city.fullName}:${district.name}`);
      const rootOf = (path: string) => path.includes("/") ? path.split("/")[0] : "Root";
      const districtFiles = city.files.filter((file) => rootOf(file.path) === district.name).slice(0, 9);
      const buildings = districtFiles.map((file, buildingIndex) => ({
        archetype: buildingIndex === 0 ? kindFor(district.name) : archetypes[Math.floor(rng() * archetypes.length)],
        position: [((buildingIndex % 3) - 1) * 3.2, 0, (Math.floor(buildingIndex / 3) - 1) * 3.2] as [number, number, number],
        seed: `${city.fullName}/${file.path}`,
        filePath: file.path,
      }));
      return { ...district, index, position: [Math.cos(angle) * radius, -1 + (index % 3) * 0.45, Math.sin(angle) * radius] as [number, number, number], theme: themes[index % themes.length], buildings };
    });
  }, [city]);
  return (
    <Canvas shadows dpr={[1, 1.6]} camera={{ position: [46, 38, 48], fov: 38, near: 0.1, far: 220 }}>
      <Suspense fallback={null}>
        <Sky night={false} />
        <Lighting night={false} tier="medium" />
        <group position={[0, 0, 0]}>
          <Island seed={`${city.fullName}:central`} size="HQ" theme="paved" tier="medium">
            <group position={[0, 0.4, 0]}>
              <Building archetype="hq" seed={`${city.fullName}:headquarters`} night={false} />
            </group>
            <Html position={[0, 10, 0]} center distanceFactor={28} occlude>
              <div className="repo-city-label repo-city-label-main">STARTUP CITY <span>{city.fileCount.toLocaleString()} files</span></div>
            </Html>
          </Island>
        </group>
        {layout.map((district) => (
          <group key={district.name} position={district.position}>
            <Island seed={`${city.fullName}:${district.name}`} size={district.files > 100 ? "L" : "M"} theme={district.theme} tier="medium">
              {district.buildings.map((building, i) => (
                <group key={building.seed} position={building.position} onClick={(event) => { event.stopPropagation(); if (building.filePath) onFile(building.filePath, district.name); else onDistrict(district.name); }} onPointerOver={(event) => { event.stopPropagation(); document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = "auto"; }}>
                  <Building archetype={building.archetype} seed={building.seed} night={false} />
                </group>
              ))}
              <Html position={[0, 8, 0]} center distanceFactor={24}>
                <button className="repo-city-label" onClick={(event) => { event.stopPropagation(); onDistrict(district.name); }}>
                  {district.name}<span>{district.files} files · explore</span>
                </button>
              </Html>
            </Island>
          </group>
        ))}
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} minDistance={18} maxDistance={110} maxPolarAngle={Math.PI / 2.05} />
      </Suspense>
    </Canvas>
  );
}
