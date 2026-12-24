import Link from "next/link";
import { ArrowLeft, ArrowRight, Bot, Castle, Code2, Hammer, ShieldCheck, Sparkles } from "lucide-react";

export default function KingdomIntroduction() {
  return (
    <main className="coc-intro">
      <header className="coc-intro-top">
        <Link className="coc-intro-brand" href="/"><Castle size={19}/> CLASH OF CODEX</Link>
        <Link href="/auth/github">SKIP INTRO <ArrowRight size={13}/></Link>
      </header>
      <section className="coc-intro-content">
        <span className="coc-intro-kicker">WELCOME, FUTURE MAYOR</span>
        <h1>A new kingdom is<br/><em>waiting to be built.</em></h1>
        <p>Connect your repository, bring your AI workers together, and turn engineering missions into real changes to your codebase.</p>
        <div className="coc-intro-pillars">
          <article className="coc-intro-pillar">
            <span><Castle size={22}/></span>
            <h2>Your Kingdom</h2>
            <p>Your GitHub repository becomes a living world. Directories form districts and your actual source tree shapes its architecture.</p>
          </article>
          <article className="coc-intro-pillar">
            <span><Bot size={22}/></span>
            <h2>Your AI Army</h2>
            <p>Configure specialist agents with your own AI provider connections. Their readiness is reported from real configuration and execution records.</p>
          </article>
          <article className="coc-intro-pillar">
            <span><Hammer size={22}/></span>
            <h2>Your Code Forge</h2>
            <p>Turn a mission into an Architect plan, review the risks, and dispatch the Builder to create a separate branch and pull request.</p>
          </article>
        </div>
        <Link className="coc-intro-cta" href="/auth/github"><Sparkles size={16}/> JOIN THE ROYAL ALLIANCE <ArrowRight size={16}/></Link>
      </section>
      <footer className="coc-intro-foot"><span><ShieldCheck size={12}/> AUTHENTICATED GITHUB ACCESS</span><span><Code2 size={12}/> REAL REPOSITORY DATA · REAL ENGINEERING WORK</span><Link href="/"><ArrowLeft size={12}/> BACK TO KINGDOM GATE</Link></footer>
    </main>
  );
}
