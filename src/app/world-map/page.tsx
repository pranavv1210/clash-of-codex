import { redirect } from "next/navigation";
import WorldMap from "@/features/repos/world-map";
import type { Repo } from "@/lib/github";
import { GitHubReauthorizationRequired, reposFor } from "@/lib/github";
import { currentUser } from "@/lib/session";

export default async function WorldMapPage() {
  const user = await currentUser();
  if (!user) redirect("/auth/github");
  let repositories: Repo[] = [];
  let error = "";
  try {
    repositories = await reposFor(user.id);
  } catch (cause) {
    error = cause instanceof GitHubReauthorizationRequired
      ? "Your saved GitHub credential was rejected. Reconnect GitHub to refresh your alliance."
      : cause instanceof Error ? cause.message : "Your GitHub kingdoms are unavailable.";
  }
  return <WorldMap ruler={{ login: user.login, avatar_url: user.avatar_url }} repositories={repositories} initialError={error}/>;
}
