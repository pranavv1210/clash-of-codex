import { redirect } from "next/navigation";
import { ArrowRight, Code2, Github, LogOut, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { cookies } from "next/headers";
import { currentUser } from "@/lib/session";
import { GitHubReauthorizationRequired, reposFor, type Repo } from "@/lib/github";
import RepoPicker from "@/features/repos/repo-picker";
export default async function Repos() {
  const user = await currentUser();
  if (!user) redirect("/");
  const csrf = (await cookies()).get("coc_csrf")?.value || "";
  let repos: Repo[] = [];
  let message = "";
  let reconnectRequired = false;
  try {
    repos = await reposFor(user.id);
  } catch (e) {
    reconnectRequired = e instanceof GitHubReauthorizationRequired;
    message = e instanceof Error ? e.message : "GitHub repositories are unavailable.";
  }
  return (
    <main className="shell repo-access-shell">
      <header className="topbar">
        <a className="wordmark" href="/repos">
          <span className="mark">
            <Code2 size={15} />
          </span>
          Clash of Codex
        </a>
        <span className="topbar-spacer" />
        <div className="account-chip">
          <span className="account-login">{user.login}</span>
          <span className="account-avatar-wrap">
            <Image
              className="account-avatar"
              src={user.avatar_url}
              alt={`${user.login} GitHub profile`}
              width={40}
              height={40}
              unoptimized
            />
            <span className="account-avatar-status" aria-hidden="true" />
          </span>
        </div>
        <form className="account-logout-form" action="/api/auth/logout" method="post">
          <input type="hidden" name="csrf" value={csrf} />
          <button className="account-logout" type="submit" aria-label="Log out of Clash of Codex" title="Log out">
            <LogOut size={17} />
            <span>Sign out</span>
          </button>
        </form>
      </header>
      <div className="page">
        <div className="page-head">
          <span className="label">Step 2 of 3 · Choose your realm</span>
          <h1>Select a Repository Kingdom</h1>
          <p>Choose a repository you can access. Its real directory tree, source files and branch become the world you will explore.</p>
        </div>
        {message ? (
          reconnectRequired ? (
            <section className="repo-reconnect-panel" aria-labelledby="repo-reconnect-title">
              <div className="repo-reconnect-art">
                <Image src="/stitch/kingdom-hero.webp" alt="A fantasy castle kingdom from the Clash of Codex world" fill priority sizes="(max-width: 760px) 100vw, 48vw" />
                <span className="repo-reconnect-art-caption"><span className="repo-reconnect-dot"/> KINGDOM GATE · GITHUB ALLIANCE</span>
              </div>
              <div className="repo-reconnect-copy">
                <span className="repo-reconnect-eyebrow"><ShieldCheck size={13}/> ALLIANCE AUTHORIZATION</span>
                <h2 id="repo-reconnect-title">Your GitHub gate needs a fresh key.</h2>
                <p>Your Clash of Codex session is still active, but GitHub rejected the saved access token. Reconnect your GitHub account to issue a fresh authorization and reload the repositories you can access.</p>
                <div className="repo-reconnect-reason">
                  <Github size={17}/>
                  <span><strong>GitHub access token rejected</strong><small>{message}</small></span>
                </div>
                <a className="repo-reconnect-action" href="/api/auth/github/start">Reconnect GitHub <ArrowRight size={17}/></a>
                <p className="repo-reconnect-foot">Your saved kingdom records are kept. Reconnecting refreshes the GitHub credential; it does not delete your saved missions or repository selections.</p>
              </div>
            </section>
          ) : (
            <section className="repo-reconnect-panel repo-reconnect-generic" role="alert">
              <div className="repo-reconnect-copy">
                <span className="repo-reconnect-eyebrow"><ShieldCheck size={13}/> GITHUB ALLIANCE</span>
                <h2>GitHub could not load your realms.</h2>
                <p>{message}</p>
                <a className="repo-reconnect-action" href="/api/auth/github/start">Reconnect GitHub <ArrowRight size={17}/></a>
              </div>
            </section>
          )
        ) : (
          <RepoPicker initial={repos} />
        )}
      </div>
    </main>
  );
}
