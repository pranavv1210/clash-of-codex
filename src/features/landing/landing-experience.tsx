"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";
import { ArrowRight, ArrowUpRight, Building2, Castle, Code2, Github, Layers3, LockKeyhole, Network, Search, ShieldCheck, Sparkles, Workflow, BrainCircuit, ChevronRight } from "lucide-react";

const districts = {
  core: { label: "Core Systems", path: "src/engine/", title: "Core Systems District", desc: "High-authority citadel spires and fortified terraces for runtime engines, state orchestration, and procedural world builders.", stack: "TypeScript · Three.js", building: "cityBuilder.ts" },
  interface: { label: "Interface", path: "src/app/", title: "Interface District", desc: "Glass-fronted towers, connected walkways, and bright interaction hubs representing routes, screens, and reusable UI components.", stack: "React · Next.js", building: "page.tsx" },
  data: { label: "Data Systems", path: "src/lib/", title: "Data Systems District", desc: "Deep infrastructure vaults and storage towers representing persistence, API clients, data models, and secure service boundaries.", stack: "PostgreSQL · Octokit", building: "github.ts" },
  quality: { label: "Quality / Testing", path: "tests/", title: "Quality District", desc: "Precision observatories and fortified test labs for validation, accessibility checks, integration suites, and reliable releases.", stack: "Vitest · Playwright", building: "city.test.ts" },
};

const citySceneImages = [
  "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=1400&q=85",
  "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1400&q=85",
  "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1400&q=85",
] as const;

const citySceneAlt = [
  "Dense modern city skyline at golden hour",
  "Downtown city skyline with illuminated high-rise buildings",
  "Wide urban skyline of modern towers",
] as const;

function CityArtwork({ wide = false, scene = 0 }: { wide?: boolean; scene?: 0 | 1 | 2 }) {
  return <div className={`cc-city-art ${wide ? "cc-city-art-wide" : ""} cc-city-scene-${scene}`} aria-label={citySceneAlt[scene]} role="img">
    <Image className="cc-city-photo" src={citySceneImages[scene]} alt={citySceneAlt[scene]} fill priority={scene === 0} sizes={wide ? "(max-width: 1000px) 100vw, 60vw" : "(max-width: 1000px) 100vw, 50vw"}/>
    <div className="cc-art-halo"/><div className="cc-art-orbit orbit-a"/><div className="cc-art-orbit orbit-b"/>
    <div className="cc-art-island">
      <div className="cc-road road-one"/><div className="cc-road road-two"/><div className="cc-road road-three"/>
      <div className="cc-building tower tower-one"><i/><i/><i/><b/></div>
      <div className="cc-building tower tower-two"><i/><i/><i/><b/></div>
      <div className="cc-building tower tower-three"><i/><i/><b/></div>
      <div className="cc-building block block-one"><i/><i/><b/></div>
      <div className="cc-building block block-two"><i/><i/><b/></div>
      <div className="cc-building block block-three"><i/><b/></div>
      <div className="cc-building citadel"><i/><i/><i/><i/><b/></div>
      <div className="cc-bridge"/><div className="cc-tree tree-one"/><div className="cc-tree tree-two"/><div className="cc-tree tree-three"/>
    </div>
    <div className="cc-art-label"><span className="cc-live-dot"/> <code>src/engine/cityBuilder.ts</code><span>CORE SYSTEMS · CITADEL SPIRE</span></div>
  </div>;
}

