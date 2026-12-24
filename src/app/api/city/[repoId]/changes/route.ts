import { NextResponse } from "next/server";
import { Octokit } from "octokit";
import { currentUser } from "@/lib/session";
import { userQuery, db } from "@/lib/db";
import { decrypt } from "@/lib/crypto";

export const dynamic = "force-dynamic";

type MissionPullRequest = {
  id: string;
  title: string;
  description: string;
  status: string;
  execution_branch: string | null;
  pull_request_number: number;
  pull_request_url: string;
  generated_commit_sha: string | null;
  updated_at: string;
};

export async function GET(_: Request, context: { params: Promise<{ repoId: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { repoId } = await context.params;
  try {
    const repository = await userQuery<{ owner: string; name: string }>(
      user.id, "select owner,name from repositories where id=$1", [repoId]
    );
    if (!repository.rows[0]) return NextResponse.json({ error: "Repository not found." }, { status: 404 });
    const missions = await userQuery<MissionPullRequest>(
      user.id,
      "select id,title,description,status,execution_branch,pull_request_number,pull_request_url,generated_commit_sha,updated_at from missions where repository_id=$1 and pull_request_number is not null and pull_request_url is not null order by updated_at desc limit 8",
      [repoId],
    );
    if (!missions.rows.length) {
      return NextResponse.json({ pullRequests: [], changedFiles: [], totalFiles: 0 }, { headers: { "Cache-Control": "no-store" } });
    }
    const account = await db().query<{ access_token_encrypted: string }>(
      "select access_token_encrypted from github_accounts where user_id=$1", [user.id]
    );
    if (!account.rows[0]) return NextResponse.json({ error: "Reconnect GitHub to inspect mission changes." }, { status: 409 });
    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) return NextResponse.json({ error: "GitHub credential decryption is unavailable." }, { status: 503 });
    const github = new Octokit({ auth: decrypt(account.rows[0].access_token_encrypted, secret) });
    const { owner, name } = repository.rows[0];
    const pullRequests = await Promise.all(missions.rows.map(async (mission) => {
      const response = await github.rest.pulls.listFiles({
        owner, repo: name, pull_number: mission.pull_request_number, per_page: 30,
      });
      const files = response.data.map((file) => ({
        filename: file.filename,
        status: file.status,
        additions: file.additions,
        deletions: file.deletions,
        changes: file.changes,
        patch: file.patch ? file.patch.slice(0, 10000) : null,
        html_url: file.blob_url,
        raw_url: file.raw_url,
      }));
      return {
        mission: {
          id: mission.id,
          title: mission.title,
          description: mission.description,
          status: mission.status,
          branch: mission.execution_branch,
          pullRequestNumber: mission.pull_request_number,
          pullRequestUrl: mission.pull_request_url,
          commitSha: mission.generated_commit_sha,
          updatedAt: mission.updated_at,
        },
        files,
        totalFiles: response.data.length,
      };
    }));
    return NextResponse.json({
      pullRequests,
      changedFiles: pullRequests.flatMap((item) => item.files.map((file) => ({ ...file, missionTitle: item.mission.title, pullRequestNumber: item.mission.pullRequestNumber, pullRequestUrl: item.mission.pullRequestUrl }))),
      totalFiles: pullRequests.reduce((sum, item) => sum + item.totalFiles, 0),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Mission code changes are unavailable. Check GitHub permissions and try again." }, { status: 503 });
  }
}
