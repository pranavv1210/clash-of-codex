"use client";

import { useMemo, useState } from "react";
import { BookOpen, ExternalLink, FileText, Search, X } from "lucide-react";
import type { RepositoryCity } from "@/lib/github";

export default function KnowledgeAcademyDrawer({ open, city, onClose }: {
  open: boolean;
  city: RepositoryCity;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const documents = useMemo(() => city.files
    .filter((file) => /(^|\/)(readme|contributing|changelog|architecture|adr|security|license)(\.|$)/i.test(file.path)
      || /\.(md|mdx|rst|txt)$/i.test(file.extension || file.path))
    .filter((file) => file.path.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => {
      const score = (path: string) => /readme/i.test(path) ? 0 : /architecture|adr/i.test(path) ? 1 : 2;
      return score(a.path) - score(b.path) || a.path.localeCompare(b.path);
    }), [city.files, query]);
  const languages = [...city.languages].sort((a,b) => b.bytes-a.bytes).slice(0,6);

  return (
    <aside className={"city-drawer city-drawer-knowledge " + (open ? "is-open" : "")} aria-hidden={!open}>
      <div className="city-drawer-head">
        <div><span className="label">REPOSITORY KNOWLEDGE INDEX</span><h2>Knowledge Academy</h2></div>
        <button className="city-drawer-close" type="button" onClick={onClose} aria-label="Close Knowledge Academy"><X size={16}/></button>
      </div>
      <p className="city-building-intro">Explore documentation discovered in the latest repository scan. Every entry links to its real file on the selected GitHub branch.</p>
      <div className="city-knowledge-overview">
        <article><BookOpen size={17}/><strong>{documents.length}</strong><span>Documents indexed</span></article>
        <article><FileText size={17}/><strong>{city.fileCount.toLocaleString()}</strong><span>Files scanned</span></article>
        <article><BookOpen size={17}/><strong>{city.directoryCount}</strong><span>Directories</span></article>
      </div>
      <div className="city-knowledge-languages">
        <strong>LANGUAGE FOOTPRINT</strong>
        {languages.map((language) => <div key={language.name}><span>{language.name}</span><i><b style={{width: language.percent + "%"}}/></i><small>{language.percent.toFixed(1)}%</small></div>)}
      </div>
      <label className="city-knowledge-search"><Search size={16}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search repository documents…"/></label>
      <div className="city-mission-list-head"><span>DISCOVERED DOCUMENTATION</span><span>{documents.length} MATCHES</span></div>
      <div className="city-knowledge-documents">
        {documents.map((file) => {
          const url = "https://github.com/" + city.fullName + "/blob/" + encodeURIComponent(city.defaultBranch) + "/" + file.path.split("/").map(encodeURIComponent).join("/");
          return <a key={file.path} className="city-knowledge-document" href={url} target="_blank" rel="noreferrer">
            <span><FileText size={17}/></span><div><strong>{file.path.split("/").pop()}</strong><small>{file.path}</small><em>{(file.size/1024).toFixed(1)} KB · {file.extension || "file"}</em></div><ExternalLink size={14}/>
          </a>;
        })}
        {documents.length === 0 && <p className="city-mission-empty">{query ? "No indexed documents match this search." : "No Markdown or text documentation was found in the current repository scan."}</p>}
      </div>
      <p className="city-knowledge-footnote">This academy indexes paths and metadata from the repository snapshot. File contents are opened directly from GitHub; no generated documentation is presented as repository truth.</p>
    </aside>
  );
}
