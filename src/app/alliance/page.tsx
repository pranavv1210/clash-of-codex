import { redirect } from "next/navigation";
import AllianceHall from "@/features/repos/alliance-hall";
import type { Repo } from "@/lib/github";
import { GitHubReauthorizationRequired, reposFor } from "@/lib/github";
import { currentUser } from "@/lib/session";

export default async function AlliancePage() {
  const user = await currentUser();
  if (!user) redirect("/auth/github");
  let repositories: Repo[] = [];
  let error = "";
  try {
    repositories = await reposFor(user.id);
  } catch (cause) {
    error = cause instanceof GitHubReauthorizationRequired
      ? "Your GitHub credential needs to be refreshed. Reconnect to reload your alliance."
      : cause instanceof Error ? cause.message : "Alliance data is unavailable.";
  }
  return <AllianceHall ruler={{ login: user.login, name: user.name, avatar_url: user.avatar_url }} repositories={repositories} initialError={error}/>;
}
