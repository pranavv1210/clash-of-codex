import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { ArrowLeft, ArrowRight, CheckCircle2, Github, LockKeyhole, ShieldCheck } from "lucide-react";
import { currentUser } from "@/lib/session";
import ProfileMenu from "@/features/account/profile-menu";

export default async function ConnectGithubPage() {
  const user = await currentUser();
  if (!user) redirect("/auth/github");
  const csrfToken = (await cookies()).get("coc_csrf")?.value || "";
  return (
    <main className="coc-connect">
      <header className="coc-connect-top">
        <Link className="coc-auth-brand" href="/"><span className="coc-auth-mark"><ShieldCheck size={18}/></span> CLASH <b>OF CODEX</b></Link>
        <div className="coc-connect-top-actions">
          <span className="coc-connect-step">STEP 1 OF 3 · ROYAL ALLIANCE</span>
          <ProfileMenu user={{ login: user.login, name: user.name, avatar_url: user.avatar_url }} csrfToken={csrfToken}/>
        </div>
      </header>
      <section className="coc-connect-card">
        <div className="coc-connect-art">
          <Image src="/stitch/kingdom-alliance.webp" alt="The Royal Alliance banner overlooking a fantasy kingdom" fill priority sizes="(max-width: 760px) 100vw, 50vw"/>
          <span className="coc-connect-art-caption"><span/> YOUR GITHUB ALLIANCE</span>
        </div>
        <div className="coc-connect-copy">
          <span className="coc-connect-eyebrow"><Github size={14}/> GITHUB CONNECTION VERIFIED</span>
          <h1>Connect Your Kingdom</h1>
          <p>Your GitHub identity is now linked. Choose which repository becomes your technology kingdom in the next step.</p>
          <div className="coc-connect-profile">
            <Image src={user.avatar_url} alt={user.login + " GitHub avatar"} width={46} height={46} unoptimized/>
            <span><strong>@{user.login}</strong><small>Authenticated GitHub account</small></span>
            <CheckCircle2 size={18}/>
          </div>
          <div className="coc-connect-permissions">
            <h2>Alliance Permissions</h2>
            <div><CheckCircle2 size={15}/><span><strong>Read repository structure &amp; branches</strong><small>Used to build districts from your real repository tree.</small></span></div>
            <div><CheckCircle2 size={15}/><span><strong>Create mission branches &amp; pull requests</strong><small>Builder work is isolated from your default branch.</small></span></div>
            <div><LockKeyhole size={15}/><span><strong>Protected default branch</strong><small>Mission execution uses reviewable branches and pull requests.</small></span></div>
          </div>
          <div className="coc-connect-actions">
            <Link className="coc-connect-primary" href="/repos">Choose Repository <ArrowRight size={17}/></Link>
            <Link className="coc-connect-back" href="/intro"><ArrowLeft size={14}/> Back</Link>
          </div>
          <small className="coc-connect-security"><LockKeyhole size={12}/> OAuth credential encrypted at rest · Repository access remains under your GitHub account.</small>
        </div>
      </section>
      <footer className="coc-connect-foot"><span>CLASH OF CODEX</span><span>REAL REPOSITORIES · REAL ENGINEERING DATA</span><Link href="/privacy">Privacy &amp; Security</Link></footer>
    </main>
  );
}
