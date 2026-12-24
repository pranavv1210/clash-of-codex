import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { userQuery } from "@/lib/db";
import { requireCsrf } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function DELETE(req: NextRequest, context: { params: Promise<{ repoId: string; deviceId: string }> }) {
  const denied = await requireCsrf(req);
  if (denied) return denied;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { repoId, deviceId } = await context.params;
  try {
    const result = await userQuery(user.id,
      "update runtime_devices set revoked_at=now(),updated_at=now() where id=$1 and repository_id=$2 and revoked_at is null returning id",
      [deviceId, repoId]
    );
    if (!result.rows[0]) return NextResponse.json({ error: "Runner device not found or already revoked." }, { status: 404 });
    return NextResponse.json({ revoked: true, deviceId });
  } catch {
    return NextResponse.json({ error: "Runner device could not be revoked." }, { status: 503 });
  }
}
