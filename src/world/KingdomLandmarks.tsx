"use client";
import { Html } from "@react-three/drei";
import { Building } from "./buildings/BuildingFactory";
import type { Archetype } from "./buildings/model";
export type KingdomBuildingId = "keep" | "barracks" | "forge" | "academy" | "arena" | "dock" | "vault" | "board";
export type KingdomBuildingLayout = { id: KingdomBuildingId; name: string; subtitle: string; archetype: Archetype; position: [number, number, number]; labelHeight: number; role?: string };
export const KINGDOM_BUILDING_LAYOUT: KingdomBuildingLayout[] = [
 {id:"keep",name:"Codex Keep",subtitle:"Kingdom headquarters",archetype:"hq",position:[0,.25,-15],labelHeight:18,role:"architect"},
 {id:"barracks",name:"Agent Barracks",subtitle:"AI workforce",archetype:"home",position:[10.6,.25,-10.6],labelHeight:9,role:"builder"},
 {id:"forge",name:"Code Forge",subtitle:"Implementation workshop",archetype:"workshop",position:[15,.25,0],labelHeight:9,role:"builder"},
 {id:"academy",name:"Knowledge Academy",subtitle:"Repository research",archetype:"library",position:[10.6,.25,10.6],labelHeight:9,role:"researcher"},
 {id:"arena",name:"Testing Arena",subtitle:"Validation and quality",archetype:"test",position:[0,.25,15],labelHeight:9,role:"tester"},
 {id:"dock",name:"Deployment Dock",subtitle:"Release operations",archetype:"comms",position:[-10.6,.25,10.6],labelHeight:10,role:"devops"},
 {id:"vault",name:"Resource Vault",subtitle:"AI providers and models",archetype:"data",position:[-15,.25,0],labelHeight:9},
 {id:"board",name:"Mission Board",subtitle:"Engineering quests",archetype:"studio",position:[-10.6,.25,-10.6],labelHeight:9},
];
type KingdomWorker = { role: string; enabled: boolean; activity_status?: string };
export function KingdomLandmarks({agents,onBuilding,labelsVisible=false}:{agents:KingdomWorker[];onBuilding:(id:KingdomBuildingId)=>void;labelsVisible?:boolean}) {
 return <>{KINGDOM_BUILDING_LAYOUT.map((building)=>{
  const active=building.role?agents.some((agent)=>agent.enabled&&agent.role===building.role&&agent.activity_status==="working"):false;
  return <group key={building.id} position={building.position}
   onClick={(event)=>{event.stopPropagation();onBuilding(building.id);}}
   onPointerOver={()=>{document.body.style.cursor="pointer";}}
   onPointerOut={()=>{document.body.style.cursor="auto";}}>
   <Building archetype={building.archetype} seed={"clash-of-codex:"+building.id} night={false}/>
   {labelsVisible && (
    <Html position={[0,building.labelHeight,0]} center distanceFactor={38} zIndexRange={[30,0]}>
     <button className={"repo-city-landmark-label"+(active?" is-active":"")} type="button" onClick={(event)=>{event.stopPropagation();onBuilding(building.id);}}>
      <strong>{building.name}</strong><span>{active?"WORK IN PROGRESS":building.subtitle}</span>
     </button>
    </Html>
   )}
  </group>;
 })}</>;
}
