import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { userQuery } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_: Request, context: { params: Promise<{ repoId: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { repoId } = await context.params;
  try {
    const repo = await userQuery<{ id: string; full_name: string }>(user.id, "select id,full_name from repositories where id=$1", [repoId]);
    if (!repo.rows[0]) return NextResponse.json({ error: "Repository not found." }, { status: 404 });
    const result = await userQuery(user.id,
      "select a.id,a.role,a.display_name,a.description,a.enabled,a.model_id,a.provider_connection_id,a.sort_order,p.name as provider_name,p.provider_type,case when a.enabled=false then 'disabled' when p.id is null or a.model_id is null then 'needs_setup' else 'available' end as configuration_status from agent_profiles a left join provider_connections p on p.id=a.provider_connection_id and p.user_id=a.user_id and p.enabled=true where a.repository_id=$1 order by a.sort_order",
      [repoId]);
    return NextResponse.json({ repository: repo.rows[0], agents: result.rows }, { headers: { "Cache-Control": "no-store" } });
  } catch { return NextResponse.json({ error: "Agent barracks are unavailable. Apply the latest database migrations." }, { status: 503 }); }
}
