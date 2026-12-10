import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import test from "node:test";
import { APP_ORIGIN, CSP, documentPolicy } from "../desktop/protocol.mjs";
import { installedDlcPreparationSteps } from "../scripts/prepare-installed-dlc.mjs";
const badlands = APP_ORIGIN + "/game/dlc/predator-badlands/index.html";
const prey = APP_ORIGIN + "/game/dlc/prey-1719/index.html";
const recoveredCampaignIds = [
  "predator-1987", "avp-2004-predator", "avpr-wolf", "the-predator-2018",
  "jim-hopper", "predator-2-1990", "killer-of-killers",
];
const recoveredDocuments = recoveredCampaignIds.map(id => APP_ORIGIN + "/game/dlc/" + id + "/index.html");

test("the desktop shell permits only the nine exact bundled campaign documents", () => {
  const values = documentPolicy(APP_ORIGIN + "/").split("; ").find(rule => rule.startsWith("frame-src ")).split(" ").slice(1);
  assert.deepEqual(values, [prey, badlands, ...recoveredDocuments]);
  for (const page of [APP_ORIGIN + "/pit-lab", APP_ORIGIN + "/dev", APP_ORIGIN + "/game/unknown.html",
    APP_ORIGIN + "/game/dlc/prey-1719/missing.html", ...recoveredDocuments.map(page => page.replace("index.html", "missing.html")),
    "https://game.example/", "yautja://other/"]) {
    assert.equal(documentPolicy(page), CSP, page);
  }
  for (const page of [prey, ...recoveredDocuments]) {
    const policy = documentPolicy(page);
    assert.ok(policy.includes("frame-ancestors 'self'"), page);
    assert.ok(policy.includes("frame-src 'none'"), page);
    assert.equal(policy.split("; ").find(rule => rule.startsWith("script-src ")), "script-src 'self'", page);
  }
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

test("local PREY recipes remain stamped and the preparation orchestrator respects hosted exclusions", async () => {
  const { DESKTOP_SOURCE_PATHS } = await import("../scripts/stamp-desktop-build.mjs");
  const source = readFileSync("dlc/prey-2022/tools/prepare-runtime.mjs", "utf8");
  for (const [, recipe] of source.matchAll(/from "\.\/([^"]+\.mjs)"/g)) {
    assert.ok(DESKTOP_SOURCE_PATHS.includes("dlc/prey-2022/tools/" + recipe), recipe);
  }
  const ignore = readFileSync(".vercelignore", "utf8").split(/\r?\n/);
  for (const id of ["prey-1719", ...recoveredCampaignIds]) {
    assert.ok(ignore.includes("/public/game/dlc/" + id + "/"), id);
  }
  assert.ok(ignore.includes("/dlc/prey-2022"));
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  for (const script of ["predev", "prebuild", "prebuild:desktop"]) assert.ok(pkg.scripts[script].includes("npm run dlc:prepare"), script);
  assert.equal(pkg.scripts["dlc:prepare"], "node scripts/prepare-installed-dlc.mjs");
  const localSteps = installedDlcPreparationSteps(process.cwd(), false);
  assert.deepEqual(localSteps.map(step => step.id), ["prey", "film-archives", "pit-packs"]);
  assert.equal(localSteps.find(step => step.id === "pit-packs").args[0], resolve("scripts/prepare-pit-dlc-web.mjs"));
  assert.equal(localSteps.find(step => step.id === "prey").args[0], resolve("dlc/prey-2022/tools/prepare-runtime.mjs"));
  assert.deepEqual(installedDlcPreparationSteps(process.cwd(), true).map(step => step.id), ["pit-packs"]);
  assert.equal(pkg.scripts["build:production"], "node scripts/build-production-v94.mjs");
});

test("desktop provenance stamps all current film roots, image overlays and every DLC preparation recipe", async () => {
  const { DESKTOP_SOURCE_PATHS } = await import("../scripts/stamp-desktop-build.mjs");
  const catalogue = JSON.parse(readFileSync("app/game/data/archiveDlcCatalogue.json", "utf8"));
  for (const pack of catalogue) {
    assert.ok(DESKTOP_SOURCE_PATHS.includes(pack.sourceRoot), pack.id);
    for (const overlay of pack.assetOverlays ?? []) assert.ok(DESKTOP_SOURCE_PATHS.includes(overlay.sourceRoot), overlay.sourceRoot);
  }
  for (const step of installedDlcPreparationSteps(process.cwd(), false)) assert.ok(DESKTOP_SOURCE_PATHS.includes(relative(process.cwd(), step.args[0])), step.id);
  assert.ok(DESKTOP_SOURCE_PATHS.includes("scripts/prepare-installed-dlc.mjs"));
  assert.ok(DESKTOP_SOURCE_PATHS.includes("dlc/the-pit/packs"));
  const source = readFileSync("scripts/prepare-archive-dlc-runtime.mjs", "utf8");
  for (const [, helper] of source.matchAll(/from "\.\/lib\/([^"\n]+\.mjs)"/g)) assert.ok(DESKTOP_SOURCE_PATHS.includes("scripts/lib/" + helper), helper);
});
