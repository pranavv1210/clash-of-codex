"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Award,
  Castle,
  DoorOpen,
  FileCode2,
  Folder,
  FolderOpen,
  GitBranch,
  GitFork,
  LockKeyhole,
  BookOpen,
  Map,
  Monitor,
  RefreshCw,
  Search,
  Send,
  ScrollText,
  Settings2,
  ShieldCheck,
  Sparkles,
  Star,
  X,
  Users,
  PanelLeftOpen,
  PanelLeftClose,
  Building2,
  FileCode,
  ChevronRight,
  Cloud,
} from "lucide-react";
import type { RepositoryCity } from "@/lib/github";
import ProfileMenu, { type ProfileMenuUser } from "@/features/account/profile-menu";
import { districtForPath } from "@/world/repository-city-model";
import "./city.css";
import "./stitch-kingdom.css";
import CodeForgeDrawer from "./code-forge-drawer";
import KingdomActivityDrawer from "./kingdom-activity-drawer";
import KingdomHeadquartersDrawer from "./kingdom-headquarters-drawer";
import KnowledgeAcademyDrawer from "./knowledge-academy-drawer";
import AchievementsDrawer from "./achievements-drawer";

const RepositoryCityScene = dynamic(
  () => import("@/world/RepositoryCityScene"),
  {
    ssr: false,
    loading: () => (
      <div className="repo-city-loading">Building your repository world…</div>
    ),
  },
);

