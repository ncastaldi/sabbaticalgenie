#!/usr/bin/env node
// start-standalone.mjs
//
// Starts the production build exactly as the Docker image does: the minimal
// .next/standalone/server.js, with the static assets copied beside it.
// `output: "standalone"` leaves .next/static and public/ out of that folder
// (they are meant for a CDN), so without this copy the server returns 404 for
// every CSS and JS file. The Dockerfile does the same copy.
//
// Used by Playwright's webServer (playwright.config.ts). Run `pnpm build`
// first. PORT and HOSTNAME are read by server.js itself.
//
// Cross-platform: plain Node, no shell commands.

import { cpSync, existsSync } from "node:fs";
import { spawn } from "node:child_process";

const standalone = ".next/standalone";

if (!existsSync(`${standalone}/server.js`)) {
  console.error("start-standalone: no build found. Run `pnpm build` first.");
  process.exit(1);
}

cpSync(".next/static", `${standalone}/.next/static`, { recursive: true });
cpSync("public", `${standalone}/public`, { recursive: true });

const server = spawn(process.execPath, ["server.js"], {
  cwd: standalone,
  stdio: "inherit",
  env: process.env,
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.kill(signal));
}
server.on("exit", (code) => process.exit(code ?? 0));
