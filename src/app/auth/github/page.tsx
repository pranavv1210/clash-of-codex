import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { ArrowLeft, CheckCircle2, Code2, Github, LockKeyhole, ShieldCheck, FolderGit2, GitBranch, ArrowRight } from "lucide-react";
export default async function GitHubConnect() {
 if (await currentUser()) redirect("/repos");
 return <main className="cc-auth-page">
  <header className="cc-auth-header"><Link href="/" className="cc-auth-back"><ArrowLeft size={16}/> Back to Landing</Link><Link href="/" className="cc-brand"><span className="cc-brand-mark"><Code2 size={17}/></span><span>Clash of Codex</span></Link></header>
  <section className="cc-auth-shell">
   <div className="cc-auth-art cc-auth-art-kingdom" aria-label="Illustrated fantasy engineering kingdom">
    <div className="cc-auth-glow" aria-hidden="true"/>
    <div className="cc-auth-cloud cc-auth-cloud-one" aria-hidden="true"/>
    <div className="cc-auth-cloud cc-auth-cloud-two" aria-hidden="true"/>
    <div className="cc-auth-hill cc-auth-hill-back" aria-hidden="true"/>
    <div className="cc-auth-hill cc-auth-hill-front" aria-hidden="true"/>
    <div className="cc-auth-island" aria-hidden="true">
      <div className="cc-auth-road"/>
      <div className="cc-auth-tower"/>
      <div className="cc-auth-tower b"/>
      <div className="cc-auth-tower c"/>
      <div className="cc-auth-block"/>
      <div className="cc-auth-block e"/>
      <div className="cc-auth-core"/>
      <div className="cc-auth-bridge"/>
      <div className="cc-auth-tree tree-one"/>
      <div className="cc-auth-tree tree-two"/>
      <div className="cc-auth-tree tree-three"/>
    </div>
    <div className="cc-auth-art-copy"><span className="cc-auth-pill"><span className="cc-live-dot"/> CLASH OF CODEX · KINGDOM GATE</span><h2>Every repository becomes a living kingdom</h2><p>Connect GitHub to discover your codebase, raise its engineering buildings and command your AI workforce.</p></div>
  </div><div className="cc-auth-content"><div className="cc-auth-heading"><span className="cc-section-kicker">SECURE ACCOUNT CONNECTION</span><h1>Connect your GitHub</h1><p>Authorize Clash of Codex once. After that, your saved session signs you in automatically on future visits.</p></div>
    <a className="cc-button cc-button-primary cc-auth-connect" href="/api/auth/github/start"><Github size={21}/> Continue with GitHub <ArrowRight size={17}/></a>
    <div className="cc-permissions"><div className="cc-permissions-heading"><ShieldCheck size={18}/><strong>Scoped, secure permissions</strong></div><ul><li><CheckCircle2/> Reads repository metadata, directory trees, and file sizes.</li><li><CheckCircle2/> Lists repositories you authorize, including private ones when granted.</li><li><CheckCircle2/> OAuth token is encrypted and stored server-side.</li><li><CheckCircle2/> No repository code is published or changed by this connection.</li></ul></div>
    <div className="cc-auth-flow"><span>WHAT HAPPENS NEXT</span><div><Github/><p><strong>Authorize on GitHub</strong><small>Review the requested access and approve.</small></p></div><div><FolderGit2/><p><strong>Your repositories load</strong><small>Choose the repo you want to turn into a city.</small></p></div><div><GitBranch/><p><strong>Generate your world</strong><small>Explore its architecture and files.</small></p></div></div>
    <p className="cc-auth-privacy"><LockKeyhole size={13}/> Secure OAuth · Your account remains under your control</p>
   </div>
  </section><footer className="cc-auth-footer"><span>CLASH OF CODEX <b>/</b> STARTUP CITY</span><Link href="/privacy">Privacy &amp; Security</Link></footer>
 </main>;
}
