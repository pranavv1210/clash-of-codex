"use client";

import Link from "next/link";
import { ArrowRight, Castle, Github, ShieldCheck, Sparkles, Swords } from "lucide-react";
import "./splash-screen.css";

export default function LandingExperience() {
  return (
    <main className="coc-splash">
      <div className="coc-splash-art" aria-hidden="true">
        <div className="coc-splash-stars"/>
        <div className="coc-splash-castle"/>
        <div className="coc-splash-vignette"/>
      </div>
      <header className="coc-splash-top">
        <Link href="/" className="coc-splash-brand" aria-label="Clash of Codex home">
          <span className="coc-splash-brand-mark"><Castle size={20}/></span>
          <span>CLASH <b>OF CODEX</b></span>
        </Link>
        <span className="coc-splash-edition">A KINGDOM FOR BUILDERS</span>
      </header>

      <section className="coc-splash-center">
        <div className="coc-splash-crest" aria-hidden="true">
          <span className="coc-crest-ring"/>
          <span className="coc-crest-shield"><Castle size={45}/><i/><b/></span>
          <span className="coc-crest-star">✦</span>
        </div>
        <p className="coc-splash-kicker"><span/> YOUR REPOSITORY. YOUR REALM. <span/></p>
        <h1>CLASH <em>OF CODEX</em></h1>
        <p className="coc-splash-tagline">BUILD YOUR KINGDOM. COMMAND YOUR AI ARMY.<br/><strong>CREATE SOFTWARE.</strong></p>
        <div className="coc-splash-actions">
          <Link href="/auth/github" className="coc-splash-enter"><Swords size={18}/> ENTER KINGDOM <ArrowRight size={17}/></Link>
          <Link href="/intro" className="coc-splash-continue">CONTINUE <ArrowRight size={15}/></Link>
        </div>
        <div className="coc-splash-trust"><ShieldCheck size={14}/> CONNECT GITHUB TO ESTABLISH YOUR KINGDOM <span/> <Github size={13}/> SECURE OAUTH</div>
      </section>

      <footer className="coc-splash-footer">
        <span><i/> YOUR KINGDOM AWAITS</span>
        <span>v1.0 · THE STARTUP CITY</span>
        <Link href="/privacy">PRIVACY &amp; SECURITY</Link>
      </footer>
    </main>
  );
}
