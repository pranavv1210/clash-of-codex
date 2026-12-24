import { NextResponse } from "next/server";
import { Octokit } from "octokit";
import { currentUser } from "@/lib/session";
import { userQuery, db } from "@/lib/db";
import { decrypt } from "@/lib/crypto";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_: Request, context: { params: Promise<{ repoId: string; missionId: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { repoId, missionId } = await context.params;
  try {
    const missionResult = await userQuery<{ pull_request_number: number | null; pull_request_url: string | null }>(
      user.id,
      "select pull_request_number,pull_request_url from missions where id=$1 and repository_id=$2",
      [missionId, repoId]
    );
    const mission = missionResult.rows[0];
    if (!mission) return NextResponse.json({ error: "Mission not found." }, { status: 404 });
    if (!mission.pull_request_number) return NextResponse.json({ error: "This mission does not have a pull request yet." }, { status: 409 });
    const repositoryResult = await userQuery<{ owner: string; name: string }>(
      user.id,
      "select owner,name from repositories where id=$1",
      [repoId]
    );
    const repository = repositoryResult.rows[0];
    if (!repository) return NextResponse.json({ error: "Repository not found." }, { status: 404 });
    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) return NextResponse.json({ error: "GitHub token encryption is not configured." }, { status: 503 });
    const account = await db().query<{ access_token_encrypted: string }>(
      "select access_token_encrypted from github_accounts where user_id=$1",
      [user.id]
    );
    if (!account.rows[0]) return NextResponse.json({ error: "Reconnect GitHub to inspect the pull request." }, { status: 409 });
    const github = new Octokit({ auth: decrypt(account.rows[0].access_token_encrypted, secret) });
    const result = await github.rest.pulls.listFiles({
      owner: repository.owner,
      repo: repository.name,
      pull_number: mission.pull_request_number,
      per_page: 100
    });
    const files = result.data.slice(0, 40).map((file) => ({
      filename: file.filename,
      status: file.status,
      additions: file.additions,
      deletions: file.deletions,
      changes: file.changes,
      patch: file.patch?.slice(0, 12000) || null
    }));
    return NextResponse.json({
      pullRequestUrl: mission.pull_request_url,
      totalFiles: result.data.length,
      files
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "GitHub could not return this pull request diff." }, { status: 502 });
  }
}
