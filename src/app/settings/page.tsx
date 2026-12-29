import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import AccountSettings from "@/features/account/account-settings";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await currentUser();
  if (!user) redirect("/auth/github");
  const csrfToken = (await cookies()).get("coc_csrf")?.value || "";
  return <AccountSettings user={{ login: user.login, name: user.name, avatar_url: user.avatar_url }} csrfToken={csrfToken}/>;
}
