"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Castle, Cloud, GitBranch, LockKeyhole, Plus, Search, ShieldCheck, Sparkles } from "lucide-react";
import type { Repo } from "@/lib/github";
import ProfileMenu from "@/features/account/profile-menu";
import { repositorySceneUrl, sceneArtUrl } from "@/lib/scene-art";
import "./world-map.css";

type Ruler = { login: string; name?: string | null; avatar_url: string };
const csrf = () => typeof document === "undefined" ? "" : document.cookie.match(/(?:^|; )coc_csrf=([^;]+)/)?.[1] || "";

export default function WorldMap({ ruler, repositories, initialError = "", csrfToken }: { ruler: Ruler; repositories: Repo[]; initialError?: string; csrfToken: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState(initialError);
  const realms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return repositories.filter((repo) => !q || [repo.fullName, repo.description || "", repo.language || "", repo.defaultBranch].join(" ").toLowerCase().includes(q));
  }, [repositories, query]);

  const enter = async (repo: Repo) => {
    if (busy) return;
    setBusy(repo.fullName);
    setError("");
    try {
      const response = await fetch("/api/repos/select", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": csrf() },
        body: JSON.stringify(repo),
      });
      const payload = await response.json() as { id?: string; error?: string };
      if (!response.ok || !payload.id) throw new Error(payload.error || "The selected kingdom could not be opened.");
      router.push("/city/" + payload.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The kingdom could not be opened.");
      setBusy("");
    }
  };

  return (
    <main className="world-map-shell">
      <header className="world-map-topbar">
        <Link className="world-map-brand" href="/"><span><Castle size={19}/></span> CLASH <b>OF CODEX</b></Link>
        <ProfileMenu user={ruler} csrfToken={csrfToken}/>
        <Link className="world-map-back" href="/alliance">Alliance Hall <ShieldCheck size={14}/></Link>
        <Link className="world-map-back" href="/repos">Repository selection <ArrowRight size={14}/></Link>
      </header>
      <section className="world-map-hero">
        <div className="world-map-art" role="img" aria-label="Illustrated aerial atlas of your connected GitHub kingdoms" style={{ backgroundImage: 'linear-gradient(180deg,rgba(18,35,53,.02),rgba(16,38,39,.46)),url("' + sceneArtUrl("world-map") + '")' }}>
          <div className="world-map-art-overlay"/>
          <div className="world-map-art-caption"><span><Cloud size={14}/> REALMS CONNECTED TO YOUR GITHUB ALLIANCE</span><strong>{repositories.length.toLocaleString()} kingdoms available</strong></div>
        </div>
        <div className="world-map-title">
          <span className="world-map-eyebrow"><Sparkles size={13}/> THE ROYAL ATLAS</span>
          <h1>World Map</h1>
          <p>Every card is a repository you can access through your connected GitHub account. Select a realm to return to its living codebase.</p>
        </div>
        <div className="world-map-tools">
          <label className="world-map-search"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your kingdoms…" aria-label="Search connected repositories"/></label>
          <Link href="/repos" className="world-map-add"><Plus size={15}/> Add or choose realm</Link>
        </div>
        {error && <div className="world-map-error" role="alert"><span>{error}</span><Link href="/api/auth/github/start">Reconnect GitHub <ArrowRight size={13}/></Link></div>}
      </section>
      <section className="world-map-realms" aria-label="Connected repository kingdoms">
        {realms.length ? realms.map((repo) => (
          <article className="world-map-realm" key={repo.id}>
            <div className="world-map-realm-art" style={{
              backgroundImage: `linear-gradient(180deg,rgba(18,35,53,.02),rgba(16,38,39,.42)),url("${repositorySceneUrl(repo)}")`,
              backgroundPosition: "center",
              backgroundSize: "cover",
            }}>
              <span className={repo.private ? "is-private" : "is-public"}>{repo.private ? <LockKeyhole size={11}/> : <ShieldCheck size={11}/>} {repo.private ? "PRIVATE" : "PUBLIC"}</span>
              <span className="world-map-realm-crest"><Castle size={29}/></span>
              <small>GITHUB KINGDOM</small>
            </div>
            <div className="world-map-realm-body">
              <div className="world-map-realm-head"><h2>{repo.name}</h2><span>{repo.language || "Unknown stack"}</span></div>
              <p className="world-map-realm-owner">@{repo.owner}</p>
              <p className="world-map-realm-description">{repo.description || "No description was provided by GitHub for this repository."}</p>
              <div className="world-map-realm-meta"><span><GitBranch size={12}/>{repo.defaultBranch}</span><span>{repo.pushedAt ? "Updated " + new Date(repo.pushedAt).toLocaleDateString() : "Push date unavailable"}</span></div>
              <button type="button" className="world-map-enter" onClick={() => void enter(repo)} disabled={!!busy}>{busy === repo.fullName ? "Opening kingdom…" : "Enter Kingdom"} <ArrowRight size={15}/></button>
            </div>
          </article>
        )) : (
          <div className="world-map-empty"><Castle size={30}/><strong>{query ? "No matching kingdoms" : "No connected kingdoms yet"}</strong><p>{query ? "Try a different name, language or branch." : "Connect GitHub and choose a repository to establish your first kingdom."}</p><Link href="/repos">Choose a repository <ArrowRight size={14}/></Link></div>
        )}
      </section>
      <footer className="world-map-foot"><span>CLASH OF CODEX · ROYAL ATLAS</span><span>REAL REPOSITORIES · LIVE GITHUB METADATA</span><Link href="/privacy">Privacy &amp; Security</Link></footer>
    </main>
  );
}
