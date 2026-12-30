import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { ArrowLeft, ArrowRight, Castle, CheckCircle2, Github, LockKeyhole, ShieldCheck } from "lucide-react";

export default async function GitHubConnect() {
  if (await currentUser()) redirect("/repos");
  return (
    <main className="coc-auth">
      <div className="coc-auth-backdrop"/>
      <header className="coc-auth-top">
        <Link href="/" className="coc-auth-back"><ArrowLeft size={15}/> BACK TO KINGDOM GATE</Link>
        <Link href="/" className="coc-auth-brand"><Castle size={18}/> CLASH <b>OF CODEX</b></Link>
      </header>
      <section className="coc-auth-card" aria-labelledby="coc-auth-title">
        <div className="coc-auth-card-crest"><Castle size={29}/></div>
        <span className="coc-auth-eyebrow">THE ROYAL ALLIANCE</span>
        <h1 id="coc-auth-title">Enter the Alliance</h1>
        <p className="coc-auth-lead">Link your GitHub account to establish your first technology kingdom.</p>
        <div className="coc-auth-actions" style={{ display: "flex", justifyContent: "center" }}>
          <a className="coc-auth-github" href="/api/auth/github/start" style={{ width: "min(100%, 420px)" }}><Github size={19}/> Sign In with GitHub <ArrowRight size={16}/></a>
        </div>
        <p className="coc-auth-account-note">New to Clash of Codex? Your GitHub authorization creates your kingdom automatically. Returning rulers are signed in and their saved kingdoms are restored.</p>
        <div className="coc-auth-separator"><span/> SECURE CONNECTION <span/></div>
        <div className="coc-auth-permissions">
          <div><CheckCircle2 size={16}/><span><strong>Repository access</strong><small>Choose repositories your GitHub account can access.</small></span></div>
          <div><CheckCircle2 size={16}/><span><strong>Encrypted credentials</strong><small>OAuth tokens are stored securely on the server.</small></span></div>
          <div><CheckCircle2 size={16}/><span><strong>You remain in control</strong><small>Clash of Codex never publishes code from sign-in.</small></span></div>
        </div>
        <p className="coc-auth-note"><LockKeyhole size={13}/> Scoped OAuth · Private repositories stay private</p>
      </section>
      <footer className="coc-auth-foot"><span><ShieldCheck size={13}/> YOUR ACCOUNT, YOUR KINGDOM</span><Link href="/privacy">PRIVACY &amp; SECURITY</Link></footer>
    </main>
  );
}
