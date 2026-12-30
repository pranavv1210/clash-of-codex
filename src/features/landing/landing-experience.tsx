"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight, ArrowUpRight, Blocks, CheckCircle2,
  Github, GitBranch, Layers3, LockKeyhole, Search, ShieldCheck,
  Sparkles, Workflow,
} from "lucide-react";
import type { PerfSample } from "@/world/perf/PerfMonitor";
import type { QualityTier } from "@/world/quality/tiers";
import type { CameraPreset } from "@/world/camera/CityCamera";
import { sceneArtUrl } from "@/lib/scene-art";
import "./splash-screen.css";

const WorldScene = dynamic(() => import("@/world/ShowroomScene"), {
  ssr: false,
  loading: () => <div className="cc-world-loading"><span className="cc-loading-mark"/>Preparing your kingdom…</div>,
});

const districts = [
  { key: "core", label: "Core Systems", path: "src/engine/", title: "Core Systems District", stack: "TypeScript · Three.js", building: "cityBuilder.ts", description: "The command heart of your repository. Foundational services, orchestration, and the systems that keep every product moving." },
  { key: "interface", label: "Interface", path: "src/app/", title: "Interface District", stack: "Next.js · React", building: "page.tsx", description: "A lively interface quarter where routes, components, and user experiences become connected buildings and walkable streets." },
  { key: "data", label: "Data Systems", path: "src/lib/", title: "Data Systems District", stack: "PostgreSQL · APIs", building: "database.ts", description: "The knowledge quarter: persistence, integrations, data pipelines, and the infrastructure behind every feature." },
  { key: "quality", label: "Quality / Testing", path: "tests/", title: "Quality & Testing District", stack: "Vitest · Playwright", building: "mission.spec.ts", description: "A fortified testing arena where checks, reviews, and quality gates protect every change before it ships." },
] as const;

function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={"cc-reveal " + className}>{children}</div>;
}

