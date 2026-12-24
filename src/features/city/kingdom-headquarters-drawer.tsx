"use client";

import { ArrowRight, Castle, GitBranch, Monitor, RefreshCw, ScrollText, ShieldCheck, Sparkles, Users, Workflow } from "lucide-react";

type AgentSummary = { enabled: boolean; configuration_status: string; activity_status?: string | null };
type MissionSummary = { status: string; plan?: { approvalRequired?: boolean } | null };
type ProviderSummary = { configured: boolean; enabled: boolean };
type RuntimeSummary = { online: boolean; revoked_at: string | null };

type Panel = "missions" | "agents" | "checks" | "deployments" | "codeForge" | "activity" | "providers" | "runtime" | "settings" | "command";

export default function KingdomHeadquartersDrawer({
  open, city, agents, missions, providers, runtimeDevices, scanning, onClose, onOpen, onRescan,
}: {
  open: boolean;
  city: { fullName: string; defaultBranch: string; visibility: string; scannedAt: string; fileCount: number; directoryCount: number; districts: unknown[] };
  agents: AgentSummary[];
  missions: MissionSummary[];
  providers: ProviderSummary[];
  runtimeDevices: RuntimeSummary[];
  scanning: boolean;
  onClose: () => void;
  onOpen: (panel: Panel) => void;
  onRescan: () => void;
}) {
  const readyAgents = agents.filter((agent) => agent.enabled && agent.configuration_status === "available").length;
  const workingAgents = agents.filter((agent) => agent.activity_status === "working").length;
  const openMissions = missions.filter((mission) => !["completed", "failed", "cancelled"].includes(mission.status)).length;
  const approvalMissions = missions.filter((mission) => mission.status === "awaiting_approval" || (mission.status === "planned" && mission.plan?.approvalRequired)).length;
  const configuredProviders = providers.filter((provider) => provider.configured).length;
  const onlineDevices = runtimeDevices.filter((device) => device.online && !device.revoked_at).length;

  return (
    <aside className={`city-drawer city-drawer-headquarters ${open ? "is-open" : ""}`} aria-hidden={!open}>
      <div className="city-drawer-head">
        <div><span className="label">KINGDOM HEADQUARTERS</span><h2>Codex Keep</h2></div>
        <button className="city-drawer-close" type="button" onClick={onClose} aria-label="Close Codex Keep"><Castle size={15}/></button>
      </div>
      <section className="city-hq-identity">
        <span className="city-hq-crest"><Castle size={25}/></span>
        <div><strong>{city.fullName}</strong><span><GitBranch size={11}/>{city.defaultBranch} · {city.visibility}</span><small>Repository indexed {new Date(city.scannedAt).toLocaleString()}</small></div>
      </section>
      <div className="city-hq-stat-grid">
        <article><span><Users size={13}/> Workforce</span><strong>{readyAgents}<small> / {agents.length}</small></strong><em>{workingAgents} currently assigned</em></article>
        <article><span><ScrollText size={13}/> Missions</span><strong>{openMissions}</strong><em>{approvalMissions} need approval</em></article>
        <article><span><ShieldCheck size={13}/> Providers</span><strong>{configuredProviders}</strong><em>connected and enabled</em></article>
        <article><span><Monitor size={13}/> Local runners</span><strong>{onlineDevices}</strong><em>paired devices online</em></article>
      </div>
      <section className="city-hq-repository">
        <div className="city-hq-section-head"><span>REPOSITORY KNOWLEDGE</span><button type="button" onClick={onRescan} disabled={scanning}><RefreshCw size={12}/>{scanning ? "Scanning…" : "Rescan"}</button></div>
        <div className="city-hq-repo-stats">
          <div><strong>{city.fileCount.toLocaleString()}</strong><span>Files indexed</span></div>
          <div><strong>{city.directoryCount.toLocaleString()}</strong><span>Directories</span></div>
          <div><strong>{city.districts.length.toLocaleString()}</strong><span>Districts</span></div>
        </div>
      </section>
      <section className="city-hq-commands">
        <span className="city-hq-section-title">COMMAND THE KINGDOM</span>
        <button type="button" onClick={() => onOpen("command")}><Sparkles size={15}/><span><strong>Open Command Centre</strong><small>Give the Architect a software mission</small></span><ArrowRight size={14}/></button>
        <button type="button" onClick={() => onOpen("missions")}><ScrollText size={15}/><span><strong>Mission Board</strong><small>Review quests and approval gates</small></span><ArrowRight size={14}/></button>
        <button type="button" onClick={() => onOpen("agents")}><Users size={15}/><span><strong>Agent Barracks</strong><small>Inspect your AI workforce</small></span><ArrowRight size={14}/></button>
        <button type="button" onClick={() => onOpen("checks")}><Workflow size={15}/><span><strong>Testing Arena</strong><small>Inspect real GitHub Actions runs</small></span><ArrowRight size={14}/></button>
        <button type="button" onClick={() => onOpen("settings")}><ShieldCheck size={15}/><span><strong>Kingdom Settings</strong><small>Manage configuration and permissions</small></span><ArrowRight size={14}/></button>
      </section>
      <p className="city-hq-footnote">Every number is derived from the connected repository or saved product records. No decorative resources or simulated activity are counted.</p>
    </aside>
  );
}
