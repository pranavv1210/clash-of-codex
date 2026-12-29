"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import {
  Activity, AlertTriangle, ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, Bot, Castle,
  CheckCircle2, CircleHelp, Clock3, Code2, FileCode2, Folder, GitBranch,
  Hammer, KeyRound, Layers3, LockKeyhole, Plus, RefreshCw, Rocket, ScrollText, Search,
  Send, Settings, ShieldCheck, Sparkles, Terminal, Trophy, Users, X, Zap,
} from "lucide-react";
import type { RepositoryCity } from "@/lib/github";
import "./kingdom-screen.css";

export type Screen =
  | "overview" | "missions" | "agents" | "forge" | "academy" | "testing"
  | "deployments" | "resources" | "gate" | "approvals" | "achievements"
  | "products" | "notifications" | "settings";

type MissionPlan = {
  summary: string;
  steps: Array<{ title: string; description: string; role: string }>;
  affectedFiles: string[];
  risks: string[];
  approvalRequired: boolean;
};
type ForgeFile = {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
  patch: string | null;
  blob_url: string;
};
type Mission = {
  id: string; title: string; description: string; status: string; priority: string;
  execution_mode: string; created_at: string; plan?: MissionPlan | null;
  execution_branch?: string | null; pull_request_url?: string | null; pull_request_number?: number | null;
};
type Agent = {
  id: string; role: string; display_name: string; description: string; enabled: boolean;
  model_id: string | null; provider_connection_id: string | null; provider_name: string | null;
  provider_type: string | null; configuration_status: string;
  activity_status?: "working" | "available" | "needs_setup" | "disabled";
  current_mission_title?: string | null;
};
type Provider = {
  id: string; provider_type: string; name: string; api_base_url: string;
  enabled: boolean; configured: boolean; created_at?: string;
};
type ProviderModel = { id: string; name: string };
type WorkflowRun = {
  id: number; name: string; display_title: string; run_number: number; status: string;
  conclusion: string | null; branch: string | null; event: string; created_at: string;
  updated_at: string; html_url: string;
};
type Deployment = {
  id: number; ref: string; sha: string; environment: string; task: string;
  created_at: string; description: string | null; state: string;
  environment_url: string | null; log_url: string | null; updated_at: string;
};
type Runtime = {
  database: { configured: boolean; working: boolean; message: string };
  codex: { implemented: boolean; working: boolean; message: string };
};
type ScreenInfo = { title: string; eyebrow: string; description: string; icon: typeof Castle };

const SCREENS: Record<Screen, ScreenInfo> = {
  overview: { title: "The Codex Keep", eyebrow: "KINGDOM OVERVIEW", description: "A living overview of this repository, its architecture, and the engineering work recorded so far.", icon: Castle },
  missions: { title: "Royal Mission Board", eyebrow: "QUESTS & ORDERS", description: "Track active engineering quests, queued orders, and completed deeds.", icon: ScrollText },
  agents: { title: "Agent Barracks", eyebrow: "YOUR ENGINEERING WORKERS", description: "Configure the specialist workers that can plan and carry out missions for this kingdom.", icon: Users },
  forge: { title: "The Code Forge", eyebrow: "ENGINEERING WORKSPACE", description: "Inspect approved plans, affected repository files, execution branches, and pull requests.", icon: Hammer },
  academy: { title: "Knowledge Academy", eyebrow: "REPOSITORY KNOWLEDGE", description: "Browse documentation that was actually indexed from the selected GitHub branch.", icon: BookOpen },
  testing: { title: "The Testing Arena", eyebrow: "GITHUB ACTIONS", description: "Workflow history and conclusions reported by GitHub for this repository.", icon: ShieldCheck },
  deployments: { title: "Deployment Dock", eyebrow: "GITHUB DEPLOYMENTS", description: "Deployment environments and their latest status records, sourced from GitHub.", icon: Rocket },
  resources: { title: "The Resource Vault", eyebrow: "AI PROVIDERS & MODELS", description: "Manage encrypted provider connections and discover the models each provider exposes.", icon: KeyRound },
  gate: { title: "The Kingdom Gate", eyebrow: "RUNTIME & EXECUTION", description: "Inspect the real application runtime health and the availability of execution services.", icon: Terminal },
  approvals: { title: "Royal Decrees", eyebrow: "APPROVAL QUEUE", description: "Review missions whose Architect plans explicitly require elevated approval.", icon: LockKeyhole },
  achievements: { title: "Hall of Achievements", eyebrow: "KINGDOM PROGRESSION", description: "Verified milestones derived from your repository and persisted engineering activity.", icon: Trophy },
  products: { title: "Product Districts", eyebrow: "KINGDOM MAP", description: "Explore the directories and file groups that form this repository's districts.", icon: Layers3 },
  notifications: { title: "Royal Dispatch & Alerts", eyebrow: "RECENT ACTIVITY", description: "A timeline of persisted mission updates and GitHub workflow runs. No simulated alerts.", icon: Activity },
  settings: { title: "Kingdom Settings", eyebrow: "REPOSITORY & ACCOUNT", description: "Review the selected repository, connected services, and live runtime diagnostics.", icon: Settings },
};

const NAV: Array<{ id: Screen; label: string; icon: typeof Castle }> = [
  { id: "overview", label: "Kingdom", icon: Castle },
  { id: "products", label: "Products", icon: Layers3 },
  { id: "missions", label: "Missions", icon: ScrollText },
  { id: "agents", label: "Workers", icon: Users },
  { id: "academy", label: "Knowledge", icon: BookOpen },
  { id: "forge", label: "Code Forge", icon: Hammer },
  { id: "testing", label: "Testing Arena", icon: ShieldCheck },
  { id: "deployments", label: "Deployments", icon: Rocket },
  { id: "resources", label: "Resource Vault", icon: KeyRound },
  { id: "gate", label: "Kingdom Gate", icon: Terminal },
  { id: "approvals", label: "Approvals", icon: LockKeyhole },
  { id: "achievements", label: "Achievements", icon: Trophy },
  { id: "notifications", label: "Dispatch", icon: Activity },
  { id: "settings", label: "Settings", icon: Settings },
];