export default function LandingExperience() {
  const [district, setDistrict] = useState<(typeof districts)[number]["key"]>("core");
  const [ready, setReady] = useState(false);
  const [mountScene, setMountScene] = useState(false);
  const [quality, setQuality] = useState<QualityTier>("medium");
  const [perf, setPerf] = useState<PerfSample | null>(null);
  const selectedDistrict = useMemo(() => districts.find((item) => item.key === district) || districts[0], [district]);

  useEffect(() => {
    const timer = window.setTimeout(() => setMountScene(true), 220);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const narrow = window.innerWidth < 760;
    setQuality(coarse || narrow ? "low" : "medium");
  }, []);

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(".cc-reveal"));
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((node) => node.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -48px 0px" });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  const handlePerf = (sample: PerfSample) => setPerf(sample);
  const handleReady = () => setReady(true);
  const camera: CameraPreset = "mid";

  return (
    <main className="cc-landing">
      <header className="cc-nav">
        <Link href="/" className="cc-brand" aria-label="Clash of Codex home">
          <span className="cc-brand-mark"><ShieldCheck size={19}/></span>
          <span>Clash of Codex</span>
        </Link>
        <nav aria-label="Main navigation">
          <a href="#product">Product</a>
          <a href="#how-it-works">How It Works</a>
          <a href="#architecture">Architecture</a>
          <a href="#intelligence">Intelligence</a>
        </nav>
        <div className="cc-nav-actions">
          <a className="cc-nav-source" href="https://github.com/pranavv1210/clash-of-codex" target="_blank" rel="noreferrer" aria-label="View Clash of Codex source repository" title="View source repository"><Github size={17}/></a>
          <Link href="/auth/github" className="cc-button cc-button-primary cc-button-small">Sign In <ArrowUpRight size={15}/></Link>
        </div>
      </header>

      <section className="cc-hero" id="product">
        <div className="cc-hero-copy">
          <span className="cc-kicker"><i/> YOUR CODEBASE <ArrowRight size={13}/> LIVING KINGDOM</span>
          <h1>Your Codebase.<br/>Your World.<br/><em>Your Empire.</em></h1>
          <p>Transform your GitHub repositories into living, explorable 3D cities. Discover your architecture, explore your codebase, and experience engineering in a completely new way.</p>
          <div className="cc-hero-actions">
            <Link href="/auth/github" className="cc-button cc-button-primary">Enter Your World <ArrowRight size={17}/></Link>
            <a href="#how-it-works" className="cc-button cc-button-glass">Explore the Experience <ArrowRight size={16}/></a>
          </div>
          <div className="cc-capabilities">
            <div><Blocks/> Repository Districts</div>
            <div><Layers3/> Technology Buildings</div>
            <div><Workflow/> Real-Time Exploration</div>
            <div><Sparkles/> Engineering Intelligence</div>
          </div>
        </div>
        <div className="cc-hero-visual">
          <div className="cc-city-art cc-city-art-live" data-ready={ready} data-mounted={mountScene}>
            <div className="cc-city-poster" aria-hidden="true"/>
            {mountScene && <WorldScene seed="clash-of-codex-showcase" night={false} tier={quality} preset={camera} wireframe={false} onPerf={handlePerf} onReady={handleReady}/>}
            <div className="cc-art-vignette"/>
            <div className="cc-art-label"><span className="cc-live-dot"/><code>YOUR REPOSITORY</code><span>ILLUSTRATIVE · 3D KINGDOM PREVIEW</span></div>
            {!ready && <div className="cc-world-status"><span className="cc-loading-mark"/> Preparing the live 3D kingdom…</div>}
          </div>
          <div className="cc-visual-caption"><span className="cc-live-dot"/> YOUR REPOSITORY, REIMAGINED <span className="cc-caption-mono">{perf ? perf.fps + " FPS · LIVE WORLD PREVIEW" : "LIVE WORLD PREVIEW"}</span></div>
        </div>
      </section>

      <section className="cc-section cc-transform" id="how-it-works">
        <Reveal className="cc-section-intro">
          <span className="cc-section-kicker">TRANSFORMATION PIPELINE</span>
          <h2>From directory tree<br/>to living architecture</h2>
          <p>Every world is generated directly from your repository structure. Nothing is fabricated—folders shape terrain and districts, while source files determine building archetypes.</p>
        </Reveal>
        <div className="cc-steps">
          <Reveal><article><div className="cc-step-icon"><span>01</span><Github/></div><div><h3>Connect &amp; Validate Repository</h3><p>Authenticate with GitHub OAuth and select any public or private repository you have access to.</p></div><code>GitHub REST / GraphQL</code></article></Reveal>
          <Reveal><article><div className="cc-step-icon"><span>02</span><Layers3/></div><div><h3>Classify Districts &amp; Archetypes</h3><p>Directories map to specialized districts while file extensions and roles select distinct building silhouettes.</p></div><code>src/ → Districts</code></article></Reveal>
          <Reveal><article><div className="cc-step-icon"><span>03</span><Search/></div><div><h3>Explore &amp; Inspect in 3D</h3><p>Navigate smooth isometric terrain, focus districts, search via Cmd+K, and open any file directly on GitHub.</p></div><code>Interactive Three.js</code></article></Reveal>
        </div>
      </section>

      <section className="cc-section cc-district-section" id="architecture">
        <Reveal className="cc-section-heading">
          <div><span className="cc-section-kicker">DISTRICT ARCHITECTURE</span><h2>Every directory has a distinct<br/>architectural identity</h2></div>
          <div className="cc-district-tabs" role="tablist" aria-label="Repository district examples">
            {districts.map((item) => <button key={item.key} type="button" role="tab" aria-selected={district === item.key} className={district === item.key ? "active" : ""} onClick={() => setDistrict(item.key)}>{item.label}</button>)}
          </div>
        </Reveal>
        <div className="cc-district-showcase">
          <Reveal className="cc-district-image">
            <div className="cc-district-scene" role="img" aria-label={selectedDistrict.title + " fantasy district artwork"} style={{ backgroundImage: `url("${sceneArtUrl("district-" + selectedDistrict.key)}")` }}/>
            <div className="cc-image-corner-tag"><span className="cc-live-dot"/><code>{selectedDistrict.path}</code><span>DISTRICT ARCHETYPE PREVIEW</span></div>
          </Reveal>
          <Reveal className="cc-district-card">
            <div className="cc-district-meta"><code>{selectedDistrict.path}</code><span>DISTRICT ARCHETYPE</span></div>
            <h3>{selectedDistrict.title}</h3>
            <p>{selectedDistrict.description}</p>
            <div className="cc-district-data">
              <div><span>Primary Stack</span><code>{selectedDistrict.stack}</code></div>
              <div><span>Representative Building</span><code>{selectedDistrict.building}</code></div>
            </div>
            <div className="cc-tabs-foot">SELECT A DISTRICT TO EXPLORE ITS IDENTITY</div>
          </Reveal>
        </div>
      </section>

      <section className="cc-section cc-intelligence" id="intelligence">
        <Reveal className="cc-intel-art">
          <div className="cc-intel-world" role="img" aria-label="Night-time aerial view of a living technology kingdom" style={{ backgroundImage: `url("${sceneArtUrl("intelligence")}")` }}/>
          <div className="cc-intel-overlay"><div><span className="cc-live-dot"/><code>REPOSITORY → WORLD → INSIGHT</code></div><span>ENGINEERING INTELLIGENCE</span></div>
        </Reveal>
        <Reveal className="cc-intel-copy">
          <span className="cc-section-kicker">REPOSITORY INTELLIGENCE</span>
          <h2>Contextual developer tools, never permanent clutter</h2>
          <p>Panels appear only when you select a district or building. Inspect blob SHAs, jump between directories with Cmd+K, and trace repository activity without losing your place in the world.</p>
          <ul>
            <li><Search/> Global search and command palette</li>
            <li><GitBranch/> Context-aware file and district inspection</li>
            <li><LockKeyhole/> Secure, user-scoped GitHub access</li>
          </ul>
          <Link href="/auth/github" className="cc-button cc-button-primary">Connect your GitHub <ArrowRight size={17}/></Link>
        </Reveal>
      </section>

      <section className="cc-final-cta">
        <span className="cc-final-emblem"><ShieldCheck size={24}/></span>
        <span className="cc-section-kicker">YOUR KINGDOM IS WAITING</span>
        <h2>Stop staring at folders.<br/>Start exploring your empire.</h2>
        <p>Your code already has a world. It&apos;s time to see it.</p>
        <Link href="/auth/github" className="cc-button cc-button-primary">Establish Your Kingdom <ArrowRight size={17}/></Link>
        <span className="cc-security-note"><CheckCircle2 size={14}/> Secure GitHub OAuth · Your repositories stay yours</span>
      </section>
      <footer className="cc-footer"><span>© {new Date().getFullYear()} CLASH OF CODEX · THE STARTUP CITY</span><span>BUILT FOR THE NEXT GENERATION OF SOFTWARE ENGINEERING</span><Link href="/privacy"><LockKeyhole size={13}/> Privacy &amp; Security</Link></footer>
    </main>
  );
}
