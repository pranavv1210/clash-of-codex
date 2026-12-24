import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { userQuery } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_: Request, context: { params: Promise<{ repoId: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { repoId } = await context.params;
  try {
    const repository = await userQuery<{ id: string }>(
      user.id, "select id from repositories where id=$1", [repoId]
    );
    if (!repository.rows[0]) return NextResponse.json({ error: "Repository not found." }, { status: 404 });
    const result = await userQuery<{
      id: string;
      event_type: string;
      details: Record<string, unknown>;
      created_at: string;
      mission_id: string;
      mission_title: string;
      mission_status: string;
    }>(
      user.id,
      "select e.id,e.event_type,e.details,e.created_at,m.id as mission_id,m.title as mission_title,m.status as mission_status from mission_events e join missions m on m.id=e.mission_id and m.user_id=e.user_id where e.user_id=$1 and m.repository_id=$2 order by e.created_at desc limit 100",
      [user.id, repoId],
    );
    return NextResponse.json({ events: result.rows }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Kingdom activity is unavailable. Check the mission-event migration." }, { status: 503 });
  }
}
