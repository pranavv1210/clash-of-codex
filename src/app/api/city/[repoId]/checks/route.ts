import { NextResponse } from "next/server";
import { Octokit } from "octokit";
import { currentUser } from "@/lib/session";
import { userQuery, db } from "@/lib/db";
import { decrypt } from "@/lib/crypto";

export const dynamic = "force-dynamic";

export async function GET(_: Request, context: { params: Promise<{ repoId: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { repoId } = await context.params;
  try {
    const repository = await userQuery<{ owner: string; name: string }>(
      user.id, "select owner,name from repositories where id=$1", [repoId]
    );
    if (!repository.rows[0]) return NextResponse.json({ error: "Repository not found." }, { status: 404 });
    const account = await db().query<{ access_token_encrypted: string }>(
      "select access_token_encrypted from github_accounts where user_id=$1", [user.id]
    );
    if (!account.rows[0]) return NextResponse.json({ error: "Reconnect GitHub to inspect repository checks." }, { status: 409 });
    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) return NextResponse.json({ error: "GitHub credential decryption is unavailable." }, { status: 503 });
    const github = new Octokit({ auth: decrypt(account.rows[0].access_token_encrypted, secret) });
    const response = await github.rest.actions.listWorkflowRunsForRepo({
      owner: repository.rows[0].owner, repo: repository.rows[0].name, per_page: 20,
    });
    const runs = response.data.workflow_runs.map((run) => ({
      id: run.id, name: run.name || run.display_title || "GitHub Actions",
      display_title: run.display_title, run_number: run.run_number,
      status: run.status, conclusion: run.conclusion, branch: run.head_branch,
      event: run.event, created_at: run.created_at, updated_at: run.updated_at,
      html_url: run.html_url,
    }));
    return NextResponse.json({ runs, total_count: response.data.total_count }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "GitHub Actions runs are unavailable for this repository." }, { status: 503 });
  }
}
