import Link from "next/link";
import { redirect } from "next/navigation";
import { Code2, ArrowUpRight, Github, Sparkles } from "lucide-react";
import { currentUser } from "@/lib/session";

export default async function Welcome() {
  if (await currentUser()) redirect("/repos");
  return (
    <main className="shell">
      <header className="topbar">
        <Link className="wordmark" href="/" aria-label="Clash of Codex home"><span className="mark"><Code2 size={19}/></span>Clash of Codex</Link>
        <span className="topbar-spacer"/>
        <Link className="top-link" href="/privacy">Privacy &amp; security</Link>
        <a className="ui-button ui-secondary" href="/api/auth/github/start"><Github size={17}/> Sign in</a>
      </header>
      <section className="welcome">
        <div className="hero">
          <span className="eyebrow"><span className="eyebrow-dot"/> YOUR REPOSITORY, REIMAGINED <Sparkles size={13}/></span>
          <h1>Your code has a city. <em>Give it a crew.</em></h1>
          <p>Explore your software as a living world. Connect GitHub, discover every district in your codebase, and watch your engineering story take shape in a beautiful 3D city.</p>
          <div className="hero-actions">
            <a className="ui-button ui-primary" href="/api/auth/github/start"><Github size={18}/> Connect GitHub <ArrowUpRight size={16}/></a>
            <Link className="ui-button ui-secondary" href="/privacy">Explore how it works</Link>
          </div>
          <div className="hero-note">PRIVATE REPOS · YOUR DATA · YOUR WORLD</div>
        </div>
        <div className="hero-visual" aria-hidden="true"><div className="city-glow"/><div className="city-grid"/><div className="city-block"/><div className="city-block b"/><div className="city-block c"/></div>
        <footer className="footer"><span>CLASH OF CODEX <span style={{color:"var(--gold)"}}> / </span> STARTUP CITY</span><span>Built from your GitHub reality</span></footer>
      </section>
    </main>
  );
}
