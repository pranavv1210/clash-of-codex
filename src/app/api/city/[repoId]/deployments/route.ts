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
    if (!account.rows[0]) return NextResponse.json({ error: "Reconnect GitHub to inspect deployments." }, { status: 409 });
    const secret = process.env.SESSION_SECRET;
    if (!secret || secret.length < 32) return NextResponse.json({ error: "GitHub credential decryption is unavailable." }, { status: 503 });
    const github = new Octokit({ auth: decrypt(account.rows[0].access_token_encrypted, secret) });
    const { owner, name } = repository.rows[0];
    const response = await github.rest.repos.listDeployments({ owner, repo: name, per_page: 10 });
    const deployments = await Promise.all(response.data.map(async (deployment) => {
      let latest: { state?: string; description?: string | null; environment_url?: string | null; log_url?: string | null; created_at?: string } | undefined;
      try {
        const statuses = await github.rest.repos.listDeploymentStatuses({ owner, repo: name, deployment_id: deployment.id, per_page: 1 });
        latest = statuses.data[0];
      } catch { /* deployment metadata remains useful when statuses are not readable */ }
      return {
        id: deployment.id, ref: deployment.ref, sha: deployment.sha,
        environment: deployment.environment, task: deployment.task,
        created_at: deployment.created_at, description: latest?.description || deployment.description,
        state: latest?.state || "pending", environment_url: latest?.environment_url || null,
        log_url: latest?.log_url || null, updated_at: latest?.created_at || deployment.created_at,
      };
    }));
    return NextResponse.json({ deployments }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "GitHub deployment history is unavailable for this repository." }, { status: 503 });
  }
}