async function responseJson<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw new Error(payload.error || "The request could not be completed.");
  return payload;
}
function csrfToken() {
  return typeof document === "undefined" ? "" : document.cookie.match(/(?:^|; )coc_csrf=([^;]+)/)?.[1] || "";
}
function label(value: string) { return value.replaceAll("_", " ").replaceAll("-", " "); }
function time(value?: string | null) {
  if (!value) return "Time unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Time unavailable" : date.toLocaleString();
}
function relativeTime(value?: string | null) {
  if (!value) return "Time unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time unavailable";
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return Math.floor(seconds / 60) + "m ago";
  if (seconds < 86400) return Math.floor(seconds / 3600) + "h ago";
  if (seconds < 604800) return Math.floor(seconds / 86400) + "d ago";
  return date.toLocaleDateString();
}
function statusTone(value: string) {
  const v = value.toLowerCase();
  if (["success", "completed", "available", "ready", "published"].includes(v)) return "good";
  if (["failure", "failed", "error", "cancelled", "disabled"].includes(v)) return "bad";
  if (["in_progress", "running", "working", "queued", "pending", "planning", "planned"].includes(v)) return "busy";
  return "neutral";
}
function Status({ value }: { value: string }) {
  return <span className={"ks-status " + statusTone(value)}><i />{label(value)}</span>;
}
function Empty({ title, detail }: { title: string; detail: string }) {
  return <div className="ks-empty"><span className="ks-empty-icon"><CircleHelp size={23} /></span><strong>{title}</strong><p>{detail}</p></div>;
}
function Section({ title, detail, action, children }: { title: string; detail?: string; action?: ReactNode; children: ReactNode }) {
  return <section className="ks-section"><div className="ks-section-head"><div><h2>{title}</h2>{detail && <p>{detail}</p>}</div>{action}</div>{children}</section>;
}
function Metric({ label: metricLabel, value, hint, icon: Icon }: { label: string; value: string | number; hint: string; icon: typeof Castle }) {
  return <article className="ks-metric"><span className="ks-metric-icon"><Icon size={18}/></span><small>{metricLabel}</small><strong>{value}</strong><em>{hint}</em></article>;
}
function ActionButton({ children, onClick, disabled, variant = "primary", type = "button" }: { children: ReactNode; onClick?: () => void; disabled?: boolean; variant?: "primary" | "secondary" | "quiet"; type?: "button" | "submit" }) {
  return <button className={"ks-button " + variant} type={type} onClick={onClick} disabled={disabled}>{children}</button>;
}

