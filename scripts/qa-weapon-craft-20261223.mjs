/** Real Chromium look at the workshop tree: pay, mount, reload, narrow screen.
 *   node scripts/qa-weapon-craft-20261223.mjs [--save <dir>]   (CHROMIUM_PATH) */
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import postcss from "postcss";
import tailwindcss from "@tailwindcss/postcss";

const root = fileURLToPath(new URL("../", import.meta.url)), at = process.argv.indexOf("--save");
const out = at < 0 ? await mkdtemp(path.join(tmpdir(), "weapon-craft-")) : path.resolve(process.argv[at + 1]);
await mkdir(out, { recursive: true });
const result = await build({ absWorkingDir: root, write: false, bundle: true, platform: "browser", jsx: "automatic", target: "es2022", format: "esm", logLevel: "silent",
  define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" }, external: ["/game/*", "/sprites/*", "/audio/*", "/fonts/*"], loader: { ".module.css": "local-css" },
  stdin: { contents: 'import "./tests/browser/weapon-craft-v1.fixture.tsx";', resolveDir: root, loader: "tsx" }, outfile: "host.js" });
const host = new Map(result.outputFiles.map(f => ["/" + path.basename(f.path), Buffer.from(f.contents)]));
const globals = (await postcss([tailwindcss()]).process(await readFile(path.join(root, "app/globals.css"), "utf8"), { from: path.join(root, "app/globals.css") })).css;
host.set("/globals.css", Buffer.from(globals));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? "/usr/bin/chromium", headless: true, args: ["--no-sandbox"] });
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 })).newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", route => {
    const name = new URL(route.request().url()).pathname;
    if (name === "/") return route.fulfill({ contentType: "text/html;charset=utf-8", body: '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/globals.css"><link rel="stylesheet" href="/host.css"><div id="root"></div><script type="module" src="/host.js"></script></html>' });
    return host.has(name) ? route.fulfill({ contentType: name.endsWith(".js") ? "text/javascript" : "text/css", body: host.get(name) }) : route.abort();
  });
  await page.goto("http://127.0.0.1:9733/");
  const rung = id => page.locator(`[data-craft-rung="${id}"]`), honor = () => page.locator("[data-craft-honor]").innerText();
  await page.screenshot({ path: path.join(out, "avant.png") });
  for (const id of ["power-1", "utility-1", "power-2"]) { await rung(id).getByRole("button").click(); await page.waitForSelector(`[data-craft-rung="${id}"][data-owned="true"]`); }
  assert.equal(await honor(), String(640 - 60 - 60 - 140));
  assert.match(await rung("utility-2").getByRole("button").textContent(), /démonter « Puissance »/);
  await page.screenshot({ path: path.join(out, "canon-ouvert.png") });
  await page.reload();
  assert.equal(await rung("power-2").getAttribute("data-owned"), "true");
  await page.getByRole("combobox").selectOption("wristblades");
  assert.match(await rung("power-2").getByRole("button").textContent(), /Première pièce requise/);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "horizontal overflow");
  for (const button of await page.locator("[data-craft-rung] button").all()) assert.ok((await button.boundingBox()).height >= 44);
  await page.screenshot({ path: path.join(out, "etroit.png"), fullPage: true });
  assert.deepEqual(errors, []);
  console.log("ARBRE DES ARMES OK ·", out);
} finally { await browser.close(); }
