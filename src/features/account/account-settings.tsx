"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ChevronRight, CircleHelp, Github, KeyRound, LockKeyhole, Plus, RefreshCw, Settings, ShieldCheck, Trash2, X } from "lucide-react";
import type { ProfileMenuUser } from "./profile-menu";
import ProfileMenu from "./profile-menu";
import "./account-settings.css";

type Provider = {
  id: string;
  provider_type: "openai" | "anthropic" | "openai_compatible";
  name: string;
  api_base_url: string;
  enabled: boolean;
  configured: boolean;
  created_at: string;
};
type Model = { id: string; name: string };

async function apiJson<T = unknown>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({})) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || "The settings request could not be completed.");
  return data;
}

export default function AccountSettings({ user, csrfToken }: { user: ProfileMenuUser; csrfToken: string }) {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [providerType, setProviderType] = useState<Provider["provider_type"]>("openai");
  const [name, setName] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [apiBaseUrl, setApiBaseUrl] = useState("");
  const [models, setModels] = useState<Record<string, Model[]>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeSection, setActiveSection] = useState("profile");

  const loadProviders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiJson<{ providers: Provider[] }>(await fetch("/api/providers", { cache: "no-store" }));
      setProviders(data.providers || []);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The provider vault could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadProviders(); }, [loadProviders]);

  useEffect(() => {
    const ids = ["profile", "api-keys", "integrations", "security"];
    const sections = ids.map((id) => document.getElementById(id)).filter((node): node is HTMLElement => node instanceof HTMLElement);
    if (!sections.length || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible[0]) setActiveSection(visible[0].target.id);
    }, { rootMargin: "-112px 0px -68% 0px", threshold: 0 });
    sections.forEach((section) => observer.observe(section));
    const hash = window.location.hash.slice(1);
    if (ids.includes(hash)) setActiveSection(hash);
    return () => observer.disconnect();
  }, []);

  const saveProvider = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || !name.trim() || apiKey.length < 10) return;
    setSaving(true); setError(""); setNotice("");
    try {
      await apiJson(await fetch("/api/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": csrfToken },
        body: JSON.stringify({ providerType, name: name.trim(), apiKey, apiBaseUrl: apiBaseUrl.trim() || undefined }),
      }));
      setName(""); setApiKey(""); setApiBaseUrl("");
      setNotice("Provider key saved securely. The secret is encrypted on the server and will not be shown again.");
      await loadProviders();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The provider key could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const testProvider = async (provider: Provider) => {
    setBusyId(provider.id); setError(""); setNotice("");
    try {
      const data = await apiJson<{ models: Model[] }>(await fetch("/api/providers/" + provider.id + "/models", { cache: "no-store" }));
      setModels((current) => ({ ...current, [provider.id]: data.models || [] }));
      setNotice(provider.name + " connected successfully. " + (data.models?.length || 0) + " models discovered.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The provider connection test failed.");
    } finally {
      setBusyId("");
    }
  };

  const removeProvider = async (provider: Provider) => {
    if (busyId || !window.confirm("Remove " + provider.name + " from your provider vault? Agents using this connection will need another provider configured.")) return;
    setBusyId(provider.id); setError(""); setNotice("");
    try {
      await apiJson(await fetch("/api/providers/" + provider.id, {
        method: "DELETE",
        headers: { "x-csrf-token": csrfToken },
      }));
      setProviders((current) => current.filter((item) => item.id !== provider.id));
      setModels((current) => { const next = { ...current }; delete next[provider.id]; return next; });
      setNotice(provider.name + " was removed from your provider vault.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The provider could not be removed.");
    } finally {
      setBusyId("");
    }
  };

  const providerLabel = (type: Provider["provider_type"]) => type === "openai" ? "OpenAI" : type === "anthropic" ? "Anthropic" : "OpenAI-compatible";

  return (
    <main className="coc-settings-shell">
      <header className="coc-settings-topbar">
        <Link href="/repos" className="coc-settings-brand"><span><ShieldCheck size={20}/></span> CLASH <b>OF CODEX</b></Link>
        <div className="coc-settings-top-actions">
          <Link href="/world-map" className="coc-settings-world">World Map <ArrowUpRight size={14}/></Link>
          <ProfileMenu user={user} csrfToken={csrfToken}/>
        </div>
      </header>

      <div className="coc-settings-layout">
        <aside className="coc-settings-sidebar">
          <span className="coc-settings-eyebrow"><Settings size={13}/> ACCOUNT CENTRE</span>
          <h1>Settings</h1>
          <p>Account identity, AI credentials and secure connections.</p>
          <nav aria-label="Settings sections">
            <a href="#profile" className={activeSection === "profile" ? "active" : ""} aria-current={activeSection === "profile" ? "location" : undefined} onClick={() => setActiveSection("profile")}><Image src={user.avatar_url} alt="" width={25} height={25} unoptimized/> Profile</a>
            <a href="#api-keys" className={activeSection === "api-keys" ? "active" : ""} aria-current={activeSection === "api-keys" ? "location" : undefined} onClick={() => setActiveSection("api-keys")}><KeyRound size={16}/> API Keys &amp; Providers</a>
            <a href="#integrations" className={activeSection === "integrations" ? "active" : ""} aria-current={activeSection === "integrations" ? "location" : undefined} onClick={() => setActiveSection("integrations")}><Github size={16}/> Integrations</a>
            <a href="#security" className={activeSection === "security" ? "active" : ""} aria-current={activeSection === "security" ? "location" : undefined} onClick={() => setActiveSection("security")}><LockKeyhole size={16}/> Security</a>
          </nav>
          <Link href="/repos" className="coc-settings-back"><ArrowLeft size={14}/> Back to repositories</Link>
        </aside>

        <section className="coc-settings-content">
          <section className="coc-settings-section" id="profile">
            <div className="coc-settings-section-title"><span>YOUR IDENTITY</span><h2>Profile</h2><p>Your profile identity is synced from GitHub. Clash of Codex never changes your GitHub account details.</p></div>
            <div className="coc-settings-profile-card">
              <div className="coc-settings-profile-avatar"><Image src={user.avatar_url} alt={user.login + " GitHub avatar"} width={82} height={82} unoptimized/><span><ShieldCheck size={14}/></span></div>
              <div className="coc-settings-profile-copy"><strong>{user.name || user.login}</strong><span>@{user.login}</span><small><i/> VERIFIED GITHUB ACCOUNT</small></div>
              <a href={"https://github.com/" + encodeURIComponent(user.login)} target="_blank" rel="noreferrer">View GitHub profile <ArrowUpRight size={14}/></a>
            </div>
            <div className="coc-settings-info-grid">
              <article><span>DISPLAY NAME</span><strong>{user.name || "Not set on GitHub"}</strong></article>
              <article><span>GITHUB USERNAME</span><strong>@{user.login}</strong></article>
              <article><span>PROFILE SOURCE</span><strong>GitHub OAuth</strong></article>
            </div>
          </section>

          <section className="coc-settings-section" id="api-keys">
            <div className="coc-settings-section-title"><span>AI CONNECTIONS</span><h2>API Keys &amp; Providers</h2><p>Connect the models your AI workers can use. Keys are encrypted before storage and are never returned to the browser.</p></div>
            <div className="coc-settings-security-note"><LockKeyhole size={17}/><span><strong>Encrypted provider vault</strong><small>Only provider name, type and connection metadata are shown after saving. Your raw API keys are never displayed or logged by this page.</small></span></div>
            <form className="coc-settings-provider-form" onSubmit={saveProvider}>
              <div className="coc-settings-form-heading"><span><Plus size={16}/></span><div><strong>Add an AI provider</strong><small>Register a new key for your kingdom&apos;s agent workforce.</small></div></div>
              <div className="coc-settings-form-grid">
                <label>Provider type<select value={providerType} onChange={(event) => setProviderType(event.target.value as Provider["provider_type"])}><option value="openai">OpenAI</option><option value="anthropic">Anthropic</option><option value="openai_compatible">OpenAI-compatible</option></select></label>
                <label>Connection name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Personal OpenAI" maxLength={80} required/></label>
                {providerType === "openai_compatible" && <label className="wide">Public HTTPS base URL<input type="url" value={apiBaseUrl} onChange={(event) => setApiBaseUrl(event.target.value)} placeholder="https://provider.example/v1" required/></label>}
                <label className="wide">API key<input type="password" autoComplete="new-password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder="Paste your provider API key" minLength={10} maxLength={500} required/></label>
              </div>
              <div className="coc-settings-form-footer"><span><LockKeyhole size={12}/> Stored encrypted at rest</span><button type="submit" disabled={saving || !name.trim() || apiKey.length < 10}>{saving ? "Saving securely…" : "Save API key"} <ArrowUpRight size={15}/></button></div>
            </form>

            <div className="coc-settings-connected-head"><strong>Connected providers</strong><button type="button" onClick={() => void loadProviders()} disabled={loading}><RefreshCw size={13} className={loading ? "spinning" : ""}/> Refresh</button></div>
            {loading && !providers.length ? <div className="coc-settings-empty">Loading your encrypted provider vault…</div> : providers.length ? (
              <div className="coc-settings-provider-list">{providers.map((provider) => (
                <article className="coc-settings-provider-card" key={provider.id}>
                  <div className="coc-settings-provider-icon"><KeyRound size={18}/></div>
                  <div className="coc-settings-provider-main"><strong>{provider.name}</strong><span>{providerLabel(provider.provider_type)} · {provider.api_base_url}</span><small>{provider.configured ? "KEY STORED · ENCRYPTED" : "KEY NOT CONFIGURED"} · Added {new Date(provider.created_at).toLocaleDateString()}</small>
                    {models[provider.id] && <div className="coc-settings-models"><b>{models[provider.id].length} models discovered</b><span>{models[provider.id].slice(0,8).map((model) => model.name).join(" · ") || "No models were returned."}</span></div>}
                  </div>
                  <div className="coc-settings-provider-actions"><button type="button" onClick={() => void testProvider(provider)} disabled={!!busyId}>{busyId === provider.id ? "Testing…" : "Test connection"}</button><button type="button" className="remove" onClick={() => void removeProvider(provider)} disabled={!!busyId} aria-label={"Remove " + provider.name}><Trash2 size={15}/> Remove</button></div>
                </article>
              ))}</div>
            ) : <div className="coc-settings-empty"><KeyRound size={22}/><strong>No providers saved yet</strong><span>Add an OpenAI, Anthropic or OpenAI-compatible API key above to power your agents.</span></div>}
          </section>

          <section className="coc-settings-section" id="integrations">
            <div className="coc-settings-section-title"><span>CONNECTED SERVICES</span><h2>Integrations</h2><p>Services currently authorised for your Clash of Codex account.</p></div>
            <article className="coc-settings-integration"><span><Github size={22}/></span><div><strong>GitHub</strong><small>@{user.login} · Repository access and OAuth identity</small></div><span className="coc-settings-status-chip">CONNECTED</span><a href="/api/auth/github/start">Reconnect <ArrowUpRight size={13}/></a></article>
            <article className="coc-settings-integration"><span><KeyRound size={22}/></span><div><strong>AI provider vault</strong><small>{providers.length} provider connection{providers.length === 1 ? "" : "s"} · Server-side encrypted credentials</small></div><span className="coc-settings-status-chip">{providers.length ? "CONFIGURED" : "NOT SET UP"}</span><a href="#api-keys">Manage <ChevronRight size={13}/></a></article>
          </section>

          <section className="coc-settings-section" id="security">
            <div className="coc-settings-section-title"><span>ACCOUNT PROTECTION</span><h2>Security</h2><p>Manage how this browser session is connected to your GitHub identity.</p></div>
            <div className="coc-settings-security-card"><ShieldCheck size={21}/><div><strong>GitHub OAuth session</strong><small>Session cookies are HTTP-only. GitHub access tokens are encrypted on the server and are not exposed to browser JavaScript.</small></div></div>
            <Link className="coc-settings-privacy" href="/privacy"><CircleHelp size={14}/> Privacy &amp; Security details <ArrowUpRight size={13}/></Link>
          </section>

          {(error || notice) && <div className={"coc-settings-feedback " + (error ? "is-error" : "is-success")} role={error ? "alert" : "status"}><span>{error || notice}</span><button type="button" onClick={() => { setError(""); setNotice(""); }} aria-label="Dismiss message"><X size={14}/></button></div>}
          <footer className="coc-settings-foot"><span>CLASH OF CODEX · ACCOUNT CENTRE</span><span>Secrets encrypted at rest · GitHub-scoped access</span></footer>
        </section>
      </div>
    </main>
  );
}
