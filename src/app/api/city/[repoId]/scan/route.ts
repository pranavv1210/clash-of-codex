import { NextRequest, NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { repositoryCityFor } from "@/lib/github";
import { clientIp, rateLimit, requireCsrf } from "@/lib/security";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ repoId: string }> },
) {
  const denied = await requireCsrf(req);
  if (denied) return denied;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { repoId } = await context.params;
  const limited = await rateLimit(`city:scan:${user.id}:${repoId}:${clientIp(req)}`, 5, 60);
  if (limited) return limited;
  try {
    const city = await repositoryCityFor(user.id, repoId, true);
    if (!city) return NextResponse.json({ error: "Repository not found." }, { status: 404 });
    return NextResponse.json({ city });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Repository scan failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
