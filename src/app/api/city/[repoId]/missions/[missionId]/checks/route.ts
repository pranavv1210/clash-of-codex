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
    const missionResult = await userQuery<{
      id: string;
      pull_request_number: number | null;
      pull_request_url: string | null;
      status: string;
    }>(
      user.id,
      "select id,pull_request_number,pull_request_url,status from missions where id=$1 and repository_id=$2",
      [missionId, repoId]
    );
    const mission = missionResult.rows[0];
    if (!mission) return NextResponse.json({ error: "Mission not found." }, { status: 404 });
    if (!mission.pull_request_number) {
      return NextResponse.json({ error: "This mission does not have a pull request yet." }, { status: 409 });
    }
    const repositoryResult = await userQuery<{
      owner: string;
      name: string;
      full_name: string;
    }>(user.id, "select owner,name,full_name from repositories where id=$1", [repoId]);
    const repository = repositoryResult.rows[0];
    if (!repository) return NextResponse.json({ error: "Repository not found." }, { status: 404 });
    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) return NextResponse.json({ error: "GitHub token encryption is not configured." }, { status: 503 });
    const account = await db().query<{ access_token_encrypted: string }>(
      "select access_token_encrypted from github_accounts where user_id=$1",
      [user.id]
    );
    if (!account.rows[0]) return NextResponse.json({ error: "Reconnect GitHub to inspect pull request checks." }, { status: 409 });
    const github = new Octokit({ auth: decrypt(account.rows[0].access_token_encrypted, secret) });
    const pull = await github.rest.pulls.get({
      owner: repository.owner,
      repo: repository.name,
      pull_number: mission.pull_request_number
    });
    const headSha = pull.data.head.sha;
    const [checks, combined] = await Promise.all([
      github.rest.checks.listForRef({
        owner: repository.owner,
        repo: repository.name,
        ref: headSha,
        per_page: 100
      }),
      github.rest.repos.getCombinedStatusForRef({
        owner: repository.owner,
        repo: repository.name,
        ref: headSha
      })
    ]);
    const runs = checks.data.check_runs.map((check) => ({
      id: check.id,
      name: check.name,
      status: check.status,
      conclusion: check.conclusion,
      startedAt: check.started_at,
      completedAt: check.completed_at,
      url: check.html_url
    }));
    const statuses = combined.data.statuses.map((status) => ({
      context: status.context,
      state: status.state,
      description: status.description,
      targetUrl: status.target_url
    }));
    const failures = runs.filter((item) => item.status === "completed" && ["failure", "timed_out", "action_required"].includes(item.conclusion || "")).length;
    const pending = runs.filter((item) => item.status !== "completed").length;
    const state = failures > 0 || combined.data.state === "failure"
      ? "failure"
      : pending > 0 || combined.data.state === "pending"
        ? "pending"
        : combined.data.state === "success" || runs.length > 0
          ? "success"
          : "unknown";
    return NextResponse.json({
      pullRequest: {
        number: pull.data.number,
        url: pull.data.html_url,
        state: pull.data.state,
        merged: pull.data.merged,
        headSha,
        updatedAt: pull.data.updated_at
      },
      checks: runs,
      statuses,
      summary: {
        state,
        total: runs.length + statuses.length,
        completed: runs.filter((item) => item.status === "completed").length,
        failures,
        pending,
        combinedState: combined.data.state
      }
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    const status = cause && typeof cause === "object" && "status" in cause && cause.status === 404 ? 404 : 502;
    return NextResponse.json({ error: status === 404 ? "Pull request or commit checks were not found." : "GitHub could not return the latest pull request checks." }, { status });
  }
}
