"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { AdaptiveDpr, Html, OrbitControls } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { RepositoryCity } from "@/lib/github";
import { Building } from "./buildings/BuildingFactory";
import { KingdomLandmarks, KINGDOM_BUILDING_LAYOUT, type KingdomBuildingId } from "./KingdomLandmarks";
import type { Archetype } from "./buildings/model";
import { IslandLife } from "./islands/IslandLife";
import { Lighting } from "./lighting/Lighting";
import { Nature } from "./nature/Nature";
import { Airship, CargoDrone } from "./vehicles/Vehicles";
import { Sky } from "./sky/Sky";
import { CrewStandIn, type CrewRole } from "./characters/Crew";
import { worldPalette } from "./palette";
import { selectRenderProfile, type QualityTier, type RenderProfile } from "./quality/tiers";
import {
  districtIslandPosition,
  districtIslandSize,
  filesForDistrict,
  layoutDistrictFiles,
  workerHomePosition,
  workerWorkPosition,
} from "./repository-city-model";

type District = RepositoryCity["districts"][number];
export type KingdomCameraPreset = "three-quarter" | "isometric" | "keep" | "building" | "character" | "top-down";
type CityFile = RepositoryCity["files"][number];
type WorldAgent = { id: string; role: string; display_name: string; enabled: boolean; configuration_status: string; activity_status?: "working" | "available" | "needs_setup" | "disabled"; current_mission_title?: string | null };

function archetypeFor(file: CityFile, index: number, isHeadquarters: boolean): Archetype {
  if (isHeadquarters && index === 0) return "hq";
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

function FileBuilding({
  file,
  index,
  seed,
  district,
  onFile,
  isHeadquarters,
}: {
  file: CityFile;
  index: number;
  seed: string;
  district: string;
  onFile: (path: string, district: string) => void;
  isHeadquarters: boolean;
}) {
  const archetype = archetypeFor(file, index, isHeadquarters);
  return (
    <group
      name={"file-building:" + file.path}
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
  quality,
  labelsVisible,
}: {
  district: District;
  city: RepositoryCity;
  index: number;
  onDistrict: (name: string) => void;
  onFile: (path: string, district: string) => void;
  quality: QualityTier;
  labelsVisible: boolean;
}) {
  const files = useMemo(
    () => filesForDistrict(city.files, district.name),
    [city.files, district.name],
  );
  const layout = useMemo(() => layoutDistrictFiles(files), [files]);
  const position = districtIslandPosition(index, city.districts.length);
  const size = districtIslandSize(index, files.length);
  const islandRadius = size === "HQ" ? 13 : size === "L" ? 11 : size === "M" ? 8 : 6;
  const occupied = useMemo(
    () => layout.map(({ x, z }) => [x, z] as [number, number]),
    [layout],
  );
  const landscapeDensity = index === 0 ? 14 : files.length > 5 ? 9 : files.length > 2 ? 7 : 5;

  return (
    <group position={position}>
      <group position={[0, 0.28, 0]}>
        {layout.map(({ file, index: fileIndex, x, z }) => (
          <group key={file.path} position={[x, 0, z]}>
            <FileBuilding
              file={file}
              index={fileIndex}
              seed={city.scannedCommit + ":" + file.path}
              district={district.name}
              onFile={onFile}
              isHeadquarters={index === 0 && fileIndex === 0}
            />
          </group>
        ))}
        <group name="district-landscape">
          <Nature
            seed={city.fullName + ":" + district.name + ":ground-cover"}
            count={landscapeDensity}
            radius={islandRadius * 0.68}
            quality={quality}
          />
          <IslandLife
            seed={city.fullName + ":" + district.name + ":living-city"}
            radius={islandRadius}
            occupied={occupied}
            density={landscapeDensity}
            quality={quality}
          />
        </group>
      </group>
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[islandRadius * 0.72, islandRadius * 0.72, 0.12, 28]} />
        <meshStandardMaterial color={worldPalette.paving} roughness={0.94} />
      </mesh>
      {labelsVisible && (
        <Html position={[0, size === "HQ" ? 18.5 : 15.3, 0]} center>
          <button
            className={"repo-city-label " + (index === 0 ? "repo-city-label-main" : "")}
            type="button"
            aria-label={"Inspect " + district.name + ", " + district.files + " files"}
            onClick={(event) => {
              event.stopPropagation();
              onDistrict(district.name);
            }}
          >
            <strong>{district.name}</strong>
            <span>{files.length} featured · {district.files.toLocaleString()} files</span>
          </button>
        </Html>
      )}
    </group>
  );
}

