import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir } from "node:fs/promises";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const bundle = await build({
  stdin: {
    contents: `
      import React, { useState } from "react";
      import { createRoot } from "react-dom/client";
      import HunterLookBasics from "./app/game/HunterLookBasics";
      const initial = {
        presetId: "alpha", bodyMorphId: "super", skinId: "ochre-mottle",
        biomaskId: "feral", dreadStyleId: "classic", dreadTintId: "obsidian",
        armorStyleId: "classic", armorTintId: "gunmetal", trophyAdornmentId: "none",
        chromaticsV113: { dreadHex: "#998833", maskDecalId: "clan-v133-biomask-hunting-glyph" },
        piecesV146: { dreads: { primary: "#ff0000", secondary: "#225588", accent: "#c9bc4e", light: null } },
      };
      const skinOptions = [{ id: "ochre-mottle", label: "Ocre moucheté" }, { id: "ashen-mottle", label: "Cendre froide" }];
      function Fixture() {
        const [appearance, setAppearance] = useState(initial);
        return <>
          <HunterLookBasics appearance={appearance} skinOptions={skinOptions} onChange={setAppearance}
            editorLinks={{ pieces: "#piece-editor" }} armorName="Armure Hunter" />
          <section id="piece-editor" tabIndex={-1}>Atelier des pièces</section>
        </>;
      }
      createRoot(document.getElementById("root")).render(<Fixture />);
    `,
    resolveDir: process.cwd(), loader: "tsx",
  },
  bundle: true, jsx: "automatic", platform: "browser", write: false, outfile: "wardrobe.js",
  loader: { ".module.css": "local-css" },
});
const server = createServer((req, res) => {
  if (req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/html;charset=utf-8" });
    res.end('<!doctype html><html lang="fr"><link rel="stylesheet" href="/wardrobe.css"><div id="root"></div><script src="/wardrobe.js"></script></html>');
    return;
  }
  const file = bundle.outputFiles.find(item => item.path.endsWith(req.url));
  res.writeHead(file ? 200 : 404, { "Content-Type": req.url.endsWith(".css") ? "text/css" : "text/javascript" });
  res.end(file?.contents);
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox"] });
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 795 } });
  await page.goto("http://127.0.0.1:" + server.address().port + "/");
  const panel = page.getByRole("region", { name: "Tenue du chasseur", exact: true });
  const control = label => panel.getByLabel(label, { exact: true });
  const color = control("Teinte des dreadlocks");
  await control("Coiffure").focus();
  await page.keyboard.press("Tab");
  assert.ok(await color.evaluate(el => document.activeElement === el));
  await page.keyboard.press("Tab");
  const restore = panel.getByRole("button", { name: "Rétablir la teinte de base des dreadlocks", exact: true });
  assert.ok(await restore.evaluate(el => document.activeElement === el));
  await page.keyboard.press("Enter");
  await restore.waitFor({ state: "hidden" });
  assert.ok(await color.evaluate(el => document.activeElement === el));
  await color.press("ArrowDown");
  assert.equal(await color.inputValue(), "umber");
  await control("Famille d’armure").press("ArrowDown");
  assert.equal(await control("Famille d’armure").inputValue(), "city");
  await control("Métal de l’armure").press("ArrowDown");
  assert.equal(await control("Métal de l’armure").inputValue(), "bronze");
  await control("Coiffure").press("ArrowDown");
  assert.equal(await control("Coiffure").inputValue(), "ringed");
  await control("Pigmentation de base").press("ArrowDown");
  assert.equal(await control("Pigmentation de base").inputValue(), "ashen-mottle");
  assert.match(await panel.getByText("biomask · hunting glyph", { exact: true }).innerText(), /hunting glyph/);
  await control("Biomask").press("Home");
  assert.equal(await control("Biomask").inputValue(), "");
  assert.match(await panel.getByRole("status").innerText(), /Annelées.*Cendre froide.*Visage découvert/);
  await panel.getByRole("link", { name: "Anneaux et plaques par pièce", exact: true }).press("Enter");
  await page.waitForFunction(() => document.activeElement.id === "piece-editor");
  await mkdir("outputs/qa-hunter-look", { recursive: true });
  await panel.screenshot({ path: "outputs/qa-hunter-look/wardrobe-keyboard.png" });
  console.log("PASS six native labels, Tab, ArrowDown, Home, restore-focus and anchor focus");
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
