import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { userQuery } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_: Request, context: { params: Promise<{ repoId: string; missionId: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { repoId, missionId } = await context.params;
  try {
    const mission = await userQuery<{ id: string }>(
      user.id,
      "select id from missions where id=$1 and repository_id=$2",
      [missionId, repoId]
    );
    if (!mission.rows[0]) return NextResponse.json({ error: "Mission not found." }, { status: 404 });
    const result = await userQuery<{
      id: string; event_type: string; details: Record<string, unknown>; created_at: string;
    }>(
      user.id,
      "select id,event_type,details,created_at from mission_events where mission_id=$1 order by created_at desc limit 100",
      [missionId]
    );
    return NextResponse.json({ events: result.rows }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Mission activity is unavailable." }, { status: 503 });
  }
}
