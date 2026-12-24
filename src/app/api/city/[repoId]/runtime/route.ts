import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/session";
import { userQuery } from "@/lib/db";
import { clientIp, rateLimit, requireCsrf } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  deviceName: z.string().trim().min(1).max(80),
});

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function GET(_: Request, context: { params: Promise<{ repoId: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { repoId } = await context.params;
  try {
    const repository = await userQuery<{ id: string }>(user.id, "select id from repositories where id=$1", [repoId]);
    if (!repository.rows[0]) return NextResponse.json({ error: "Repository not found." }, { status: 404 });
    const result = await userQuery<{
      id: string; device_name: string; runner_version: string; platform: string | null;
      hostname: string | null; last_seen_at: string | null; revoked_at: string | null; created_at: string;
    }>(user.id,
      "select id,device_name,runner_version,platform,hostname,last_seen_at,revoked_at,created_at from runtime_devices where repository_id=$1 order by created_at desc",
      [repoId]
    );
    const now = Date.now();
    const devices = result.rows.map((device) => ({
      ...device,
      online: !device.revoked_at && Boolean(device.last_seen_at) && now - new Date(device.last_seen_at as string).getTime() <= 90000,
    }));
    return NextResponse.json({ devices }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Local runtime registry is unavailable. Apply the latest database migrations." }, { status: 503 });
  }
}

export async function POST(req: NextRequest, context: { params: Promise<{ repoId: string }> }) {
  const denied = await requireCsrf(req);
  if (denied) return denied;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { repoId } = await context.params;
  const limited = await rateLimit("runtime:pair:create:" + user.id + ":" + clientIp(req), 12, 60);
  if (limited) return limited;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a device name." }, { status: 400 });
  try {
    const repository = await userQuery<{ id: string }>(user.id, "select id from repositories where id=$1", [repoId]);
    if (!repository.rows[0]) return NextResponse.json({ error: "Repository not found." }, { status: 404 });
    const code = randomBytes(24).toString("base64url");
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    await userQuery(user.id,
      "insert into runtime_pairing_codes(user_id,repository_id,code_hash,device_name,expires_at) values($1,$2,$3,$4,$5)",
      [user.id, repoId, hash(code), parsed.data.deviceName, expiresAt]
    );
    return NextResponse.json({
      pairingCode: code,
      expiresAt,
      expiresInSeconds: 300,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not create a pairing code. Apply the latest database migrations." }, { status: 503 });
  }
}
