"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { GitBranch, RotateCcw, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Castle, ArrowRight } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  SearchInput,
  Skeleton,
} from "@/components/ui";
import type { Repo } from "@/lib/github";
import CityGenerationLoader from "@/features/city/city-generation-loader";
import { REPOSITORIES_PER_PAGE, repositoryPageNumbers, repositoryPageSlice } from "./pagination";
import "./repo-picker.css";

export default function RepoPicker({ initial }: { initial: Repo[] }) {
  const router = useRouter();
  const [busyRepo, setBusyRepo] = useState("");
  const [query, setQuery] = useState(""),
    [visibility, setVisibility] = useState("all"),
    [language, setLanguage] = useState("all"),
    [active, setActive] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [page, setPage] = useState(1);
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
            .includes(query.trim().toLowerCase()),
      ),
    [initial, query, visibility, language],
  );
  const pageCount = Math.max(1, Math.ceil(rows.length / REPOSITORIES_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const startIndex = rows.length ? (currentPage - 1) * REPOSITORIES_PER_PAGE : 0;
  const endIndex = Math.min(startIndex + REPOSITORIES_PER_PAGE, rows.length);
  const pageRows = useMemo(
    () => repositoryPageSlice(rows, currentPage),
    [rows, currentPage],
  );
  const pageNumbers = useMemo(() => repositoryPageNumbers(currentPage, pageCount), [currentPage, pageCount]);

  const choose = useCallback(async (repo: Repo) => {
    if (busy) return;
    setBusy(true);
    setBusyRepo(repo.fullName);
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
        setBusyRepo("");
        return;
      }
      router.push(`/city/${data.id}/setup`);
    } catch {
      setError("Could not reach Clash of Codex. Check your connection and try again.");
      setBusy(false);
      setBusyRepo("");
    }
  }, [busy, router]);

  useEffect(() => {
    if (page !== currentPage) setPage(currentPage);
    setActive((current) => Math.min(current, Math.max(0, pageRows.length - 1)));
  }, [page, currentPage, pageRows.length]);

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
      if (editing || !pageRows.length || busy) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((v) => Math.min(pageRows.length - 1, v + 1));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((v) => Math.max(0, v - 1));
      }
      if (e.key === "Enter" && pageRows[active]) {
        e.preventDefault();
        void choose(pageRows[active]);
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [pageRows, active, busy, choose]);



  return (
    <>
    {busy && <CityGenerationLoader repositoryName={busyRepo} />}
    <section className="repo-picker-shell" aria-label="Choose a GitHub repository">
      <div className="repo-picker-summary">
        <div>
          <span className="repo-picker-eyebrow">STEP 2 OF 3 · CHOOSE YOUR REALM</span>
          <h2>Select a Repository Kingdom</h2>
          <p>Choose the GitHub codebase that will become your living software kingdom.</p>
        </div>
        <div className="repo-picker-count"><strong>{initial.length.toLocaleString()}</strong><span>connected repositories</span></div>
      </div>
      <div className="repo-filter-panel" aria-label="Repository search and filters">
        <div className="repo-search-field">
          <SearchInput ref={search} value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); setActive(0); }} placeholder="Search repositories by name, description, or codebase…" aria-label="Search repositories" />
        </div>
        <div className="repo-filter-field">
          <label className="repo-filter-label" htmlFor="repo-visibility">VISIBILITY</label>
          <select id="repo-visibility" className="ui-input" value={visibility} onChange={(e) => { setVisibility(e.target.value); setPage(1); setActive(0); }} aria-label="Repository visibility">
            <option value="all">All repositories</option><option value="public">Public only</option><option value="private">Private only</option>
          </select>
        </div>
        <div className="repo-filter-field">
          <label className="repo-filter-label" htmlFor="repo-language">LANGUAGE</label>
          <select id="repo-language" className="ui-input" value={language} onChange={(e) => { setLanguage(e.target.value); setPage(1); setActive(0); }} aria-label="Filter by programming language">
            <option value="all">All languages</option>
            {languages.map((v) => (<option key={v} value={v}>{v}</option>))}
          </select>
        </div>
        <button className="repo-filter-reset" type="button" onClick={() => { setQuery(""); setVisibility("all"); setLanguage("all"); setPage(1); setActive(0); }} disabled={!query && visibility === "all" && language === "all"} aria-label="Clear repository search and filters" title="Clear search and filters">
          <RotateCcw size={14} /><span>Reset</span>
        </button>
      </div>
      {error && <ErrorState title="Selection failed" body={error} />}
      <div className="repo-picker-list-head"><span>Repository</span><span>{rows.length ? `Showing ${startIndex + 1}–${endIndex} of ${rows.length}` : "0 repositories"} <kbd>↑ ↓</kbd> navigate · <kbd>↵</kbd> select</span></div>
      <div className="repo-list" role="listbox" aria-label="Repositories">
        {busy && <Skeleton />}
        {!busy &&
          pageRows.map((repo, i) => (
            <button
              className="repo-row"
              role="option"
              aria-selected={i === active}
              data-active={i === active}
              key={repo.id}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(repo)}
            >
              <div
                className="repo-card-art"
                data-private={repo.private}
                data-image="true"
                style={{
                  backgroundImage: `linear-gradient(180deg,rgba(19,37,54,.03),rgba(18,38,48,.32) 44%,rgba(20,43,38,.84)),url("https://opengraph.githubassets.com/${repo.id}/${repo.owner}/${repo.name}"),url("/stitch/kingdom-hero.webp")`,
                  backgroundPosition: "center",
                  backgroundSize: "cover",
                }}
                aria-label={repo.name + " repository cover"}
              >
                <span className="repo-card-visibility">{repo.private ? "PRIVATE REALM" : "PUBLIC REALM"}</span>
                <span className="repo-card-sigil"><Castle size={40}/></span>
                <span className="repo-card-art-label">GITHUB REPOSITORY</span>
              </div>
              <div className="repo-card-body">
                <div className="repo-card-head">
                  <span className="repo-name">{repo.name}</span>
                  <code>{repo.defaultBranch}</code>
                </div>
                <div className="repo-owner">@{repo.owner} · {repo.language || "Language not reported"}</div>
                <p className="repo-desc">{repo.description || "No repository description was provided by GitHub."}</p>
                <div className="repo-meta">
                  <span><span className="lang-dot"/>{repo.language || "Unknown language"}</span>
                  <span><GitBranch size={12}/>{repo.defaultBranch}</span>
                  <span>{repo.pushedAt ? "Updated " + new Date(repo.pushedAt).toLocaleDateString() : "Push date unavailable"}</span>
                </div>
                <span className="repo-select-label">{busyRepo === repo.fullName ? "Opening kingdom…" : "Select Kingdom"} <ArrowRight size={15}/></span>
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
      {pageCount > 1 && (
        <nav className="repo-pagination" aria-label="Repository pages">
          <div className="repo-pagination-caption">
            Page <strong>{currentPage}</strong> of <strong>{pageCount}</strong>
          </div>
          <div className="repo-pagination-controls">
            <button type="button" className="repo-page-button repo-page-edge" onClick={() => { setPage(1); setActive(0); }} disabled={currentPage === 1} aria-label="First page" title="First page"><ChevronsLeft size={15}/></button>
            <button type="button" className="repo-page-button repo-page-edge" onClick={() => { setPage((value) => Math.max(1, value - 1)); setActive(0); }} disabled={currentPage === 1} aria-label="Previous page"><ChevronLeft size={15}/><span>Previous</span></button>
            {pageNumbers.map((number, index) => (
              <span className="repo-page-slot" key={number}>
                {index > 0 && number - pageNumbers[index - 1] > 1 && <span className="repo-page-ellipsis" aria-hidden="true">…</span>}
                <button type="button" className={`repo-page-button repo-page-number ${number === currentPage ? "active" : ""}`} onClick={() => { setPage(number); setActive(0); }} aria-label={`Go to page ${number}`} aria-current={number === currentPage ? "page" : undefined}>{number}</button>
              </span>
            ))}
            <button type="button" className="repo-page-button repo-page-edge" onClick={() => { setPage((value) => Math.min(pageCount, value + 1)); setActive(0); }} disabled={currentPage === pageCount} aria-label="Next page"><span>Next</span><ChevronRight size={15}/></button>
            <button type="button" className="repo-page-button repo-page-edge" onClick={() => { setPage(pageCount); setActive(0); }} disabled={currentPage === pageCount} aria-label="Last page" title="Last page"><ChevronsRight size={15}/></button>
          </div>
        </nav>
      )}
      <div className="repo-picker-foot"><span><i /> Live from GitHub API</span><span>Repository selection is saved to your account</span></div>
    </section>
    </>
  );
}
