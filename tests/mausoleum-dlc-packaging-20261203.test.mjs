import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { APP_ORIGIN, CSP, documentPolicy } from "../desktop/protocol.mjs";
const badlands = APP_ORIGIN + "/game/dlc/predator-badlands/index.html";
const prey = APP_ORIGIN + "/game/dlc/prey-1719/index.html";

test("the desktop shell permits only the two exact bundled campaign documents", () => {
  const values = documentPolicy(APP_ORIGIN + "/").split("; ").find(rule => rule.startsWith("frame-src ")).split(" ").slice(1);
  assert.deepEqual(values, [prey, badlands]);
  for (const page of [APP_ORIGIN + "/pit-lab", APP_ORIGIN + "/dev", APP_ORIGIN + "/game/unknown.html",
    APP_ORIGIN + "/game/dlc/prey-1719/missing.html", "https://game.example/", "yautja://other/"]) {
    assert.equal(documentPolicy(page), CSP, page);
  }
  assert.ok(documentPolicy(prey).includes("frame-ancestors 'self'"));
  assert.ok(documentPolicy(prey).includes("script-src 'self';"));
});

test("Badlands original inline scripts match every allowed SHA256 without a global inline grant", () => {
  const html = readFileSync("public/game/dlc/predator-badlands/index.html", "utf8");
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1]);
  assert.equal(scripts.length, 4);
  const hashes = scripts.map(source => "'sha256-" + createHash("sha256").update(source).digest("base64") + "'");
  const policy = documentPolicy(badlands);
  assert.deepEqual(policy.split("; ").find(rule => rule.startsWith("script-src ")).split(" ").slice(2), hashes);
  assert.ok(policy.includes("frame-ancestors 'self'"));
  assert.ok(policy.includes("frame-src 'none'"));
  assert.ok(!policy.split("; ").find(rule => rule.startsWith("script-src ")).includes("'unsafe-inline'"));
  for (const source of scripts) {
    const changed = "'sha256-" + createHash("sha256").update(source + "\n").digest("base64") + "'";
    assert.ok(!policy.includes(changed));
  }
  assert.ok(!CSP.includes("sha256-"));
});

test("local PREY build inputs include every runtime insertion recipe in the desktop source stamp", async () => {
  const { DESKTOP_SOURCE_PATHS } = await import("../scripts/stamp-desktop-build.mjs");
  const source = readFileSync("dlc/prey-2022/tools/prepare-runtime.mjs", "utf8");
  for (const [, recipe] of source.matchAll(/from "\.\/([^"]+\.mjs)"/g)) {
    assert.ok(DESKTOP_SOURCE_PATHS.includes("dlc/prey-2022/tools/" + recipe), recipe);
  }
  const ignore = readFileSync(".vercelignore", "utf8");
  assert.ok(ignore.split(/\r?\n/).includes("/public/game/dlc/prey-1719/"));
  assert.ok(ignore.split(/\r?\n/).includes("/dlc/prey-2022"));
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  for (const script of ["predev", "prebuild", "prebuild:desktop"]) assert.ok(pkg.scripts[script].includes("dlc/prey-2022/tools/prepare-runtime.mjs"));
  assert.equal(pkg.scripts["build:production"], "node scripts/build-production-v94.mjs");
});
