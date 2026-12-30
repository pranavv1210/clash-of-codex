"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Castle, Crown, LockKeyhole, Plus, ShieldCheck, Sparkles, Users } from "lucide-react";
import type { Repo } from "@/lib/github";
import ProfileMenu from "@/features/account/profile-menu";
import "./alliance-hall.css";

type Ruler = { login: string; name: string | null; avatar_url: string };
type Emblem = { shield: "kite" | "roundel" | "fortress"; crest: "book" | "tower" | "tools"; sigil: "magic" | "forest" | "arcane"; material: "timber" | "crimson"; crown: boolean };
const defaults: Emblem = { shield: "fortress", crest: "tower", sigil: "arcane", material: "timber", crown: true };
const storageKey = (login: string) => "coc:alliance-emblem:" + login.toLowerCase();

export default function AllianceHall({ ruler, repositories, initialError = "", csrfToken }: { ruler: Ruler; repositories: Repo[]; initialError?: string; csrfToken: string }) {
  const [emblem, setEmblem] = useState<Emblem>(defaults);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    try {
      const value = localStorage.getItem(storageKey(ruler.login));
      if (value) setEmblem({ ...defaults, ...JSON.parse(value) as Partial<Emblem> });
    } catch { /* Ignore an invalid local emblem and retain the default crest. */ }
  }, [ruler.login]);
  const kingdomCount = repositories.length;
  const privateCount = repositories.filter((repo) => repo.private).length;
  const emblemStyle = useMemo(() => ({
    "--alliance-emblem-base": emblem.material === "crimson" ? "var(--coc-crimson)" : "var(--coc-warm-wood)",
    "--alliance-emblem-trim": emblem.sigil === "forest" ? "var(--coc-grass)" : emblem.sigil === "magic" ? "var(--coc-purple)" : "var(--coc-gold)",
  } as React.CSSProperties), [emblem]);
  const update = <K extends keyof Emblem>(key: K, value: Emblem[K]) => {
    setEmblem((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };
  const save = () => {
    try {
      localStorage.setItem(storageKey(ruler.login), JSON.stringify(emblem));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  };
  const choices = [
    { key: "shield", title: "Shield", values: ["kite", "roundel", "fortress"] },
    { key: "crest", title: "Crest", values: ["book", "tower", "tools"] },
    { key: "sigil", title: "Sigil", values: ["magic", "forest", "arcane"] },
    { key: "material", title: "Material", values: ["timber", "crimson"] },
  ] as const;

  return (
    <main className="alliance-shell">
      <header className="alliance-topbar">
        <Link className="alliance-brand" href="/world-map"><span><ShieldCheck size={19}/></span> CLASH <b>OF CODEX</b></Link>
        <ProfileMenu user={ruler} csrfToken={csrfToken}/>
        <Link className="alliance-world-link" href="/world-map">World Map <ArrowRight size={14}/></Link>
      </header>

      <section className="alliance-hero">
        <div className="alliance-hero-art" role="img" aria-label="A fantasy guild courtyard and Royal Alliance Hall" style={{ backgroundImage: 'linear-gradient(180deg,rgba(18,36,52,.02),rgba(18,36,52,.48)),url("/stitch/kingdom-alliance.webp")' }}>
          <span><Sparkles size={13}/> ROYAL ALLIANCE HEADQUARTERS</span>
        </div>
        <div className="alliance-hero-copy">
          <small>YOUR GITHUB IDENTITY · YOUR REALMS</small>
          <h1>Your Royal Alliance</h1>
          <p>Your connected GitHub identity anchors this alliance. Every allied kingdom below is a repository your account can currently access.</p>
          <div className="alliance-stats">
            <article><strong>{kingdomCount}</strong><span>Accessible kingdoms</span></article>
            <article><strong>{privateCount}</strong><span>Private realms</span></article>
            <article><strong>1</strong><span>Authenticated ruler</span></article>
          </div>
        </div>
      </section>

      {initialError && <div className="alliance-error" role="alert">{initialError} <a href="/api/auth/github/start">Reconnect GitHub <ArrowRight size={13}/></a></div>}

      <section className="alliance-content">
        <div className="alliance-roster">
          <div className="alliance-section-head"><span><Users size={17}/> MEMBER ROSTER</span><small>Verified GitHub identity</small></div>
          <article className="alliance-member-card">
            <Image src={ruler.avatar_url} alt={ruler.login + " GitHub avatar"} width={58} height={58} unoptimized/>
            <div><strong>{ruler.name || ruler.login}</strong><small>@{ruler.login}</small><span>ALLIANCE FOUNDER · AUTHENTICATED</span></div>
            <Crown size={19}/>
          </article>
          <p className="alliance-data-note">Only the authenticated GitHub account is listed here. Repository collaborator rosters are not included unless GitHub exposes them to this application; no sample members are shown as real people.</p>

          <div className="alliance-section-head alliance-kingdom-head"><span><Castle size={17}/> ALLIED KINGDOMS</span><Link href="/world-map">View World Map <ArrowRight size={13}/></Link></div>
          <div className="alliance-kingdom-list">
            {repositories.slice(0, 8).map((repo) => (
              <article key={repo.id}>
                <span className="alliance-kingdom-crest"><Castle size={17}/></span>
                <div><strong>{repo.name}</strong><small>@{repo.owner} · {repo.language || "Language unavailable"}</small></div>
                <span className={repo.private ? "alliance-private" : "alliance-public"}>{repo.private ? <LockKeyhole size={11}/> : <ShieldCheck size={11}/>} {repo.private ? "PRIVATE" : "PUBLIC"}</span>
              </article>
            ))}
            {!repositories.length && !initialError && <div className="alliance-empty">No accessible repositories were returned by GitHub. <Link href="/repos">Choose a repository</Link></div>}
          </div>
          {repositories.length > 8 && <Link href="/world-map" className="alliance-more">Explore all {repositories.length} kingdoms <ArrowRight size={14}/></Link>}
        </div>

        <aside className="alliance-forge">
          <div className="alliance-section-head"><span><Sparkles size={17}/> ALLIANCE EMBLEM FORGE</span><small>Personalise your crest</small></div>
          <div className="alliance-emblem-stage" style={emblemStyle}>
            <div className={"alliance-emblem-shield shape-" + emblem.shield}>
              {emblem.crown && <span className="alliance-emblem-crown"><Crown size={20}/></span>}
              <span className="alliance-emblem-crest">{emblem.crest === "book" ? "▤" : emblem.crest === "tools" ? "⚒" : "♜"}</span>
              <span className="alliance-emblem-sigil">{emblem.sigil === "magic" ? "✦" : emblem.sigil === "forest" ? "❧" : "✧"}</span>
            </div>
            <strong>{ruler.login.toUpperCase()}</strong>
            <small>ROYAL ALLIANCE · GITHUB VERIFIED</small>
          </div>
          <div className="alliance-emblem-options">
            {choices.map((choice) => (
              <fieldset key={choice.key}>
                <legend>{choice.title}</legend>
                <div>{choice.values.map((value) => (
                  <button key={value} type="button" className={emblem[choice.key] === value ? "active" : ""} onClick={() => update(choice.key, value as never)}>{value}</button>
                ))}</div>
              </fieldset>
            ))}
          </div>
          <button className="alliance-crown-toggle" type="button" aria-pressed={emblem.crown} onClick={() => update("crown", !emblem.crown)}><Crown size={15}/>{emblem.crown ? "Remove Royal Crown Crest" : "Add Royal Crown Crest"}</button>
          <button className="alliance-save-emblem" type="button" onClick={save}><Plus size={15}/> Save Emblem in This Browser</button>
          <p className="alliance-save-note">{saved ? "Your emblem is saved locally for this GitHub profile in this browser." : "Emblem customisation is stored locally in this browser; it does not change your GitHub profile or repository data."}</p>
        </aside>
      </section>
      <footer className="alliance-foot"><Link href="/world-map"><ArrowLeft size={13}/> BACK TO WORLD MAP</Link><span>REAL GITHUB IDENTITY · REAL REPOSITORY ACCESS</span><Link href="/privacy">PRIVACY &amp; SECURITY</Link></footer>
    </main>
  );
}
