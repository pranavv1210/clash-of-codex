import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/session";
import { userQuery } from "@/lib/db";
import { clientIp, rateLimit, requireCsrf } from "@/lib/security";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  description: z.string().trim().min(3).max(10000),
  priority: z.enum(["low", "normal", "high", "critical"]).optional().default("normal"),
  executionMode: z.enum(["cloud", "local"]).optional().default("cloud"),
});

export async function GET(_: NextRequest, context: { params: Promise<{ repoId: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { repoId } = await context.params;
  try {
    const repo = await userQuery<{ id: string }>(user.id, "select id from repositories where id=$1", [repoId]);
    if (!repo.rows[0]) return NextResponse.json({ error: "Repository not found." }, { status: 404 });
    const result = await userQuery(user.id, "select id,title,description,status,priority,execution_mode,created_at,plan,execution_branch,pull_request_url,pull_request_number from missions where repository_id=$1 order by created_at desc limit 100", [repoId]);
    return NextResponse.json({ missions: result.rows }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Mission board is unavailable." }, { status: 503 });
  }
}

export async function POST(req: NextRequest, context: { params: Promise<{ repoId: string }> }) {
  const denied = await requireCsrf(req);
  if (denied) return denied;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { repoId } = await context.params;
  const limited = await rateLimit("mission:create:" + user.id + ":" + clientIp(req), 30, 60);
  if (limited) return limited;
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Provide a mission description of at least 3 characters." }, { status: 400 });
  try {
    const repo = await userQuery<{ id: string }>(user.id, "select id from repositories where id=$1", [repoId]);
    if (!repo.rows[0]) return NextResponse.json({ error: "Repository not found." }, { status: 404 });
    const title = parsed.data.description.split(/\s+/).slice(0, 9).join(" ").slice(0, 96);
    const created = await userQuery<{ id: string; title: string; description: string; status: string; priority: string; execution_mode: string; created_at: string }>(user.id,
      "insert into missions(user_id,repository_id,title,description,status,priority,execution_mode) values($1,$2,$3,$4,'queued',$5,$6) returning id,title,description,status,priority,execution_mode,created_at",
      [user.id, repoId, title, parsed.data.description, parsed.data.priority, parsed.data.executionMode]);
    await userQuery(user.id,
      "insert into mission_events(user_id,mission_id,event_type,details) values($1,$2,'mission.created',$3::jsonb)",
      [user.id, created.rows[0].id, JSON.stringify({ source: "kingdom_command", status: "queued" })]);
    return NextResponse.json({ mission: created.rows[0] }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Mission could not be saved. Check the database migration and try again." }, { status: 503 });
  }
}
