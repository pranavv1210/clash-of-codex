"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, FileCode2, RefreshCw, X } from "lucide-react";

type ChangedFile = {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
  patch: string | null;
  html_url: string;
  missionTitle: string;
  pullRequestNumber: number;
  pullRequestUrl: string;
};

export default function CodeForgeDrawer({ open, repositoryId, onClose }: { open: boolean; repositoryId: string; onClose: () => void }) {
  const [files, setFiles] = useState<ChangedFile[]>([]);
  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!repositoryId) return;
    setLoading(true);
    try {
      const response = await fetch("/api/city/" + repositoryId + "/changes", { cache: "no-store" });
      const data = await response.json() as { changedFiles?: ChangedFile[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Code Forge is unavailable.");
      const next = data.changedFiles || [];
      setFiles(next);
      setSelected((current) => next.some((file) => file.filename === current) ? current : next[0]?.filename || "");
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load repository changes.");
    } finally {
      setLoading(false);
    }
  }, [repositoryId]);

  useEffect(() => {
    if (!open) return;
    void load();
    const interval = window.setInterval(() => void load(), 30000);
    return () => window.clearInterval(interval);
  }, [open, load]);

  const file = files.find((item) => item.filename === selected);
  return (
    <aside className={`city-drawer city-drawer-codeforge ${open ? "is-open" : ""}`} aria-hidden={!open}>
      <div className="city-drawer-head">
        <div><span className="label">REAL PULL REQUEST FILES</span><h2>Code Forge</h2></div>
        <button className="city-drawer-close" type="button" onClick={onClose} aria-label="Close Code Forge"><X size={16}/></button>
      </div>
      <p className="city-building-intro">Files below come from pull requests created by your kingdom missions. No sample diffs are shown.</p>
      <div className="city-mission-list-head"><span>CHANGED FILES · {files.length}</span><button type="button" onClick={() => void load()} disabled={loading}><RefreshCw size={12}/>{loading ? "Refreshing…" : "Refresh"}</button></div>
      {error && <p className="city-mission-error" role="alert">{error}</p>}
      <div className="city-codeforge-layout">
        <div className="city-codeforge-files">
          {files.map((item) => (
            <button key={item.pullRequestNumber + ":" + item.filename} type="button" className={selected === item.filename ? "active" : ""} onClick={() => setSelected(item.filename)}>
              <FileCode2 size={13}/>
              <span><strong>{item.filename}</strong><small>PR #{item.pullRequestNumber} · {item.status}</small></span>
              <i><b>+{item.additions}</b><em>-{item.deletions}</em></i>
            </button>
          ))}
          {!loading && files.length === 0 && !error && <p className="city-mission-empty">No kingdom-generated pull request changes have been recorded for this repository yet.</p>}
          {loading && files.length === 0 && <p className="city-mission-empty">Loading actual pull request file changes from GitHub…</p>}
        </div>
        {file ? (
          <section className="city-codeforge-detail">
            <header><div><strong>{file.filename}</strong><small>{file.missionTitle} · PR #{file.pullRequestNumber} · {file.changes} changed lines</small></div><a href={file.pullRequestUrl} target="_blank" rel="noreferrer">Open PR <ArrowUpRight size={12}/></a></header>
            <div className="city-codeforge-diff">
              {file.patch ? file.patch.split("\n").map((line,index) => <div className={line.startsWith("+") && !line.startsWith("+++") ? "added" : line.startsWith("-") && !line.startsWith("---") ? "removed" : line.startsWith("@@") ? "hunk" : ""} key={index}><code>{line || " "}</code></div>) : <p className="city-mission-empty">GitHub did not provide a text patch for this file (binary or oversized diff).</p>}
            </div>
            <footer><span>+{file.additions} additions</span><span>-{file.deletions} deletions</span><a href={file.html_url} target="_blank" rel="noreferrer">View file on GitHub <ArrowUpRight size={12}/></a></footer>
          </section>
        ) : <section className="city-codeforge-detail city-codeforge-empty"><FileCode2 size={22}/><p>Select a changed file to inspect its GitHub diff.</p></section>}
      </div>
      <p className="city-mission-disclaimer">Code Forge displays GitHub pull request patches. It does not claim a local editor buffer or unsaved workspace content.</p>
    </aside>
  );
}
