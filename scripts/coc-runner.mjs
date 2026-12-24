#!/usr/bin/env node
import { chmod, mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir, hostname, platform } from "node:os";
import { join } from "node:path";
import process from "node:process";

const ROOT = join(homedir(), ".clash-of-codex");
const CONFIG = join(ROOT, "runner.json");
const args = process.argv.slice(2);
const command = args[0];

function value(name, fallback = "") {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] || fallback : fallback;
}

function help() {
  process.stdout.write([
    "Clash of Codex Local Runner",
    "",
    "Pair this workstation:",
    "  node scripts/coc-runner.mjs pair --server https://clash-of-codex.vercel.app --code ONE_TIME_CODE",
    "",
    "Start heartbeat:",
    "  node scripts/coc-runner.mjs watch",
    "",
    "Check once:",
    "  node scripts/coc-runner.mjs ping",
    "",
    "Remove local credentials:",
    "  node scripts/coc-runner.mjs logout",
    ""
  ].join("\n"));
}

async function request(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || ("Request failed with HTTP " + response.status));
  return body;
}

async function pair() {
  const server = value("--server").replace(/\/+$/, "");
  const code = value("--code");
  if (!/^https:\/\//i.test(server) || !code) throw new Error("Provide an HTTPS --server and one-time --code.");
  const result = await request(server + "/api/runtime/pair/complete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      pairingCode: code,
      runnerVersion: "1.0.0",
      platform: platform(),
      hostname: hostname()
    })
  });
  await mkdir(ROOT, { recursive: true, mode: 0o700 });
  await writeFile(CONFIG, JSON.stringify({
    server,
    token: result.token,
    device: result.device,
    heartbeatIntervalSeconds: result.heartbeatIntervalSeconds
  }, null, 2), { mode: 0o600 });
  await chmod(ROOT, 0o700);
  await chmod(CONFIG, 0o600);
  process.stdout.write("Paired " + result.device.name + " with Clash of Codex.\n");
  process.stdout.write("Credentials saved to " + CONFIG + " with owner-only permissions.\n");
  process.stdout.write("This release reports runner presence; it does not yet execute repository commands.\n");
}

async function loadConfig() {
  const raw = await readFile(CONFIG, "utf8");
  const config = JSON.parse(raw);
  if (!config.server || !config.token || !config.device?.id) throw new Error("Runner configuration is invalid. Pair this device again.");
  return config;
}

async function ping(config) {
  return request(config.server + "/api/runtime/heartbeat", {
    method: "POST",
    headers: { Authorization: "Bearer " + config.token }
  });
}

async function watch() {
  const config = await loadConfig();
  let stopped = false;
  const stop = () => { stopped = true; };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  process.stdout.write("Runner heartbeat started for " + config.device.name + ". Press Ctrl+C to stop.\n");
  while (!stopped) {
    try {
      const result = await ping(config);
      process.stdout.write(new Date().toISOString() + " · online · " + result.device.name + "\n");
    } catch (error) {
      process.stderr.write(new Date().toISOString() + " · " + (error instanceof Error ? error.message : String(error)) + "\n");
      if (error instanceof Error && /invalid or revoked/i.test(error.message)) process.exitCode = 1;
    }
    if (!stopped) await new Promise((resolve) => setTimeout(resolve, Math.max(15, config.heartbeatIntervalSeconds || 30) * 1000));
  }
  process.stdout.write("Runner heartbeat stopped.\n");
}

async function main() {
  if (command === "pair") return pair();
  if (command === "ping") {
    const result = await ping(await loadConfig());
    process.stdout.write("Runner is online: " + result.device.name + "\n");
    return;
  }
  if (command === "watch") return watch();
  if (command === "logout") {
    await import("node:fs/promises").then(({ rm }) => rm(CONFIG, { force: true }));
    process.stdout.write("Local runner credentials removed. Revoke the device in the web app if it should no longer authenticate.\n");
    return;
  }
  help();
}
main().catch((error) => {
  process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
  process.exitCode = 1;
});