export default function LandingExperience() {
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scrollScale = useSpring(scrollYProgress, { stiffness: 110, damping: 28, restDelta: 0.001 });
  const reveal = {
    initial: { opacity: 0, y: reduceMotion ? 0 : 30, filter: reduceMotion ? "blur(0px)" : "blur(7px)" },
    whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
    viewport: { once: true, amount: 0.16 },
    transition: { duration: reduceMotion ? 0 : 0.72, ease: [0.22, 1, 0.36, 1] as const },
  };
  const [district, setDistrict] = useState<keyof typeof districts>("core");
  const d = districts[district];
  return <div className="cc-landing">
    <motion.div className="cc-scroll-progress" style={{ scaleX: reduceMotion ? 0 : scrollScale }} aria-hidden="true" />
    <header className="cc-nav">
      <a className="cc-brand" href="#top"><span className="cc-brand-mark"><Castle size={18}/></span><span>Clash of Codex</span></a>
      <nav aria-label="Primary navigation"><a href="#product">Product</a><a href="#how-it-works">How It Works</a><a href="#districts">Architecture</a><a href="#intelligence">Intelligence</a></nav>
      <div className="cc-nav-actions"><a className="cc-nav-github" href="https://github.com/pranavv1210/clash-of-codex" target="_blank" rel="noreferrer"><Code2 size={16}/> GitHub</a><Link className="cc-button cc-button-primary cc-button-small" href="/auth/github">Sign In <ArrowUpRight size={15}/></Link></div>
    </header>
    <main id="top">
      <section id="product" className="cc-hero">
        <div className="cc-hero-copy">
          <div className="cc-kicker"><span/> GitHub Repository <ArrowRight size={13}/> 3D Civilization</div>
          <h1>Your Codebase.<br/>Your World.<br/><em>Your Empire.</em></h1>
          <p>Transform your GitHub repositories into living, explorable 3D cities. Discover your architecture, explore your codebase, and experience engineering in a completely new way.</p>
          <div className="cc-hero-actions"><Link href="/auth/github" className="cc-button cc-button-primary">Enter Your World <ArrowRight size={17}/></Link><a href="#how-it-works" className="cc-button cc-button-glass">Explore the Experience <ChevronRight size={16}/></a></div>
          <div className="cc-capabilities"><div><Building2/><span>Repository Districts</span></div><div><Layers3/><span>Technology Buildings</span></div><div><Network/><span>Real-Time Exploration</span></div><div><BrainCircuit/><span>Engineering Intelligence</span></div></div>
        </div>
        <div className="cc-hero-visual"><CityArtwork scene={0}/><div className="cc-visual-caption"><span className="cc-live-dot"/> <span>YOUR REPOSITORY, REIMAGINED</span><span className="cc-caption-mono">LIVE WORLD PREVIEW</span></div></div>
      </section>
      <motion.section id="how-it-works" className="cc-section cc-transform" {...reveal}>
        <div className="cc-section-intro"><span className="cc-section-kicker">TRANSFORMATION PIPELINE</span><h2>From directory tree<br/>to living architecture</h2><p>Every world is generated directly from your repository structure. Nothing is fabricated—folders shape terrain and districts, while source files determine building archetypes.</p></div>
        <div className="cc-steps">
          <article><div className="cc-step-icon"><span>01</span><Github/></div><div><h3>Connect &amp; Validate Repository</h3><p>Authenticate with GitHub OAuth and select any public or private repository you have access to.</p></div><code>GitHub REST / GraphQL</code></article>
          <article><div className="cc-step-icon"><span>02</span><Layers3/></div><div><h3>Classify Districts &amp; Archetypes</h3><p>Directories map to specialized districts while file extensions and roles select distinct building silhouettes.</p></div><code>src/ → Districts</code></article>
          <article><div className="cc-step-icon"><span>03</span><Search/></div><div><h3>Explore &amp; Inspect in 3D</h3><p>Navigate smooth isometric terrain, focus districts, search via Cmd+K, and open any file directly on GitHub.</p></div><code>Interactive Three.js</code></article>
        </div>
      </motion.section>
      <motion.section id="districts" className="cc-section cc-districts" {...reveal}>
        <div className="cc-section-heading"><div><span className="cc-section-kicker">DISTRICT ARCHITECTURE</span><h2>Every directory has a distinct<br/>architectural identity</h2></div><div className="cc-district-tabs" role="tablist" aria-label="District architecture examples">{Object.entries(districts).map(([key,item])=><button key={key} type="button" role="tab" aria-selected={district===key} className={district===key?"active":""} onClick={()=>setDistrict(key as keyof typeof districts)}>{item.label}</button>)}</div></div>
        <div className="cc-district-showcase"><div className="cc-district-image"><CityArtwork wide scene={1}/><div className="cc-image-corner-tag"><span className="cc-live-dot"/> WORLD ARCHITECTURE / PREVIEW</div></div><article className="cc-district-card"><div className="cc-district-meta"><code>{d.path}</code><span>DISTRICT ARCHETYPE</span></div><h3>{d.title}</h3><p>{d.desc}</p><div className="cc-district-data"><div><span>Primary Stack</span><code>{d.stack}</code></div><div><span>Representative Building</span><code>{d.building}</code></div></div><div className="cc-tabs-foot">SELECT A DISTRICT TO EXPLORE ITS IDENTITY</div></article></div>
      </motion.section>
      <motion.section id="intelligence" className="cc-section cc-intelligence" {...reveal}>
        <div className="cc-intel-art"><CityArtwork wide scene={2}/><div className="cc-intel-overlay"><div><span className="cc-live-dot"/> SYSTEMS ONLINE</div><code>REPO → WORLD → INSIGHT</code></div></div>
        <div className="cc-intel-copy"><span className="cc-section-kicker cc-violet">REPOSITORY INTELLIGENCE</span><h2>Contextual developer tools, never permanent clutter</h2><p>Panels appear only when you select a district or building. Inspect blob SHAs, jump between directories with Cmd+K, and trace repository activity without losing your place in the world.</p><ul><li><Search/> Global search and command palette</li><li><Workflow/> Context-aware file and district inspection</li><li><ShieldCheck/> Secure, user-scoped GitHub access</li></ul><Link href="/auth/github" className="cc-button cc-button-primary">Connect your GitHub <ArrowRight size={16}/></Link></div>
      </motion.section>
      <motion.section id="github" className="cc-final-cta" {...reveal}><div className="cc-final-emblem"><Castle size={22}/></div><span className="cc-section-kicker">YOUR CODE IS A WORLD WAITING TO BE EXPLORED</span><h2>Ready to build your empire?</h2><p>Connect GitHub. Choose your repository. Step into your city.</p><Link href="/auth/github" className="cc-button cc-button-primary">Enter Your World <ArrowRight size={17}/></Link><div className="cc-security-note"><LockKeyhole size={14}/> Scoped access · Secure OAuth · Your repositories stay yours</div></motion.section>
    </main>
    <footer className="cc-footer"><a className="cc-brand" href="#top"><span className="cc-brand-mark"><Castle size={16}/></span><span>Clash of Codex</span></a><span>YOUR CODEBASE. YOUR WORLD. YOUR EMPIRE.</span><Link href="/privacy">Privacy &amp; Security <ArrowUpRight size={14}/></Link></footer>
  </div>;
}
