/** Controller test in Chromium. Only the fight result and host callbacks are fixtures.
 * Run with CHROMIUM_EXECUTABLE=/path/to/chrome node scripts/qa-pit-career-v1.mjs.
 * Native match endings and the campaign writer are exercised in pit-campaign-career.test.mjs. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const roster = JSON.parse(readFileSync("app/game/data/pitCampaignRivals.json", "utf8"));
const portraits = new Map(roster.filter(row => row.tier === 1 || row.id === "campaign-yari").map(({ art }) => {
  const data = readFileSync("public" + art.portrait);
  assert.equal(createHash("sha256").update(data).digest("hex"), art.portraitSha256, art.portrait);
  return [art.portrait, data];
}));
assert.equal(portraits.size, 6);
const controller = `
  import { useState } from "react";
  import { createRoot } from "react-dom/client";
  import Career from "./app/game/PitCampaignCareer";
  import { defaultSave, SAVE_STORAGE_KEY } from "./app/game/save";
  import { settlePitCareerWin } from "./app/game/systems/pitCampaignCareerSave";

  const owner = "2026-11-20T06:34:12.993Z";
  let primary = defaultSave(owner);
  window.primary = mode => {
    if (mode === "absent") return localStorage.removeItem(SAVE_STORAGE_KEY);
    const save = mode === "foreign" ? defaultSave("2026-11-21T06:34:12.993Z") : primary;
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  };
  window.holdPlace = () => new Promise(resolve => {
    void navigator.locks.request("pit-career:" + owner, () => new Promise(release => {
      window.freePlace = release;
      resolve();
    }));
  });

  window.observed = { writes: [], exits: 0, backs: 0 };
  function Host() {
    const [completed, setCompleted] = useState(0);
    const campaign = {
      completed,
      onWin(index, rules) {
        const { writes } = window.observed;
        writes.push([index, rules]);
        if (index === 2 && writes.length === 3) return false;
        primary = settlePitCareerWin(primary, owner, index);
        window.primary("restore");
        setCompleted(index + 1);
        return true;
      },
    };
    return <Career owner={owner} campaign={campaign} onBack={() => window.observed.backs++}
      personal={{ name: "J1", baseFighterId: "jungle-hunter", loadout: { weaponIds: [] } }}
      pit={{ exitLabel: "Retour à la cité", onExit: () => window.observed.exits++ }} />;
  }
  createRoot(document.querySelector("main")).render(<Host />);
`;
const fight = `
  export default function PreparedFight({ narrativeEncounter, careerDuel, onCareerVerdict }) {
    const hp = careerDuel.remainingHealth ?? 100;
    return <section data-rival={narrativeEncounter.rightId} data-hp={hp}>
      <button onClick={() => onCareerVerdict(false, 0)}>Perdre</button>
      <button onClick={() => { onCareerVerdict(true, hp - 10); onCareerVerdict(true, hp - 10); }}>Gagner</button>
    </section>;
  }
`;
const bundle = await build({
  stdin: { contents: controller, loader: "tsx", resolveDir: process.cwd() },
  bundle: true, write: false, platform: "browser", target: "es2022", jsx: "automatic",
  outfile: "career.js", external: ["/game/*", "/assets/*"],
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [{ name: "career-verdict-fixture", setup(builder) {
    builder.onResolve({ filter: /^\.\/(PitCanvas|PitCampaignMelee)$/ }, args =>
      args.importer.endsWith("/PitCampaignCareer.tsx") ? { namespace: "prepared", path: args.path } : null);
    builder.onLoad({ filter: /.*/, namespace: "prepared" }, () =>
      ({ contents: fight, loader: "tsx", resolveDir: process.cwd() }));
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args =>
      ({ path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")) }));
  } }],
});
const files = new Map(bundle.outputFiles.map(file => [file.path.split("/").at(-1), file.contents]));
assert(files.has("career.js") && files.has("career.css"));
const html = '<!doctype html><html lang="fr"><meta charset="utf-8"><link rel="icon" href="data:,"><link rel="stylesheet" href="/career.css"><main></main><script src="/career.js"></script></html>';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 660 } });
  page.setDefaultTimeout(10_000);
  const errors = [], served = new Set();
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.route("**/*", route => {
    const { pathname, origin } = new URL(route.request().url());
    if (origin === "https://career.invalid") {
      if (pathname === "/") return route.fulfill({ contentType: "text/html", body: html });
      if (portraits.has(pathname)) {
        served.add(pathname);
        return route.fulfill({ contentType: "image/webp", body: portraits.get(pathname) });
      }
      const resource = files.get(pathname.slice(1));
      if (resource) return route.fulfill({ contentType: pathname.endsWith(".css") ? "text/css" : "application/javascript", body: Buffer.from(resource) });
    }
    errors.push(pathname);
    return route.abort();
  });
  const button = name => page.getByRole("button", { name, exact: true }).click();
  const phase = name => page.locator('[data-pit-career="' + name + '"]').waitFor();
  const reserve = () => button("Inscrire les participants");
  const primary = mode => page.evaluate(mode => window.primary(mode), mode);
  const admit = async () => {
    await phase("registered");
    await button("Entrer dans l’arène");
  };
  const enter = async () => {
    await phase("card");
    await page.locator("article img").evaluateAll(images => Promise.all(images.map(image => image.decode())));
    await reserve();
    await admit();
  };
  await page.goto("https://career.invalid/");
  await phase("card");
  await reserve();
  await page.getByRole("alert").filter({ hasText: /inaccessible/ }).waitFor();
  await primary("restore");
  await page.evaluate(() => window.holdPlace());
  await reserve();
  await page.getByRole("alert").filter({ hasText: /déjà inscrit/ }).waitFor();
  await page.evaluate(() => window.freePlace());
  await reserve();
  await phase("registered");
  await primary("foreign");
  await button("Entrer dans l’arène");
  await page.getByRole("alert").filter({ hasText: /autre campagne/ }).waitFor();
  assert.deepEqual(await page.evaluate(() => window.observed.writes), []);
  await primary("restore");
  await admit();
  await button("Perdre");
  await phase("lost");
  await button("Réessayer l’épreuve");
  await admit();
  await button("Gagner");
  await button("Voir ma carrière");
  await enter();
  await button("Gagner");
  await phase("between");
  await button("Se retirer…");
  await phase("withdraw");
  await button("Confirmer le retrait");
  await phase("card");
  assert.deepEqual(await page.evaluate(() => window.observed.writes), [[0, 1]]);
  await enter();
  for (const [leg, id] of ["campaign-nathi", "campaign-orek", "campaign-hesh"].entries()) {
    const fighter = page.locator('[data-rival="' + id + '"]');
    assert.equal(await fighter.getAttribute("data-hp"), String(100 - leg * 10));
    await button("Gagner");
    if (leg === 0) {
      await phase("between");
      await page.keyboard.press("Escape");
      await phase("withdraw");
      await button("Garder les places");
      await primary("absent");
      await button("Affronter le suivant");
      await page.getByRole("alert").filter({ hasText: /inaccessible/ }).waitFor();
      assert.match(await page.getByRole("status").innerText(), /90 PV/);
      assert.deepEqual(await page.evaluate(() => window.observed.writes), [[0, 1]]);
      await primary("restore");
    }
    if (leg < 2) await button("Affronter le suivant");
  }
  await button("Voir ma carrière");
  await enter();
  await button("Gagner");
  await phase("unsaved");
  assert.equal(await page.locator("[data-pit-career-exit]").count(), 0);
  await page.keyboard.press("Escape");
  await phase("leave");
  await button("Revenir à la sauvegarde");
  await button("Réessayer la sauvegarde");
  await phase("earned");
  assert.match(await page.getByRole("status").innerText(), /Gardien du seuil · \+10 honneur/);
  await button("Retour à la cité");
  await button("Voir ma carrière");
  await page.locator('article img[src*="campaign-yari"]').evaluate(image => image.decode());
  await page.locator("summary").click();
  await button("Rejouer le rang 1, Champion");
  await admit();
  await button("Gagner");
  await phase("earned");
  assert.match(await page.getByRole("status").innerText(), /Épreuve rejouée/);
  assert.deepEqual(await page.evaluate(() => window.observed), {
    writes: [[0, 1], [1, 1], [2, 1], [2, 1]], exits: 1, backs: 0,
  });
  assert.equal(served.size, 6);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ controller: "PitCampaignCareer", title: "Gardien du seuil", portraits: served.size,
    host: "fixture", fight: "prepared-verdict", registration: true, exclusive: true, withdrawal: true, retry: true, replayWithNoWrite: true, errors }));
} finally {
  await browser.close();
}
