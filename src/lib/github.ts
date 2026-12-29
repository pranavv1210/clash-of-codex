import { Octokit } from "octokit";
import { decrypt } from "./crypto";
import { db, userQuery } from "./db";
import { extensionOf, isIgnoredRepoPath } from "./repo-scan";

export class GitHubReauthorizationRequired extends Error {
  readonly code = "GITHUB_REAUTH_REQUIRED";

  constructor() {
    super("Your GitHub access token was rejected. Reconnect GitHub to refresh your account authorization.");
    this.name = "GitHubReauthorizationRequired";
  }
}


export type Repo = {
  id: number;
  fullName: string;
  owner: string;
  name: string;
  private: boolean;
  defaultBranch: string;
  description: string | null;
  language: string | null;
  pushedAt: string | null;
};

export async function reposFor(userId: string, page = 1) {
  const { rows } = await db().query(
    "select access_token_encrypted from github_accounts where user_id=$1",
    [userId],
  );
  if (!rows[0]) throw new Error("GitHub account is not connected.");
  const token = decrypt(
    rows[0].access_token_encrypted,
    process.env.SESSION_SECRET!,
  );
  const api = new Octokit({ auth: token });
  let response;
  try {
    response = await api.paginate(api.rest.repos.listForAuthenticatedUser, {
      per_page: 100,
      page,
      sort: "pushed",
      direction: "desc",
      affiliation: "owner,collaborator,organization_member",
    });
  } catch (error) {
    const status =
      typeof error === "object" && error !== null && "status" in error
        ? Number((error as { status?: unknown }).status)
        : 0;
    if (status === 401) {
      throw new GitHubReauthorizationRequired();
    }
    if (status === 403) {
      throw new Error(
        "GitHub temporarily denied repository access. Check your GitHub organization access or API rate limit, then retry.",
      );
    }
    throw error;
  }
  return response.map((r) => ({
    id: r.id,
    fullName: r.full_name,
    owner: r.owner.login,
    name: r.name,
    private: r.private,
    defaultBranch: r.default_branch,
    description: r.description,
    language: r.language,
    pushedAt: r.pushed_at,
  })) satisfies Repo[];
}

export type CityFile = { path: string; size: number; extension: string };
export type CityDistrict = {
  name: string;
  files: number;
  bytes: number;
  kinds: string[];
};
export type RepositoryCity = {
  id: string;
  fullName: string;
  description: string | null;
  defaultBranch: string;
  visibility: "Private" | "Public";
  language: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  fileCount: number;
  directoryCount: number;
  totalBytes: number;
  truncated: boolean;
  scannedAt: string;
  scannedCommit: string;
  languages: { name: string; bytes: number; percent: number }[];
  districts: CityDistrict[];
  files: CityFile[];
};

