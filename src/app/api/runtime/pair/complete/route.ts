import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp, rateLimit } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  pairingCode: z.string().min(24).max(100),
  runnerVersion: z.string().trim().min(1).max(40).default("1.0.0"),
  platform: z.string().trim().max(80).optional(),
  hostname: z.string().trim().max(120).optional(),
});

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function POST(req: NextRequest) {
  const limited = await rateLimit("runtime:pair:" + clientIp(req), 12, 60);
  if (limited) return limited;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid or expired pairing code." }, { status: 400 });
  const token = randomBytes(48).toString("base64url");
  try {
    const result = await db().query<{
      id: string; device_name: string; repository_id: string;
    }>(
      "with consumed as (update runtime_pairing_codes set used_at=now() where code_hash=$1 and used_at is null and expires_at>now() returning user_id,repository_id,device_name) insert into runtime_devices(user_id,repository_id,device_name,token_hash,runner_version,platform,hostname,last_seen_at) select user_id,repository_id,device_name,$2,$3,$4,$5,now() from consumed returning id,device_name,repository_id",
      [hash(parsed.data.pairingCode), hash(token), parsed.data.runnerVersion, parsed.data.platform || null, parsed.data.hostname || null]
    );
    const device = result.rows[0];
    if (!device) return NextResponse.json({ error: "Pairing code is invalid, expired or already used. Generate a new code in Clash of Codex." }, { status: 400 });
    return NextResponse.json({
      token,
      device: { id: device.id, name: device.device_name, repositoryId: device.repository_id },
      heartbeatIntervalSeconds: 30
    }, { headers: { "Cache-Control": "no-store", "Pragma": "no-cache" } });
  } catch {
    return NextResponse.json({ error: "Local runtime pairing is unavailable. Apply the latest database migrations." }, { status: 503 });
  }
}
