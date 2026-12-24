import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/session";
import { userQuery } from "@/lib/db";
import { requireCsrf } from "@/lib/security";

const schema = z.object({
  enabled: z.boolean().optional(),
  providerConnectionId: z.string().uuid().nullable().optional(),
  modelId: z.string().trim().min(1).max(180).nullable().optional(),
}).refine((data) => Object.keys(data).length > 0);

export async function PATCH(req: NextRequest, context: { params: Promise<{ repoId: string; agentId: string }> }) {
  const denied = await requireCsrf(req);
  if (denied) return denied;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid worker configuration." }, { status: 400 });
  const { repoId, agentId } = await context.params;
  const data = parsed.data;
  try {
    if (data.providerConnectionId) {
      const provider = await userQuery<{ id: string }>(user.id, "select id from provider_connections where id=$1 and enabled=true", [data.providerConnectionId]);
      if (!provider.rows[0]) return NextResponse.json({ error: "Select an active provider connection." }, { status: 400 });
    }
    const updated = await userQuery(user.id,
      "update agent_profiles set enabled=coalesce($3,enabled),provider_connection_id=case when $4 then $5::uuid else provider_connection_id end,model_id=case when $6 then $7 else model_id end,updated_at=now() where id=$1 and repository_id=$2 returning id,role,display_name,description,enabled,provider_connection_id,model_id,updated_at",
      [agentId,repoId,data.enabled ?? null,Object.prototype.hasOwnProperty.call(data,"providerConnectionId"),data.providerConnectionId ?? null,Object.prototype.hasOwnProperty.call(data,"modelId"),data.modelId ?? null]);
    if (!updated.rows[0]) return NextResponse.json({ error: "Worker not found." }, { status: 404 });
    return NextResponse.json({ agent: updated.rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch { return NextResponse.json({ error: "Worker configuration could not be saved." }, { status: 503 }); }
}
