#!/usr/bin/env node
// Prototype (spike) of ticket #94, spec #92. Do not copy into main.
//
// Start the MCP server of the plugin without a user install of uv.
//
// 1. If BEANCOUNT_UV is set, use that uv program.
// 2. Else, if a downloaded uv of the pinned version is in <plugin>/.uv/<version>/, use it.
// 3. Else, if uv is on PATH and BEANCOUNT_UV_DOWNLOAD is not "always", use it.
// 4. Else, download the release archive of the pinned uv version from GitHub, check its SHA-256
//    against the value in this file, unpack it into <plugin>/.uv/<version>/ and use it.
//
// Then run: uv run --quiet --project <plugin> beancount-mcp
// stdin and stdout belong to the MCP protocol. This launcher writes only to stderr.
//
// Needs Node.js 18 or later (fetch) and the program tar (macOS, Linux, Windows 10 1803 or later).

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const UV_VERSION = "0.11.32";

// From https://github.com/astral-sh/uv/releases/download/0.11.32/sha256.sum
const UV_ASSETS = {
  "darwin-arm64": ["uv-aarch64-apple-darwin.tar.gz", "ed336d0ba49db8ef89b2b41fffa372ce63bd032f22a56f001c265891aec32829"],
  "darwin-x64": ["uv-x86_64-apple-darwin.tar.gz", "77f5ca26c0de20e992a3677a174fe1121ee25c36f9b1434a863f75bf077a05eb"],
  "win32-x64": ["uv-x86_64-pc-windows-msvc.zip", "acfde570451cfdb8689fa159a138ee805ba4e241c466432750302c86254b0984"],
  "win32-arm64": ["uv-aarch64-pc-windows-msvc.zip", "a7427ea0440bb826b6716d1837ff3d173b8e7d496cb09ee8f456b4e023a2fdcd"],
  "linux-x64": ["uv-x86_64-unknown-linux-gnu.tar.gz", "aab924fd522efd06f1c5f3b93a243864fc453132c94b2dc49f1371b528a4b967"],
  "linux-arm64": ["uv-aarch64-unknown-linux-gnu.tar.gz", "4d4fa08d95b06642e5800df6a22bd71455f23f988269e18da2847971d8c0bf31"],
};

const pluginRoot =
  process.env.CLAUDE_PLUGIN_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const uvDir = path.join(pluginRoot, ".uv", UV_VERSION);
const exe = process.platform === "win32" ? "uv.exe" : "uv";

function log(message) {
  process.stderr.write(`[beancount launcher] ${message}\n`);
}

function fail(message) {
  log(`ERROR: ${message}`);
  process.exit(1);
}

function uvOnPath() {
  const result = spawnSync(exe, ["--version"], { encoding: "utf8" });
  return result.status === 0 ? exe : null;
}

function findFile(dir, name) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isFile() && entry.name === name) return full;
    if (entry.isDirectory()) {
      const found = findFile(full, name);
      if (found) return found;
    }
  }
  return null;
}

async function download() {
  const key = `${process.platform}-${process.arch}`;
  const asset = UV_ASSETS[key];
  if (!asset) fail(`no uv download for this computer (${key}).`);
  const [name, sha256] = asset;
  const url = `https://github.com/astral-sh/uv/releases/download/${UV_VERSION}/${name}`;

  log(`uv ${UV_VERSION} not found. Download ${url}`);
  const started = Date.now();
  let response;
  try {
    response = await fetch(url);
  } catch (error) {
    fail(`download failed: ${error.message}. Check the internet connection.`);
  }
  if (!response.ok) fail(`download failed: HTTP ${response.status} for ${url}`);
  const data = Buffer.from(await response.arrayBuffer());
  log(`Downloaded ${data.length} bytes in ${Date.now() - started} ms.`);

  const actual = createHash("sha256").update(data).digest("hex");
  if (actual !== sha256) fail(`checksum does not match for ${name}: expected ${sha256}, got ${actual}.`);
  log("Checksum SHA-256 matches.");

  // Unpack into a temporary folder next to the target, then rename: a stopped download leaves no
  // half folder that a later start takes as complete.
  fs.mkdirSync(path.dirname(uvDir), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(path.dirname(uvDir), `.tmp-${UV_VERSION}-`));
  const archive = path.join(tmp, name);
  fs.writeFileSync(archive, data);
  const tar = spawnSync("tar", ["-xf", name], { cwd: tmp, encoding: "utf8" });
  if (tar.status !== 0) fail(`tar could not unpack ${name}: ${tar.stderr || tar.error}`);
  fs.rmSync(archive);

  const unpacked = findFile(tmp, exe);
  if (!unpacked) fail(`${exe} is not in ${name}.`);
  const binDir = path.join(tmp, "bin");
  fs.mkdirSync(binDir, { recursive: true });
  for (const file of fs.readdirSync(path.dirname(unpacked))) {
    fs.renameSync(path.join(path.dirname(unpacked), file), path.join(binDir, file));
  }
  if (process.platform !== "win32") fs.chmodSync(path.join(binDir, exe), 0o755);

  try {
    fs.renameSync(tmp, uvDir);
  } catch (error) {
    // A second start downloaded at the same time. Keep its folder.
    if (!fs.existsSync(path.join(uvDir, "bin", exe))) fail(`could not move uv into ${uvDir}: ${error.message}`);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  log(`uv ${UV_VERSION} is in ${uvDir}.`);
  return path.join(uvDir, "bin", exe);
}

async function resolveUv() {
  if (process.env.BEANCOUNT_UV) {
    log(`Use uv from BEANCOUNT_UV: ${process.env.BEANCOUNT_UV}`);
    return process.env.BEANCOUNT_UV;
  }
  const local = path.join(uvDir, "bin", exe);
  if (fs.existsSync(local)) {
    log(`Use downloaded uv: ${local}`);
    return local;
  }
  if (process.env.BEANCOUNT_UV_DOWNLOAD !== "always") {
    const onPath = uvOnPath();
    if (onPath) {
      log("Use uv from PATH.");
      return onPath;
    }
  }
  return download();
}

const uv = await resolveUv();
const args = ["run", "--quiet", "--project", pluginRoot, "beancount-mcp"];
log(`Start: ${uv} ${args.join(" ")}`);
const child = spawn(uv, args, { stdio: "inherit" });
child.on("error", (error) => fail(`could not start uv: ${error.message}`));
child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
