import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { userQuery } from "@/lib/db";
import { requireCsrf } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function DELETE(req: NextRequest, context: { params: Promise<{ providerId: string }> }) {
  const denied = await requireCsrf(req);
  if (denied) return denied;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { providerId } = await context.params;
  try {
    const result = await userQuery<{ id: string }>(
      user.id,
      "delete from provider_connections where id=$1 returning id",
      [providerId],
    );
    if (!result.rows[0]) return NextResponse.json({ error: "Provider connection not found." }, { status: 404 });
    return NextResponse.json({ deleted: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Provider could not be removed." }, { status: 400 });
  }
}
