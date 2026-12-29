import { notFound, redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { repositoryCityFor } from "@/lib/github";
import KingdomScreen, { type Screen } from "@/features/city/kingdom-screen";

const availableScreens = new Set<Screen>([
  "overview",
  "missions",
  "agents",
  "forge",
  "academy",
  "testing",
  "deployments",
  "resources",
  "gate",
  "approvals",
  "achievements",
  "products",
  "notifications",
  "settings",
]);

export default async function KingdomChamber({
  params,
}: {
  params: Promise<{ repoId: string; screen: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/");
  const { repoId, screen } = await params;
  const onboarding = screen === "setup";
  const resolvedScreen = onboarding ? "resources" : screen;
  if (!availableScreens.has(resolvedScreen as Screen)) notFound();

  let city = null;
  let error = "";
  try {
    city = await repositoryCityFor(user.id, repoId);
  } catch (cause) {
    error = cause instanceof Error ? cause.message : "The repository could not be loaded.";
  }
  if (!city && !error) notFound();
  return <KingdomScreen city={city} screen={resolvedScreen as Screen} initialError={error} onboarding={onboarding} />;
}
