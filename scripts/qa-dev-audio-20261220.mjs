// Exercise the real /dev component with local files only. The Web Audio pass
// detects damaged streams even if a media element accepts their header.
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { build } from "esbuild";

const manifest = JSON.parse(await readFile("public/audio/manifest.json","utf8"));
const files = new Map(manifest.entries.flatMap(r => r.sources.map(s => [s.url, s])));
const bundle = await build({
  stdin: {resolveDir:process.cwd(), contents:[
    'import React from "react";',
    'import {createRoot} from "react-dom/client";',
    'import Panel from "./app/dev/progress-panel";',
    'createRoot(document.getElementById("panel")).render(React.createElement(Panel));',
  ].join("\n")},
  bundle:true, write:false, outdir:"out", jsx:"automatic", loader:{".css":"local-css"},
});
const browser = await chromium.launch({args:["--autoplay-policy=no-user-gesture-required"]});
try {
  const page = await browser.newPage({viewport:{width:390,height:844}});
  const failures = [];
  page.on("pageerror", e => failures.push(e.message));
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    const item = files.get(url.pathname + url.search);
    if (item) return route.fulfill({contentType:item.mime, body:await readFile("public" + url.pathname)});
    if (url.pathname === "/") return route.fulfill({contentType:"text/html", body:'<!doctype html><meta charset="utf-8"><div id="panel"></div>'});
    return route.abort();
  });
  await page.goto("http://localhost/");
  for (const file of bundle.outputFiles) {
    if (file.path.endsWith(".css")) await page.addStyleTag({content:file.text});
    if (file.path.endsWith(".js")) await page.addScriptTag({content:file.text});
  }
  await page.selectOption("[data-progress-domain]", "Audio");
  const selector = page.locator("[data-progress-cue]");
  const player = page.locator("[data-progress-audio] audio");
  assert.equal(await selector.locator("option").count(), 81);
  let played = 0;
  for (const {folder, sources:[source], category} of manifest.entries) {
    await selector.selectOption(folder);
    await page.waitForFunction(url => document.querySelector("audio")?.getAttribute("src") === url, source.url);
    const info = await player.evaluate(async audio => {
      if (!audio.paused) throw Error("Unexpected autoplay");
      const context = new OfflineAudioContext(1, 1, 24000);
      const bytes = await (await fetch(audio.src)).arrayBuffer();
      const buffer = await context.decodeAudioData(bytes);
      await audio.play();
      audio.pause();
      return {duration:buffer.duration, loop:audio.loop, width:audio.offsetWidth};
    });
    assert.ok(info.duration > 0 && info.width > 0 && info.width <= 390, folder);
    assert.equal(info.loop, category !== "sfx", folder);
    played++;
  }
  await page.selectOption("[data-progress-domain]", "Temple");
  assert.equal(await player.count(), 0);
  assert.deepEqual(failures, []);
  console.log("AUDIO_DEV", JSON.stringify({played, version:manifest.version, failures}));
} finally {
  await browser.close();
}
