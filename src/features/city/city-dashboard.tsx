"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowLeft, ArrowUpRight, Code2, FileCode2, Folder, GitBranch, GitFork,
  LockKeyhole, RefreshCw, Search, ShieldCheck, Sparkles, Star,
} from "lucide-react";
import type { RepositoryCity } from "@/lib/github";
import { districtForPath } from "@/world/repository-city-model";
import "./city.css";
const RepositoryCityScene = dynamic(() => import("@/world/RepositoryCityScene"), { ssr: false, loading: () => <div className="repo-city-loading">Building your repository world…</div> });

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
export default function CityDashboard({
  city,
  error,
}: {
  city: RepositoryCity | null;
  error: string;
}) {
  const [query, setQuery] = useState("");
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const [activeDistrict, setActiveDistrict] = useState("All files");
  const [tab, setTab] = useState<"overview" | "files">("overview");
  const [hudVisible, setHudVisible] = useState(true);
  const fileSearchRef = useRef<HTMLInputElement>(null);
  const files = useMemo(() => {
    if (!city) return [];
    return city.files.filter((file) => {
      const matchesQuery = file.path.toLowerCase().includes(query.toLowerCase());
      const district = districtForPath(file.path);
      return matchesQuery && (activeDistrict === "All files" || district === activeDistrict);
    });
  }, [city, query, activeDistrict]);

  useEffect(() => {
    if (tab === "files") fileSearchRef.current?.focus();
  }, [tab]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setTab("files");
        return;
      }
      if (event.key === "Escape" && tab === "files") {
        setTab("overview");
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [tab]);

  if (!city) {
    return (
      <main className="shell city-shell">
        <header className="topbar"><a className="wordmark" href="/repos"><span className="mark"><Code2 size={15} /></span>Clash of Codex</a></header>
        <div className="city-error"><span className="label">Repository scan</span><h1>We couldn’t build this city yet.</h1><p>{error || "The selected repository could not be found."}</p><a className="ui-button ui-secondary" href="/repos">Back to repositories</a></div>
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
          "x-csrf-token": document.cookie.match(/(?:^|; )coc_csrf=([^;]+)/)?.[1] || "",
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

  const maxFiles = Math.max(1, ...city.districts.map((district) => district.files));
  return (
    <main className="shell city-shell">
      <header className="topbar city-topbar">
        <a className="wordmark" href="/repos"><span className="mark"><Code2 size={15} /></span>Clash of Codex</a>
        <span className="topbar-spacer" />
        <span className="city-branch"><GitBranch size={13} /> {city.defaultBranch}</span>
        <span className="city-visibility">{city.visibility === "Private" ? <LockKeyhole size={12} /> : <ShieldCheck size={12} />}{city.visibility}</span>
      </header>

      <div className={`city-page city-immersive ${hudVisible ? "" : "city-hud-minimized"}`}>
        <div className="city-heading">
          <div>
            <a href="/repos" className="city-back"><ArrowLeft size={14} /> All repositories</a>
            <span className="label">Your repository, reimagined</span>
            <h1>{city.fullName}</h1>
            <p>{city.description || "A new world built from the structure of your codebase."}</p>
          </div>
          <div className="city-heading-actions"><button className="ui-button ui-secondary city-hud-toggle" type="button" aria-expanded={hudVisible} onClick={() => setHudVisible((visible) => !visible)}>{hudVisible ? "Minimize HUD" : "Show controls"}</button><span className="city-live"><i /> Scan complete</span><button className="ui-button ui-secondary" type="button" onClick={rescan} disabled={scanning}><RefreshCw size={14} className={scanning ? "city-spin" : ""} /> {scanning ? "Scanning…" : "Rescan repository"}</button><a className="ui-button ui-secondary" href={`https://github.com/${city.fullName}`} target="_blank" rel="noreferrer">Open on GitHub <ArrowUpRight size={14} /></a></div>
        </div>

        {scanError && <div className="city-notice city-scan-error" role="alert">{scanError}</div>}
        {city.truncated && <div className="city-notice">GitHub returned a truncated file tree. Counts represent the files included in the available scan.</div>}

        <section className="city-metrics" aria-label="Repository metrics">
          <article><span><FileCode2 size={15} /> Files indexed</span><strong>{city.fileCount.toLocaleString()}</strong><small>Up to 300 paths shown below</small></article>
          <article><span><Folder size={15} /> Districts</span><strong>{city.directoryCount.toLocaleString()}</strong><small>Top-level code areas</small></article>
          <article><span><Star size={15} /> Stars</span><strong>{city.stars.toLocaleString()}</strong><small>GitHub repository stars</small></article>
          <article><span><GitFork size={15} /> Forks</span><strong>{city.forks.toLocaleString()}</strong><small>{city.openIssues.toLocaleString()} open issues</small></article>
        </section>

        <div className="city-tabs" role="tablist" aria-label="City views">
          <button role="tab" aria-selected={tab === "overview"} onClick={() => setTab("overview")}>City overview</button>
          <button role="tab" aria-selected={tab === "files"} onClick={() => setTab("files")}>File explorer <span>{city.fileCount}</span></button>
        </div>

        {tab === "overview" ? (
          <div className="city-layout">
            <section className="city-world-panel city-world-fullscreen">
              <div className="city-panel-heading"><div><span className="label">Live codebase map</span><h2>Startup City</h2></div><span className="city-map-key"><i /> Active district</span></div>
              <div className="city-world">
                <div className="city-three-world">
                  <RepositoryCityScene city={city} onDistrict={(name) => { setActiveDistrict(name); setQuery(""); setTab("files"); }} onFile={(path, district) => { setActiveDistrict(district); setQuery(path); setTab("files"); }} />
                </div>
                <div className="city-world-caption"><span><Sparkles size={13} /> Districts are generated from repository folders</span><span>{city.directoryCount} areas detected</span></div>
              </div>
              <div className="city-district-list">
                {city.districts.map((district) => <button key={district.name} onClick={() => { setActiveDistrict(district.name); setTab("files"); }}><span>{district.name}</span><strong>{district.files} files</strong><i><b style={{ width: `${Math.max(5, (district.files / maxFiles) * 100)}%` }} /></i></button>)}
              </div>
            </section>

            <aside className="city-side">
              <section className="city-side-panel"><span className="label">Language ecosystem</span><h2>What this city runs on</h2>
                {city.languages.length ? city.languages.slice(0, 6).map((language) => <div className="city-language" key={language.name}><div><span>{language.name}</span><strong>{language.percent}%</strong></div><i><b style={{ width: `${language.percent}%` }} /></i></div>) : <p className="city-muted">GitHub has no language breakdown for this repository.</p>}
              </section>
              <section className="city-side-panel city-footprint"><span className="label">Repository footprint</span><strong>{formatBytes(city.totalBytes)}</strong><p>Tracked file content size in the scanned tree</p><div><span>Default branch</span><b>{city.defaultBranch}</b></div><div><span>Primary language</span><b>{city.language || "Not detected"}</b></div><div><span>Visibility</span><b>{city.visibility}</b></div></section>
              <section className="city-side-panel city-next"><span className="label">City systems</span><h2>Foundation established</h2><p>Your repository structure now defines the first districts. The next layer can turn commits, issues, and workflows into live city activity.</p><span className="city-scan-time"><RefreshCw size={12} /> Scanned {new Date(city.scannedAt).toLocaleString()} · {city.scannedCommit.slice(0, 7)}</span></section>
            </aside>
          </div>
        ) : (
          <section className="city-files-panel">
            <div className="city-files-toolbar"><div><span className="label">Repository tree</span><h2>Explore the districts</h2></div><label className="city-search"><Search size={15} /><input ref={fileSearchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search file paths" /></label></div>
            <div className="city-filter-row"><button className={activeDistrict === "All files" ? "active" : ""} onClick={() => setActiveDistrict("All files")}>All files</button>{city.districts.map((district) => <button key={district.name} className={activeDistrict === district.name ? "active" : ""} onClick={() => setActiveDistrict(district.name)}>{district.name}</button>)}</div>
            <div className="city-file-list">{files.map((file) => <a className="city-file-row" key={file.path} href={`https://github.com/${city.fullName}/blob/${city.scannedCommit}/${file.path.split("/").map(encodeURIComponent).join("/")}`} target="_blank" rel="noreferrer"><FileCode2 size={15} /><span>{file.path}<small>Open source file on GitHub</small></span><small>{file.extension}</small><b>{formatBytes(file.size)}</b><ArrowUpRight size={14} /></a>)}{!files.length && <p className="city-muted">No files match this search.</p>}</div>
            <p className="city-file-footnote">Showing up to 300 paths from the repository tree. File contents are not downloaded or stored.</p>
          </section>
        )}
        <footer className="city-footer"><span>CLASH OF CODEX / STARTUP CITY</span><span>Repository-derived world · {city.fullName}</span></footer>
      </div>
    </main>
  );
}
