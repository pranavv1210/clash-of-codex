<div align="center">
  <img src="public/stitch/kingdom-hero.webp" alt="Clash of Codex — a fantasy software kingdom" width="100%" />
  <h1>Clash of Codex</h1>
  <p><strong>Your codebase. Your world. Your engineering kingdom.</strong></p>
  <p>Turn GitHub repositories into explorable 3D worlds, configure AI engineering workers, and send reviewed code changes through a mission-to-pull-request workflow.</p>
  <p>
    <a href="https://clash-of-codex.vercel.app"><strong>Open the live application →</strong></a>
    ·
    <a href="https://github.com/pranavv1210/clash-of-codex/actions/workflows/ci.yml">CI workflow</a>
    ·
    <a href="ASSETS.md">3D asset credits</a>
  </p>
  <p>
    <a href="https://github.com/pranavv1210/clash-of-codex/actions/workflows/ci.yml"><img src="https://github.com/pranavv1210/clash-of-codex/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status" /></a>
    <img src="https://img.shields.io/badge/Next.js-15-black?logo=next.js" alt="Next.js 15" />
    <img src="https://img.shields.io/badge/TypeScript-5.7-blue?logo=typescript" alt="TypeScript" />
    <img src="https://img.shields.io/badge/3D-Three.js-black?logo=threedotjs" alt="Three.js" />
    <img src="https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel" alt="Vercel" />
  </p>
</div>

---

## What is Clash of Codex?

Clash of Codex is a GitHub-connected, AI-assisted software engineering workspace with a game-inspired interface.

A connected repository becomes a **kingdom**. Its real directory structure is transformed into districts and buildings in an interactive 3D world. Inside that world, you can inspect repository intelligence, explore files, configure AI workers, create engineering missions, and review the pull requests produced by an approved mission.

The game metaphor is more than decoration: repository metadata, branch information, file paths, scan snapshots, mission records, AI provider connections, and GitHub pull requests are backed by real application data.

## The product model

| Clash of Codex concept | Engineering meaning |
| --- | --- |
| Kingdom | A connected GitHub repository |
| District | A top-level directory or repository area |
| Building | A visual representation of repository structure |
| Worker | A configured AI engineering role |
| Mission | A user-requested engineering task |
| Architect | Analyses repository context and prepares a plan |
| Builder | Implements an approved plan on a separate Git branch |
| Royal Decree | Explicit approval before code generation and GitHub writes |
| Delivery | A GitHub pull request ready for review |

## Features

### 1. GitHub-connected onboarding

- Sign in with GitHub OAuth using state validation and PKCE.
- Discover repositories available to the authenticated GitHub account, including private repositories and repositories accessed through organisations or collaboration.
- Choose which repository becomes your kingdom.
- Use your GitHub avatar and account menu throughout the signed-in experience.

The OAuth flow requests `read:user`, `user:email`, and `repo` scopes. The `repo` scope supports private-repository access and the branch/pull-request operations used by approved missions.

### 2. Repository intelligence and 3D worlds

- Read the selected repository's default branch and recursive Git tree.
- Derive file counts, directory groups, file sizes, language distribution, and repository metadata from GitHub.
- Generate a deterministic, interactive Three.js world from the repository structure.
- Explore districts and buildings, search file paths, inspect repository information, and open exact files on GitHub.
- Store scan snapshots with branch and commit information so a world can be restored without rescanning on every visit.
- Rescan a repository when you need refreshed GitHub data.
- Exclude generated and dependency directories such as `node_modules`, `.git`, `.next`, `dist`, `build`, `coverage`, and vendor/cache folders from the repository scan.

The application uses responsive rendering quality profiles so the 3D experience can adapt to device capabilities.

### 3. AI provider vault and Agent Barracks

Connect your own model provider from **Settings → API Keys & Providers** or the kingdom's provider tools.

Supported provider types:

- OpenAI
- Anthropic
- OpenAI-compatible HTTPS endpoints

The provider area can save a named connection, test it by retrieving its model catalogue, and remove it later. Select a provider and model for the workers in the Agent Barracks.

Each repository is seeded with six specialist profiles:

| Worker | Intended responsibility |
| --- | --- |
| Architect | Understands repository context and plans engineering work |
| Builder | Implements approved code changes |
| Researcher | Investigates technical options and documentation |
| Tester | Supports quality and verification workflows |
| Reviewer | Supports code review |
| DevOps | Supports delivery and infrastructure workflows |

The current automated mission implementation uses the **Architect** and **Builder** roles. The other profiles are available for configuration and further workflow expansion; they should not be interpreted as six fully autonomous workers already executing in parallel.

### 4. Mission-to-pull-request workflow

The cloud-backed mission path is designed around reviewable changes rather than direct writes to the default branch.