type HudPanel = "districts" | "intel" | null;
type WorldSelection = { kind: "district"; name: string } | { kind: "file"; path: string; district: string } | null;
type WorldCameraPreset = "three-quarter" | "isometric" | "keep" | "building" | "character" | "top-down";
type MissionPlan = { summary: string; steps: Array<{ title: string; description: string; role: string }>; affectedFiles: string[]; risks: string[]; approvalRequired: boolean };
type MissionRecord = { id: string; title: string; description: string; status: string; priority: string; execution_mode: string; created_at: string; plan?: MissionPlan | null; execution_branch?: string | null; pull_request_url?: string | null; pull_request_number?: number | null };
type MissionCheckState = { summary: { state: string; total: number; completed: number; failures: number; pending: number }; checks: Array<{ id: number; name: string; status: string; conclusion: string | null; url: string | null }> };
type RuntimeDeviceRecord = { id: string; device_name: string; runner_version: string; platform: string | null; hostname: string | null; last_seen_at: string | null; revoked_at: string | null; created_at: string; online: boolean };
type AgentRecord = { id: string; role: string; display_name: string; description: string; enabled: boolean; model_id: string | null; provider_connection_id: string | null; provider_name: string | null; provider_type: string | null; configuration_status: string; activity_status?: "working" | "available" | "needs_setup" | "disabled"; current_mission_title?: string | null };
type ProviderRecord = { id: string; provider_type: string; name: string; api_base_url: string; enabled: boolean; configured: boolean };
type ProviderModel = { id: string; name: string };
type WorkflowRunRecord = { id: number; name: string; display_title: string; run_number: number; status: string; conclusion: string | null; branch: string | null; event: string; created_at: string; updated_at: string; html_url: string };
type DeploymentRecord = { id: number; ref: string; sha: string; environment: string; task: string; created_at: string; description: string | null; state: string; environment_url: string | null; log_url: string | null; updated_at: string };

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function CityDashboard({
  city,
  error,
  user,
  csrfToken,
}: {
  city: RepositoryCity | null;
  error: string;
  user: ProfileMenuUser;
  csrfToken: string;
}) {
  const [query, setQuery] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const [activeDistrict, setActiveDistrict] = useState("All files");
  const [tab, setTab] = useState<"overview" | "files">("overview");
  const [hudPanel, setHudPanel] = useState<HudPanel>(null);
  const [mobileNoticeVisible, setMobileNoticeVisible] = useState(true);
  const [commandCentreOpen, setCommandCentreOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [missions, setMissions] = useState<MissionRecord[]>([]);
  const [missionDraft, setMissionDraft] = useState("");
  const [missionPriority, setMissionPriority] = useState<"low" | "normal" | "high" | "critical">("normal");
  const [missionFilter, setMissionFilter] = useState<"all" | "active" | "approval" | "completed" | "failed">("all");
  const [missionLoading, setMissionLoading] = useState(false);
  const [missionSaving, setMissionSaving] = useState(false);
  const [approvalMission, setApprovalMission] = useState<MissionRecord | null>(null);
  const [planningMissionId, setPlanningMissionId] = useState("");
  const [executingMissionId, setExecutingMissionId] = useState("");
  const [missionError, setMissionError] = useState("");
  const [missionChecks, setMissionChecks] = useState<Record<string, MissionCheckState>>({});
  const [agentsOpen, setAgentsOpen] = useState(false);
  const [agents, setAgents] = useState<AgentRecord[]>([]);
  const [agentsLoading, setAgentsLoading] = useState(false);
  const [agentsError, setAgentsError] = useState("");
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [checksOpen, setChecksOpen] = useState(false);
  const [checks, setChecks] = useState<WorkflowRunRecord[]>([]);
  const [checksLoading, setChecksLoading] = useState(false);
  const [checksError, setChecksError] = useState("");
  const [deploymentsOpen, setDeploymentsOpen] = useState(false);
  const [codeForgeOpen, setCodeForgeOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [deployments, setDeployments] = useState<DeploymentRecord[]>([]);
  const [deploymentsLoading, setDeploymentsLoading] = useState(false);
  const [deploymentsError, setDeploymentsError] = useState("");
  const [providersOpen, setProvidersOpen] = useState(false);  const [runtimeOpen, setRuntimeOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [headquartersOpen, setHeadquartersOpen] = useState(false);
  const [knowledgeOpen, setKnowledgeOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [runtimeDevices, setRuntimeDevices] = useState<RuntimeDeviceRecord[]>([]);
  const [runtimeLoading, setRuntimeLoading] = useState(false);
  const [runtimeError, setRuntimeError] = useState("");
  const [runtimeSaving, setRuntimeSaving] = useState(false);
  const [runtimeDeviceName, setRuntimeDeviceName] = useState("");
  const [runtimePairingCode, setRuntimePairingCode] = useState("");
  const [runtimePairingExpiresAt, setRuntimePairingExpiresAt] = useState("");
  const [runtimeRevokingId, setRuntimeRevokingId] = useState("");

  const [providers, setProviders] = useState<ProviderRecord[]>([]);
  const [providersLoading, setProvidersLoading] = useState(false);
  const [providersSaving, setProvidersSaving] = useState(false);
  const [providerError, setProviderError] = useState("");
  const [providerType, setProviderType] = useState<"openai" | "anthropic" | "openai_compatible">("openai");
  const [providerName, setProviderName] = useState("");
  const [providerApiKey, setProviderApiKey] = useState("");
  const [providerBaseUrl, setProviderBaseUrl] = useState("");
  const [providerModels, setProviderModels] = useState<Record<string, ProviderModel[]>>({});
  const [providerModelsLoading, setProviderModelsLoading] = useState("");
  const fileSearchRef = useRef<HTMLInputElement>(null);
  const [navExpanded, setNavExpanded] = useState(false);
  const [worldSelection, setWorldSelection] = useState<WorldSelection>(null);
  const [worldSceneReady, setWorldSceneReady] = useState(false);
  const [cloudRevealVisible, setCloudRevealVisible] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<WorldCameraPreset>("three-quarter");
  const [labelsVisible, setLabelsVisible] = useState(true);

  const files = useMemo(() => {
    if (!city) return [];
    return city.files.filter((file) => {
      const matchesQuery = file.path.toLowerCase().includes(query.toLowerCase());
      const district = districtForPath(file.path);
      return (
        matchesQuery &&
        (activeDistrict === "All files" || district === activeDistrict)
      );
    });
  }, [city, query, activeDistrict]);

  const maxFiles = city
    ? Math.max(1, ...city.districts.map((district) => district.files))
    : 1;

  useEffect(() => {
    setWorldSceneReady(false);
    setCloudRevealVisible(true);
    setWorldSelection(null);
    setNavExpanded(false);
    setCameraPreset("three-quarter");
    setLabelsVisible(true);
  }, [city?.id]);

  const markWorldReady = useCallback(() => setWorldSceneReady(true), []);
  useEffect(() => {
    if (!worldSceneReady) return;
    const timer = window.setTimeout(() => setCloudRevealVisible(false), 2200);
    return () => window.clearTimeout(timer);
  }, [worldSceneReady]);

  const selectedDistrict = worldSelection?.kind === "district"
    ? city?.districts.find((district) => district.name === worldSelection.name) || null
    : worldSelection?.kind === "file"
      ? city?.districts.find((district) => district.name === worldSelection.district) || null
      : null;
  const selectedFile = worldSelection?.kind === "file"
    ? city?.files.find((file) => file.path === worldSelection.path) || null
    : null;
  const selectedDistrictFiles = selectedDistrict && city
    ? city.files.filter((file) => districtForPath(file.path) === selectedDistrict.name).slice(0, 8)
    : [];

  useEffect(() => {
    if (tab === "files") fileSearchRef.current?.focus();
  }, [tab]);

  const repositoryId = city?.id;
  const loadMissions = useCallback(async () => {
    if (!repositoryId) return;
    setMissionLoading(true);
    try {
      const response = await fetch("/api/city/" + repositoryId + "/missions", { cache: "no-store" });
      if (!response.ok) throw new Error("Mission board is unavailable.");
      const data = (await response.json()) as { missions: MissionRecord[] };
      setMissions(data.missions);
      setMissionError("");
    } catch (cause) {
      setMissionError(cause instanceof Error ? cause.message : "Could not load missions.");
    } finally {
      setMissionLoading(false);
    }
  }, [repositoryId]);

  useEffect(() => {
    if (!repositoryId) return;
    void loadMissions();
    const interval = window.setInterval(() => void loadMissions(), 10000);
    return () => window.clearInterval(interval);
  }, [repositoryId, loadMissions]);

  const loadChecks = useCallback(async () => {
    if (!repositoryId) return;
    setChecksLoading(true);
    try {
      const response = await fetch("/api/city/" + repositoryId + "/checks", { cache: "no-store" });
      const data = await response.json() as { runs?: WorkflowRunRecord[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Testing Arena is unavailable.");
      setChecks(data.runs || []);
      setChecksError("");
    } catch (cause) {
      setChecksError(cause instanceof Error ? cause.message : "Could not load GitHub Actions runs.");
    } finally {
      setChecksLoading(false);
    }
  }, [repositoryId]);

  const loadDeployments = useCallback(async () => {
    if (!repositoryId) return;
    setDeploymentsLoading(true);
    try {
      const response = await fetch("/api/city/" + repositoryId + "/deployments", { cache: "no-store" });
      const data = await response.json() as { deployments?: DeploymentRecord[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Deployment Dock is unavailable.");
      setDeployments(data.deployments || []);
      setDeploymentsError("");
    } catch (cause) {
      setDeploymentsError(cause instanceof Error ? cause.message : "Could not load deployments.");
    } finally {
      setDeploymentsLoading(false);
    }
  }, [repositoryId]);

  useEffect(() => {
    if (!checksOpen) return;
    void loadChecks();
    const interval = window.setInterval(() => void loadChecks(), 30000);
    return () => window.clearInterval(interval);
  }, [checksOpen, loadChecks]);

  useEffect(() => {
    if (!deploymentsOpen) return;
    void loadDeployments();
    const interval = window.setInterval(() => void loadDeployments(), 30000);
    return () => window.clearInterval(interval);
  }, [deploymentsOpen, loadDeployments]);

  const createMission = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!repositoryId || !missionDraft.trim() || missionSaving) return;
    setMissionSaving(true);
    setMissionError("");
    try {
      const response = await fetch("/api/city/" + repositoryId + "/missions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": document.cookie.match(/(?:^|; )coc_csrf=([^;]+)/)?.[1] || "" },
        body: JSON.stringify({ description: missionDraft.trim(), priority: missionPriority, executionMode: "cloud" }),
      });
      const data = (await response.json()) as { mission?: MissionRecord; error?: string };
      if (!response.ok) throw new Error(data.error || "Could not create mission.");
      setMissionDraft("");
      setCommandCentreOpen(false);
      setMissionsOpen(true);
      await loadMissions();
    } catch (cause) {
      setMissionError(cause instanceof Error ? cause.message : "Could not create mission.");
    } finally {
      setMissionSaving(false);
    }
  };


  const executeMission = async (mission: MissionRecord) => {
    if (!repositoryId || executingMissionId || !mission.plan) return;
    const elevated = mission.plan.approvalRequired;
    const details = elevated
      ? "The Architect flagged this mission as requiring elevated approval.\n\n" + mission.plan.risks.join("\n") + "\n\nApprove the Builder to create a separate branch and open a pull request?"
      : "The Builder will generate code changes, create a separate Git branch and open a pull request. The default branch will not be modified.\n\nContinue?";
    if (!window.confirm(details)) return;
    setExecutingMissionId(mission.id);
    setMissionError("");
    try {
      const response = await fetch("/api/city/" + repositoryId + "/missions/" + mission.id + "/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": document.cookie.match(/(?:^|; )coc_csrf=([^;]+)/)?.[1] || "" },
        body: JSON.stringify({ approved: true }),
      });
      const data = (await response.json()) as { error?: string; mission?: { pullRequestUrl?: string } };
      if (!response.ok) throw new Error(data.error || "Builder execution failed.");
      await loadMissions();
    } catch (cause) {
      setMissionError(cause instanceof Error ? cause.message : "Builder execution failed.");
      await loadMissions();
    } finally {
      setExecutingMissionId("");
    }
  };


  const loadMissionChecks = useCallback(async (missionId: string) => {
    if (!repositoryId) return;
    try {
      const response = await fetch("/api/city/" + repositoryId + "/missions/" + missionId + "/checks", { cache: "no-store" });
      const data = (await response.json()) as MissionCheckState & { error?: string };
      if (!response.ok) throw new Error(data.error || "GitHub checks are unavailable.");
      setMissionChecks((current) => ({ ...current, [missionId]: data }));
    } catch (cause) {
      setMissionError(cause instanceof Error ? cause.message : "GitHub checks are unavailable.");
    }
  }, [repositoryId]);

  const pullRequestMissionIds = missions.filter((mission) => Boolean(mission.pull_request_url)).map((mission) => mission.id).join(",");
  useEffect(() => {
    if (!repositoryId || !pullRequestMissionIds) return;
    let active = true;
    const refresh = async () => {
      const ids = pullRequestMissionIds.split(",");
      await Promise.all(ids.map(async (missionId) => {
        try {
          const response = await fetch("/api/city/" + repositoryId + "/missions/" + missionId + "/checks", { cache: "no-store" });
          const data = (await response.json()) as MissionCheckState;
          if (response.ok && active) setMissionChecks((current) => ({ ...current, [missionId]: data }));
        } catch { /* Keep the last verified result while GitHub is unavailable. */ }
      }));
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 20000);
    return () => { active = false; window.clearInterval(timer); };
  }, [repositoryId, pullRequestMissionIds]);


  const loadRuntimeDevices = useCallback(async () => {
    if (!repositoryId) return;
    setRuntimeLoading(true);
    try {
      const response = await fetch("/api/city/" + repositoryId + "/runtime", { cache: "no-store" });
      const data = (await response.json()) as { devices?: RuntimeDeviceRecord[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Local runner registry is unavailable.");
      setRuntimeDevices(data.devices || []);
      setRuntimeError("");
    } catch (cause) {
      setRuntimeError(cause instanceof Error ? cause.message : "Could not load local runner devices.");
    } finally {
      setRuntimeLoading(false);
    }
  }, [repositoryId]);

  useEffect(() => {
    if (!repositoryId) return;
    void loadRuntimeDevices();
    const timer = window.setInterval(() => void loadRuntimeDevices(), 15000);
    return () => window.clearInterval(timer);
  }, [repositoryId, loadRuntimeDevices]);

  const createRuntimePairing = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!repositoryId || !runtimeDeviceName.trim() || runtimeSaving) return;
    setRuntimeSaving(true);
    setRuntimeError("");
    setRuntimePairingCode("");
    setRuntimePairingExpiresAt("");
    try {
      const response = await fetch("/api/city/" + repositoryId + "/runtime", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": document.cookie.match(/(?:^|; )coc_csrf=([^;]+)/)?.[1] || "" },
        body: JSON.stringify({ deviceName: runtimeDeviceName.trim() }),
      });
      const data = (await response.json()) as { pairingCode?: string; expiresAt?: string; error?: string };
      if (!response.ok || !data.pairingCode || !data.expiresAt) throw new Error(data.error || "Could not create a pairing code.");
      setRuntimePairingCode(data.pairingCode);
      setRuntimePairingExpiresAt(data.expiresAt);
      setRuntimeDeviceName("");
    } catch (cause) {
      setRuntimeError(cause instanceof Error ? cause.message : "Could not create a pairing code.");
    } finally {
      setRuntimeSaving(false);
    }
  };

  const revokeRuntimeDevice = async (deviceId: string) => {
    if (!repositoryId || runtimeRevokingId) return;
    if (!window.confirm("Revoke this runner's access to the repository? It will stop authenticating immediately.")) return;
    setRuntimeRevokingId(deviceId);
    setRuntimeError("");
    try {
      const response = await fetch("/api/city/" + repositoryId + "/runtime/" + deviceId, {
        method: "DELETE",
        headers: { "x-csrf-token": document.cookie.match(/(?:^|; )coc_csrf=([^;]+)/)?.[1] || "" },
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not revoke this runner.");
      setRuntimePairingCode("");
      await loadRuntimeDevices();
    } catch (cause) {
      setRuntimeError(cause instanceof Error ? cause.message : "Could not revoke this runner.");
    } finally {
      setRuntimeRevokingId("");
    }
  };

  const localRunnerCommand = runtimePairingCode && typeof window !== "undefined"
    ? "node scripts/coc-runner.mjs pair --server " + window.location.origin + " --code " + runtimePairingCode
    : "";

  const missionStatusLabel = (status: string) => status.replaceAll("_", " ").toUpperCase();

  const planMission = async (missionId: string) => {
    if (!repositoryId || planningMissionId) return;
    setPlanningMissionId(missionId);
    setMissionError("");
    try {
      const response = await fetch("/api/city/" + repositoryId + "/missions/" + missionId + "/plan", {
        method: "POST",
        headers: { "x-csrf-token": document.cookie.match(/(?:^|; )coc_csrf=([^;]+)/)?.[1] || "" },
      });
      const data = (await response.json()) as { error?: string; plan?: MissionPlan };
      if (!response.ok) throw new Error(data.error || "Architect could not plan this mission.");
      await loadMissions();
    } catch (cause) {
      setMissionError(cause instanceof Error ? cause.message : "Architect could not plan this mission.");
    } finally {
      setPlanningMissionId("");
    }
  };

  const loadAgents = useCallback(async () => {
    if (!repositoryId) return;
    setAgentsLoading(true);
    try {
      const response = await fetch("/api/city/" + repositoryId + "/agents", { cache: "no-store" });
      const data = (await response.json()) as { agents?: AgentRecord[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Agent Barracks are unavailable.");
      setAgents(data.agents || []);
      setAgentsError("");
    } catch (cause) {
      setAgentsError(cause instanceof Error ? cause.message : "Could not load worker profiles.");
    } finally { setAgentsLoading(false); }
  }, [repositoryId]);

  const loadProviders = useCallback(async () => {
    setProvidersLoading(true);
    try {
      const response = await fetch("/api/providers", { cache: "no-store" });
      const data = (await response.json()) as { providers?: ProviderRecord[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Resource Vault is unavailable.");
      setProviders(data.providers || []);
      setProviderError("");
    } catch (cause) {
      setProviderError(cause instanceof Error ? cause.message : "Could not load provider connections.");
    } finally { setProvidersLoading(false); }
  }, []);

  useEffect(() => {
    if (!repositoryId) return;
    void loadAgents();
    const interval = window.setInterval(() => void loadAgents(), 15000);
    return () => window.clearInterval(interval);
  }, [repositoryId, loadAgents]);

  useEffect(() => { void loadProviders(); }, [loadProviders]);

  const saveProvider = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!providerName.trim() || !providerApiKey.trim() || providersSaving) return;
    setProvidersSaving(true);
    setProviderError("");
    try {
      const response = await fetch("/api/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": document.cookie.match(/(?:^|; )coc_csrf=([^;]+)/)?.[1] || "" },
        body: JSON.stringify({ providerType, name: providerName.trim(), apiKey: providerApiKey, apiBaseUrl: providerBaseUrl.trim() || undefined }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Provider could not be saved.");
      setProviderName(""); setProviderApiKey(""); setProviderBaseUrl("");
      await loadProviders();
    } catch (cause) {
      setProviderError(cause instanceof Error ? cause.message : "Provider could not be saved.");
    } finally { setProvidersSaving(false); }
  };

  const discoverModels = async (providerId: string) => {
    setProviderModelsLoading(providerId);
    setProviderError("");
    try {
      const response = await fetch("/api/providers/" + providerId + "/models", { cache: "no-store" });
      const data = (await response.json()) as { models?: ProviderModel[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Model discovery failed.");
      setProviderModels((current) => ({ ...current, [providerId]: data.models || [] }));
    } catch (cause) {
      setProviderError(cause instanceof Error ? cause.message : "Model discovery failed.");
    } finally { setProviderModelsLoading(""); }
  };

  const updateAgent = async (agentId: string, values: { providerConnectionId?: string | null; modelId?: string | null; enabled?: boolean }) => {
    if (!repositoryId) return;
    try {
      const response = await fetch("/api/city/" + repositoryId + "/agents/" + agentId, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-csrf-token": document.cookie.match(/(?:^|; )coc_csrf=([^;]+)/)?.[1] || "" },
        body: JSON.stringify(values),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Worker configuration could not be saved.");
      await loadAgents();
    } catch (cause) {
      setAgentsError(cause instanceof Error ? cause.message : "Worker configuration could not be saved.");
    }
  };
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const editing =
        target?.tagName === "INPUT" ||
        target?.tagName === "SELECT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setTab("files");
        setHudPanel(null);
        return;
      }
      if (event.key === "Escape") {
        if (tab === "files") setTab("overview");
        else if (hudPanel) setHudPanel(null);
      }
      if (editing || tab === "files") return;
      if (event.key.toLowerCase() === "d") {
        setHudPanel((current) => (current === "districts" ? null : "districts"));
      }
      if (event.key.toLowerCase() === "i") {
        setHudPanel((current) => (current === "intel" ? null : "intel"));
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [tab, hudPanel]);

  if (!city) {
    return (
      <main className="shell city-shell">
        <header className="topbar">
          <a className="wordmark" href="/repos">
            <span className="mark"><Castle size={17} /></span>
            Clash of Codex
          </a>
        </header>
        <div className="city-error">
          <span className="label">Repository scan</span>
          <h1>We couldn’t build this city yet.</h1>
          <p>{error || "The selected repository could not be found."}</p>
          <a className="ui-button ui-secondary" href="/repos">Back to repositories</a>
        </div>
      </main>
    );
  }

  const rescan = async () => {
    if (scanning) return;
    setScanning(true);
    setScanError("");
    try {
      const response = await fetch(`/api/city/${city.id}/scan`, {
        method: "POST",
        headers: {
          "x-csrf-token":
            document.cookie.match(/(?:^|; )coc_csrf=([^;]+)/)?.[1] || "",
        },
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Rescan failed.");
      window.location.reload();
    } catch (cause) {
      setScanError(cause instanceof Error ? cause.message : "Rescan failed.");
      setScanning(false);
    }
  };

  const successfulCheckCount = checks.filter((run) => run.conclusion === "success").length;
  const failedCheckCount = checks.filter((run) => ["failure", "timed_out", "action_required"].includes(run.conclusion || "")).length;
  const runningCheckCount = checks.filter((run) => run.status === "in_progress" || run.status === "queued").length;
  const configuredWorkerCount = agents.filter((agent) => agent.enabled && agent.configuration_status === "available").length;
  const selectedAgentProfile = agents.find((agent) => agent.id === selectedAgentId) || agents[0] || null;
  const openMissionCount = missions.filter((mission) => !["completed", "failed", "cancelled"].includes(mission.status)).length;
  const missionFilterCounts = {
    all: missions.length,
    active: missions.filter((mission) => ["queued", "planning", "planned", "running", "executing"].includes(mission.status)).length,
    approval: missions.filter((mission) => mission.status === "awaiting_approval" || (mission.status === "planned" && mission.plan?.approvalRequired)).length,
    completed: missions.filter((mission) => mission.status === "completed").length,
    failed: missions.filter((mission) => ["failed", "error"].includes(mission.status)).length,
  };
  const filteredMissions = missions.filter((mission) => {
    if (missionFilter === "all") return true;
    if (missionFilter === "active") return ["queued", "planning", "planned", "running", "executing"].includes(mission.status);
    if (missionFilter === "approval") return mission.status === "awaiting_approval" || (mission.status === "planned" && Boolean(mission.plan?.approvalRequired));
    if (missionFilter === "completed") return mission.status === "completed";
    return ["failed", "error"].includes(mission.status);
  });

  const closeAllDrawers = () => {
    setMissionsOpen(false);
    setAgentsOpen(false);
    setChecksOpen(false);
    setDeploymentsOpen(false);
    setCodeForgeOpen(false);
    setActivityOpen(false);
    setProvidersOpen(false);
    setRuntimeOpen(false);
    setSettingsOpen(false);
    setHeadquartersOpen(false);
    setKnowledgeOpen(false);
    setAchievementsOpen(false);
    setCommandCentreOpen(false);
    setHudPanel(null);
  };

  const openDrawer = (panel: "missions" | "agents" | "checks" | "deployments" | "codeForge" | "activity" | "providers" | "runtime" | "settings" | "command" | "headquarters" | "knowledge" | "achievements") => {
    const isOpen = panel === "missions" ? missionsOpen
      : panel === "agents" ? agentsOpen
      : panel === "checks" ? checksOpen
      : panel === "deployments" ? deploymentsOpen
      : panel === "codeForge" ? codeForgeOpen
      : panel === "activity" ? activityOpen
      : panel === "providers" ? providersOpen
      : panel === "runtime" ? runtimeOpen
      : panel === "settings" ? settingsOpen
      : panel === "headquarters" ? headquartersOpen
      : panel === "knowledge" ? knowledgeOpen
      : panel === "achievements" ? achievementsOpen
      : commandCentreOpen;
    closeAllDrawers();
    const next = !isOpen;
    if (panel === "missions") setMissionsOpen(next);
    else if (panel === "agents") setAgentsOpen(next);
    else if (panel === "checks") setChecksOpen(next);
    else if (panel === "deployments") setDeploymentsOpen(next);
    else if (panel === "codeForge") setCodeForgeOpen(next);
    else if (panel === "activity") setActivityOpen(next);
    else if (panel === "providers") setProvidersOpen(next);
    else if (panel === "runtime") setRuntimeOpen(next);
    else if (panel === "settings") setSettingsOpen(next);
    else if (panel === "headquarters") setHeadquartersOpen(next);
    else if (panel === "knowledge") setKnowledgeOpen(next);
    else if (panel === "achievements") setAchievementsOpen(next);
    else setCommandCentreOpen(next);
  };

  const togglePanel = (panel: Exclude<HudPanel, null>) => {
    const next = hudPanel === panel ? null : panel;
    closeAllDrawers();
    setHudPanel(next);
  };

  const showWorld = () => {
    setTab("overview");
    setHudPanel(null);
    setWorldSelection(null);
  };

  const showFiles = () => {
    setTab("files");
    setHudPanel(null);
    setWorldSelection(null);
  };

  const openFilesForDistrict = (district: string) => {
    setActiveDistrict(district);
    setQuery("");
    setTab("files");
    setHudPanel(null);
    setWorldSelection(null);
  };

  const openFile = (path: string, district: string) => {
    setActiveDistrict(district);
    setQuery(path);
    setTab("files");
    setHudPanel(null);
    setWorldSelection(null);
  };

  return (
    <main className="shell city-shell city-experience">
      <header className="topbar city-topbar">
        <a className="wordmark" href="/repos">
          <span className="mark"><Castle size={17} /></span>
          Clash of Codex
        </a>
        <span className="topbar-spacer" />
        <span className="city-branch"><GitBranch size={13} /> {city.defaultBranch}</span>
        <span className="city-visibility">
          {city.visibility === "Private" ? (
            <LockKeyhole size={12} />
          ) : (
            <ShieldCheck size={12} />
          )}
          {city.visibility}
        </span>
        <button className="city-topbar-dispatch" type="button" onClick={() => openDrawer("activity")} aria-label="Open Royal Dispatch and alerts" title="Royal Dispatch and alerts">
          <Activity size={16}/><span>Dispatch</span>
        </button>
        <ProfileMenu user={user} csrfToken={csrfToken}/>
      </header>

      <div className={"city-page city-immersive" + (navExpanded ? " nav-expanded" : "")}>
        <div className="city-scene-heading">
          <a href="/repos" className="city-scene-back" aria-label="Back to repositories" title="All repositories">
            <ArrowLeft size={15} />
          </a>
          <div className="city-scene-title">
            <span className="city-scene-kicker">YOUR REPOSITORY WORLD</span>
            <strong>{city.fullName}</strong>
            <small><i /> {city.directoryCount} districts · {city.fileCount.toLocaleString()} indexed files</small>
          </div>
        </div>

        <div className="city-scene-actions">
          <a className="city-exit-world" href="/world-map" title="Open your Royal Atlas">
            <span className="city-exit-portal"><DoorOpen size={15} /></span>
            <span>Switch world</span>
          </a>
          <div className="city-hud-metrics" aria-label="Live kingdom metrics">
            <div className="city-hud-metric"><strong>{agents.length}</strong><span>Workers</span></div>
            <div className="city-hud-metric"><strong>{configuredWorkerCount}</strong><span>Ready</span></div>
            <div className="city-hud-metric"><strong>{openMissionCount}</strong><span>Open quests</span></div>
            <div className="city-hud-metric"><strong>{city.fileCount.toLocaleString()}</strong><span>Files</span></div>
          </div>
          <span className="city-scene-status"><i /> WORLD READY</span>
          <button
            className="city-icon-action"
            type="button"
            onClick={rescan}
            disabled={scanning}
            aria-label={scanning ? "Rescanning repository" : "Rescan repository"}
            title={scanning ? "Scanning repository…" : "Rescan repository"}
          >
            <RefreshCw size={15} className={scanning ? "city-spin" : ""} />
          </button>
          <a
            className="city-icon-action"
            href={`https://github.com/${city.fullName}`}
            target="_blank"
            rel="noreferrer"
            aria-label="Open repository on GitHub"
            title="Open on GitHub"
          >
            <ArrowUpRight size={15} />
          </a>
        </div>
        {mobileNoticeVisible && (
          <aside className="city-mobile-notice" role="note" aria-label="Desktop viewing recommendation">
            <Monitor size={17} />
            <span>
              <strong>Best on a laptop or desktop</strong>
              <small>Mobile mode uses lighter 3D quality to keep your city smooth. Rotate to landscape for more room.</small>
            </span>
            <button type="button" onClick={() => setMobileNoticeVisible(false)} aria-label="Dismiss mobile viewing recommendation">
              <X size={15} />
            </button>
          </aside>
        )}

        {scanError && (
          <div className="city-world-alert" role="alert">{scanError}</div>
        )}
        {city.truncated && (
          <div className="city-world-alert">
            GitHub returned a truncated tree. Displayed counts reflect the available scan.
          </div>
        )}

        <section className="city-world-panel city-world-fullscreen" aria-label="Interactive repository city">
          <div className="city-world">
            <div className="city-camera-toolbar" aria-label="Kingdom camera controls">
              <div className="city-camera-label-toggle">
                <button type="button" className={labelsVisible ? "active" : ""} aria-pressed={labelsVisible} onClick={() => setLabelsVisible(true)}>Labelled Map</button>
                <button type="button" className={!labelsVisible ? "active" : ""} aria-pressed={!labelsVisible} onClick={() => setLabelsVisible(false)}>Game-Only</button>
              </div>
              <div className="city-camera-presets" aria-label="Camera view">
                {([
                  ["three-quarter", "3/4 Game View"],
                  ["isometric", "Isometric Full"],
                  ["keep", "Codex Keep"],
                  ["building", "Building Close"],
                  ["character", "Character"],
                  ["top-down", "Top-Down"],
                ] as const).map(([value, label]) => (
                  <button type="button" key={value} className={cameraPreset === value ? "active" : ""} aria-pressed={cameraPreset === value} onClick={() => setCameraPreset(value)}>{label}</button>
                ))}
              </div>
            </div>
            <div className="city-three-world">
              <RepositoryCityScene
                key={city.id}
                city={city}
                onDistrict={(name) => { setWorldSelection({ kind: "district", name }); setHudPanel(null); }}
                onFile={(path, district) => { setWorldSelection({ kind: "file", path, district }); setHudPanel(null); }}
                agents={agents}
                onAgent={(id) => { setWorldSelection(null); setSelectedAgentId(id); openDrawer("agents"); }}
                onBuilding={(id) => { const panels = { keep: "headquarters", barracks: "agents", forge: "codeForge", arena: "checks", dock: "deployments", vault: "providers", board: "missions" } as const; if (id === "academy") { closeAllDrawers(); setHudPanel("intel"); } else openDrawer(panels[id]); }}
                onReady={markWorldReady}
                cameraPreset={cameraPreset}
                labelsVisible={labelsVisible}
              />
            </div>
            <div className="city-world-caption">
              <span><Sparkles size={12} /> EXPLORE YOUR CODEBASE</span>
              <span>DRAG TO ORBIT · SCROLL TO ZOOM</span>
            </div>
          </div>
        </section>


        {worldSelection && (
          <aside className="city-building-inspector" role="dialog" aria-label="Building information">
            <div className="city-building-inspector-head">
              <span className="city-building-inspector-icon"><Building2 size={19}/></span>
              <div>
                <small>{worldSelection.kind === "district" ? "KINGDOM DISTRICT" : "REPOSITORY BUILDING"}</small>
                <h2>{worldSelection.kind === "district" ? worldSelection.name : (selectedFile?.path.split("/").pop() || "File details")}</h2>
              </div>
              <button type="button" className="city-building-inspector-close" onClick={() => setWorldSelection(null)} aria-label="Close building details"><X size={17}/></button>
            </div>
            {worldSelection.kind === "district" ? (
              <>
                <p className="city-building-inspector-description">This district is mapped from a real directory in the connected repository.</p>
                <div className="city-building-inspector-stats">
                  <div><strong>{selectedDistrict?.files.toLocaleString() || "0"}</strong><span>Files</span></div>
                  <div><strong>{selectedDistrict ? formatBytes(selectedDistrict.bytes) : "—"}</strong><span>Footprint</span></div>
                  <div><strong>{selectedDistrict?.kinds?.length || "0"}</strong><span>File types</span></div>
                </div>
                <div className="city-building-inspector-section-head"><strong>INSIDE THIS DISTRICT</strong><span>{selectedDistrictFiles.length} preview files</span></div>
                <div className="city-building-inspector-files">
                  {selectedDistrictFiles.map((file) => (
                    <button type="button" key={file.path} onClick={() => setWorldSelection({ kind: "file", path: file.path, district: worldSelection.name })}>
                      <FileCode size={14}/>
                      <span>{file.path.split("/").pop()}<small>{file.extension || "file"} · {formatBytes(file.size)}</small></span>
                      <ChevronRight size={14}/>
                    </button>
                  ))}
                  {selectedDistrictFiles.length === 0 && <p>No file paths were returned for this district.</p>}
                </div>
                <button className="city-building-inspector-primary" type="button" onClick={() => { openFilesForDistrict(worldSelection.name); setWorldSelection(null); }}>Open district explorer <ArrowUpRight size={14}/></button>
              </>
            ) : (
              <>
                <p className="city-building-inspector-path">{worldSelection.path}</p>
                <div className="city-building-inspector-stats">
                  <div><strong>{selectedFile ? formatBytes(selectedFile.size) : "—"}</strong><span>File size</span></div>
                  <div><strong>{selectedFile?.extension || "—"}</strong><span>Type</span></div>
                  <div><strong>{worldSelection.district}</strong><span>District</span></div>
                </div>
                <button className="city-building-inspector-primary" type="button" onClick={() => { openFile(worldSelection.path, worldSelection.district); setWorldSelection(null); }}>Open in file explorer <ArrowUpRight size={14}/></button>
                <a className="city-building-inspector-secondary" href={"https://github.com/" + city.fullName + "/blob/" + city.scannedCommit + "/" + worldSelection.path.split("/").map(encodeURIComponent).join("/")} target="_blank" rel="noreferrer">View on GitHub <ArrowUpRight size={13}/></a>
              </>
            )}
          </aside>
        )}

        {cloudRevealVisible && (
          <div className={"city-cloud-reveal" + (worldSceneReady ? " is-clearing" : "")} role="status" aria-live="polite">
            <div className="city-cloud-reveal-sky"/>
            <div className="city-cloud city-cloud-left"><i/><i/><i/></div>
            <div className="city-cloud city-cloud-right"><i/><i/><i/></div>
            <div className="city-cloud city-cloud-back"><i/><i/><i/></div>
            <div className="city-cloud-reveal-card">
              <span><Cloud size={16}/> KINGDOM GENERATION</span>
              <strong>{worldSceneReady ? "Your kingdom is ready" : "The clouds are gathering…"}</strong>
              <p>{city.directoryCount.toLocaleString()} districts · {city.fileCount.toLocaleString()} repository files</p>
              <div className="city-cloud-loader"><i/></div>
            </div>
          </div>
        )}

        <aside
          id="city-district-drawer"
          className={`city-drawer city-drawer-districts ${hudPanel === "districts" ? "is-open" : ""}`}
          aria-hidden={hudPanel !== "districts"}
        >
          <div className="city-drawer-head">
            <div><span className="label">WORLD MAP</span><h2>Districts</h2></div>
            <button className="city-drawer-close" type="button" onClick={() => setHudPanel(null)} aria-label="Close districts panel"><X size={16}/></button>
          </div>
          <p className="city-drawer-intro">Every district is mapped from a top-level repository folder.</p>
          <div className="city-district-list city-district-list-drawer">
            {city.districts.map((district, index) => (
              <button
                key={district.name}
                type="button"
                onClick={() => openFilesForDistrict(district.name)}
                aria-label={`Explore ${district.name}, ${district.files} files`}
              >
                <span className="city-district-index">{String(index + 1).padStart(2, "0")}</span>
                <span className="city-district-name">{district.name}</span>
                <strong>{district.files.toLocaleString()}</strong>
                <i><b style={{ width: `${Math.max(5, (district.files / maxFiles) * 100)}%` }} /></i>
              </button>
            ))}
          </div>
          <div className="city-drawer-foot"><Map size={13}/> {city.directoryCount} mapped districts</div>
        </aside>

        <aside
          id="city-intel-drawer"
          className={`city-drawer city-drawer-intel ${hudPanel === "intel" ? "is-open" : ""}`}
          aria-hidden={hudPanel !== "intel"}
        >
          <div className="city-drawer-head">
            <div><span className="label">REPOSITORY INTELLIGENCE</span><h2>City insights</h2></div>
            <button className="city-drawer-close" type="button" onClick={() => setHudPanel(null)} aria-label="Close insights panel"><X size={16}/></button>
          </div>
          <section className="city-insight-card">
            <span className="label">LANGUAGE ECOSYSTEM</span>
            <h3>What this city runs on</h3>
            {city.languages.length ? city.languages.slice(0, 6).map((language) => (
              <div className="city-language" key={language.name}>
                <div><span>{language.name}</span><strong>{language.percent}%</strong></div>
                <i><b style={{ width: `${language.percent}%` }} /></i>
              </div>
            )) : <p className="city-muted">GitHub has no language breakdown for this repository.</p>}
          </section>
          <section className="city-insight-card city-footprint">
            <span className="label">REPOSITORY FOOTPRINT</span>
            <strong>{formatBytes(city.totalBytes)}</strong>
            <p>Tracked file size in the scanned tree</p>
            <div><span>Default branch</span><b>{city.defaultBranch}</b></div>
            <div><span>Primary language</span><b>{city.language || "Not detected"}</b></div>
            <div><span>Visibility</span><b>{city.visibility}</b></div>
          </section>
          <section className="city-insight-card city-insight-metrics">
            <span className="label">GITHUB ACTIVITY</span>
            <div><FileCode2 size={15}/><span>Files indexed</span><strong>{city.fileCount.toLocaleString()}</strong></div>
            <div><Folder size={15}/><span>Districts</span><strong>{city.directoryCount.toLocaleString()}</strong></div>
            <div><Star size={15}/><span>Stars</span><strong>{city.stars.toLocaleString()}</strong></div>
            <div><GitFork size={15}/><span>Forks</span><strong>{city.forks.toLocaleString()}</strong></div>
          </section>
          <div className="city-drawer-foot"><Activity size={13}/> Scanned {new Date(city.scannedAt).toLocaleString()} · {city.scannedCommit.slice(0, 7)}</div>
        </aside>

        <aside className={`city-drawer city-drawer-command ${commandCentreOpen ? "is-open" : ""}`} aria-hidden={!commandCentreOpen}>
          <div className="city-drawer-head">
            <div><span className="label">STRATEGIC COMMAND</span><h2>Command Centre</h2></div>
            <button className="city-drawer-close" type="button" onClick={() => setCommandCentreOpen(false)} aria-label="Close Command Centre"><X size={16}/></button>
          </div>
          <p className="city-command-intro">Issue a real engineering mission to your kingdom. Commands are saved as repository missions; Architect plans and execution states below come from your live mission records.</p>
          <form className="city-mission-create city-command-create" onSubmit={createMission}>
            <label htmlFor="city-command-centre-input">What should the Architect plan?</label>
            <textarea id="city-command-centre-input" value={missionDraft} onChange={(event) => setMissionDraft(event.target.value)} placeholder="Describe the software outcome you want…" rows={4} maxLength={10000}/>
            <div className="city-mission-create-options">
              <label>Priority
                <select value={missionPriority} onChange={(event) => setMissionPriority(event.target.value as "low" | "normal" | "high" | "critical")}>
                  <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="critical">Critical</option>
                </select>
              </label>
              <div><span>Execution mode</span><strong>Cloud · available</strong><small>Local runner pairing is supported; local command execution is not enabled yet.</small></div>
            </div>
            <button type="submit" disabled={!missionDraft.trim() || missionSaving}><Send size={14}/>{missionSaving ? "Saving mission…" : "Issue command"}</button>
          </form>
          {missionError && <p className="city-mission-error" role="alert">{missionError}</p>}
          <div className="city-mission-list-head"><span>LIVE KINGDOM OPERATIONS</span><button type="button" onClick={() => void loadMissions()} disabled={missionLoading}>{missionLoading ? "Refreshing…" : "Refresh"}</button></div>
          <div className="city-command-history">
            {filteredMissions.map((mission) => (
              <article className="city-command-entry" key={mission.id}>
                <div className="city-command-entry-head">
                  <span className="city-command-entry-marker"><Sparkles size={13}/></span>
                  <div><strong>{mission.title}</strong><small>{new Date(mission.created_at).toLocaleString()} · {mission.execution_mode.toUpperCase()}</small></div>
                  <span className={"city-mission-status status-" + mission.status}>{missionStatusLabel(mission.status)}</span>
                </div>
                <p>{mission.description}</p>
                {mission.plan ? (
                  <div className="city-command-plan"><b>ARCHITECT PLAN</b><span>{mission.plan.summary}</span><small>{mission.plan.steps.length} planned steps · {mission.plan.affectedFiles.length} affected files</small></div>
                ) : mission.status === "queued" ? (
                  <button className="city-mission-plan-action" type="button" onClick={() => void planMission(mission.id)} disabled={Boolean(planningMissionId)}><Sparkles size={13}/>{planningMissionId === mission.id ? "Architect is analysing…" : "Ask Architect to plan"}</button>
                ) : null}
                {mission.pull_request_url && <a className="city-mission-pr-link" href={mission.pull_request_url} target="_blank" rel="noreferrer"><GitBranch size={13}/> Pull request #{mission.pull_request_number || ""}<ArrowUpRight size={12}/></a>}
                {mission.pull_request_url && missionChecks[mission.id] && (
                  <div className={"city-ci-summary state-" + missionChecks[mission.id].summary.state}>
                    <span>GITHUB CI</span>
                    <strong>{missionChecks[mission.id].summary.state.toUpperCase()}</strong>
                    <small>{missionChecks[mission.id].summary.completed}/{missionChecks[mission.id].summary.total} complete · {missionChecks[mission.id].summary.failures} failed · {missionChecks[mission.id].summary.pending} pending</small>
                    <button type="button" onClick={() => void loadMissionChecks(mission.id)}>Refresh checks</button>
                  </div>
                )}
              </article>
            ))}
            {!missionLoading && missions.length === 0 && <p className="city-mission-empty">No commands have been issued in this kingdom yet. Your first command will appear here after it is saved.</p>}
            {missionLoading && missions.length === 0 && <p className="city-mission-empty">Loading persisted kingdom operations…</p>}
          </div>
          <p className="city-mission-disclaimer">This view reflects persisted missions and Architect plans. It does not invent chat messages, worker activity or execution progress.</p>
        </aside>

        <aside className={`city-drawer city-drawer-checks ${checksOpen ? "is-open" : ""}`} aria-hidden={!checksOpen}>
          <div className="city-drawer-head">
            <div><span className="label">GITHUB ACTIONS · LIVE REPOSITORY DATA</span><h2>Testing Arena</h2></div>
            <button className="city-drawer-close" type="button" onClick={() => setChecksOpen(false)} aria-label="Close Testing Arena"><X size={16}/></button>
          </div>
          <p className="city-building-intro">Validation runs reported by GitHub Actions for this repository. Results refresh while this arena is open.</p>
          <div className="city-check-summary">
            <div><strong>{checks.length}</strong><span>Recent runs</span></div>
            <div><strong>{successfulCheckCount}</strong><span>Successful</span></div>
            <div><strong>{failedCheckCount}</strong><span>Failed</span></div>
            <div><strong>{runningCheckCount}</strong><span>Running</span></div>
          </div>
          <div className="city-mission-list-head"><span>WORKFLOW RUN HISTORY</span><button type="button" onClick={() => void loadChecks()} disabled={checksLoading}>{checksLoading ? "Refreshing…" : "Refresh"}</button></div>
          {checksError && <p className="city-mission-error" role="alert">{checksError}</p>}
          <div className="city-engineering-list">
            {checks.map((run) => (
              <article className="city-engineering-card" key={run.id}>
                <div className="city-engineering-card-head">
                  <span className={"city-engineering-status status-" + (run.conclusion || run.status)} />
                  <div><strong>{run.name}</strong><small>Run #{run.run_number} · {run.branch || "Branch unavailable"}</small></div>
                  <span className={"city-mission-status status-" + (run.conclusion || run.status)}>{(run.conclusion || run.status).replaceAll("_", " ")}</span>
                </div>
                <p>{run.display_title}</p>
                <footer><span>{run.event.replaceAll("_", " ")}</span><time dateTime={run.created_at}>{new Date(run.created_at).toLocaleString()}</time></footer>
                <a className="city-engineering-link" href={run.html_url} target="_blank" rel="noreferrer">Inspect workflow run <ArrowUpRight size={12}/></a>
              </article>
            ))}
            {!checksLoading && checks.length === 0 && !checksError && <p className="city-mission-empty">No GitHub Actions runs were returned for this repository yet.</p>}
            {checksLoading && checks.length === 0 && <p className="city-mission-empty">Fetching the latest workflow runs from GitHub…</p>}
          </div>
          <p className="city-mission-disclaimer">Counts summarize only the latest runs returned by GitHub. This panel does not create or simulate test results.</p>
        </aside>

        <aside className={`city-drawer city-drawer-deployments ${deploymentsOpen ? "is-open" : ""}`} aria-hidden={!deploymentsOpen}>
          <div className="city-drawer-head">
            <div><span className="label">GITHUB DEPLOYMENTS · LIVE REPOSITORY DATA</span><h2>Deployment Dock</h2></div>
            <button className="city-drawer-close" type="button" onClick={() => setDeploymentsOpen(false)} aria-label="Close Deployment Dock"><X size={16}/></button>
          </div>
          <p className="city-building-intro">Deployment environments and their latest statuses reported by the GitHub Deployments API.</p>
          <div className="city-mission-list-head"><span>RECENT DEPLOYMENTS</span><button type="button" onClick={() => void loadDeployments()} disabled={deploymentsLoading}>{deploymentsLoading ? "Refreshing…" : "Refresh"}</button></div>
          {deploymentsError && <p className="city-mission-error" role="alert">{deploymentsError}</p>}
          <div className="city-engineering-list">
            {deployments.map((deployment) => (
              <article className="city-engineering-card" key={deployment.id}>
                <div className="city-engineering-card-head">
                  <span className={"city-engineering-status status-" + deployment.state} />
                  <div><strong>{deployment.environment || "Deployment"}</strong><small>{deployment.task} · {deployment.ref}</small></div>
                  <span className={"city-mission-status status-" + deployment.state}>{deployment.state.replaceAll("_", " ")}</span>
                </div>
                {deployment.description && <p>{deployment.description}</p>}
                <footer><code>{deployment.sha.slice(0, 7)}</code><time dateTime={deployment.updated_at}>{new Date(deployment.updated_at).toLocaleString()}</time></footer>
                <div className="city-engineering-links">
                  {deployment.environment_url && <a className="city-engineering-link" href={deployment.environment_url} target="_blank" rel="noreferrer">Open environment <ArrowUpRight size={12}/></a>}
                  {deployment.log_url && <a className="city-engineering-link" href={deployment.log_url} target="_blank" rel="noreferrer">View deployment logs <ArrowUpRight size={12}/></a>}
                </div>
              </article>
            ))}
            {!deploymentsLoading && deployments.length === 0 && !deploymentsError && <p className="city-mission-empty">GitHub has not returned any deployment records for this repository yet.</p>}
            {deploymentsLoading && deployments.length === 0 && <p className="city-mission-empty">Fetching deployments from GitHub…</p>}
          </div>
          <p className="city-mission-disclaimer">Only deployments recorded through GitHub are shown. Hosting providers that do not publish GitHub Deployment records will not appear here.</p>
        </aside>

        <KnowledgeAcademyDrawer open={knowledgeOpen} city={city} onClose={() => setKnowledgeOpen(false)} />
        <AchievementsDrawer open={achievementsOpen} onClose={() => setAchievementsOpen(false)} repositoryName={city.fullName} fileCount={city.fileCount} directoryCount={city.directoryCount} missionCount={missions.length} completedMissions={missions.filter((mission) => mission.status === "completed").length} configuredAgents={configuredWorkerCount} totalAgents={agents.length} successfulChecks={successfulCheckCount} connectedProviders={providers.filter((provider) => provider.configured && provider.enabled).length} />
        <CodeForgeDrawer open={codeForgeOpen} repositoryId={repositoryId || ""} onClose={() => setCodeForgeOpen(false)} />
        <KingdomActivityDrawer open={activityOpen} repositoryId={repositoryId || ""} onClose={() => setActivityOpen(false)} />

        <aside className={`city-drawer city-drawer-missions ${missionsOpen ? "is-open" : ""}`} aria-hidden={!missionsOpen}>
          <div className="city-drawer-head">
            <div><span className="label">KINGDOM QUESTS</span><h2>Mission Board</h2></div>
            <button className="city-drawer-close" type="button" onClick={() => setMissionsOpen(false)} aria-label="Close mission board"><X size={16}/></button>
          </div>
          <form className="city-mission-create" onSubmit={createMission}>
            <label htmlFor="city-mission-description">What should the kingdom work on?</label>
            <textarea id="city-mission-description" value={missionDraft} onChange={(event) => setMissionDraft(event.target.value)} placeholder="Describe a real software task for this repository…" rows={3} maxLength={10000}/>
            <div className="city-mission-create-options">
              <label>Priority
                <select id="city-mission-priority" value={missionPriority} onChange={(event) => setMissionPriority(event.target.value as "low" | "normal" | "high" | "critical")}>
                  <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="critical">Critical</option>
                </select>
              </label>
              <div><span>Execution mode</span><strong>Cloud · available</strong><small>Local execution is not enabled yet; the paired runner currently reports device presence only.</small></div>
            </div>
            <button type="submit" disabled={!missionDraft.trim() || missionSaving}><Send size={14}/>{missionSaving ? "Saving…" : "Create mission"}</button>
          </form>
          <div className="city-mission-list-head"><span>RECENT MISSIONS</span><button type="button" onClick={() => void loadMissions()} disabled={missionLoading}>{missionLoading ? "Refreshing…" : "Refresh"}</button></div>
          <div className="city-mission-filters" role="group" aria-label="Filter missions">
            {([
              ["all", "All"],
              ["active", "Active"],
              ["approval", "Needs approval"],
              ["completed", "Completed"],
              ["failed", "Failed"],
            ] as const).map(([value, label]) => (
              <button key={value} type="button" className={missionFilter === value ? "active" : ""} aria-pressed={missionFilter === value} onClick={() => setMissionFilter(value)}>
                <span>{label}</span><b>{missionFilterCounts[value]}</b>
              </button>
            ))}
          </div>
          {missionError && <p className="city-mission-error" role="alert">{missionError}</p>}
          <div className="city-mission-list">
            {missions.map((mission) => (
              <article className="city-mission-card" key={mission.id}>
                <div><strong>{mission.title}</strong><span className={"city-mission-status status-" + mission.status}>{missionStatusLabel(mission.status)}</span></div>
                <p>{mission.description}</p>
                <footer><span>{mission.priority.toUpperCase()}</span><span>{mission.execution_mode.toUpperCase()}</span><time dateTime={mission.created_at}>{new Date(mission.created_at).toLocaleString()}</time></footer>
                {mission.plan ? (
                  <>
                  <section className="city-mission-plan">
                    <strong>Architect plan</strong>
                    <p>{mission.plan.summary}</p>
                    <ol>{mission.plan.steps.map((step, index) => <li key={index}><b>{step.title}</b><span>{step.description}</span><small>{step.role.toUpperCase()}</small></li>)}</ol>
                    {mission.plan.affectedFiles.length > 0 && <div className="city-mission-files"><b>FILES TO REVIEW</b>{mission.plan.affectedFiles.map((path) => <code key={path}>{path}</code>)}</div>}
                    {mission.plan.risks.length > 0 && <div className="city-mission-risks"><b>RISKS AND OPEN QUESTIONS</b>{mission.plan.risks.map((risk, index) => <span key={index}>{risk}</span>)}</div>}
                    <span className="city-mission-approval">{mission.plan.approvalRequired ? "Approval required before implementation" : "No elevated approval flagged by Architect"}</span>
                  </section>
                  {mission.pull_request_url ? (
                    <a className="city-mission-pr-link" href={mission.pull_request_url} target="_blank" rel="noreferrer">
                      <GitBranch size={13}/> Pull request #{mission.pull_request_number || ""}
                      <ArrowUpRight size={12}/>
                    </a>
                  ) : (
                    <button className="city-mission-execute-action" type="button" onClick={() => setApprovalMission(mission)} disabled={Boolean(executingMissionId) || mission.status !== "planned"}>
                      <ShieldCheck size={13}/>{executingMissionId === mission.id ? "Builder is preparing a branch…" : "Review Royal Decree"}
                    </button>
                  )}
                  </>
                ) : (
                  <button className="city-mission-plan-action" type="button" onClick={() => void planMission(mission.id)} disabled={Boolean(planningMissionId) || mission.status !== "queued"}>
                    <Sparkles size={13}/>{planningMissionId === mission.id ? "Architect is analysing…" : "Plan with Architect"}
                  </button>
                )}
              </article>
            ))}
            {!missionLoading && missions.length === 0 && !missionError && <p className="city-mission-empty">No missions yet. Create your first kingdom quest above.</p>}
            {!missionLoading && missions.length > 0 && filteredMissions.length === 0 && <p className="city-mission-empty">No {missionFilter === "approval" ? "approval-required" : missionFilter} missions are currently recorded for this kingdom.</p>}
            {missionLoading && missions.length === 0 && <p className="city-mission-empty">Loading missions from your kingdom…</p>}
          </div>
          <p className="city-mission-disclaimer">Missions are saved to this repository. Planning uses your configured Architect; code execution requires an authorized runtime and explicit approval.</p>
        </aside>

        <aside className={`city-drawer city-drawer-agents ${agentsOpen ? "is-open" : ""}`} aria-hidden={!agentsOpen}>
          <div className="city-drawer-head"><div><span className="label">KINGDOM WORKFORCE</span><h2>Agent Barracks</h2></div><button className="city-drawer-close" type="button" onClick={() => setAgentsOpen(false)} aria-label="Close Agent Barracks"><X size={16}/></button></div>
          <p className="city-agent-intro">Worker profiles belong to this repository. Their configuration is read from your kingdom database.</p>
          <button className="city-agent-provider-link" type="button" onClick={() => { setProvidersOpen(true); setAgentsOpen(false); }}><ShieldCheck size={15}/> Open Resource Vault</button>
          {agentsError && <p className="city-mission-error" role="alert">{agentsError}</p>}
          <div className="city-agent-list">
            {agents.map((agent) => (
              <article key={agent.id} className={"city-agent-card role-" + agent.role + (selectedAgentId === agent.id ? " is-selected" : "")}>
                <button className="city-agent-select" type="button" onClick={() => setSelectedAgentId(agent.id)}>
                  <span className="city-agent-avatar" aria-hidden="true"><i/>{agent.display_name.slice(0,1)}</span>
                  <span className="city-agent-identity"><strong>{agent.display_name}</strong><small>{agent.activity_status === "working" && agent.current_mission_title ? "Working on: " + agent.current_mission_title : agent.description}</small></span>
                  <span className={"city-agent-config " + (agent.activity_status || agent.configuration_status)}>{agent.enabled ? (agent.activity_status === "working" ? "working" : agent.configuration_status.replaceAll("_"," ")) : "disabled"}</span>
                </button>
                <div className="city-agent-assignment">
                  <label>AI provider</label>
                  <select value={agent.provider_connection_id || ""} onChange={(event) => { void updateAgent(agent.id,{ providerConnectionId: event.target.value || null, modelId: null }); }}>
                    <option value="">Not assigned</option>
                    {providers.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}
                  </select>
                  <label>Model</label>
                  {agent.provider_connection_id ? (
                    <div className="city-agent-model-row">
                      <select value={agent.model_id || ""} onChange={(event) => { void updateAgent(agent.id,{ modelId: event.target.value || null }); }}>
                        <option value="">Select a discovered model</option>
                        {(providerModels[agent.provider_connection_id] || []).map((model) => <option key={model.id} value={model.id}>{model.name}</option>)}
                      </select>
                      <button type="button" onClick={() => void discoverModels(agent.provider_connection_id as string)} disabled={providerModelsLoading === agent.provider_connection_id}>{providerModelsLoading === agent.provider_connection_id ? "…" : "Load"}</button>
                    </div>
                  ) : <p className="city-agent-needs-provider">Connect and assign a provider to choose a model.</p>}
                </div>
              </article>
            ))}
            {!agentsLoading && agents.length === 0 && !agentsError && <p className="city-mission-empty">No worker profiles are available for this repository yet.</p>}
            {agentsLoading && agents.length === 0 && <p className="city-mission-empty">Loading worker profiles…</p>}
          </div>
          <div className="city-agent-detail">
            {selectedAgentProfile ? (
              <>
                <div className="city-agent-detail-head">
                  <span className={`city-agent-avatar city-agent-avatar-large role-${selectedAgentProfile.role.toLowerCase()}`}><i/>{selectedAgentProfile.display_name.slice(0,1)}</span>
                  <div><span className="label">SELECTED WORKER</span><strong>{selectedAgentProfile.display_name}</strong><small>{selectedAgentProfile.role}</small></div>
                  <span className={"city-agent-config " + (selectedAgentProfile.activity_status || selectedAgentProfile.configuration_status)}>{selectedAgentProfile.enabled ? (selectedAgentProfile.activity_status === "working" ? "working" : selectedAgentProfile.configuration_status.replaceAll("_"," ")) : "disabled"}</span>
                </div>
                <p className="city-agent-detail-description">{selectedAgentProfile.description}</p>
                <div className="city-agent-detail-grid">
                  <div><span>Current assignment</span><strong>{selectedAgentProfile.current_mission_title || "Available for a mission"}</strong></div>
                  <div><span>AI provider</span><strong>{selectedAgentProfile.provider_name || "Not configured"}</strong></div>
                  <div><span>Model</span><strong>{selectedAgentProfile.model_id || "No model assigned"}</strong></div>
                  <div><span>Profile state</span><strong>{selectedAgentProfile.enabled ? "Enabled" : "Disabled"}</strong></div>
                </div>
              </>
            ) : <p className="city-mission-empty">Select a worker to inspect its repository-scoped profile.</p>}
          </div>
          <p className="city-mission-disclaimer">Configured does not mean running. Worker activity appears only when an execution service reports it.</p>
        </aside>

        <aside className={`city-drawer city-drawer-providers ${providersOpen ? "is-open" : ""}`} aria-hidden={!providersOpen}>
          <div className="city-drawer-head"><div><span className="label">SECURE CREDENTIAL STORAGE</span><h2>Resource Vault</h2></div><button className="city-drawer-close" type="button" onClick={() => setProvidersOpen(false)} aria-label="Close Resource Vault"><X size={16}/></button></div>
          <p className="city-provider-intro">Connect your AI provider. API keys are encrypted before storage and are never returned to the browser.</p>
          <form className="city-provider-form" onSubmit={saveProvider}>
            <label htmlFor="coc-provider-type">Provider</label>
            <select id="coc-provider-type" value={providerType} onChange={(event) => setProviderType(event.target.value as "openai" | "anthropic" | "openai_compatible")}>
              <option value="openai">OpenAI</option><option value="anthropic">Anthropic</option><option value="openai_compatible">OpenAI-compatible</option>
            </select>
            <label htmlFor="coc-provider-name">Connection name</label>
            <input id="coc-provider-name" value={providerName} onChange={(event) => setProviderName(event.target.value)} placeholder="My AI provider" maxLength={80}/>
            {providerType === "openai_compatible" && <><label htmlFor="coc-provider-url">Public HTTPS API base URL</label><input id="coc-provider-url" type="url" value={providerBaseUrl} onChange={(event) => setProviderBaseUrl(event.target.value)} placeholder="https://your-provider.example/v1"/></>}
            <label htmlFor="coc-provider-key">API key</label>
            <input id="coc-provider-key" type="password" autoComplete="new-password" value={providerApiKey} onChange={(event) => setProviderApiKey(event.target.value)} placeholder="Encrypted on save; never shown again"/>
            <button type="submit" disabled={!providerName.trim() || providerApiKey.length < 10 || providersSaving}>{providersSaving ? "Saving securely…" : "Connect provider"}</button>
          </form>
          {providerError && <p className="city-mission-error" role="alert">{providerError}</p>}
          <div className="city-mission-list-head"><span>CONNECTED PROVIDERS</span><button type="button" onClick={() => void loadProviders()} disabled={providersLoading}>{providersLoading ? "Refreshing…" : "Refresh"}</button></div>
          <div className="city-provider-list">
            {providers.map((provider) => (
              <article className="city-provider-card" key={provider.id}>
                <div><strong>{provider.name}</strong><span>{provider.provider_type.replaceAll("_"," ")}</span></div>
                <small>{provider.configured ? "Credential stored" : "Credential missing"}</small>
                <button type="button" onClick={() => void discoverModels(provider.id)} disabled={providerModelsLoading === provider.id}>{providerModelsLoading === provider.id ? "Checking models…" : "Discover available models"}</button>
                {providerModels[provider.id] && <div className="city-provider-models"><span>{providerModels[provider.id].length} models returned by provider</span>{providerModels[provider.id].slice(0,8).map((model) => <small key={model.id}>{model.name}</small>)}</div>}
              </article>
            ))}
            {!providersLoading && providers.length === 0 && <p className="city-mission-empty">No providers connected yet. Add one above to configure your workers.</p>}
          </div>
        </aside>


        <KingdomHeadquartersDrawer
          open={headquartersOpen}
          city={city}
          agents={agents}
          missions={missions}
          providers={providers}
          runtimeDevices={runtimeDevices}
          scanning={scanning}
          onClose={() => setHeadquartersOpen(false)}
          onOpen={(panel) => openDrawer(panel)}
          onRescan={() => void rescan()}
        />

        <aside className={`city-drawer city-drawer-settings ${settingsOpen ? "is-open" : ""}`} aria-hidden={!settingsOpen}>
          <div className="city-drawer-head">
            <div><span className="label">KINGDOM CONFIGURATION</span><h2>Settings</h2></div>
            <button className="city-drawer-close" type="button" onClick={() => setSettingsOpen(false)} aria-label="Close settings"><X size={16}/></button>
          </div>
          <section className="city-settings-section">
            <span className="city-settings-section-icon"><Castle size={16}/></span>
            <div className="city-settings-section-content">
              <strong>Kingdom identity</strong>
              <p>{city.fullName}</p>
              <small>{city.defaultBranch} · {city.visibility} repository · Last scanned {new Date(city.scannedAt).toLocaleString()}</small>
            </div>
          </section>
          <section className="city-settings-section">
            <span className="city-settings-section-icon"><Users size={16}/></span>
            <div className="city-settings-section-content">
              <strong>AI workforce</strong>
              <p>{agents.length} configured role profiles · {configuredWorkerCount} ready</p>
              <small>{agents.filter((agent) => agent.activity_status === "working").length} currently assigned to active missions</small>
            </div>
            <button type="button" onClick={() => { setSettingsOpen(false); setAgentsOpen(true); }}>Open Barracks</button>
          </section>
          <section className="city-settings-section">
            <span className="city-settings-section-icon"><ShieldCheck size={16}/></span>
            <div className="city-settings-section-content">
              <strong>AI providers</strong>
              <p>{providers.filter((provider) => provider.configured).length} connected provider credentials</p>
              <small>Models are discovered from connected providers; credentials remain masked.</small>
            </div>
            <button type="button" onClick={() => { setSettingsOpen(false); setProvidersOpen(true); }}>Open Resource Vault</button>
          </section>
          <section className="city-settings-section">
            <span className="city-settings-section-icon"><Monitor size={16}/></span>
            <div className="city-settings-section-content">
              <strong>Execution devices</strong>
              <p>{runtimeDevices.filter((device) => device.online && !device.revoked_at).length} online · {runtimeDevices.filter((device) => !device.online && !device.revoked_at).length} offline</p>
              <small>Local runner pairing and heartbeat are available. Local mission execution is not enabled yet.</small>
            </div>
            <button type="button" onClick={() => { setSettingsOpen(false); setRuntimeOpen(true); }}>Manage runner</button>
          </section>
          <section className="city-settings-section">
            <span className="city-settings-section-icon"><RefreshCw size={16}/></span>
            <div className="city-settings-section-content">
              <strong>Repository index</strong>
              <p>{city.fileCount.toLocaleString()} files · {city.directoryCount} directories</p>
              <small>Rescanning updates the repository model used by the Architect and the kingdom map.</small>
            </div>
            <button type="button" onClick={() => { setSettingsOpen(false); void rescan(); }} disabled={scanning}>{scanning ? "Scanning…" : "Rescan repository"}</button>
          </section>
          <p className="city-settings-note">Settings reflects the connected repository and saved configuration. No placeholder preferences or fake connection states are shown.</p>
        </aside>

        <aside className={"city-drawer city-drawer-runtime " + (runtimeOpen ? "is-open" : "")} aria-hidden={!runtimeOpen}>
          <div className="city-drawer-head">
            <div><span className="label">HYBRID EXECUTION</span><h2>Local Runner</h2></div>
            <button className="city-drawer-close" type="button" onClick={() => setRuntimeOpen(false)} aria-label="Close Local Runner"><X size={16}/></button>
          </div>
          <p className="city-runtime-intro">Pair a workstation with this repository. The runner proves its presence with a signed bearer token and a live heartbeat.</p>
          <div className="city-runtime-summary">
            <span className="city-runtime-summary-icon"><Monitor size={18}/></span>
            <div><strong>{runtimeDevices.filter((device) => device.online && !device.revoked_at).length} online</strong><small>{runtimeDevices.filter((device) => !device.online && !device.revoked_at).length} offline · {runtimeDevices.filter((device) => Boolean(device.revoked_at)).length} revoked</small></div>
            <button type="button" onClick={() => void loadRuntimeDevices()} disabled={runtimeLoading}>{runtimeLoading ? "…" : "Refresh"}</button>
          </div>
          {runtimeError && <p className="city-mission-error" role="alert">{runtimeError}</p>}
          <form className="city-runtime-pair-form" onSubmit={createRuntimePairing}>
            <label htmlFor="coc-runtime-device-name">Workstation name</label>
            <input id="coc-runtime-device-name" value={runtimeDeviceName} onChange={(event) => setRuntimeDeviceName(event.target.value)} placeholder="e.g. My development laptop" maxLength={80}/>
            <button type="submit" disabled={!runtimeDeviceName.trim() || runtimeSaving}>{runtimeSaving ? "Creating one-time code…" : "Generate pairing code"}</button>
          </form>
          {runtimePairingCode && (
            <section className="city-runtime-pair-instructions">
              <div><strong>One-time pairing code</strong><time dateTime={runtimePairingExpiresAt}>Expires {new Date(runtimePairingExpiresAt).toLocaleTimeString()}</time></div>
              <code>{runtimePairingCode}</code>
              <p>Run this from the root of a local checkout of Clash of Codex:</p>
              <pre>node scripts/coc-runner.mjs pair --server {typeof window !== "undefined" ? window.location.origin : ""} --code {runtimePairingCode}</pre>
              <p>Then start the runner heartbeat:</p>
              <pre>node scripts/coc-runner.mjs watch</pre>
              <small>The code is valid for five minutes and can be used once. The device token is stored locally with owner-only file permissions.</small>
              <button type="button" onClick={() => void navigator.clipboard.writeText(localRunnerCommand)}>Copy pairing command</button>
            </section>
          )}
          <div className="city-mission-list-head"><span>REGISTERED WORKSTATIONS</span><span>LIVE STATUS</span></div>
          <div className="city-runtime-device-list">
            {runtimeDevices.map((device) => (
              <article className={"city-runtime-device " + (device.revoked_at ? "revoked" : device.online ? "online" : "offline")} key={device.id}>
                <div className="city-runtime-device-top">
                  <span className="city-runtime-device-icon"><Monitor size={16}/></span>
                  <div><strong>{device.device_name}</strong><small>{[device.hostname, device.platform, "v" + device.runner_version].filter(Boolean).join(" · ")}</small></div>
                  <span className="city-runtime-device-state">{device.revoked_at ? "REVOKED" : device.online ? "ONLINE" : "OFFLINE"}</span>
                </div>
                <div className="city-runtime-device-foot">
                  <time>{device.last_seen_at ? "Last seen " + new Date(device.last_seen_at).toLocaleString() : "No heartbeat received yet"}</time>
                  {!device.revoked_at && <button type="button" onClick={() => void revokeRuntimeDevice(device.id)} disabled={runtimeRevokingId === device.id}>{runtimeRevokingId === device.id ? "Revoking…" : "Revoke access"}</button>}
                </div>
              </article>
            ))}
            {!runtimeLoading && runtimeDevices.length === 0 && !runtimeError && <p className="city-mission-empty">No local workstations are paired with this kingdom.</p>}
            {runtimeLoading && runtimeDevices.length === 0 && <p className="city-mission-empty">Checking registered workstations…</p>}
          </div>
          <p className="city-runtime-boundary">This runner release handles pairing and presence heartbeats only. It does not execute repository commands or access files yet. Cloud-backed mission planning and approved GitHub pull-request execution remain available.</p>
        </aside>

        {tab === "files" && (
          <section className="city-files-panel city-files-overlay" aria-label="Repository file explorer">
            <div className="city-files-toolbar">
              <div>
                <span className="label">REPOSITORY TREE</span>
                <h2>{activeDistrict === "All files" ? "Explore all files" : activeDistrict}</h2>
              </div>
              <div className="city-files-toolbar-actions">
                <label className="city-search">
                  <Search size={15}/>
                  <input
                    ref={fileSearchRef}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search file paths"
                    aria-label="Search file paths"
                  />
                </label>
                <button className="city-drawer-close" type="button" onClick={showWorld} aria-label="Close file explorer" title="Back to city"><X size={16}/></button>
              </div>
            </div>
            <div className="city-filter-row">
              <button className={activeDistrict === "All files" ? "active" : ""} onClick={() => setActiveDistrict("All files")}>All files</button>
              {city.districts.map((district) => (
                <button key={district.name} className={activeDistrict === district.name ? "active" : ""} onClick={() => setActiveDistrict(district.name)}>{district.name}</button>
              ))}
            </div>
            <div className="city-file-list">
              {files.map((file) => (
                <a
                  className="city-file-row"
                  key={file.path}
                  href={`https://github.com/${city.fullName}/blob/${city.scannedCommit}/${file.path.split("/").map(encodeURIComponent).join("/")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <FileCode2 size={15}/>
                  <span>{file.path}<small>Open source file on GitHub</small></span>
                  <small>{file.extension}</small>
                  <b>{formatBytes(file.size)}</b>
                  <ArrowUpRight size={14}/>
                </a>
              ))}
              {!files.length && <p className="city-muted city-no-files">No files match this search.</p>}
            </div>
            <p className="city-file-footnote">Showing up to 300 paths from the repository tree. File contents are not downloaded or stored.</p>
          </section>
        )}

        <form className="city-command-composer" onSubmit={createMission}>
          <div className="city-command-composer-top">
            <span><Sparkles size={13}/> COMMAND YOUR KINGDOM</span>
            <div className="city-command-actions">
              <button type="button" onClick={() => { closeAllDrawers(); setCommandCentreOpen(true); }}><Sparkles size={13}/> Command Centre</button>
              <button type="button" onClick={() => setMissionsOpen(true)}><ScrollText size={13}/> Mission Board ({missions.length})</button>
            </div>
          </div>
          <div className="city-command-composer-input">
            <input value={missionDraft} onChange={(event) => setMissionDraft(event.target.value)} placeholder="Tell your kingdom what to build…" aria-label="Describe a software mission" maxLength={10000}/>
            <button type="submit" disabled={!missionDraft.trim() || missionSaving} aria-label="Create mission"><Send size={16}/><span>{missionSaving ? "Saving…" : "Send"}</span></button>
          </div>
          {missionError && <p role="alert">{missionError}</p>}
        </form>

        <nav className={"city-world-nav" + (navExpanded ? " is-expanded" : " is-collapsed")} aria-label="Kingdom navigation">
          <button className="city-nav-toggle" type="button" onClick={() => setNavExpanded((value) => !value)} aria-label={navExpanded ? "Collapse kingdom menu" : "Expand kingdom menu"} title={navExpanded ? "Collapse menu" : "Expand menu"}>{navExpanded ? <PanelLeftClose size={18}/> : <PanelLeftOpen size={18}/>}<span>{navExpanded ? "MINIMIZE" : "MENU"}</span></button><span className="city-world-nav-label">YOUR KINGDOM</span>
          <button type="button" title="Kingdom world" aria-label="Kingdom world" className={tab === "overview" && !hudPanel ? "active" : ""} onClick={showWorld} aria-current={tab === "overview" && !hudPanel ? "page" : undefined}>
            <Castle size={17} /><span>Kingdom</span>
          </button>
          <button type="button" className={missionsOpen ? "active" : ""} onClick={() => openDrawer("missions")} aria-expanded={missionsOpen}>
            <ScrollText size={17} /><span>Missions</span>
          </button>
          <button type="button" className={agentsOpen ? "active" : ""} onClick={() => openDrawer("agents")} aria-expanded={agentsOpen}>
            <Users size={17} /><span>Agents</span>
          </button>
          <button type="button" className={checksOpen ? "active" : ""} onClick={() => openDrawer("checks")} aria-expanded={checksOpen}>
            <ShieldCheck size={17} /><span>Testing Arena</span>
          </button>
          <button type="button" className={knowledgeOpen ? "active" : ""} onClick={() => openDrawer("knowledge")} aria-expanded={knowledgeOpen}>
            <BookOpen size={17}/><span>Knowledge Academy</span>
          </button>
          <button type="button" className={achievementsOpen ? "active" : ""} onClick={() => openDrawer("achievements")} aria-expanded={achievementsOpen}>
            <Award size={17}/><span>Achievements</span>
          </button>
          <button type="button" className={deploymentsOpen ? "active" : ""} onClick={() => openDrawer("deployments")} aria-expanded={deploymentsOpen}>
            <GitBranch size={17} /><span>Deployment Dock</span>
          </button>
          <button type="button" className={codeForgeOpen ? "active" : ""} onClick={() => openDrawer("codeForge")} aria-expanded={codeForgeOpen}>
            <FileCode2 size={17}/><span>Code Forge</span>
          </button>
          <button type="button" className={activityOpen ? "active" : ""} onClick={() => openDrawer("activity")} aria-expanded={activityOpen}>
            <Activity size={17}/><span>Activity</span>
          </button>
          <button type="button" className={providersOpen ? "active" : ""} onClick={() => openDrawer("providers")} aria-expanded={providersOpen}>
            <ShieldCheck size={17} /><span>Resource Vault</span>
          </button>
          <button type="button" className={runtimeOpen ? "active" : ""} onClick={() => openDrawer("runtime")} aria-expanded={runtimeOpen}>
            <Monitor size={17} /><span>Local Runner</span>
          </button>
          <button type="button" className={settingsOpen ? "active" : ""} onClick={() => openDrawer("settings")} aria-expanded={settingsOpen}>
            <Settings2 size={17}/><span>Kingdom Settings</span>
          </button>
          <button type="button" className={hudPanel === "districts" ? "active" : ""} onClick={() => togglePanel("districts")} aria-expanded={hudPanel === "districts"}>
            <Map size={17} /><span>Districts</span>
          </button>
          <button type="button" title="Repository insights" aria-label="Repository insights" className={hudPanel === "intel" ? "active" : ""} onClick={() => togglePanel("intel")} aria-expanded={hudPanel === "intel"}>
            <Activity size={17} /><span>Insights</span>
          </button>
          <button type="button" title="File explorer" aria-label="File explorer" className={tab === "files" ? "active" : ""} onClick={tab === "files" ? showWorld : showFiles} aria-pressed={tab === "files"}>
            <FolderOpen size={17} /><span>File explorer</span>
          </button>
        </nav>

        <div className="city-mini-status" aria-live="polite">
          <span className="city-mini-status-dot"/>
          <span>{city.fullName}</span>
          <i/>
          <span>{city.fileCount.toLocaleString()} files</span>
          <i/>
          <span>{city.directoryCount} districts</span>
        </div>

        <nav className="city-command-dock" aria-label="City controls">
          <button
            className={hudPanel === "districts" ? "active" : ""}
            type="button"
            onClick={() => togglePanel("districts")}
            aria-expanded={hudPanel === "districts"}
            aria-controls="city-district-drawer"
          >
            <Map size={16}/><span>Districts</span><kbd>D</kbd>
          </button>
          <button
            className={hudPanel === "intel" ? "active" : ""}
            type="button"
            onClick={() => togglePanel("intel")}
            aria-expanded={hudPanel === "intel"}
            aria-controls="city-intel-drawer"
          >
            <Activity size={16}/><span>Insights</span><kbd>I</kbd>
          </button>
          <span className="city-dock-divider"/>
          <button
            className={tab === "files" ? "active" : ""}
            type="button"
            onClick={tab === "files" ? showWorld : showFiles}
            aria-pressed={tab === "files"}
          >
            <FolderOpen size={16}/><span>File explorer</span><kbd>⌘K</kbd>
          </button>
          {(hudPanel || tab === "files") && (
            <button className="city-dock-minimize" type="button" onClick={showWorld} aria-label="Minimize all panels" title="Minimize all panels">
              <X size={16}/><span>Hide panels</span>
            </button>
          )}
        </nav>

        {approvalMission && (
          <div className="city-royal-decree-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setApprovalMission(null); }}>
            <section className="city-royal-decree" role="dialog" aria-modal="true" aria-labelledby="city-royal-decree-title">
              <div className="city-royal-decree-seal"><ShieldCheck size={26}/></div>
              <span className="label">EXPLICIT EXECUTION APPROVAL</span>
              <h2 id="city-royal-decree-title">Issue the Royal Decree?</h2>
              <strong className="city-royal-decree-mission">{approvalMission.title}</strong>
              <p>{approvalMission.description}</p>
              {approvalMission.plan && (
                <>
                  <div className="city-royal-decree-summary"><b>ARCHITECT PLAN</b><span>{approvalMission.plan.summary}</span></div>
                  <div className="city-royal-decree-files"><b>FILES IN SCOPE</b>{approvalMission.plan.affectedFiles.length ? approvalMission.plan.affectedFiles.map((file) => <code key={file}>{file}</code>) : <small>No specific files were identified by the Architect.</small>}</div>
                  {approvalMission.plan.risks.length > 0 && <div className="city-royal-decree-risks"><b>RISKS TO REVIEW</b>{approvalMission.plan.risks.map((risk,index) => <span key={index}>{risk}</span>)}</div>}
                </>
              )}
              <p className="city-royal-decree-boundary">Approval authorizes the Builder to prepare a branch and pull request for review. It does not merge the pull request or deploy to production.</p>
              <div className="city-royal-decree-actions">
                <button type="button" className="city-decree-cancel" onClick={() => setApprovalMission(null)}>Not yet</button>
                <button type="button" className="city-decree-confirm" disabled={Boolean(executingMissionId)} onClick={() => { const approved = approvalMission; setApprovalMission(null); if (approved) void executeMission(approved); }}>
                  <ShieldCheck size={15}/> Approve &amp; dispatch Builder
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