export default function KingdomScreen({ city, screen, initialError = "", onboarding = false }: { city: RepositoryCity | null; screen: Screen; initialError?: string; onboarding?: boolean }) {
  const [missions, setMissions] = useState<Mission[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [checks, setChecks] = useState<WorkflowRun[]>([]);
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [runtime, setRuntime] = useState<Runtime | null>(null);
  const [models, setModels] = useState<Record<string, ProviderModel[]>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(initialError);
  const [draft, setDraft] = useState("");
  const [priority, setPriority] = useState("normal");
  const [executionMode, setExecutionMode] = useState("cloud");
  const [saving, setSaving] = useState(false);
  const [busyMission, setBusyMission] = useState("");
  const [busyAgent, setBusyAgent] = useState("");
  const [busyProvider, setBusyProvider] = useState("");
  const [selectedMission, setSelectedMission] = useState<Mission | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [providerType, setProviderType] = useState<"openai" | "anthropic" | "openai_compatible">("openai");
  const [providerName, setProviderName] = useState("");
  const [providerKey, setProviderKey] = useState("");
  const [providerUrl, setProviderUrl] = useState("");
  const [missionFilter, setMissionFilter] = useState("active");
  const [search, setSearch] = useState("");
  const [showMissionComposer, setShowMissionComposer] = useState(false);
  const [forgeMissionId, setForgeMissionId] = useState("");
  const [forgeFiles, setForgeFiles] = useState<ForgeFile[]>([]);
  const [forgeSelectedPath, setForgeSelectedPath] = useState("");
  const [forgeLoading, setForgeLoading] = useState(false);
  const [forgeMessage, setForgeMessage] = useState("");
  const [forgePullRequestUrl, setForgePullRequestUrl] = useState("");

  const repoId = city?.id || "";
  const base = "/api/city/" + repoId;

  const load = useCallback(async (quiet = false) => {
    if (!repoId) { setLoading(false); return; }
    if (quiet) setRefreshing(true); else setLoading(true);
    const failures: string[] = [];
    const jobs: Promise<void>[] = [];
    const add = <T,>(path: string, setter: (value: T) => void, pick: (data: Record<string, unknown>) => T, title: string) => {
      jobs.push((async () => {
        try {
          const data = await responseJson<Record<string, unknown>>(await fetch(path, { cache: "no-store" }));
          setter(pick(data));
        } catch (cause) {
          failures.push((cause instanceof Error ? cause.message : title) + " · " + title);
        }
      })());
    };

    if (["overview", "missions", "forge", "approvals", "achievements", "notifications"].includes(screen)) {
      add<Mission[]>(base + "/missions", setMissions, (d) => Array.isArray(d.missions) ? d.missions as Mission[] : [], "Mission Board");
    }
    if (["overview", "agents", "resources", "settings"].includes(screen)) {
      add<Agent[]>(base + "/agents", setAgents, (d) => Array.isArray(d.agents) ? d.agents as Agent[] : [], "Agent Barracks");
    }
    if (["overview", "agents", "resources", "settings"].includes(screen)) {
      add<Provider[]>("/api/providers", setProviders, (d) => Array.isArray(d.providers) ? d.providers as Provider[] : [], "Resource Vault");
    }
    if (["overview", "testing", "notifications", "achievements"].includes(screen)) {
      add<WorkflowRun[]>(base + "/checks", setChecks, (d) => Array.isArray(d.runs) ? d.runs as WorkflowRun[] : [], "Testing Arena");
    }
    if (["overview", "deployments", "notifications", "achievements"].includes(screen)) {
      add<Deployment[]>(base + "/deployments", setDeployments, (d) => Array.isArray(d.deployments) ? d.deployments as Deployment[] : [], "Deployment Dock");
    }
    if (["gate", "resources", "settings"].includes(screen)) {
      jobs.push((async () => {
        try { setRuntime(await responseJson<Runtime>(await fetch("/api/runtime/status", { cache: "no-store" }))); }
        catch (cause) { failures.push((cause instanceof Error ? cause.message : "Runtime diagnostic failed.") + " · Runtime"); }
      })());
    }
    await Promise.all(jobs);
    setError(failures.length ? failures.join("  ") : "");
    if (!quiet) setLoading(false);
    else setRefreshing(false);
  }, [repoId, screen, base]);

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => void load(true), screen === "missions" || screen === "overview" || screen === "notifications" ? 10000 : screen === "agents" ? 15000 : 30000);
    return () => window.clearInterval(interval);
  }, [load, screen]);

  const forgeMissions = useMemo(
    () => missions.filter((mission) => mission.plan || mission.execution_branch || mission.pull_request_number),
    [missions],
  );

  useEffect(() => {
    if (screen !== "forge") return;
    if (!forgeMissions.length) {
      setForgeMissionId("");
      setForgeFiles([]);
      setForgeSelectedPath("");
      setForgePullRequestUrl("");
      setForgeMessage("");
      return;
    }
    if (!forgeMissions.some((mission) => mission.id === forgeMissionId)) {
      setForgeMissionId(forgeMissions[0].id);
    }
  }, [screen, forgeMissions, forgeMissionId]);

  useEffect(() => {
    if (screen !== "forge" || !forgeMissionId) return;
    const controller = new AbortController();
    const selected = missions.find((mission) => mission.id === forgeMissionId);
    setForgeLoading(true);
    setForgeMessage("");
    setForgeFiles([]);
    setForgeSelectedPath("");
    setForgePullRequestUrl(selected?.pull_request_url || "");
    void fetch(base + "/forge?missionId=" + encodeURIComponent(forgeMissionId), {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(responseJson<{ files: ForgeFile[]; message: string | null; mission: Mission }>)
      .then((data) => {
        setForgeFiles(data.files || []);
        setForgeMessage(data.message || "");
        setForgePullRequestUrl(data.mission.pull_request_url || "");
        setForgeSelectedPath(data.files[0]?.filename || "");
      })
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === "AbortError") return;
        setForgeMessage(cause instanceof Error ? cause.message : "The pull request diff could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setForgeLoading(false);
      });
    return () => controller.abort();
  }, [base, forgeMissionId, missions, screen]);

  const createMission = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.trim() || saving || !repoId) return;
    setSaving(true); setError("");
    try {
      await responseJson(await fetch(base + "/missions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": csrfToken() },
        body: JSON.stringify({ description: draft.trim(), priority, executionMode }),
      }));
      setDraft("");
      setShowMissionComposer(false);
      await load(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Mission could not be created."); }
    finally { setSaving(false); }
  };

  const planMission = async (mission: Mission) => {
    setBusyMission(mission.id); setError("");
    try {
      await responseJson(await fetch(base + "/missions/" + mission.id + "/plan", {
        method: "POST", headers: { "x-csrf-token": csrfToken() },
      }));
      await load(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Architect could not plan this mission."); }
    finally { setBusyMission(""); }
  };

  const executeMission = async (mission: Mission) => {
    if (!mission.plan) return;
    const risks = mission.plan.risks.length ? "\n\n" + mission.plan.risks.join("\n") : "";
    const message = mission.plan.approvalRequired
      ? "This plan requires elevated approval. Approve the Builder to create a separate branch and open a pull request?" + risks
      : "The Builder will create code changes on a separate branch and open a pull request. The default branch will not be modified. Continue?";
    if (!window.confirm(message)) return;
    setBusyMission(mission.id); setError("");
    try {
      await responseJson(await fetch(base + "/missions/" + mission.id + "/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": csrfToken() },
        body: JSON.stringify({ approved: true }),
      }));
      await load(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Builder execution failed."); }
    finally { setBusyMission(""); }
  };

  const patchAgent = async (agent: Agent, values: Record<string, unknown>) => {
    setBusyAgent(agent.id); setError("");
    try {
      await responseJson(await fetch(base + "/agents/" + agent.id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-csrf-token": csrfToken() },
        body: JSON.stringify(values),
      }));
      await load(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Worker settings could not be saved."); }
    finally { setBusyAgent(""); }
  };

  const discoverModels = async (provider: Provider) => {
    setBusyProvider(provider.id); setError("");
    try {
      const data = await responseJson<{ models?: ProviderModel[] }>(await fetch("/api/providers/" + provider.id + "/models", { cache: "no-store" }));
      setModels((current) => ({ ...current, [provider.id]: data.models || [] }));
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Model discovery failed."); }
    finally { setBusyProvider(""); }
  };

  const saveProvider = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!providerName.trim() || providerKey.length < 10 || saving) return;
    setSaving(true); setError("");
    try {
      await responseJson(await fetch("/api/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": csrfToken() },
        body: JSON.stringify({ providerType, name: providerName.trim(), apiKey: providerKey, apiBaseUrl: providerUrl.trim() || undefined }),
      }));
      setProviderName(""); setProviderKey(""); setProviderUrl("");
      await load(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Provider could not be saved."); }
    finally { setSaving(false); }
  };

  const availableDocs = useMemo(() => city?.files.filter((file) => /\.(md|mdx|rst|txt)$/i.test(file.path) || /(^|\/)(readme|changelog|contributing)(\.|$)/i.test(file.path)) || [], [city]);
  const missionGroups = useMemo(() => ({
    active: missions.filter((mission) => ["planning", "running", "executing"].includes(mission.status)),
    queued: missions.filter((mission) => ["queued", "planned"].includes(mission.status)),
    completed: missions.filter((mission) => mission.status === "completed"),
    failed: missions.filter((mission) => ["failed", "cancelled"].includes(mission.status)),
    archived: missions.filter((mission) => mission.status === "archived"),
  }), [missions]);
  const visibleMissions = useMemo(() => {
    const group = missionFilter === "all" ? missions : missionGroups[missionFilter as keyof typeof missionGroups] || [];
    const q = search.trim().toLowerCase();
    return group.filter((mission) => !q || (mission.title + " " + mission.description).toLowerCase().includes(q));
  }, [missions, missionGroups, missionFilter, search]);
  const completedMissions = missions.filter((mission) => mission.status === "completed").length;
  const openMissions = missions.filter((mission) => !["completed", "failed", "cancelled"].includes(mission.status)).length;
  const failedRuns = checks.filter((run) => ["failure", "timed_out", "action_required"].includes(run.conclusion || "")).length;
  const successfulRuns = checks.filter((run) => run.conclusion === "success").length;
  const runningRuns = checks.filter((run) => ["in_progress", "queued"].includes(run.status)).length;
  const approvals = missions.filter((mission) => mission.plan?.approvalRequired && !["completed", "failed", "cancelled"].includes(mission.status));
  const selectedForgeMission = forgeMissions.find((mission) => mission.id === forgeMissionId) || null;
  const selectedForgeFile = forgeFiles.find((file) => file.filename === forgeSelectedPath) || null;
  const info = onboarding ? { ...SCREENS.resources, title: "Configure AI Providers & Models", eyebrow: "STEP 3 OF 3 · ARCANE POWER SOURCE", description: "Connect an AI provider, securely store its key, then discover the models your workers can use." } : SCREENS[screen];
  const ScreenIcon = info.icon;

  if (!city) {
    return <main className="ks-shell"><div className="ks-error"><Castle size={34}/><h1>Kingdom unavailable</h1><p>{initialError || "The selected repository could not be loaded."}</p><Link className="ks-button primary" href="/repos">Return to your kingdoms</Link></div></main>;
  }

  const githubUrl = (path: string) => "https://github.com/" + city.fullName + "/blob/" + city.scannedCommit + "/" + path.split("/").map(encodeURIComponent).join("/");
  const missionCard = (mission: Mission) => (
    <article className="ks-mission-card" key={mission.id}>
      <div className="ks-card-top"><span className="ks-priority">{label(mission.priority)}</span><Status value={mission.status}/></div>
      <button className="ks-card-title" type="button" onClick={() => setSelectedMission(mission)}>{mission.title}</button>
      <p>{mission.description}</p>
      <div className="ks-card-meta"><span><Clock3 size={13}/>{time(mission.created_at)}</span><span><Zap size={13}/>{label(mission.execution_mode)} execution</span></div>
      {mission.plan && <div className="ks-plan-summary"><strong>Architect&apos;s plan</strong><p>{mission.plan.summary}</p><span>{mission.plan.steps.length} steps · {mission.plan.affectedFiles.length} affected files{mission.plan.approvalRequired ? " · approval required" : ""}</span></div>}
      {mission.execution_branch && <div className="ks-branch-line"><GitBranch size={13}/><code>{mission.execution_branch}</code></div>}
      <div className="ks-card-actions">
        {mission.pull_request_url && <a className="ks-inline-link" href={mission.pull_request_url} target="_blank" rel="noreferrer">Open pull request <ArrowUpRight size={13}/></a>}
        {!mission.plan && mission.status === "queued" && <ActionButton onClick={() => void planMission(mission)} disabled={busyMission === mission.id}>{busyMission === mission.id ? <><RefreshCw className="ks-spin" size={14}/> Planning…</> : <><Sparkles size={14}/> Ask Architect to plan</>}</ActionButton>}
        {mission.plan && !mission.pull_request_url && !["completed", "failed", "cancelled"].includes(mission.status) && <ActionButton onClick={() => void executeMission(mission)} disabled={busyMission === mission.id}>{busyMission === mission.id ? "Working…" : "Approve & dispatch Builder"}</ActionButton>}
        <ActionButton variant="quiet" onClick={() => setSelectedMission(mission)}>Inspect mission <ArrowRight size={13}/></ActionButton>
      </div>
    </article>
  );

  return (
    <main className="ks-shell" data-screen={screen}>
      <header className="ks-topbar">
        <Link href={"/city/" + city.id} className="ks-brand"><span className="ks-brand-mark"><Castle size={20}/></span><span>CLASH <b>OF CODEX</b></span></Link>
        <div className="ks-kingdom-chip"><span className="ks-online-dot"/><span>{city.fullName}</span><small>{city.defaultBranch}</small></div>
        <div className="ks-top-actions">
          <span className="ks-top-fact"><Users size={14}/>{agents.length} workers</span>
          <span className="ks-top-fact"><ShieldCheck size={14}/>{successfulRuns} passing runs</span>
          <ActionButton variant="secondary" onClick={() => void load(true)} disabled={refreshing}>{refreshing ? <RefreshCw size={15} className="ks-spin"/> : <RefreshCw size={15}/>} Refresh</ActionButton>
        </div>
      </header>

      <div className="ks-frame">
        <aside className="ks-rail" aria-label="Kingdom navigation">
          <div className="ks-rail-label">YOUR KINGDOM</div>
          {NAV.map((item) => {
            const Icon = item.icon;
            return <Link key={item.id} href={"/city/" + city.id + (item.id === "overview" ? "" : "/" + item.id)} className={screen === item.id ? "active" : ""}><Icon size={17}/><span>{item.label}</span>{item.id === "approvals" && approvals.length > 0 && <b>{approvals.length}</b>}</Link>;
          })}
          <div className="ks-rail-foot"><span className="ks-rail-emblem"><Code2 size={18}/></span><small>WORLD ID</small><code>{city.scannedCommit.slice(0,7)}</code></div>
        </aside>

        <section className="ks-content">
          <div className="ks-page-heading">
            <div className="ks-heading-copy">
              <div className="ks-eyebrow"><ScreenIcon size={14}/>{info.eyebrow}</div>
              <h1>{info.title}</h1>
              <p>{info.description}</p>
            </div>
            {screen === "missions" ? (
              <div className="ks-heading-actions">
                <ActionButton onClick={() => setShowMissionComposer(true)}><Plus size={15}/> Dispatch Mission</ActionButton>
                <Link href={"/city/" + city.id} className="ks-return-world">Kingdom</Link>
              </div>
            ) : onboarding ? <Link href={"/city/" + city.id} className="ks-return-world">Enter Kingdom <ArrowRight size={15}/></Link> : <Link href={"/city/" + city.id} className="ks-return-world"><ArrowLeft size={15}/> Return to world</Link>}
          </div>

          {error && <div className="ks-alert" role="alert"><AlertTriangle size={16}/><span>{error}</span><button type="button" onClick={() => setError("")} aria-label="Dismiss"><X size={15}/></button></div>}
          {loading && <div className="ks-loading" role="status"><span className="ks-loading-spinner"/><div><strong>Consulting the kingdom records…</strong><small>Fetching current repository and service data.</small></div></div>}

          {!loading && screen === "overview" && (
            <>
              <div className="ks-metrics-grid">
                <Metric label="Indexed files" value={city.fileCount.toLocaleString()} hint={city.truncated ? "GitHub tree was truncated" : "From current branch scan"} icon={FileCode2}/>
                <Metric label="Districts" value={city.directoryCount} hint="Directories in repository tree" icon={Layers3}/>
                <Metric label="Open missions" value={openMissions} hint={missions.length + " persisted missions"} icon={ScrollText}/>
                <Metric label="Workers ready" value={agents.filter((a) => a.activity_status === "available").length} hint={agents.length + " worker profiles"} icon={Users}/>
              </div>
              <div className="ks-overview-grid">
                <Section title="Kingdom intelligence" detail={"Scanned " + time(city.scannedAt) + " · commit " + city.scannedCommit.slice(0,7)}>
                  <div className="ks-intel-list">
                    <div><span>Repository</span><strong>{city.fullName}</strong></div>
                    <div><span>Default branch</span><code>{city.defaultBranch}</code></div>
                    <div><span>Visibility</span><strong>{city.visibility}</strong></div>
                    <div><span>Primary language</span><strong>{city.language || "Not reported"}</strong></div>
                    <div><span>Stars / forks / open issues</span><strong>{city.stars} / {city.forks} / {city.openIssues}</strong></div>
                    <div><span>Repository footprint</span><strong>{(city.totalBytes / (1024 * 1024)).toFixed(2)} MB indexed</strong></div>
                  </div>
                  <div className="ks-language-bars">{city.languages.slice(0,5).map((language) => <div key={language.name}><div><span>{language.name}</span><b>{language.percent}%</b></div><i><b style={{ width: language.percent + "%" }}/></i></div>)}</div>
                </Section>
                <Section title="Recent missions" detail="Latest records saved for this kingdom" action={<Link className="ks-inline-link" href={"/city/" + city.id + "/missions"}>Open board <ArrowUpRight size={13}/></Link>}>
                  {missions.length ? <div className="ks-compact-list">{missions.slice(0,5).map((m) => <button key={m.id} type="button" onClick={() => setSelectedMission(m)}><span><strong>{m.title}</strong><small>{time(m.created_at)}</small></span><Status value={m.status}/></button>)}</div> : <Empty title="No missions recorded yet" detail="Create your first mission from the Mission Board or the kingdom command dock."/>}
                </Section>
              </div>
              <Section title="Your districts" detail="Directory groups derived from the latest repository scan" action={<Link className="ks-inline-link" href={"/city/" + city.id + "/products"}>Explore all districts <ArrowUpRight size={13}/></Link>}>
                <div className="ks-district-grid">{city.districts.slice(0,6).map((district) => <article className="ks-district-card" key={district.name}><span className="ks-district-emblem"><Folder size={18}/></span><div><strong>{district.name}</strong><small>{district.files.toLocaleString()} files · {(district.bytes/1024).toFixed(1)} KB</small></div><span className="ks-district-kinds">{district.kinds.slice(0,3).join(" · ")}</span></article>)}</div>
              </Section>
            </>
          )}

          {!loading && screen === "missions" && (
            <section className="ks-mission-board">
              <div className="ks-mission-board-toolbar">
                <div className="ks-mission-tabs" role="tablist" aria-label="Mission status">
                  {([
                    ["active", "Active"],
                    ["queued", "Queued"],
                    ["completed", "Completed"],
                    ["failed", "Failed"],
                    ["archived", "Archived"],
                  ] as const).map(([key, title]) => (
                    <button key={key} type="button" role="tab" aria-selected={missionFilter === key} className={missionFilter === key ? "active" : ""} onClick={() => setMissionFilter(key)}>
                      {title}<b>{missionGroups[key].length}</b>
                    </button>
                  ))}
                </div>
                <label className="ks-search"><Search size={14}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search mission orders" aria-label="Search mission orders"/></label>
              </div>
              {visibleMissions.length ? (
                <div className="ks-mission-board-grid">{visibleMissions.map((mission) => (
                  <article className="ks-board-mission-card" key={mission.id}>
                    <div className="ks-board-mission-meta"><span className="ks-priority">{label(mission.priority)}</span><time>{relativeTime(mission.created_at)}</time></div>
                    <div className="ks-board-mission-state"><Status value={mission.status}/></div>
                    <button className="ks-board-mission-title" type="button" onClick={() => setSelectedMission(mission)}>{mission.title}</button>
                    <p>{mission.description}</p>
                    <div className="ks-board-mission-footer"><span><Zap size={13}/>{label(mission.execution_mode)} execution</span><span>{mission.plan ? mission.plan.steps.length + " planned steps" : "Awaiting Architect plan"}</span></div>
                    <button className="ks-board-inspect" type="button" onClick={() => setSelectedMission(mission)}>Inspect Mission</button>
                    {mission.pull_request_url && <a className="ks-inline-link" href={mission.pull_request_url} target="_blank" rel="noreferrer">Open pull request <ArrowUpRight size={13}/></a>}
                  </article>
                ))}</div>
              ) : <Empty title={search ? "No matching mission orders" : "No missions in this chapter"} detail={search ? "Try another search phrase." : "Dispatch a new order to ask the Architect to plan real engineering work for this kingdom."}/>}
              <div className="ks-mission-board-foot"><span>{visibleMissions.length} of {missionGroups[missionFilter as keyof typeof missionGroups]?.length ?? missions.length} orders shown</span><span>Mission records refresh every 10 seconds</span></div>
            </section>
          )}
          {!loading && screen === "agents" && (
            <Section title="Specialist workers" detail="Profiles and readiness are read from the agent registry. A configured worker is not necessarily running.">
              {agents.length ? <div className="ks-agent-grid">{agents.map((agent) => <article className="ks-agent-card" key={agent.id}><div className="ks-agent-avatar"><Bot size={31}/></div><div className="ks-agent-main"><div className="ks-card-top"><span className="ks-agent-role">{label(agent.role)}</span><Status value={agent.activity_status || agent.configuration_status}/></div><h3>{agent.display_name}</h3><p>{agent.description}</p><div className="ks-agent-facts"><span>Provider <b>{agent.provider_name || "Not assigned"}</b></span><span>Model <code>{agent.model_id || "Not selected"}</code></span>{agent.current_mission_title && <span>Mission <b>{agent.current_mission_title}</b></span>}</div><div className="ks-card-actions"><ActionButton variant="secondary" onClick={() => setSelectedAgent(agent)}>Inspect worker</ActionButton><ActionButton variant={agent.enabled ? "quiet" : "primary"} onClick={() => void patchAgent(agent,{enabled:!agent.enabled})} disabled={busyAgent===agent.id}>{busyAgent===agent.id?"Saving…":agent.enabled?"Disable":"Enable"}</ActionButton></div></div></article>)}</div> : <Empty title="No worker profiles returned" detail="The Barracks endpoint did not return any worker records for this repository."/>}
            </Section>
          )}

          {!loading && screen === "forge" && (
            <div className="ks-forge-workspace">
              <div className="ks-forge-workspace-head">
                <div className="ks-forge-workspace-title">
                  <span className="ks-forge-mark"><Hammer size={23}/></span>
                  <div>
                    <strong>The Code Forge</strong>
                    <p>
                      {selectedForgeMission?.execution_branch
                        ? "Branch: " + selectedForgeMission.execution_branch
                        : selectedForgeMission?.title || "No Builder branch recorded"}
                      {" · "}
                      {selectedForgeMission?.pull_request_number
                        ? "Pull request #" + selectedForgeMission.pull_request_number
                        : "Pull request not opened"}
                    </p>
                  </div>
                </div>
                {forgePullRequestUrl && <a className="ks-inline-link" href={forgePullRequestUrl} target="_blank" rel="noreferrer">Open pull request <ArrowUpRight size={14}/></a>}
              </div>
              {forgeMissions.length > 0 && (
                <label className="ks-forge-mission-select">
                  <span>MISSION</span>
                  <select value={forgeMissionId} onChange={(event) => setForgeMissionId(event.target.value)}>
                    {forgeMissions.map((mission) => <option key={mission.id} value={mission.id}>{mission.title}</option>)}
                  </select>
                </label>
              )}
              {selectedForgeMission ? (
                <div className="ks-forge-layout">
                  <aside className="ks-forge-files">
                    <div className="ks-forge-files-head">
                      <strong>Changed Files</strong>
                      <span>{forgeLoading ? "…" : forgeFiles.length}</span>
                    </div>
                    {forgeFiles.length ? (
                      <div className="ks-forge-file-list">
                        {forgeFiles.map((file) => (
                          <button type="button" key={file.filename} className={forgeSelectedPath === file.filename ? "active" : ""} onClick={() => setForgeSelectedPath(file.filename)}>
                            <span className={"ks-forge-file-status " + (file.status === "added" ? "added" : file.status === "removed" ? "removed" : "modified")}>{file.status === "added" ? "A" : file.status === "removed" ? "D" : "M"}</span>
                            <span>{file.filename}</span>
                            <small>+{file.additions} −{file.deletions}</small>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <Empty
                        title={forgeLoading ? "Fetching GitHub changes" : "No changed files yet"}
                        detail={forgeMessage || "When the Builder opens a pull request, its changed files will appear here."}
                      />
                    )}
                    {selectedForgeMission.plan && (
                      <div className="ks-forge-plan-note">
                        <strong>Architect plan</strong>
                        <p>{selectedForgeMission.plan.summary}</p>
                        <small>{selectedForgeMission.plan.affectedFiles.length} expected file paths · {selectedForgeMission.plan.steps.length} steps</small>
                      </div>
                    )}
                  </aside>
                  <section className="ks-forge-diff">
                    <div className="ks-forge-diff-head">
                      <span><FileCode2 size={14}/>{selectedForgeFile?.filename || "Select a changed file"}</span>
                      {selectedForgeFile && <b>+{selectedForgeFile.additions} <i>−{selectedForgeFile.deletions}</i></b>}
                    </div>
                    {forgeLoading ? (
                      <div className="ks-forge-diff-loading"><span className="ks-loading-spinner"/><span>Fetching the current pull request diff from GitHub…</span></div>
                    ) : selectedForgeFile?.patch ? (
                      <pre className="ks-forge-patch" aria-label={"Diff for " + selectedForgeFile.filename}>
                        {selectedForgeFile.patch.split("\n").map((line, index) => (
                          <span key={index} className={line.startsWith("+") && !line.startsWith("+++") ? "addition" : line.startsWith("-") && !line.startsWith("---") ? "deletion" : line.startsWith("@@") ? "hunk" : ""}>{line || " "}</span>
                        ))}
                      </pre>
                    ) : selectedForgeFile ? (
                      <Empty title="GitHub did not return a text patch" detail="This file may be binary or the diff is larger than GitHub exposes inline."/>
                    ) : (
                      <Empty
                        title={forgeMessage || "The Forge is ready"}
                        detail={selectedForgeMission.pull_request_number
                          ? "Select a changed file to inspect its real GitHub patch."
                          : "The Architect plan is shown on the left. Dispatch the Builder from the Mission Board to create a real branch and pull request; the diff will appear here when available."}
                      />
                    )}
                  </section>
                </div>
              ) : (
                <Empty title="The Forge is waiting for a mission" detail="Create a mission, ask the Architect to plan it, and dispatch the Builder. The Code Forge will show the actual pull request changes here."/>
              )}
            </div>
          )}          {!loading && screen === "academy" && (
            <Section title="Indexed knowledge scrolls" detail={"Documentation paths found in the latest scan · " + availableDocs.length + " files"}>
              {availableDocs.length ? <div className="ks-doc-list">{availableDocs.map((file) => <a key={file.path} href={githubUrl(file.path)} target="_blank" rel="noreferrer"><span className="ks-doc-icon"><BookOpen size={18}/></span><span><strong>{file.path}</strong><small>{file.extension} · {file.size.toLocaleString()} bytes · opens at scanned commit</small></span><ArrowUpRight size={15}/></a>)}</div> : <Empty title="No documentation files were indexed" detail="The current repository scan did not include Markdown, MDX, reStructuredText, or text documentation files."/>}
            </Section>
          )}

          {!loading && screen === "testing" && (
            <>
              <div className="ks-metrics-grid"><Metric label="Recent runs" value={checks.length} hint="Latest records from GitHub" icon={Activity}/><Metric label="Successful" value={successfulRuns} hint="Conclusion reported as success" icon={CheckCircle2}/><Metric label="Failed" value={failedRuns} hint="Failure, timeout or action required" icon={AlertTriangle}/><Metric label="Running" value={runningRuns} hint="Queued or in progress" icon={Clock3}/></div>
              <Section title="Workflow run history" detail="GitHub Actions results for this repository">
                {checks.length ? <div className="ks-run-list">{checks.map((run) => <article key={run.id} className="ks-run-card"><span className={"ks-run-symbol " + statusTone(run.conclusion || run.status)}>{run.conclusion === "success" ? <CheckCircle2 size={20}/> : ["failure","timed_out","action_required"].includes(run.conclusion || "") ? <AlertTriangle size={20}/> : <Activity size={20}/>}</span><div className="ks-run-main"><div><strong>{run.name}</strong><Status value={run.conclusion || run.status}/></div><p>{run.display_title}</p><small>Run #{run.run_number} · {run.branch || "Branch unavailable"} · {label(run.event)}</small><time>{time(run.created_at)}</time></div><a href={run.html_url} target="_blank" rel="noreferrer" aria-label="Open workflow on GitHub"><ArrowUpRight size={17}/></a></article>)}</div> : <Empty title="No workflow runs returned" detail="GitHub did not return recent Actions runs. Add a workflow or check repository permissions."/>}
              </Section>
            </>
          )}

          {!loading && screen === "deployments" && (
            <Section title="Deployment history" detail="Deployment records and latest status from GitHub Deployments API">
              {deployments.length ? <div className="ks-deploy-grid">{deployments.map((deployment) => <article className="ks-deploy-card" key={deployment.id}><div className="ks-card-top"><span className="ks-deploy-emblem"><Rocket size={19}/></span><Status value={deployment.state}/></div><h3>{deployment.environment || "Deployment"}</h3><p>{deployment.description || "No deployment description was returned."}</p><div className="ks-intel-list compact"><div><span>Task</span><strong>{deployment.task}</strong></div><div><span>Ref</span><code>{deployment.ref}</code></div><div><span>Commit</span><code>{deployment.sha.slice(0,7)}</code></div><div><span>Updated</span><strong>{time(deployment.updated_at)}</strong></div></div><div className="ks-card-actions">{deployment.environment_url && <a className="ks-inline-link" href={deployment.environment_url} target="_blank" rel="noreferrer">Open environment <ArrowUpRight size={13}/></a>}{deployment.log_url && <a className="ks-inline-link" href={deployment.log_url} target="_blank" rel="noreferrer">View logs <ArrowUpRight size={13}/></a>}</div></article>)}</div> : <Empty title="No deployment records found" detail="GitHub has not returned any deployment objects for this repository. Hosting providers that do not publish GitHub Deployments will not appear here."/>}
            </Section>
          )}

          {!loading && screen === "resources" && (
            <>
              {onboarding && (
                <section className="ks-onboarding-banner">
                  <span className="ks-onboarding-step"><KeyRound size={18}/></span>
                  <div>
                    <small>YOUR KINGDOM POWER SOURCE</small>
                    <strong>{providers.filter((provider) => provider.configured && provider.enabled).length ? "AI provider connected" : "Give your workers an AI provider"}</strong>
                    <p>Provider credentials are encrypted at rest. Save a connection, then test it by discovering its live model catalogue. You can also skip this step and configure it later in the Resource Vault.</p>
                  </div>
                  <Link href={"/city/" + city.id} className="ks-onboarding-enter">Establish Kingdom <ArrowRight size={15}/></Link>
                </section>
              )}
              <Section title="Connect an AI provider" detail="API keys are encrypted on the server. Secrets are never returned to this screen.">
                <form className="ks-provider-form" onSubmit={saveProvider}>
                  <label htmlFor="ks-provider-type">Provider type</label><select id="ks-provider-type" value={providerType} onChange={(e) => setProviderType(e.target.value as typeof providerType)}><option value="openai">OpenAI</option><option value="anthropic">Anthropic</option><option value="openai_compatible">OpenAI-compatible</option></select>
                  <label htmlFor="ks-provider-name">Connection name</label><input id="ks-provider-name" value={providerName} onChange={(e) => setProviderName(e.target.value)} placeholder="My AI provider" maxLength={80} required/>
                  {providerType === "openai_compatible" && <><label htmlFor="ks-provider-url">Public HTTPS base URL</label><input id="ks-provider-url" type="url" value={providerUrl} onChange={(e) => setProviderUrl(e.target.value)} placeholder="https://provider.example/v1" required/></>}
                  <label htmlFor="ks-provider-key">API key</label><input id="ks-provider-key" type="password" autoComplete="new-password" value={providerKey} onChange={(e) => setProviderKey(e.target.value)} placeholder="Stored encrypted; never displayed again" required/>
                  <div className="ks-form-submit"><small>Credential stored encrypted at rest.</small><ActionButton type="submit" disabled={saving || !providerName.trim() || providerKey.length < 10}>{saving ? "Saving securely…" : <><Plus size={15}/> Connect provider</>}</ActionButton></div>
                </form>
              </Section>
              <Section title="Connected providers" detail={providers.length + " saved connections"}>
                {providers.length ? <div className="ks-provider-grid">{providers.map((provider) => <article className="ks-provider-card" key={provider.id}><div className="ks-provider-emblem"><KeyRound size={21}/></div><div className="ks-provider-main"><h3>{provider.name}</h3><p>{label(provider.provider_type)} · {provider.api_base_url}</p><Status value={provider.enabled ? (provider.configured ? "configured" : "missing key") : "disabled"}/></div><ActionButton variant="secondary" onClick={() => void discoverModels(provider)} disabled={busyProvider===provider.id}>{busyProvider===provider.id?"Testing connection…":"Test connection & discover models"}</ActionButton>{models[provider.id] && <div className="ks-model-list"><strong>{models[provider.id].length} models returned</strong>{models[provider.id].slice(0,12).map((model) => <code key={model.id}>{model.name}</code>)}</div>}</article>)}</div> : <Empty title="No providers connected" detail="Connect OpenAI, Anthropic, or a compatible public HTTPS endpoint above to configure your workers."/>}
              </Section>
              {runtime && <Section title="Runtime diagnostics" detail="A real health endpoint response"><div className="ks-runtime-row"><span>Database</span><Status value={runtime.database.working ? "healthy" : runtime.database.configured ? "unavailable" : "not configured"}/><p>{runtime.database.message}</p></div><div className="ks-runtime-row"><span>Codex execution</span><Status value={runtime.codex.working ? "connected" : "not implemented"}/><p>{runtime.codex.message}</p></div></Section>}
            </>
          )}

          {!loading && screen === "gate" && (
            <Section title="Runner status" detail="The Gate reports real diagnostics; it will not show a false connected state.">
              {runtime ? <div className="ks-gate-grid"><article><div className="ks-gate-icon"><DatabaseIcon/></div><h3>Database connection</h3><Status value={runtime.database.working ? "healthy" : runtime.database.configured ? "unavailable" : "not configured"}/><p>{runtime.database.message}</p></article><article><div className="ks-gate-icon"><Terminal size={23}/></div><h3>Codex execution gateway</h3><Status value={runtime.codex.working ? "connected" : "not implemented"}/><p>{runtime.codex.message}</p></article><article><div className="ks-gate-icon"><Zap size={23}/></div><h3>Execution mode</h3><Status value="cloud default · local pending"/><p>Mission records support cloud and local mode selection. A local runner pairing flow is not yet exposed by the runtime.</p></article></div> : <Empty title="Runtime response unavailable" detail="The server did not return a health report. Refresh to try again."/>}
            </Section>
          )}

          {!loading && screen === "approvals" && (
            <Section title="Awaiting a royal decree" detail="Only outstanding missions whose saved Architect plan sets approvalRequired=true appear here.">
              {approvals.length ? <div className="ks-card-grid">{approvals.map(missionCard)}</div> : <Empty title="No elevated approvals waiting" detail="No persisted mission plan currently requires elevated approval."/>}
            </Section>
          )}

          {!loading && screen === "achievements" && (
            <>
              <div className="ks-metrics-grid"><Metric label="Missions completed" value={completedMissions} hint="Persisted mission status" icon={Trophy}/><Metric label="Workflow successes" value={successfulRuns} hint="Latest GitHub Actions runs" icon={CheckCircle2}/><Metric label="Deployments recorded" value={deployments.length} hint="GitHub deployment objects" icon={Rocket}/><Metric label="Files indexed" value={city.fileCount.toLocaleString()} hint="Latest repository scan" icon={FileCode2}/></div>
              <Section title="Verified milestones" detail="These are derived directly from current repository and service records. No XP, streaks, or badges are fabricated.">
                <div className="ks-achievement-grid"><article><span><Castle size={23}/></span><strong>Kingdom founded</strong><p>This GitHub repository is connected to your kingdom.</p><Status value="verified"/></article><article><span><FileCode2 size={23}/></span><strong>Code indexed</strong><p>{city.fileCount.toLocaleString()} file paths were returned by the latest scan.</p><Status value="verified"/></article><article><span><ScrollText size={23}/></span><strong>Mission ledger</strong><p>{missions.length} missions are persisted for this repository.</p><Status value={missions.length ? "verified" : "not yet earned"}/></article><article><span><ShieldCheck size={23}/></span><strong>Testing records</strong><p>{checks.length} recent workflow runs were returned by GitHub.</p><Status value={checks.length ? "verified" : "no records"}/></article></div>
              </Section>
            </>
          )}

          {!loading && screen === "products" && (
            <Section title="Directory districts" detail={city.directoryCount + " directory groups · derived from the repository tree"}>
              {city.districts.length ? <div className="ks-district-grid large">{city.districts.map((district) => <article className="ks-district-card" key={district.name}><span className="ks-district-emblem"><Folder size={20}/></span><div><strong>{district.name}</strong><small>{district.files.toLocaleString()} indexed files · {(district.bytes/1024).toFixed(1)} KB</small></div><div className="ks-district-kinds">{district.kinds.map((kind) => <code key={kind}>{kind}</code>)}</div></article>)}</div> : <Empty title="No directory districts" detail="The repository scan did not return any directory groups."/>}
            </Section>
          )}

          {!loading && screen === "notifications" && (
            <Section title="Recent dispatches" detail="Derived from persisted mission records and GitHub Actions run history">
              {missions.length || checks.length ? <div className="ks-notification-list">{[...missions.map((mission) => ({ key:"m-"+mission.id, title:mission.title, detail:"Mission " + label(mission.status) + " · " + label(mission.priority) + " priority", date:mission.created_at, kind:"mission" as const, status:mission.status, href:"/city/"+city.id+"/missions" })), ...checks.map((run) => ({ key:"r-"+run.id, title:run.display_title, detail:run.name + " · " + label(run.event), date:run.updated_at, kind:"run" as const, status:run.conclusion || run.status, href:run.html_url }))].sort((a,b) => new Date(b.date).getTime()-new Date(a.date).getTime()).slice(0,40).map((item) => <article key={item.key}><span className={"ks-notification-icon " + item.kind}>{item.kind === "mission" ? <ScrollText size={18}/> : <Activity size={18}/>}</span><div><strong>{item.title}</strong><p>{item.detail}</p><time>{time(item.date)}</time></div><Status value={item.status}/>{item.kind === "mission" ? <Link href={item.href}><ArrowUpRight size={16}/></Link> : <a href={item.href} target="_blank" rel="noreferrer"><ArrowUpRight size={16}/></a>}</article>)}</div> : <Empty title="Nothing in the dispatch log" detail="Mission events and GitHub workflow runs will appear here when the connected services report them."/>}
            </Section>
          )}

          {!loading && screen === "settings" && (
            <>
              <Section title="Kingdom identity" detail="Details returned by the selected repository scan">
                <div className="ks-intel-list"><div><span>Repository</span><strong>{city.fullName}</strong></div><div><span>Default branch</span><code>{city.defaultBranch}</code></div><div><span>Visibility</span><strong>{city.visibility}</strong></div><div><span>Primary language</span><strong>{city.language || "Not reported"}</strong></div><div><span>Latest scan</span><strong>{time(city.scannedAt)}</strong></div><div><span>Scanned commit</span><code>{city.scannedCommit}</code></div></div><a className="ks-inline-link" href={"https://github.com/"+city.fullName} target="_blank" rel="noreferrer">Open repository on GitHub <ArrowUpRight size={13}/></a>
              </Section>
              <Section title="Connected services" detail="Connection records and health checks">
                <div className="ks-service-grid"><article><KeyRound size={21}/><strong>{providers.length} provider connections</strong><p>Provider credentials remain server-side and encrypted.</p><Link href={"/city/"+city.id+"/resources"} className="ks-inline-link">Manage Resource Vault <ArrowRight size={13}/></Link></article><article><DatabaseIcon/><strong>{runtime?.database.working ? "Database reachable" : "Database not healthy"}</strong><p>{runtime?.database.message || "Runtime diagnostics have not been returned."}</p></article><article><Terminal size={21}/><strong>{runtime?.codex.working ? "Execution gateway connected" : "Execution gateway unavailable"}</strong><p>{runtime?.codex.message || "Runtime diagnostics have not been returned."}</p></article></div>
              </Section>
            </>
          )}

          <footer className="ks-page-foot"><span><i/> Data refreshed from connected services</span><span>Scan commit <code>{city.scannedCommit.slice(0,7)}</code></span><span>{city.truncated ? "GitHub returned a truncated tree" : "Repository tree scan complete"}</span></footer>
        </section>
      </div>

      <nav className="ks-mobile-nav" aria-label="Mobile kingdom navigation">{NAV.filter((item) => ["overview","missions","agents","forge","testing","deployments"].includes(item.id)).map((item) => { const Icon=item.icon; return <Link key={item.id} href={"/city/"+city.id+(item.id==="overview"?"":"/"+item.id)} className={screen===item.id?"active":""}><Icon size={18}/><span>{item.label==="overview"?"Kingdom":item.label}</span></Link>; })}</nav>

      {showMissionComposer && <div className="ks-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowMissionComposer(false); }}><section className="ks-modal ks-mission-composer" role="dialog" aria-modal="true" aria-labelledby="ks-compose-title"><button type="button" className="ks-modal-close" onClick={() => setShowMissionComposer(false)} aria-label="Close mission composer"><X size={18}/></button><div className="ks-eyebrow"><ScrollText size={14}/> NEW ROYAL ORDER</div><h2 id="ks-compose-title">Issue a Royal Order</h2><p>The Architect will plan this engineering mission using the provider configured for its worker profile.</p><form className="ks-mission-form" onSubmit={createMission}><label htmlFor="ks-mission-description">NATURAL-LANGUAGE COMMAND</label><textarea id="ks-mission-description" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Describe what should change in this repository…" rows={4} maxLength={10000} required/><div className="ks-form-bottom"><div><label htmlFor="ks-priority">Priority</label><select id="ks-priority" value={priority} onChange={(e) => setPriority(e.target.value)}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="critical">Critical</option></select><label htmlFor="ks-mode">Execution</label><select id="ks-mode" value={executionMode} onChange={(e) => setExecutionMode(e.target.value)}><option value="cloud">Cloud</option><option value="local">Local</option></select></div><ActionButton type="submit" disabled={!draft.trim() || saving}>{saving ? <><RefreshCw size={14} className="ks-spin"/> Saving order…</> : <><Send size={15}/> Dispatch mission</>}</ActionButton></div></form></section></div>}

      {selectedMission && <div className="ks-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedMission(null); }}><section className="ks-modal" role="dialog" aria-modal="true" aria-labelledby="ks-modal-mission"><button type="button" className="ks-modal-close" onClick={() => setSelectedMission(null)} aria-label="Close mission"><X size={18}/></button><div className="ks-eyebrow"><ScrollText size={14}/> MISSION DETAIL</div><h2 id="ks-modal-mission">{selectedMission.title}</h2><p>{selectedMission.description}</p><div className="ks-card-top"><Status value={selectedMission.status}/><span className="ks-priority">{label(selectedMission.priority)} priority</span></div>{selectedMission.plan && <><h3>Architect&apos;s plan</h3><p>{selectedMission.plan.summary}</p><ol className="ks-plan-steps">{selectedMission.plan.steps.map((step,i)=><li key={i}><strong>{step.title}</strong><p>{step.description}</p><small>{label(step.role)}</small></li>)}</ol>{selectedMission.plan.affectedFiles.length>0 && <><h3>Affected repository files</h3><div className="ks-file-pills">{selectedMission.plan.affectedFiles.map((file)=><a key={file} href={githubUrl(file)} target="_blank" rel="noreferrer"><FileCode2 size={12}/>{file}</a>)}</div></>}{selectedMission.plan.risks.length>0 && <div className="ks-risk-box"><strong>Architect-identified risks</strong>{selectedMission.plan.risks.map((risk,i)=><p key={i}>{risk}</p>)}</div>}</>}{selectedMission.pull_request_url && <a className="ks-button primary" href={selectedMission.pull_request_url} target="_blank" rel="noreferrer">Open pull request <ArrowUpRight size={15}/></a>}<small>Created {time(selectedMission.created_at)} · {label(selectedMission.execution_mode)} execution</small></section></div>}

      {selectedAgent && <div className="ks-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedAgent(null); }}><section className="ks-modal" role="dialog" aria-modal="true" aria-labelledby="ks-modal-agent"><button type="button" className="ks-modal-close" onClick={() => setSelectedAgent(null)} aria-label="Close worker"><X size={18}/></button><div className="ks-eyebrow"><Bot size={14}/> WORKER PROFILE</div><h2 id="ks-modal-agent">{selectedAgent.display_name}</h2><p>{selectedAgent.description}</p><div className="ks-profile-status"><Status value={selectedAgent.activity_status || selectedAgent.configuration_status}/><span>{label(selectedAgent.role)}</span></div><label className="ks-field-label" htmlFor="ks-agent-provider">Provider connection</label><select id="ks-agent-provider" value={selectedAgent.provider_connection_id || ""} onChange={(e) => { const value=e.target.value || null; void patchAgent(selectedAgent,{providerConnectionId:value}).then(()=>setSelectedAgent((current)=>current?{...current,provider_connection_id:value}:null)); }}><option value="">No provider assigned</option>{providers.map((provider)=><option key={provider.id} value={provider.id}>{provider.name}</option>)}</select><label className="ks-field-label" htmlFor="ks-agent-model">Model ID</label><input id="ks-agent-model" value={selectedAgent.model_id || ""} onChange={(e)=>setSelectedAgent((current)=>current?{...current,model_id:e.target.value}:null)} placeholder="Select or enter a discovered model ID"/><div className="ks-agent-model-actions">{providers.filter((p)=>p.id===selectedAgent.provider_connection_id).map((provider)=><ActionButton key={provider.id} variant="secondary" onClick={()=>void discoverModels(provider)} disabled={busyProvider===provider.id}>{busyProvider===provider.id?"Loading models…":"Discover models"}</ActionButton>) }<ActionButton onClick={()=>void patchAgent(selectedAgent,{modelId:selectedAgent.model_id || null})} disabled={busyAgent===selectedAgent.id}>Save worker</ActionButton></div>{selectedAgent.provider_connection_id && models[selectedAgent.provider_connection_id]?.length ? <div className="ks-model-choice">{models[selectedAgent.provider_connection_id].map((model)=><button type="button" key={model.id} onClick={()=>setSelectedAgent((current)=>current?{...current,model_id:model.id}:null)} className={selectedAgent.model_id===model.id?"active":""}>{model.name}</button>)}</div> : null}<small>Worker activity is shown only when the application reports it; configuration alone does not mean the worker is running.</small></section></div>}
    </main>
  );
}

function DatabaseIcon() { return <Layers3 size={23}/>; }
