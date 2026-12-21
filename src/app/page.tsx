import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import LandingExperience from "@/features/landing/landing-experience";
export default async function Welcome() {
  if (await currentUser()) redirect("/repos");
  return <LandingExperience />;
}
