import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function POST(req: NextRequest) {
  const authorization = req.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (token.length < 40 || token.length > 200) return NextResponse.json({ error: "Runner authentication is required." }, { status: 401 });
  try {
    const result = await db().query<{
      id: string; device_name: string; repository_id: string; runner_version: string; last_seen_at: string;
    }>(
      "update runtime_devices set last_seen_at=now(),updated_at=now() where token_hash=$1 and revoked_at is null returning id,device_name,repository_id,runner_version,last_seen_at",
      [hash(token)]
    );
    const device = result.rows[0];
    if (!device) return NextResponse.json({ error: "Runner token is invalid or revoked. Pair this device again." }, { status: 401 });
    return NextResponse.json({
      ok: true,
      device: { id: device.id, name: device.device_name, repositoryId: device.repository_id, runnerVersion: device.runner_version },
      serverTime: device.last_seen_at
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Heartbeat could not be recorded." }, { status: 503 });
  }
}