export async function repositoryCityFor(
  userId: string,
  repositoryId: string,
  refresh = false,
) {
  const { rows: selected } = await userQuery<{
    github_repo_id: string;
    owner: string;
    name: string;
    full_name: string;
    default_branch: string;
    private: boolean;
    description: string | null;
    language: string | null;
  }>(
    userId,
    "select github_repo_id,owner,name,full_name,default_branch,private,description,language from repositories where id=$1",
    [repositoryId],
  );
  if (!selected[0]) return null;

  if (!refresh) {
    const { rows: saved } = await userQuery<{ snapshot: RepositoryCity }>(
      userId,
      "select snapshot from repository_city_scans where repository_id=$1",
      [repositoryId],
    );
    if (saved[0]?.snapshot) return saved[0].snapshot;
  }

  const { rows: accounts } = await db().query(
    "select access_token_encrypted from github_accounts where user_id=$1",
    [userId],
  );
  if (!accounts[0]) throw new Error("Reconnect your GitHub account to scan this repository.");
  const token = decrypt(
    accounts[0].access_token_encrypted,
    process.env.SESSION_SECRET!,
  );
  const api = new Octokit({ auth: token });
  const repo = selected[0];
  const [details, branchCommit, languageResponse] = await Promise.all([
    api.rest.repos.get({ owner: repo.owner, repo: repo.name }),
    api.rest.repos.getCommit({
      owner: repo.owner,
      repo: repo.name,
      ref: repo.default_branch,
    }),
    api.rest.repos.listLanguages({ owner: repo.owner, repo: repo.name }),
  ]);
  const tree = await api.rest.git.getTree({
    owner: repo.owner,
    repo: repo.name,
    tree_sha: branchCommit.data.commit.tree.sha,
    recursive: "true",
  });

  const entries = tree.data.tree.filter(
    (entry) => entry.type === "blob" && entry.path && !isIgnoredRepoPath(entry.path),
  );
  const files = entries.map((entry) => ({
    path: entry.path!,
    size: entry.size || 0,
    extension: extensionOf(entry.path!),
  }));
  const districts = new Map<string, { files: number; bytes: number; kinds: Set<string> }>();
  for (const file of files) {
    const district = file.path.includes("/") ? file.path.split("/")[0] : "Root";
    const current = districts.get(district) || { files: 0, bytes: 0, kinds: new Set<string>() };
    current.files += 1;
    current.bytes += file.size;
    current.kinds.add(file.extension);
    districts.set(district, current);
  }
  const languageEntries = Object.entries(languageResponse.data).sort((a, b) => b[1] - a[1]);
  const languageTotal = languageEntries.reduce((sum, [, bytes]) => sum + bytes, 0);
  const city = {
    id: repositoryId,
    fullName: repo.full_name,
    description: repo.description,
    defaultBranch: repo.default_branch,
    visibility: repo.private ? "Private" as const : "Public" as const,
    language: repo.language,
    stars: details.data.stargazers_count,
    forks: details.data.forks_count,
    openIssues: details.data.open_issues_count,
    fileCount: files.length,
    directoryCount: districts.size,
    totalBytes: files.reduce((sum, file) => sum + file.size, 0),
    truncated: tree.data.truncated,
    scannedAt: new Date().toISOString(),
    scannedCommit: branchCommit.data.sha,
    languages: languageEntries.map(([name, bytes]) => ({
      name,
      bytes,
      percent: languageTotal ? Math.round((bytes / languageTotal) * 1000) / 10 : 0,
    })),
    districts: [...districts.entries()]
      .map(([name, value]) => ({
        name,
        files: value.files,
        bytes: value.bytes,
        kinds: [...value.kinds].slice(0, 4),
      }))
      .sort((a, b) => b.files - a.files)
      .slice(0, 12),
    files: files.sort((a, b) => a.path.localeCompare(b.path)).slice(0, 300),
  } satisfies RepositoryCity;

  await userQuery(
    userId,
    "insert into repository_city_scans(user_id,repository_id,scanned_commit_sha,scanned_branch,scan_status,snapshot,file_count,directory_count,total_bytes,scanned_at) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict(user_id,repository_id) do update set scanned_commit_sha=excluded.scanned_commit_sha,scanned_branch=excluded.scanned_branch,scan_status=excluded.scan_status,snapshot=excluded.snapshot,file_count=excluded.file_count,directory_count=excluded.directory_count,total_bytes=excluded.total_bytes,scanned_at=excluded.scanned_at",
    [userId, repositoryId, branchCommit.data.sha, repo.default_branch, tree.data.truncated ? "truncated" : "complete", city, city.fileCount, city.directoryCount, city.totalBytes, city.scannedAt],
  );
  return city satisfies RepositoryCity;
}

export type PullRequestFile = {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
  patch: string | null;
  blob_url: string;
};

export async function pullRequestFilesFor(
  userId: string,
  repositoryId: string,
  pullRequestNumber: number,
) {
  const { rows: repositories } = await userQuery<{
    owner: string;
    name: string;
  }>(
    userId,
    "select owner,name from repositories where id=$1",
    [repositoryId],
  );
  if (!repositories[0]) throw new Error("Repository not found.");

  const { rows: accounts } = await db().query<{
    access_token_encrypted: string;
  }>(
    "select access_token_encrypted from github_accounts where user_id=$1",
    [userId],
  );
  if (!accounts[0]) throw new Error("Reconnect your GitHub account.");
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("GitHub credential decryption is unavailable.");
  }

  const api = new Octokit({
    auth: decrypt(accounts[0].access_token_encrypted, secret),
  });
  const files = await api.paginate(api.rest.pulls.listFiles, {
    owner: repositories[0].owner,
    repo: repositories[0].name,
    pull_number: pullRequestNumber,
    per_page: 100,
  });

  return files.map((file) => ({
    filename: file.filename,
    status: file.status,
    additions: file.additions,
    deletions: file.deletions,
    changes: file.changes,
    patch: file.patch || null,
    blob_url: file.blob_url,
  })) satisfies PullRequestFile[];
}
