import { redirect } from "next/navigation";
import { Code2, LogOut } from "lucide-react";
import Image from "next/image";
import { cookies } from "next/headers";
import { currentUser } from "@/lib/session";
import { reposFor, type Repo } from "@/lib/github";
import RepoPicker from "@/features/repos/repo-picker";
export default async function Repos() {
  const user = await currentUser();
  if (!user) redirect("/");
  const csrf = (await cookies()).get("coc_csrf")?.value || "";
  let repos: Repo[] = [];
  let message = "";
  try {
    repos = await reposFor(user.id);
  } catch (e) {
    message =
      e instanceof Error ? e.message : "GitHub repositories are unavailable.";
  }
  return (
    <main className="shell">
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
          <span className="label">Repository access</span>
          <h1>Choose your codebase</h1>
          <p>Your GitHub codebase becomes a living, explorable kingdom.</p>
        </div>
        {message ? (
          <div className="ui-panel ui-state ui-error">
            <strong>GitHub is unavailable</strong>
            <p>{message}</p>
          </div>
        ) : (
          <RepoPicker initial={repos} />
        )}
      </div>
    </main>
  );
}