1. **Create a mission.** Describe the engineering task from the kingdom command interface or Mission Board.
2. **Architect plans.** The configured Architect model receives a bounded selection of repository files and returns a structured plan with implementation steps, affected file paths, and risks.
3. **Review the plan.** Inspect the Architect's plan and affected files. Missions that require elevated approval are clearly identified.
4. **Approve the Builder.** Explicit approval is required before the Builder can generate code changes.
5. **Generate a branch and pull request.** The Builder produces replacement content only for files inside the approved plan's safe editing boundary. Clash of Codex creates a separate Git branch, commit, and GitHub pull request.
6. **Review and merge in GitHub.** Inspect the diff and allow your repository's CI to run. Merging and deployment remain under your control.

The Builder does not push mission changes directly to the repository's default branch. A pull request is the delivery boundary.

### 5. Engineering visibility

The kingdom workspace includes repository and mission views for:

- Repository files, districts, language and scan information
- Mission status, plan, affected files and event history
- Generated branches, commits, pull requests and changed-file details
- GitHub Actions workflow runs and pull-request checks
- GitHub deployment records
- Agent configuration and connected provider status
- Runtime pairing, device presence and application health
- Account settings, GitHub identity and encrypted provider connections

### 6. Account and credential security

- GitHub OAuth access tokens and user-configured AI provider keys are encrypted server-side with AES-256-GCM.
- The encryption key is derived from `SESSION_SECRET`; keep this value stable and private.
- Session cookies are HTTP-only, and state-changing browser requests use CSRF checks.
- Authenticated database operations are scoped to the signed-in user.
- API responses for provider connections expose connection metadata, not the saved raw API key.
- Pairing codes and local runner tokens are stored as hashes on the server.

**AI data handling:** repository snippets selected for a mission are sent to the AI provider configured for the relevant worker. Only connect a provider whose data-handling terms are appropriate for the code you plan to analyse.

## How a mission works

```mermaid
graph TD
    Repo[GitHub repository] --> Scan[Scan repository branch]
    Scan --> Kingdom[Build 3D kingdom]
    Kingdom --> Mission[Create engineering mission]
    Mission --> Architect[Architect reads repository context]
    Architect --> Plan[Generate structured plan]
    Plan --> Review[User reviews and approves]
    Review --> Builder[Builder generates code changes]
    Builder --> Branch[Create mission branch and commit]
    Branch --> PullRequest[Open GitHub pull request]
    PullRequest --> Checks[GitHub CI and human review]
    Checks --> Merge[User decides whether to merge]
```

## Technology stack

| Area | Technologies |
| --- | --- |
| Application | Next.js 15 App Router, React 19, TypeScript |
| 3D world | Three.js, React Three Fiber, Drei |
| UI and motion | CSS, Framer Motion, Radix UI, Lucide |
| Application data | PostgreSQL, Supabase-compatible database |
| GitHub integration | Octokit, GitHub OAuth, Git Data API, Pull Requests API |
| AI providers | OpenAI, Anthropic, OpenAI-compatible chat/model APIs |
| Validation and state | Zod, TanStack Query, Zustand |
| Testing | Vitest, Testing Library, Playwright, axe |
| Hosting and CI | Vercel, GitHub Actions |

## Architecture

```mermaid
graph TD
    Browser[User browser] --> App[Next.js application]
    App --> Auth[OAuth and session layer]
    App --> Repo[Repository scanning and world data]
    App --> Mission[Mission orchestration]
    App --> Vault[Encrypted provider vault]
    Auth --> GitHubOAuth[GitHub OAuth]
    Repo --> GitHubAPI[GitHub REST and Git Data APIs]
    Mission --> GitHubAPI
    Mission --> AI[Configured AI provider]
    App --> Database[(PostgreSQL database)]
    Auth --> Database
    Repo --> Database
    Mission --> Database
    Vault --> Database
    Runner[Local runner] --> Presence[Pairing and heartbeat API]
    Presence --> Database
```

The Next.js server is the trust boundary for GitHub credentials, provider keys, database access, mission planning, and GitHub writes. The browser receives application data and UI state—not raw stored secrets.

## Getting started

### Requirements

- Node.js **22.12 or newer**
- npm
- A PostgreSQL database (Supabase is supported)
- A GitHub OAuth App
- An AI provider API key to use AI mission planning and implementation

### 1. Clone and install

```bash
git clone https://github.com/pranavv1210/clash-of-codex.git
cd clash-of-codex
npm ci
```

### 2. Configure environment variables

Copy the example file:

