"use client";

import { useEffect, useState } from "react";
import { Building2, Clock3, Sparkles } from "lucide-react";
import "./city.css";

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
    <main className="city-generation-screen" role="status" aria-live="polite" aria-label="Opening repository kingdom">
      <div className="city-gen-backdrop-grid" aria-hidden="true" />
      <div className="city-gen-card">
        <div className="city-gen-brand">
          <span className="city-gen-brand-mark"><Building2 size={18} /></span>
          <span>CLASH <b>OF CODEX</b></span>
          <span className="city-gen-live"><i /> WORLD ENGINE</span>
        </div>
        <div className="city-gen-portal" aria-hidden="true">
          <span className="city-gen-orbit city-gen-orbit-one" />
          <span className="city-gen-orbit city-gen-orbit-two" />
          <span className="city-gen-orbit city-gen-orbit-three" />
          <span className="city-gen-portal-core"><Sparkles size={34} /></span>
          <span className="city-gen-particle city-gen-particle-one" />
          <span className="city-gen-particle city-gen-particle-two" />
          <span className="city-gen-particle city-gen-particle-three" />
        </div>
        <div className="city-gen-copy">
          <span className="city-gen-eyebrow"><Sparkles size={13} /> KINGDOM INITIALIZATION</span>
          <h1>Your kingdom is <em>opening.</em></h1>
          <p>{repositoryName ? <>Preparing the world for <strong>{repositoryName}</strong>.</> : "Preparing your repository world and interactive scene."}</p>
        </div>
        <div className="city-gen-progress city-gen-progress-indeterminate" aria-label="Loading in progress"><i /></div>
        <div className="city-gen-current-operation">
          <span className="city-gen-operation-indicator" />
          <span>Opening the selected repository world</span>
          <strong>IN PROGRESS</strong>
        </div>
        <div className="city-gen-footer">
          <span><Clock3 size={12} /> ELAPSED {formatElapsed(elapsed)}</span>
          <span>LIVE OPERATION · NO ESTIMATED PERCENTAGE</span>
        </div>
      </div>
    </main>
  );
}