function CityConduit({ from, to }: { from: [number, number, number]; to: [number, number, number] }) {
  const curve = useMemo(() => {
    const start = new THREE.Vector3(from[0], 0.38, from[2]);
    const end = new THREE.Vector3(to[0], 0.38, to[2]);
    const control = new THREE.Vector3((start.x + end.x) / 2, 0.43, (start.z + end.z) / 2);
    return new THREE.QuadraticBezierCurve3(start, control, end);
  }, [from, to]);

  return (
    <mesh scale={[1, 0.16, 1]} receiveShadow>
      <tubeGeometry args={[curve, 36, 0.86, 8, false]} />
      <meshStandardMaterial color={worldPalette.paving} roughness={0.96} metalness={0.02} />
    </mesh>
  );
}

function RepositoryWorld({
  city,
  onDistrict,
  onFile,
  quality,
  agents,
  onAgent,
  onReady,
  onBuilding,
  cameraPreset,
  labelsVisible,
  cameraDistance,
}: {
  city: RepositoryCity;
  onDistrict: (name: string) => void;
  onFile: (path: string, district: string) => void;
  quality: QualityTier;
  agents: WorldAgent[];
  onAgent: (id: string) => void;
  onReady: () => void;
  onBuilding: (id: KingdomBuildingId) => void;
  cameraPreset: KingdomCameraPreset;
  labelsVisible: boolean;
  cameraDistance: number;
}) {
  const districts = city.districts;
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
  useEffect(() => {
    const frame = window.requestAnimationFrame(onReady);
    return () => window.cancelAnimationFrame(frame);
  }, [onReady]);
  const positions = useMemo(
    () => districts.map((_, index) => districtIslandPosition(index, districts.length)),
    [districts],
  );
  const conduits = positions.slice(1).filter((_, index) => index % 2 === 0);
  useEffect(() => {
    const target = new THREE.Vector3(0, 1.5, 0);
    const distance = cameraDistance;
    let position = new THREE.Vector3(distance * 0.55, distance * 0.63, distance * 0.58);
    if (cameraPreset === "isometric") {
      position = new THREE.Vector3(distance * 0.78, distance * 0.92, distance * 0.78);
    } else if (cameraPreset === "keep" && positions[0]) {
      target.set(positions[0][0], 3, positions[0][2]);
      position = new THREE.Vector3(target.x + 35, target.y + 32, target.z + 35);
    } else if (cameraPreset === "building" && positions[0]) {
      target.set(positions[0][0], 3, positions[0][2]);
      position = new THREE.Vector3(target.x + 17, target.y + 14, target.z + 18);
    } else if (cameraPreset === "character") {
      target.set(15, 1.1, 0);
      position = new THREE.Vector3(target.x + 11, target.y + 8, target.z + 12);
    } else if (cameraPreset === "top-down") {
      target.set(0, 0, 0);
      position = new THREE.Vector3(0, distance * 1.9, 0.08);
    }
    camera.up.set(0, cameraPreset === "top-down" ? 0 : 1, cameraPreset === "top-down" ? -1 : 0);
    camera.position.copy(position);
    camera.lookAt(target);
    if (controlsRef.current) {
      controlsRef.current.target.copy(target);
      controlsRef.current.update();
    }
  }, [camera, cameraDistance, cameraPreset, positions]);

  return (
    <>
      <Sky night={false} quality={quality} />
      <Lighting night={false} tier={quality} />
      <mesh position={[0, -6.7, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[68, 128]} />
        <meshStandardMaterial color={worldPalette.water} roughness={0.32} metalness={0.12} />
      </mesh>
      <mesh position={[0, -3.3, 0]} receiveShadow>
        <cylinderGeometry args={[41, 44, 7, 128]} />
        <meshStandardMaterial color={worldPalette.rockDark} roughness={0.98} />
      </mesh>
      <mesh position={[0, 0.23, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[41, 128]} />
        <meshStandardMaterial color={worldPalette.grass} roughness={1} />
      </mesh>
      <mesh position={[0, -0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[39.8, 41.1, 128]} />
        <meshStandardMaterial color={worldPalette.rockLight} roughness={0.96} />
      </mesh>
      <mesh position={[0, 0.255, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[40.4, 40.85, 128]} />
        <meshStandardMaterial color={worldPalette.grass} roughness={1} />
      </mesh>
      <group position={[0, 0.04, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
          <circleGeometry args={[39.8, 128]} />
          <meshBasicMaterial color={worldPalette.grass} transparent opacity={0.015} />
        </mesh>
      </group>

      {conduits.map((position, index) => (
        <CityConduit key={index} from={[0, 0, 0]} to={position} />
      ))}
      {KINGDOM_BUILDING_LAYOUT.map((building) => <CityConduit key={"kingdom-road:" + building.id} from={[0, 0, 0]} to={building.position} />)}
      <KingdomLandmarks agents={agents} onBuilding={onBuilding}  labelsVisible={labelsVisible}/>
      {districts.map((district, index) => (
        <DistrictIsland
          key={district.name}
          district={district}
          city={city}
          index={index}
          onDistrict={onDistrict}
          onFile={onFile}
          quality={quality}
          labelsVisible={labelsVisible}
        />
      ))}
      {agents.filter((agent) => agent.enabled).map((agent, index, enabledAgents) => {
        const role = ({
          architect: "Architect",
          builder: "Builder",
          engineer: "Engineer",
          researcher: "Researcher",
          tester: "Tester",
          reviewer: "Reviewer",
          devops: "DevOps",
        } as Record<string, CrewRole>)[agent.role.toLowerCase()];
        if (!role) return null;
        const home = workerHomePosition(index, enabledAgents.length);
        const work = workerWorkPosition(index, enabledAgents.length);
        const active = agent.activity_status === "working";
        const siteArchetype: Archetype = ({
          Architect: "control",
          Builder: "workshop",
          Engineer: "dev",
          Researcher: "library",
          Tester: "test",
          Reviewer: "studio",
          DevOps: "data",
        } as Record<CrewRole, Archetype>)[role];
        const workerHome: [number, number, number] = [home[0], home[1], home[2] + 0.95];
        const workerDesk: [number, number, number] = [work[0], work[1], work[2] + 1.15];
        const angle = Math.atan2(home[0], home[2]);
        return (
          <group key={agent.id}>
            <group
              position={home}
              rotation={[0, -angle, 0]}
              scale={0.39}
              onClick={(event) => { event.stopPropagation(); onAgent(agent.id); }}
              onPointerOver={() => { document.body.style.cursor = "pointer"; }}
              onPointerOut={() => { document.body.style.cursor = "auto"; }}
            >
              <Building archetype="home" seed={city.fullName + ":worker-home:" + agent.id} />
            </group>
            <group
              position={work}
              rotation={[0, -angle, 0]}
              scale={0.34}
              onClick={(event) => { event.stopPropagation(); onAgent(agent.id); }}
              onPointerOver={() => { document.body.style.cursor = "pointer"; }}
              onPointerOut={() => { document.body.style.cursor = "auto"; }}
            >
              <Building
                archetype={siteArchetype}
                seed={city.fullName + ":worker-station:" + agent.id}
                activity={active ? "active" : "idle"}
              />
            </group>
            <CrewStandIn
              role={role}
              name={agent.display_name}
              position={workerHome}
              workPosition={workerDesk}
              activityStatus={agent.activity_status || "available"}
              missionTitle={agent.current_mission_title}
              onSelect={() => onAgent(agent.id)}
            />
          </group>
        );
      })}
            {districts.length === 0 && (
        <Html center position={[0, 6, 0]}>
          <div className="repo-city-empty">No source files found in this repository snapshot.</div>
        </Html>
      )}
      {labelsVisible && (
        <Html position={[0, 22, 0]} center>
          <div className="repo-city-world-title">
            <span>{city.fullName}</span>
            <small>{city.fileCount.toLocaleString()} indexed files · {city.districts.length} districts</small>
          </div>
        </Html>
      )}
      <Airship />
      <CargoDrone />
      <CargoDrone offset={2.4} />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.075}
        target={[0, 1.5, 0]}
        minDistance={cameraPreset === "character" || cameraPreset === "building" ? 8 : quality === "low" ? 24 : 18}
        maxDistance={cameraPreset === "top-down" ? 190 : quality === "low" ? 140 : 132}
        minPolarAngle={cameraPreset === "top-down" ? 0.01 : 0.16}
        maxPolarAngle={Math.PI / 2.12}
        rotateSpeed={quality === "low" ? 0.52 : 0.62}
        zoomSpeed={quality === "low" ? 0.7 : 0.82}
        panSpeed={quality === "low" ? 0.55 : 0.72}
      />
    </>
  );
}

export default function RepositoryCityScene({
  city,
  onDistrict,
  onFile,
  agents = [],
  onAgent = () => undefined,
  onReady = () => undefined,
  onBuilding = () => undefined,
  cameraPreset = "three-quarter",
  labelsVisible = true,
}: {
  city: RepositoryCity;
  onDistrict: (name: string) => void;
  onFile: (path: string, district: string) => void;
  agents?: WorldAgent[];
  onAgent?: (id: string) => void;
  onReady?: () => void;
  onBuilding?: (id: KingdomBuildingId) => void;
  cameraPreset?: KingdomCameraPreset;
  labelsVisible?: boolean;
}) {
  const [profile, setProfile] = useState<RenderProfile>({
    tier: "medium",
    dpr: 1,
    touch: false,
  });

  useEffect(() => {
    const updateProfile = () => {
      const nav = navigator as Navigator & { deviceMemory?: number };
      const touch = window.matchMedia
        ? window.matchMedia("(pointer: coarse)").matches
        : "ontouchstart" in window;
      setProfile(selectRenderProfile(
        window.innerWidth,
        touch,
        nav.deviceMemory ?? 8,
        nav.hardwareConcurrency ?? 8,
        window.devicePixelRatio ?? 1,
      ));
    };
    updateProfile();
    window.addEventListener("resize", updateProfile);
    return () => window.removeEventListener("resize", updateProfile);
  }, []);

  const ringRadius = city.districts.length > 9 ? 28 : city.districts.length > 7 ? 24 : 20;
  const cameraDistance = profile.touch
    ? Math.max(98, ringRadius * 3.0)
    : Math.max(88, ringRadius * 2.75);
  const cameraPosition: [number, number, number] = [
    cameraDistance * 0.55,
    cameraDistance * 0.63,
    cameraDistance * 0.58,
  ];

  return (
    <Canvas
      shadows={profile.tier !== "low"}
      dpr={profile.dpr}
      camera={{
        position: cameraPosition,
        fov: profile.touch ? 48 : 43,
        near: 0.1,
        far: 280,
      }}
      performance={{ min: 0.62, max: 1, debounce: 300 }}
      gl={{
        antialias: profile.tier !== "low",
        powerPreference: "high-performance",
        stencil: false,
        toneMapping: THREE.ACESFilmicToneMapping,
        outputColorSpace: THREE.SRGBColorSpace,
      }}
    >
      <AdaptiveDpr pixelated />
      <Suspense fallback={null}>
        <RepositoryWorld
          city={city}
          onDistrict={onDistrict}
          onFile={onFile}
          quality={profile.tier}
          agents={agents}
          onAgent={onAgent}
          onReady={onReady}
          onBuilding={onBuilding}
          cameraPreset={cameraPreset}
          labelsVisible={labelsVisible}
          cameraDistance={cameraDistance}
        />
      </Suspense>
    </Canvas>
  );
}
