import { Building2, GitBranch, Layers, Sparkles, Zap } from "lucide-react";
import "./city.css";

export default function CityGenerationLoader({
  repositoryName,
}: {
  repositoryName?: string;
}) {
  return (
    <main
      className="city-generation-screen"
      role="status"
      aria-live="polite"
      aria-label="Generating repository city"
    >
      <div className="city-gen-backdrop-grid" aria-hidden="true" />
      <div className="city-gen-card">
        <div className="city-gen-brand">
          <span className="city-gen-brand-mark"><Building2 size={17} /></span>
          <span>CLASH <b>OF CODEX</b></span>
          <span className="city-gen-live"><i /> WORLD ENGINE ONLINE</span>
        </div>

        <div className="city-gen-portal" aria-hidden="true">
          <span className="city-gen-orbit city-gen-orbit-one" />
          <span className="city-gen-orbit city-gen-orbit-two" />
          <span className="city-gen-orbit city-gen-orbit-three" />
          <span className="city-gen-portal-core"><Layers size={34} /></span>
          <span className="city-gen-particle city-gen-particle-one" />
          <span className="city-gen-particle city-gen-particle-two" />
          <span className="city-gen-particle city-gen-particle-three" />
        </div>

        <div className="city-gen-copy">
          <span className="city-gen-eyebrow"><Sparkles size={13} /> INITIALIZING NEW WORLD</span>
          <h1>Your city is <em>taking shape.</em></h1>
          <p>
            {repositoryName
              ? <>Mapping <strong>{repositoryName}</strong> into a living code civilization.</>
              : "Reading the repository, shaping its districts, and raising your world."}
          </p>
        </div>

        <div className="city-gen-progress" aria-hidden="true"><i /></div>
        <div className="city-gen-stages" aria-label="Generation stages">
          <div className="city-gen-stage"><GitBranch size={15} /><span>Reading repository tree</span><b>01</b></div>
          <div className="city-gen-stage"><Layers size={15} /><span>Mapping folders into districts</span><b>02</b></div>
          <div className="city-gen-stage"><Building2 size={15} /><span>Raising buildings and terrain</span><b>03</b></div>
          <div className="city-gen-stage"><Zap size={15} /><span>Powering up your civilization</span><b>04</b></div>
        </div>
        <div className="city-gen-footer">
          <span>PLEASE KEEP THIS WINDOW OPEN</span>
          <span>GENERATING · DO NOT REFRESH</span>
        </div>
      </div>
    </main>
  );
}
