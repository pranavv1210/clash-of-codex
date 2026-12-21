"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Lock, GitBranch, RotateCcw } from "lucide-react";
import {
  Badge,
  EmptyState,
  ErrorState,
  SearchInput,
  Skeleton,
} from "@/components/ui";
import type { Repo } from "@/lib/github";
import "./repo-picker.css";

export default function RepoPicker({ initial }: { initial: Repo[] }) {
  const [query, setQuery] = useState(""),
    [visibility, setVisibility] = useState("all"),
    [language, setLanguage] = useState("all"),
    [active, setActive] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const languages = [
    ...new Set(initial.map((r) => r.language).filter(Boolean)),
  ] as string[];
  const rows = useMemo(
    () =>
      initial.filter(
        (r) =>
          (visibility === "all" || (visibility === "private") === r.private) &&
          (language === "all" || r.language === language) &&
          `${r.fullName} ${r.description || ""}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [initial, query, visibility, language],
  );

  const choose = useCallback(async (repo: Repo) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/repos/select", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token":
            document.cookie.match(/(?:^|; )coc_csrf=([^;]+)/)?.[1] || "",
        },
        body: JSON.stringify(repo),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !data.id) {
        setError(data.error || "Repository could not be selected.");
        setBusy(false);
        return;
      }
      location.href = `/city/${data.id}`;
    } catch {
      setError("Could not reach Clash of Codex. Check your connection and try again.");
      setBusy(false);
    }
  }, [busy]);

  useEffect(() => {
    setActive((current) => Math.min(current, Math.max(0, rows.length - 1)));
  }, [rows.length]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const editing =
        target?.tagName === "INPUT" ||
        target?.tagName === "SELECT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !editing) {
        e.preventDefault();
        search.current?.focus();
        return;
      }
      if (editing || !rows.length || busy) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((v) => Math.min(rows.length - 1, v + 1));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((v) => Math.max(0, v - 1));
      }
      if (e.key === "Enter" && rows[active]) {
        e.preventDefault();
        void choose(rows[active]);
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [rows, active, busy, choose]);



  return (
    <section className="repo-picker-shell" aria-label="Choose a GitHub repository">
      <div className="repo-picker-summary">
        <div><span className="repo-picker-eyebrow">GITHUB WORKSPACE / REPOSITORY INDEX</span><h2>Your repositories</h2><p>Select a codebase to generate its city. Your private repositories remain scoped to your connected account.</p></div>
        <div className="repo-picker-count"><strong>{initial.length.toLocaleString()}</strong><span>repositories available</span><i><b /></i></div>
      </div>
      <div className="repo-filter-panel" aria-label="Repository search and filters">
        <div className="repo-search-field">
          <span className="repo-filter-label">SEARCH YOUR CODEBASE</span>
          <SearchInput ref={search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by repository name or description" aria-label="Search repositories" />
        </div>
        <div className="repo-filter-field">
          <label className="repo-filter-label" htmlFor="repo-visibility">VISIBILITY</label>
          <select id="repo-visibility" className="ui-input" value={visibility} onChange={(e) => setVisibility(e.target.value)} aria-label="Repository visibility">
            <option value="all">All repositories</option><option value="public">Public only</option><option value="private">Private only</option>
          </select>
        </div>
        <div className="repo-filter-field">
          <label className="repo-filter-label" htmlFor="repo-language">LANGUAGE</label>
          <select id="repo-language" className="ui-input" value={language} onChange={(e) => setLanguage(e.target.value)} aria-label="Filter by programming language">
            <option value="all">All languages</option>
            {languages.map((v) => (<option key={v} value={v}>{v}</option>))}
          </select>
        </div>
        <button className="repo-filter-reset" type="button" onClick={() => { setQuery(""); setVisibility("all"); setLanguage("all"); }} disabled={!query && visibility === "all" && language === "all"} aria-label="Clear repository search and filters" title="Clear search and filters">
          <RotateCcw size={14} /><span>Reset</span>
        </button>
      </div>
      {error && <ErrorState title="Selection failed" body={error} />}
      <div className="repo-picker-list-head"><span>Repository</span><span>{rows.length} shown <kbd>↑ ↓</kbd> navigate · <kbd>↵</kbd> select</span></div>
      <div className="repo-list" role="listbox" aria-label="Repositories">
        {busy && <Skeleton />}
        {!busy &&
          rows.map((repo, i) => (
            <button
              className="repo-row"
              role="option"
              aria-selected={i === active}
              data-active={i === active}
              key={repo.id}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(repo)}
            >
              <div>
                <div className="repo-name">
                  {repo.private && <Lock size={13} />} {repo.fullName}{" "}
                  <Badge>{repo.private ? "Private" : "Public"}</Badge>
                </div>
                <p className="repo-desc">
                  {repo.description || "No description provided."}
                </p>
                <div className="repo-meta">
                  <span>
                    <span className="lang-dot" />
                    {repo.language || "Unknown"}
                  </span>
                  <span>
                    <GitBranch size={11} /> {repo.defaultBranch}
                  </span>
                  <span>
                    {repo.pushedAt
                      ? new Date(repo.pushedAt).toLocaleDateString()
                      : "No pushes"}
                  </span>
                </div>
              </div>
            </button>
          ))}
        {!busy && !rows.length && (
          <EmptyState
            title="No repositories found"
            body="Change your search or filters."
          />
        )}
      </div>
      <div className="repo-picker-foot"><span><i /> Live from GitHub API</span><span>Repository selection is saved to your account</span></div>
    </section>
  );
}
