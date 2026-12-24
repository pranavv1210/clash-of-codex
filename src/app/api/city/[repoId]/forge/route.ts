import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/session";
import { userQuery } from "@/lib/db";
import { pullRequestFilesFor } from "@/lib/github";

export const dynamic = "force-dynamic";

const missionIdSchema = z.string().uuid();

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ repoId: string }> },
) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const { repoId } = await context.params;
  const parsedMissionId = missionIdSchema.safeParse(request.nextUrl.searchParams.get("missionId"));
  if (!parsedMissionId.success) {
    return NextResponse.json({ error: "Select a valid mission." }, { status: 400 });
  }

  try {
    const { rows } = await userQuery<{
      id: string;
      title: string;
      status: string;
      execution_branch: string | null;
      pull_request_url: string | null;
      pull_request_number: number | null;
    }>(
      user.id,
      "select id,title,status,execution_branch,pull_request_url,pull_request_number from missions where id=$1 and repository_id=$2",
      [parsedMissionId.data, repoId],
    );
    const mission = rows[0];
    if (!mission) return NextResponse.json({ error: "Mission not found." }, { status: 404 });

    if (!mission.pull_request_number) {
      return NextResponse.json({
        mission,
        files: [],
        message: "The Builder has not opened a pull request for this mission yet.",
      }, { headers: { "Cache-Control": "no-store" } });
    }

    const files = await pullRequestFilesFor(user.id, repoId, mission.pull_request_number);
    return NextResponse.json({
      mission,
      files,
      message: files.length ? null : "GitHub did not return changed files for this pull request.",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json(
      { error: "Pull request changes are unavailable. Reconnect GitHub or refresh the mission." },
      { status: 503 },
    );
  }
}