```bash
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Set the following values in `.env.local`:

| Variable | Required | Description |
| --- | --- | --- |
| `GITHUB_CLIENT_ID` | Yes | GitHub OAuth App client ID |
| `GITHUB_CLIENT_SECRET` | Yes | GitHub OAuth App client secret |
| `SESSION_SECRET` | Yes | Random secret of at least 32 characters, used for session-related credential encryption |
| `DATABASE_URL` | Yes for authenticated features | PostgreSQL connection URL |
| `SHOWROOM_OWNER_GITHUB_LOGIN` | Optional | GitHub login allowed to access the production `/showroom` route |

Generate a strong session secret with Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Create a GitHub OAuth App and set its **Authorization callback URL** to:

```text
http://localhost:3000/api/auth/github/callback
```

For production, register the corresponding production callback URL:

```text
https://clash-of-codex.vercel.app/api/auth/github/callback
```

The GitHub account authorising the application must have access to the repositories you want to connect. The `repo` OAuth scope is used for repository discovery and approved branch/pull-request operations.

### 3. Apply database migrations

The migration runner applies the SQL files in `supabase/migrations`:

```bash
node scripts/migrate.mjs
```

Run this after setting `DATABASE_URL` and before using authenticated features for the first time. The production build's `postbuild` script also invokes this migration runner when `DATABASE_URL` is configured.

### 4. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

After signing in with GitHub, connect a repository and open its kingdom. To enable AI missions, add a provider key in Settings, discover its models, and assign a provider/model to the Architect and Builder in Agent Barracks.

## Local runner: pairing and presence

A small Node.js runner is included for registering a workstation with a kingdom. The current runner can pair a device, save its token with owner-only file permissions, and send periodic presence heartbeats.

From the repository directory:

```bash
# Generate a one-time code in the kingdom's Runtime / Pairing interface,
# then replace the placeholder below with that code.
node scripts/coc-runner.mjs pair --server https://clash-of-codex.vercel.app --code ONE_TIME_CODE

# Keep the workstation presence online
node scripts/coc-runner.mjs watch

# Send a single heartbeat
node scripts/coc-runner.mjs ping

# Remove the locally stored runner credential
node scripts/coc-runner.mjs logout
```

The pairing code expires after five minutes and can be used once. Runner configuration is stored under `~/.clash-of-codex/runner.json`.

**Important:** the current local runner reports device presence only. It does not execute shell commands, edit local files, run tests, or carry out local mission jobs. Cloud mission delivery through GitHub branches and pull requests is a separate, implemented workflow.

## Scripts and quality checks

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint through Next.js |
| `npm run typecheck` | Run TypeScript without emitting files |
| `npm test` | Run Vitest unit and integration tests |
| `npm run test:e2e` | Run Playwright end-to-end tests |
| `npm run check:tokens` | Validate design-token usage |
| `npm run format` | Format the repository with Prettier |

GitHub Actions runs the core quality pipeline on pushes and pull requests:

1. `npm ci`
2. `npm run lint`
3. `npm run typecheck`
4. `npm test`
5. `npm run check:tokens`
6. `npm run build`

## Implementation boundaries

Clash of Codex is actively evolving. The following boundaries are important when evaluating the current implementation:

- **Cloud missions create reviewable GitHub pull requests.** The Builder does not merge pull requests or deploy applications automatically.
- **The Builder does not run repository tests or arbitrary shell commands.** Configure GitHub Actions on the target repository to validate generated pull requests.
- **The local runner is presence-only.** Local command execution and local mission dispatch are not implemented in this release.
- **Not every worker role is an autonomous agent yet.** Architect planning and Builder code generation are the live automated mission path; the other specialist profiles are configurable foundations.
- **Repository scans are bounded views, not full local checkouts.** The current kingdom snapshot exposes up to 300 file paths and records when GitHub reports a truncated tree.
- **Mission context is deliberately limited.** The Architect and Builder use a bounded selection of repository files and the Builder can only change files inside the approved plan's safe editing boundary.

The runtime status endpoint reports database health separately from Codex execution availability. A healthy database connection does not mean local command execution is available.

## 3D assets

The island world is built from procedural Three.js geometry and committed texture assets. See [ASSETS.md](ASSETS.md) for the asset ledger, sources, authors, and licensing information.

## Project links

- **Live application:** [clash-of-codex.vercel.app](https://clash-of-codex.vercel.app)
- **Source repository:** [github.com/pranavv1210/clash-of-codex](https://github.com/pranavv1210/clash-of-codex)
- **CI workflow:** [GitHub Actions](https://github.com/pranavv1210/clash-of-codex/actions/workflows/ci.yml)
- **3D asset ledger:** [ASSETS.md](ASSETS.md)

---

<p align="center">
  <strong>Build your kingdom. Command your workers. Review every change.</strong>
  <br />
  <sub>Clash of Codex — a living engineering world for real GitHub repositories.</sub>
</p>
