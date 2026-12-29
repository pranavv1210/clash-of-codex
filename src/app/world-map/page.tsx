import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import WorldMap from "@/features/repos/world-map";
import type { Repo } from "@/lib/github";
import { GitHubReauthorizationRequired, reposFor } from "@/lib/github";
import { currentUser } from "@/lib/session";

export default async function WorldMapPage() {
  const user = await currentUser();
  if (!user) redirect("/auth/github");
  const csrfToken = (await cookies()).get("coc_csrf")?.value || "";
  let repositories: Repo[] = [];
  let error = "";
  try {
    repositories = await reposFor(user.id);
  } catch (cause) {
    error = cause instanceof GitHubReauthorizationRequired
      ? "Your saved GitHub credential was rejected. Reconnect GitHub to refresh your alliance."
      : cause instanceof Error ? cause.message : "Your GitHub kingdoms are unavailable.";
  }
  return <WorldMap ruler={{ login: user.login, name: user.name, avatar_url: user.avatar_url }} csrfToken={csrfToken} repositories={repositories} initialError={error}/>;
}
