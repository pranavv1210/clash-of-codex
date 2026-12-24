"use client";

import { useEffect, useState } from "react";
import { Building2, Castle, Clock3, Cloud, Sparkles } from "lucide-react";
import "./city.css";
import "./stitch-kingdom.css";
import "./city-generation-loader.css";

function formatElapsed(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return String(minutes).padStart(2, "0") + ":" + String(remainder).padStart(2, "0");
}

export default function CityGenerationLoader({ repositoryName }: { repositoryName?: string }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const startedAt = performance.now();
    const interval = window.setInterval(() => {
      setElapsed(Math.floor((performance.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <main className="city-generation-screen coc-cloud-generation" role="status" aria-live="polite" aria-label="Opening repository kingdom">
      <div className="city-gen-cloudscape" aria-hidden="true">
        <div className="city-gen-kingdom-backdrop"/>
        <div className="city-gen-sun-glow"/>
        <div className="city-gen-cloud-curtain city-gen-cloud-curtain-left"><i/><i/><i/><i/></div>
        <div className="city-gen-cloud-curtain city-gen-cloud-curtain-right"><i/><i/><i/><i/></div>
        <div className="city-gen-cloud-bank"><i/><i/><i/><i/><i/></div>
        <div className="city-gen-cloud-mist"/>
      </div>
      <section className="city-gen-cloud-card">
        <div className="city-gen-brand">
          <span className="city-gen-brand-mark"><Castle size={18}/></span>
          <span>CLASH <b>OF CODEX</b></span>
          <span className="city-gen-live"><i/> WORLD ENGINE</span>
        </div>
        <div className="city-gen-cloud-crest" aria-hidden="true">
          <span className="city-gen-crest-ring"/>
          <span className="city-gen-crest-shield"><Castle size={35}/></span>
          <span className="city-gen-cloud-spark"><Sparkles size={15}/></span>
        </div>
        <div className="city-gen-copy">
          <span className="city-gen-eyebrow"><Cloud size={13}/> CLOUDS OVER THE KINGDOM</span>
          <h1>Your world is <em>taking shape.</em></h1>
          <p>{repositoryName ? <>Opening <strong>{repositoryName}</strong> and mapping its real repository structure.</> : "Connecting to GitHub, mapping your repository and preparing the living world."}</p>
        </div>
        <div className="city-gen-progress city-gen-progress-indeterminate" aria-label="Repository world loading"><i/></div>
        <div className="city-gen-current-operation">
          <span className="city-gen-operation-indicator"/>
          <span><Building2 size={13}/> Fetching repository and preparing the 3D scene</span>
          <strong>IN PROGRESS</strong>
        </div>
        <div className="city-gen-footer">
          <span><Clock3 size={12}/> ELAPSED {formatElapsed(elapsed)}</span>
          <span>REAL REPOSITORY DATA · NO SIMULATED PROGRESS</span>
        </div>
      </section>
    </main>
  );
}
