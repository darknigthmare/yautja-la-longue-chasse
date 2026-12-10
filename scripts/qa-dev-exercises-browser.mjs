import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright-core";

const origin = new URL(process.env.DEV_EXERCISES_ORIGIN ?? "http://127.0.0.1:4194");
assert.equal(origin.hostname, "127.0.0.1");
const selectedCases = new Set((process.env.DEV_EXERCISES_CASES ?? "").split(",").map(value => value.trim()).filter(Boolean));
const output = resolve(process.env.DEV_EXERCISES_OUTPUT ?? "outputs/qa-dev-exercises");
await mkdir(output, { recursive: true });
const log = createWriteStream(resolve(output, "next.log"));
const server = process.env.DEV_EXERCISES_EXTERNAL_SERVER === "1" ? null :
  spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack", "--hostname", origin.hostname, "--port", origin.port], {
    env: { ...process.env, YAUTJA_NEXT_DIST_DIR: ".next-dev-exercises" },
  });
server?.stdout.pipe(log, { end: false });
server?.stderr.pipe(log, { end: false });
const report = { checks: [], failures: [], errors: [], storageWrites: [] };
let browser;

async function ready() {
  for (let attempt = 0; attempt < 180; attempt++) {
    if (server && server.exitCode !== null) throw new Error("Next s’est arrêté avant le chargement de /dev.");
    try {
      if ((await fetch(new URL("/dev", origin), { signal: AbortSignal.timeout(3000) })).ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error("Le banc /dev n’a pas répondu.");
}

try {
  await ready();
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce",
    storageState: { cookies: [], origins: [{ origin: origin.origin, localStorage: [
      { name: "qa.campagne-existante", value: "à conserver" },
      { name: "yautja.isles.profile.v1", value: "profil des Îles existant" },
    ] }] },
  });
  await context.exposeBinding("observeDevStorage", (_source, change) => { report.storageWrites.push(change); });
  await context.addInitScript(() => {
    if (location.pathname !== "/dev") return;
    for (const method of ["setItem", "removeItem", "clear"]) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (...args) {
        void window.observeDevStorage({ method, key: args[0] });
        return original.apply(this, args);
      };
    }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(25000);
  let running = "";
  page.on("pageerror", error => { report.errors.push({ running, message: error.message }); });
  const run = async (name, test) => {
    if (selectedCases.size && !selectedCases.has(name)) return;
    running = name;
    try {
      await test();
      report.checks.push(name);
      console.log("DEV_EXERCISES", name);
    } catch (error) {
      report.failures.push({ name, message: error.stack });
      const scene = await page.locator("[data-dev-session]").innerText({ timeout: 250 }).catch(() => "");
      console.error(error, scene.slice(0, 3200));
      await page.screenshot({ path: resolve(output, name + ".png") }).catch(() => {});
    }
  };
  const open = async id => {
    await page.goto(new URL("/dev?lieu=" + id, origin).href, { waitUntil: "domcontentloaded" });
    await page.locator('[data-dev-session="' + id + '"][data-dev-interactive="true"]').waitFor({ timeout: 100000 });
  };
  async function walkWarp(field, tag, target) {
    const at = Number(await field.getAttribute("data-" + tag + "-position"));
    const direction = at < target ? "right" : "left";
    for (let step = 0; step < Math.abs(at - target); step++) {
      await field.locator('[data-' + tag + '-walk="' + direction + '"]').click();
    }
    assert.equal(Number(await field.getAttribute("data-" + tag + "-position")), target);
  }
  async function testWarpEncounter(branch, approach, commands, trophy) {
    await page.getByRole("button", { name: "Engager le voyage" }).click();
    const encounter = page.locator('[data-warp-encounter="' + branch + '"]');
    const action = kind => encounter.locator('[data-encounter-action="' + kind + '"]');
    await encounter.waitFor();
    assert.equal(await action("engage").isDisabled(), true);
    await walkWarp(encounter, "encounter", approach);
    await action("engage").click();
    assert.equal(await encounter.getAttribute("data-encounter-phase"), "fight");
    for (const command of commands) {
      if (command === "ArrowDown") {
        await encounter.getByRole("group", { name: "Couloirs de la trouée" }).press(command);
        assert.equal(await encounter.getAttribute("data-encounter-lane"), "0");
      } else {
        await encounter.locator('[data-encounter-move="' + command + '"]').click();
      }
    }
    assert.equal(await encounter.getAttribute("data-encounter-phase"), "recover");
    await encounter.screenshot({ path: resolve(output, "warp-" + branch + "-champion.png") });
    assert.equal(await action("recover").isDisabled(), true);
    await walkWarp(encounter, "encounter", approach + 1);
    await action("recover").click();
    assert.equal(await action("return").isDisabled(), true);
    await walkWarp(encounter, "encounter", 0);
    await action("return").click();
    const register = page.locator('[data-warp-encounter-register="' + branch + '"]');
    await register.waitFor();
    assert.match(await register.innerText(), trophy);
    assert.equal(await page.locator("[data-warp-epochs-v165]").getAttribute("data-warp-trip"), "none");
    await register.screenshot({ path: resolve(output, "warp-" + branch + "-trophee.png") });
  }
  await run("catalogue-et-sortie-f8", async () => {
    await page.goto(new URL("/dev", origin).href);
    await page.locator('[data-dev-category="exercises"]').click();
    assert.ok(await page.locator("[data-dev-card]").count() >= 28);
    await page.locator('[data-dev-launch="dev-earth-field"]').waitFor();
    await page.locator('[data-dev-launch="dev-mounts-expeditions"]').waitFor();
    await page.locator('[data-dev-launch="dev-warp-w05"]').waitFor();
    await page.locator('[data-dev-launch="dev-warp-wgb"]').waitFor();
    await page.locator('[data-dev-launch="dev-warp-w04"]').waitFor();
    await page.locator('[data-dev-launch="dev-queen-descent"]').waitFor();
    await page.locator("[data-dev-search]").fill("Smart Disc");
    assert.equal(await page.locator("[data-dev-card]").count(), 3);
    await page.locator('[data-dev-launch="dev-forge"]').click();
    await page.locator("[data-dev-walkthrough] summary").click();
    assert.equal(await page.locator("[data-dev-walkthrough] li").count(), 2);
    await page.keyboard.press("F8");
    await page.locator("[data-dev-catalogue]").waitFor();
    await page.waitForFunction(() => document.activeElement?.getAttribute("data-dev-launch") === "dev-forge");
    assert.equal(new URL(page.url()).searchParams.has("lieu"), false);
    assert.equal(await page.locator('[data-dev-launch="dev-forge"]').evaluate(node => node === document.activeElement), true);
  });
  await run("achat-et-conduite-vehicule", async () => {
    await open("dev-vehicles");
    const garage = page.locator("[data-mobility-garage]");
    await garage.getByRole("button", { name: /Confirmer l’échange · 420/ }).click();
    await garage.locator('[data-mobility-owned-count="1"]').waitFor();
    assert.match(await garage.innerText(), /80\s*marques de clan/);
    const delivery = garage.getByRole("button", { name: "Prendre le contrat des Forges", exact: true });
    const available = await delivery.count() > 0;
    await (available ? delivery : garage.getByRole("button", { name: "Sortir sur l’aire", exact: true })).click();
    const yard = garage.locator(available ? '[data-mobility-yard][data-route="forge-delivery"]' : "[data-mobility-yard]");
    await yard.waitFor();
    await yard.getByRole("button", { name: "Reprendre la conduite", exact: true }).click();
    await yard.and(page.locator('[data-paused="false"]')).waitFor();
    const before = Number(await yard.getAttribute("data-x"));
    await yard.getByRole("img").focus();
    await page.keyboard.down("ArrowUp");
    try {
      await page.waitForFunction(before => Number(document.querySelector("[data-mobility-yard]")?.getAttribute("data-x")) > before + 5, before);
    } finally { await page.keyboard.up("ArrowUp"); }
    await page.locator("[data-dev-reset]").click();
    await garage.locator('[data-mobility-owned-count="0"]').waitFor();
  });
  await run("registre-des-montures", async () => {
    await open("dev-mounts");
    await page.locator('[data-mobility-model="kha_rha"]').click();
    await page.locator("[data-mount-recruitment]").or(page.getByRole("button", { name: /épreuve|confiance/i }).first()).first().waitFor();
  });
  await run("apparence-monture-en-chevauchee", async () => {
    await open("dev-mount-tournament");
    await page.locator('[data-mobility-model="kha_rha"]').click();
    const panel = page.locator('[data-mount-recruited="kha_rha"]');
    const editor = panel.locator("[data-animal-appearance-editor]");
    const preview = editor.locator("[data-animal-appearance-preview]");
    await editor.getByText("Personnaliser", { exact: true }).click();
    await page.waitForFunction(() => document.querySelector("[data-animal-appearance-preview]")?.height === 192);
    const original = await preview.evaluate(canvas => canvas.toDataURL());
    await editor.getByLabel("Teinter le pelage").check();
    await editor.getByLabel("Couleur du pelage").fill("#684c9e");
    await editor.getByLabel("Motif", { exact: true }).selectOption("spots");
    await editor.getByLabel("Teinter le harnais").check();
    await editor.getByLabel("Couleur du harnais").fill("#63c6ad");
    await page.waitForFunction(before => {
      const canvas = document.querySelector("[data-animal-appearance-preview]");
      return canvas?.height === 192 && canvas.toDataURL() !== before;
    }, original);
    await editor.getByRole("button", { name: "Enregistrer l’apparence", exact: true }).click();
    const painted = await preview.evaluate(canvas => canvas.toDataURL());
    await panel.locator('[data-mount-ride-start="ready"]').click();
    const yard = page.locator("[data-mount-ride-yard]");
    await yard.waitFor();
    await page.waitForFunction(expected =>
      document.querySelector("[data-mount-ride-yard] [data-mount-portrait]")?.getAttribute("href") === expected, painted);
    await yard.getByRole("button", { name: "Reprendre la chevauchée", exact: true }).click();
    const started = Number(await yard.getAttribute("data-x"));
    await yard.getByRole("img").focus();
    await page.keyboard.down("ArrowUp");
    try {
      await page.waitForFunction(before => Number(document.querySelector("[data-mount-ride-yard]")?.getAttribute("data-x")) > before + 5, started);
    } finally { await page.keyboard.up("ArrowUp"); }
    assert.equal(await yard.locator("[data-mount-portrait]").getAttribute("href"), painted);
    await page.screenshot({ path: resolve(output, "monture-personnalisee-en-chevauchee.png") });
  });
  await run("montures-vol-et-galeries", async () => {
    await open("dev-mount-terrain");
    const yard = page.locator("[data-mount-ride-yard]");
    const pause = yard.getByRole("button", { name: "Pause et enregistrer", exact: true });
    const resume = yard.getByRole("button", { name: "Reprendre la chevauchée", exact: true });
    const ride = async (id, arena) => {
      await page.locator('[data-mobility-model="' + id + '"]').click();
      const panel = page.locator('[data-mount-recruited="' + id + '"]');
      await panel.locator('[data-mount-ride-start="ready"]').click();
      await yard.and(page.locator('[data-mount-ride-arena="' + arena + '"]')).waitFor();
      await resume.click();
    };
    const holdUntil = async (keys, condition) => {
      for (const key of keys) await page.keyboard.down(key);
      try { await page.waitForFunction(condition); }
      finally { for (const key of keys) await page.keyboard.up(key); }
    };

    await ride("razorwing", "razorwing-cliffs");
    assert.match(await yard.locator("[data-mount-portrait]").getAttribute("href"), /46_razorwing\.webp$/);
    await holdUntil(["ArrowUp", "Shift"], () => {
      const scene = document.querySelector("[data-mount-ride-yard]");
      return Number(scene?.dataset.altitude) >= 18 && Number(scene?.dataset.checkpoint) >= 1;
    });
    await pause.click();
    assert.ok(Number(await yard.getAttribute("data-altitude")) >= 18);
    assert.equal(await yard.getAttribute("data-paused"), "true");
    const flightTick = await yard.getAttribute("data-tick");
    await page.screenshot({ path: resolve(output, "monture-razorwing-vol.png") });
    await resume.click();
    await page.waitForFunction(tick => Number(document.querySelector("[data-mount-ride-yard]")?.dataset.tick) > tick + 5, Number(flightTick));
    await yard.getByRole("button", { name: "Interrompre et récupérer la monture", exact: true }).click();
    await yard.getByRole("button", { name: "Confirmer", exact: true }).click();
    await page.locator('[data-mount-ride-report="recovered"]').waitFor();

    await ride("burrow_wyrm_mount", "wyrm-galleries");
    assert.match(await yard.locator("[data-mount-portrait]").getAttribute("href"), /48_burrow_wyrm_mount\.webp$/);
    await holdUntil(["e"], () => document.querySelector("[data-mount-ride-yard]")?.dataset.burrowed === "true");
    await holdUntil(["ArrowUp"], () => Number(document.querySelector("[data-mount-ride-yard]")?.dataset.checkpoint) === 1);
    await pause.click();
    assert.equal(await yard.getAttribute("data-burrowed"), "true");
    await resume.click();
    await holdUntil(["e"], () => document.querySelector("[data-mount-ride-yard]")?.dataset.burrowed === "false");
    await pause.click();
    await yard.locator("[data-mount-opening]").waitFor();
    await page.screenshot({ path: resolve(output, "monture-wyrm-emergence.png") });
  });
  await run("monture-escorte-sous-terre", async () => {
    await open("dev-mount-terrain");
    await page.locator('[data-mobility-model="burrow_wyrm_mount"]').click();
    await page.locator("[data-mount-escort-start]").click();
    const yard = page.locator('[data-mount-ride-arena="wyrm-escort"]');
    const guide = yard.locator("[data-wyrm-guide]");
    const status = yard.locator("[data-wyrm-guide-status]");
    const resume = yard.getByRole("button", { name: "Reprendre la chevauchée", exact: true });
    const pause = yard.getByRole("button", { name: "Pause et enregistrer", exact: true });
    await yard.waitFor();
    const start = await guide.getAttribute("transform");
    const holdUntil = async (keys, condition, timeout = 25000) => {
      for (const key of keys) await page.keyboard.down(key);
      try { await page.waitForFunction(condition, undefined, { timeout }); }
      finally { for (const key of keys) await page.keyboard.up(key); }
    };
    await resume.click();
    await holdUntil(["ArrowUp"], () => Number(document.querySelector('[data-mount-ride-arena="wyrm-escort"]')?.dataset.x) >= 352);
    await holdUntil(["Space"], () => document.querySelector('[data-mount-ride-arena="wyrm-escort"]')?.dataset.checkpoint === "1");
    await holdUntil(["e"], () => document.querySelector('[data-mount-ride-arena="wyrm-escort"]')?.dataset.burrowed === "true");
    await holdUntil(["ArrowUp"], () => document.querySelector('[data-mount-ride-arena="wyrm-escort"]')?.dataset.checkpoint === "2");
    await holdUntil(["Space"], () => Math.abs(Number(document.querySelector('[data-mount-ride-arena="wyrm-escort"]')?.dataset.speed)) < 6);
    await holdUntil(["e"], () => document.querySelector("[data-wyrm-guide-status]")?.textContent === "Attend le signal");
    await yard.locator("[data-mount-opening]").waitFor();
    assert.equal(await guide.getAttribute("transform"), start);
    await page.waitForFunction(tick => Number(document.querySelector('[data-mount-ride-arena="wyrm-escort"]')?.dataset.tick) >= tick + 4, Number(await yard.getAttribute("data-tick")));
    await holdUntil(["e"], () => document.querySelector("[data-wyrm-guide-status]")?.textContent === "Traverse le tunnel");
    await pause.click();
    assert.equal(await status.innerText(), "Traverse le tunnel");
    assert.equal(await yard.getAttribute("data-checkpoint"), "2");
    const tick = await yard.getAttribute("data-tick");
    const crossing = await guide.getAttribute("transform");
    await page.waitForTimeout(180);
    assert.equal(await yard.getAttribute("data-tick"), tick);
    assert.equal(await guide.getAttribute("transform"), crossing);
    await page.screenshot({ path: resolve(output, "monture-guide-traversee.png") });
    await resume.click();
    await page.waitForFunction(() => document.querySelector("[data-wyrm-guide-status]")?.textContent === "À l’abri");
    assert.notEqual(await guide.getAttribute("transform"), start);
    assert.equal(await yard.getAttribute("data-checkpoint"), "3");
    await holdUntil(["ArrowDown"], () => Number(document.querySelector('[data-mount-ride-arena="wyrm-escort"]')?.dataset.x) <= 165, 80000);
    await holdUntil(["Space"], () => document.querySelector('[data-mount-ride-arena="wyrm-escort"]')?.dataset.passed === "true");
    await yard.getByRole("button", { name: "Quitter la selle au refuge", exact: true }).click();
    const report = page.locator('[data-mount-ride-report="passed"]');
    await report.waitFor();
    assert.match(await report.innerText(), /Passage du guide.*BOND \+4/);
  });
  await run("forge-deux-armes-deux-paliers", async () => {
    await open("dev-forge");
    await page.getByRole("tab", { name: "Réparations", exact: true }).click();
    const stock = page.locator("[data-forge-repair-stock]");
    const started = Number(await stock.getAttribute("data-forge-repair-stock"));
    for (const [id, cost] of [["plasma-caster", 10], ["smart-disc", 10]]) {
      const before = Number(await stock.getAttribute("data-forge-repair-stock"));
      await page.locator("[data-forge-weapon-select]").selectOption(id);
      for (let level = 1; level <= 2; level++) {
        for (const part of ["bone", "tissue"]) {
          const material = page.locator('[data-forge-weapon-material="' + part + '"]');
          const individual = await material.locator('option[value]:not([value=""]):not([value="combined-lots"]):not([disabled])').first().getAttribute("value");
          assert(individual);
          await material.selectOption(individual);
        }
        await page.locator("[data-forge-weapon-apply]").click();
        await page.locator('[data-forge-weapon-level="' + level + '"][data-forge-weapon-id="' + id + '"]').waitFor();
      }
      assert.equal(Number(await stock.getAttribute("data-forge-repair-stock")), before - cost);
    }
    await page.locator("[data-dev-forge-hunt]").click();
    await page.locator('[data-dev-stage="hunt"] canvas').first().waitFor();
    await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click();
    await page.locator("[data-dev-reset]").click();
    await page.getByRole("tab", { name: "Réparations", exact: true }).click();
    assert.equal(Number(await stock.getAttribute("data-forge-repair-stock")), started);
  });
  await run("forge-repartie-entre-quatre-especes", async () => {
    await open("dev-forge-lots");
    await page.locator('[data-dev-forge-preview] [data-rig-version="3"]').waitFor();
    await page.getByRole("tab", { name: "Réparations", exact: true }).click();
    const stock = page.locator("[data-forge-repair-stock]");
    assert.equal(Number(await stock.getAttribute("data-forge-repair-stock")), 10);
    await page.locator("[data-forge-weapon-select]").selectOption("plasma-caster");
    for (let level = 1; level <= 2; level++) {
      for (const part of ["bone", "tissue"]) {
        await page.locator('[data-forge-weapon-material="' + part + '"]').selectOption("combined-lots");
      }
      await page.locator("[data-forge-weapon-apply]").click();
      await page.locator('[data-forge-weapon-level="' + level + '"][data-forge-weapon-id="plasma-caster"]').waitFor();
    }
    assert.equal(Number(await stock.getAttribute("data-forge-repair-stock")), 0);
  });
  await run("fjord-et-second-voyage-forteresse", async () => {
    await open("dev-warp");
    const depart = page.getByRole("button", { name: "Engager le voyage", exact: true });
    await depart.click();
    const fjord = page.locator("[data-warp-fjord]");
    await walkWarp(fjord, "fjord", 4);
    await fjord.locator('[data-fjord-enter="quai"]').click();
    await walkWarp(fjord, "fjord", 11);
    await fjord.locator("[data-fjord-observe]").click();
    await walkWarp(fjord, "fjord", 4);
    await fjord.locator('[data-fjord-enter="grotte"]').click();
    await walkWarp(fjord, "fjord", 0);
    await fjord.locator("[data-fjord-report]").click();
    await page.locator("[data-warp-fjord-register]").waitFor();
    await depart.click();
    const fortress = page.locator("[data-warp-fortress]");
    await fortress.waitFor();
    await walkWarp(fortress, "fortress", 4);
    await fortress.locator('[data-fortress-act="sounded"]').click();
    await walkWarp(fortress, "fortress", 8);
    await fortress.locator('[data-fortress-act="entered"]').click();
    await walkWarp(fortress, "fortress", 14);
    await fortress.locator('[data-fortress-act="copied"]').click();
    await walkWarp(fortress, "fortress", 0);
    await fortress.locator('[data-fortress-act="returned"]').click();
    await page.locator("[data-warp-fortress-register]").waitFor();
  });
  const testWarpContract = async (branch, route) => {
    const launch = page.locator('[data-warp-contract-start="' + branch + '"]');
    await launch.click();
    const scene = page.locator('[data-warp-contract="' + branch + '"]');
    await scene.waitFor();
    const title = await scene.locator("h4").innerText();
    await scene.getByRole("group", { name: "Terrain du contrat Warp" }).press("ArrowRight");
    assert.equal(await scene.getAttribute("data-warp-contract-position"), "1:1");
    assert.equal(await scene.locator('[data-warp-contract-order="return"]').isDisabled(), true);
    for (const order of route.slice(1, -1)) {
      await scene.locator('[data-warp-contract-order="' + order + '"]').click();
    }
    assert.equal(await scene.getAttribute("data-warp-contract-observations"), "2");
    assert.equal(await scene.getAttribute("data-warp-contract-position"), "0:1");
    await scene.screenshot({ path: resolve(output, branch + "-contrat-warp.png") });
    await scene.locator('[data-warp-contract-order="return"]').click();
    const book = page.locator('[data-warp-contract-reports="' + branch + '"]');
    await book.locator("summary").click();
    const receipts = book.locator("[data-warp-contract-archived]");
    assert.equal(await receipts.count(), 1);
    assert.match(await receipts.first().innerText(), /warp-trip-3/);
    assert.equal(await page.locator("[data-warp-epochs-v165]").getAttribute("data-warp-return"), "utilisee");

    await launch.click();
    assert.equal(await scene.getAttribute("data-warp-contract-serial"), "2");
    assert.notEqual(await scene.locator("h4").innerText(), title);
    await page.getByRole("button", { name: "Repli d’urgence (retour réservé)", exact: true }).click();
    assert.equal(await receipts.count(), 1);
  };
  await run("port-de-1715-releve-et-retour", async () => {
    await open("dev-warp-w03");
    await page.getByRole("button", { name: "Engager le voyage", exact: true }).click();
    const harbor = page.locator("[data-warp-harbor]");
    await harbor.waitFor();
    assert.equal(await harbor.locator("[data-harbor-action=observed]").isDisabled(), true);
    await walkWarp(harbor, "harbor", 4);
    await harbor.locator("[data-harbor-action=observed]").click();
    await walkWarp(harbor, "harbor", 13);
    await harbor.locator("[data-harbor-action=copied]").click();
    await walkWarp(harbor, "harbor", 0);
    await harbor.locator("[data-harbor-action=returned]").click();
    const report = page.locator("[data-warp-harbor-register]");
    await report.waitFor();
    assert.match(await report.innerText(), /Relevé par le quai principal/);
    assert.equal(await page.locator("[data-warp-epochs-v165]").getAttribute("data-warp-return"), "utilisee");
    await testWarpEncounter("W-03", 7, ["guard", "lower", "attack", "raise", "raise", "attack", "lower", "attack"], /Plaque de la chaloupe/);
    await testWarpContract("W-03", ["forward","forward","wait","up","forward","cover","forward","inspect","forward","down","down","forward","forward","wait","inspect","back","back","back","back","back","up","back","back","return"]);
  });
  await run("ouvertures-w02-et-tantalus", async () => {
    for (const [id, target] of [["dev-warp-w02", "W-02"], ["dev-warp-tantalus", "warp-tantalus-2204"]]) {
      await open(id);
      await page.getByRole("button", { name: "Engager le voyage", exact: true }).click();
      await page.locator('[data-warp-branch="' + target + '"][data-warp-return="reservee"]').waitFor();
    }
  });
  await run("m015-rapport-reprise-et-rite", async () => {
    await open("dev-m015");
    await page.getByRole("button", { name: "Activer le son de l’essai" }).click();
    const scene = page.locator("[data-solo-v68]");
    const canvas = scene.locator("canvas");
    await scene.and(page.locator('[data-solo-step="debrief"]')).waitFor();
    await canvas.focus();
    await scene.locator('canvas[data-solo-assets="true"][data-solo-armed="true"]').waitFor();
    await page.keyboard.press("KeyH", { delay: 150 });
    await scene.and(page.locator('[data-solo-step="recognition"]')).waitFor();
    await page.keyboard.press("Escape");
    await scene.getByRole("button", { name: "Reprendre", exact: true }).waitFor();
    await page.getByRole("button", { name: "Reprendre du point conservé" }).click();
    await scene.and(page.locator('[data-solo-step="recognition"]')).waitFor();
    await canvas.focus();
    await scene.locator('canvas[data-solo-assets="true"][data-solo-armed="true"]').waitFor();
    await page.keyboard.down("KeyH");
    try {
      await scene.and(page.locator('[data-solo-step="complete"]')).waitFor();
    } finally { await page.keyboard.up("KeyH"); }
  });
  await run("rites-l06-et-terrasse-o6", async () => {
    await open("dev-l06");
    const arena = page.locator("[data-elite-clan-arena]");
    await arena.waitFor();
    const term = page.locator('[data-yautja-term="kehrite"]');
    await term.waitFor();
    assert.match(await term.innerText(), /Kehrite/);
    assert.match(await page.locator("[data-elite-clan-rites]").innerText(), /Avance jusqu’au poste/);
    await open("dev-o6-terrace");
    await page.locator('[data-o6-horizon-action="saar"]').click({ timeout: 100000 });
    await page.locator('[data-o6-horizons="1"]').waitFor();
  });
  await run("releve-coop-trois-postes", async () => {
    await open("dev-coop-relief");
    await page.getByRole("button", { name: "Lancer l’exercice" }).click();
    const roles = page.locator("[data-dev-coop-role]");
    const cue = page.locator("[data-campaign-coop-exercise] p").filter({ hasText: /Les traces fraîches|La charge tient/ });
    const choices = page.locator("[data-coop-choice]");
    for (let passage = 0; passage < 3; passage++) {
      for (const role of ["Pisteur", "Soutien"]) {
        await roles.selectOption({ label: role });
        const hint = await cue.innerText();
        const labels = await choices.allTextContents();
        const right = labels.findIndex(label => hint.includes(label.trim().replace(/^(Signaler|Assurer) /, "")));
        assert.notEqual(right, -1);
        if (passage === 0) {
          await choices.nth(1 - right).click();
          await page.getByRole("status").filter({ hasText: /pas fraîche|n’est plus fraîche|cède sous la charge/ }).waitFor();
        }
        await choices.nth(right).click();
      }
      await roles.selectOption({ label: "Hôte" });
      await page.getByRole("button", { name: "Faire franchir le trio" }).click();
    }
    await page.getByRole("status").filter({ hasText: "Les trois passages sont franchis" }).waitFor();
  });
  await run("temple-acheron-mycora-et-chenil", async () => {
    await open("dev-temple-triad");
    const temple = page.locator('[data-solo-v70][data-solo-step="briefing"]');
    await temple.waitFor();
    const dialogue = temple.locator('[data-yautja-translation-v67][data-translation-complete="true"]');
    assert.match(await dialogue.innerText(), /Saar et Vek entrent avec toi/);
    await temple.getByRole("button", { name: "Tactile", exact: true }).click();
    await temple.getByRole("button", { name: "Marcher à gauche" }).waitFor();
    for (const id of ["dev-acheron-field", "dev-mycora-canopy"]) {
      await open(id);
      await page.locator('[data-dev-stage="hunt"] canvas').first().waitFor({ timeout: 80000 });
    }
    await open("dev-kennel");
    await page.locator("[data-dev-kennel-hunt]").waitFor();
    assert.equal(await page.locator("[data-dev-kennel-hunt]").isDisabled(), true);
    const city = page.locator('[data-homeworld-hub][data-homeworld-motion-ready="true"]');
    await city.waitFor({ timeout: 100000 });
    await city.locator("[data-homeworld-viewport]").focus();
    await page.keyboard.press("KeyE");
    const kennel = page.locator('[data-hound-kennel-v147="CITY-28"]');
    await kennel.waitFor();
    await kennel.locator('[data-hound-kennel-action="recruit"]').click();
    const balance = kennel.locator("[data-hound-kennel-balance]");
    assert.match((await balance.innerText()).replaceAll(/\s/g, " "), /988 Marques/);
    await kennel.locator('[data-hound-kennel-action="heal"]').click();
    assert.equal(await kennel.locator('[data-hound-id][data-condition="wounded"]').count(), 0);
    await page.locator("[data-dev-kennel-hunt]").click();
    await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click();
    await page.locator("[data-hound-current-order]").waitFor();
    await page.locator('[data-hound-field-order="recall"]').click();
    await page.locator('[data-hound-current-order="recall"]').waitFor();
  });
  await run("tournoi-et-porteur-personnel", async () => {
    await open("dev-mount-tournament");
    await page.locator("#mobility-filter").selectOption("mount");
    await page.locator('[data-mobility-model="war_kha_rha"]').click();
    await page.locator("[data-mount-tournament-start]").click();
    await page.locator('[data-mount-ride-arena="war-beasts"]').waitFor();
    await page.keyboard.press("F8");
    await page.locator("[data-dev-catalogue]").waitFor();
    await open("dev-trophy-hall");
    const hallSession = page.locator('[data-dev-session="dev-trophy-hall"][data-dev-interactive="true"]');
    const ship = hallSession.locator('[data-ship-interior="2.5d"][data-suspended="false"]:visible');
    await ship.getByRole("button", { name: "Plan du vaisseau", exact: true }).click();
    await ship.locator('[data-ship-guide="trophy-hall"]').click();
    await ship.locator('[data-door-ready="true"]').filter({ has: page.locator('[data-ship-door-target="trophy-hall"]') }).waitFor({ state: 'attached' });
    await ship.focus();
    await page.keyboard.press("KeyE");
    const hall = hallSession.locator('[data-ship-room="trophy-hall"][data-trophy-hall-slots="4"]:visible');
    await hall.locator('[data-ship-service-target="trophy-hall"][data-service-ready="true"]').waitFor({ state: 'attached' });
    await hall.focus();
    await page.keyboard.press("KeyE");
    await page.locator('[data-trophy-hall-refit="available"]').getByRole("button", { name: "Agrandir la salle · 120 Marques" }).click();
    await page.locator('[data-trophy-hall-refit="installed"]').waitFor();
    await page.getByRole("button", { name: "Revenir dans le lieu", exact: true }).click();
    const enlarged = hallSession.locator('[data-ship-room="trophy-hall"][data-trophy-hall-slots="6"]:visible');
    await enlarged.waitFor();
    await enlarged.focus();
    await page.keyboard.press("KeyE");
    await page.getByRole("button", { name: "Ouvrir le hangar de l’essai", exact: true }).click();
    await page.locator('[data-mobility-model="trophy_carrier"]').click();
    await page.getByRole("button", { name: "Piloter le porteur personnel", exact: true }).click();
    await page.locator('[data-mobility-yard][data-route="trophy-convoy"]').waitFor();
  });
  await run("archipel-natif-en-memoire", async () => {
    await page.goto(new URL("/dev?lieu=dev-isles-world", origin).href);
    const scene = page.locator('[data-dev-native-mode="isles"]');
    const hub = scene.locator("[data-isles-hub-v1]");
    await hub.waitFor();
    await page.locator("[data-dev-walkthrough] summary").click();
    await page.locator("[data-dev-walkthrough] li").first().waitFor();
    await hub.locator("[data-isles-profile]").filter({ hasText: /Réputation|réputation/ }).waitFor();
    assert.equal(await hub.getByRole("spinbutton", { name: "Graine de la partie" }).inputValue(), "61330");
    await hub.locator('[data-isles-start="world"]').click();
    const world = scene.locator('[data-isles-play-v1="world"]');
    await world.locator("[data-isles-place]").waitFor({ timeout: 100000 });
    await world.locator("canvas").first().focus();
    await page.keyboard.press("KeyM");
    await world.getByRole("dialog", { name: "Carte de l’archipel" }).waitFor();
    await page.keyboard.press("KeyM");
    await world.getByRole("button", { name: "Quitter", exact: true }).click();
    await hub.locator('[data-isles-start="free"]').click();
    const verdant = scene.locator('[data-isles-play-v1="free"]');
    await verdant.locator("[data-isles-clock]").waitFor({ timeout: 100000 });
    await page.locator("[data-dev-reset]").click();
    await hub.waitFor();
    assert.equal(await hub.getByRole("spinbutton", { name: "Graine de la partie" }).inputValue(), "61330");
    await page.keyboard.press("F8");
    await page.locator("[data-dev-catalogue]").waitFor();
  });
  await run("smart-disc-et-equipement-de-terrain", async () => {
    await open("dev-weapon-range");
    const hunt = page.locator('[data-dev-session="dev-weapon-range"]');
    await hunt.locator('canvas').first().waitFor({ timeout: 80000 });
    await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click();
    await page.keyboard.press("Digit1");
    await page.keyboard.down("Shift");
    try {
      const targeting = hunt.locator("[data-plasma-targeting]");
      await targeting.waitFor();
      const charge = targeting.getByRole("meter", { name: "Charge du Plasmacaster" });
      await charge.waitFor();
      await page.waitForFunction(() => document.querySelector("[data-plasma-targeting] meter")?.value > 0);
    } finally {
      await page.keyboard.up("Shift");
    }
    await page.keyboard.press("Digit2");
    const fullDisc = hunt.getByRole("button", { name: /Disque · 1/ });
    await fullDisc.waitFor();
    await page.keyboard.press("KeyK");
    await hunt.locator('[data-smart-disc-flight="outbound"]').waitFor();
    await page.keyboard.press("KeyK");
    await fullDisc.waitFor();
    assert.equal(await hunt.locator("[data-smart-disc-flight]").count(), 0);

    await open("dev-field-support");
    const support = page.locator('[data-dev-session="dev-field-support"]');
    await support.locator('canvas').first().waitFor({ timeout: 80000 });
    await page.getByRole("button", { name: "Commencer la chasse", exact: true }).click();
    await support.locator("[data-hunt-wristcomp]").waitFor({ state: "attached" });
    await page.keyboard.press("Digit1");
    await support.getByRole("button", { name: "Lames", exact: false }).first().waitFor();
    await support.getByRole("button", { name: "Scan", exact: false }).first().waitFor();
  });
  await run("apparence-du-chasseur-en-atelier-et-en-chasse", async () => {
    await open("dev-hunter-appearance");
    const layersDrawn = await page.evaluateHandle(() => {
      const ids = new WeakMap();
      const drawn = new Set();
      const paint = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (source, ...coordinates) {
        const result = paint.call(this, source, ...coordinates);
        const id = source instanceof HTMLImageElement
          ? /\/(?:armor|dreads)\/registered\/([a-z-]+)\.webp$/.exec(source.currentSrc || source.src)?.[1]
          : ids.get(source);
        if (id) {
          if (this.canvas.matches("canvas.hunt-canvas")) drawn.add(id);
          else ids.set(this.canvas, id);
        }
        return result;
      };
      return drawn;
    });
    const exercise = page.locator("[data-dev-appearance-exercise]");
    const preview = exercise.locator("[data-dev-appearance-preview] [data-hunter-rig]");
    await preview.waitFor();
    const selectNext = async (control) => {
      const candidate = await control.evaluate(select =>
        [...select.options].find(option => option.value && !option.disabled && option.value !== select.value)?.value);
      assert.ok(candidate, "aucune variante disponible pour ce choix");
      await control.selectOption(candidate);
      return candidate;
    };
    const basics = exercise.locator("[data-forge-diegetic]");
    const openDrawer = async name => {
      const tabName = new RegExp("^" + name + "(?: modifié)?$");
      const tab = basics.getByRole("tab", { name: tabName });
      await tab.click();
      await basics.getByRole("tabpanel", { name: tabName }).waitFor();
      assert.equal(await tab.getAttribute("aria-selected"), "true");
    };
    await openDrawer("Dreads");
    await basics.getByLabel("Coiffure", { exact: true }).selectOption("ringed");
    await selectNext(basics.getByLabel("Teinte des dreadlocks", { exact: true }));
    await openDrawer("Peau");
    await selectNext(basics.getByLabel("Pigmentation de base", { exact: true }));
    await openDrawer("Masque");
    const maskId = await selectNext(basics.getByLabel("Biomask", { exact: true }));
    await openDrawer("Armure");
    const armorStyle = await selectNext(basics.getByLabel("Famille d’armure", { exact: true }));
    await preview.and(page.locator('[data-mask="' + maskId + '"][data-armor-style="' + armorStyle + '"]')).waitFor();
    const maskToggle = exercise.getByRole("button", { name: "Porter le biomasque dans l’aperçu", exact: true });
    await maskToggle.click();
    await preview.and(page.locator('[data-mask="off"]')).waitFor();
    await maskToggle.click();
    await preview.and(page.locator('[data-mask="' + maskId + '"]')).waitFor();

    await basics.getByRole("link", { name: "Pigments et décalcomanies", exact: true }).click();
    const pigments = exercise.locator("#dev-hunter-pigments");
    await selectNext(pigments.locator("#chromatic-material-skin"));
    await pigments.locator("#chromatic-mask-color-v131").fill("#5678a4");
    await pigments.locator("#chromatic-color-armor").fill("#875d42");
    await pigments.locator("#chromatic-material-armor").selectOption("phg-samurai-red-lacquer");
    await selectNext(pigments.locator("#decal-v133-biomask"));
    await pigments.getByRole("button", { name: "Valider les couleurs et matières", exact: true }).click();

    await basics.getByRole("link", { name: "Anneaux et plaques par pièce", exact: true }).click();
    const pieces = exercise.locator("#dev-hunter-pieces");
    await pieces.getByRole("tab", { name: "Pièces", exact: true }).click();
    await pieces.getByRole("button", { name: "Plastron", exact: true }).click();
    const chestId = await preview.locator('[data-rig-slot="armor-chest-avp"]').count() ? "chest-city" : "chest-avp";
    await pieces.locator('[data-armor-plate="chest"]').selectOption(chestId);
    await pieces.getByRole("button", { name: "Épaulette", exact: true }).click();
    await pieces.locator('[data-armor-plate="shoulder"]').selectOption("shoulder-feral");
    await preview.locator('[data-rig-slot="armor-' + chestId + '"]').waitFor({ state: "attached" });
    await preview.locator('[data-rig-slot="armor-shoulder-feral"]').first().waitFor({ state: "attached" });
    await pieces.getByRole("button", { name: "Dreads", exact: true }).click();
    const ringColor = pieces.locator("label").filter({ hasText: "Anneaux et attaches" }).locator('input[type="color"]');
    await ringColor.fill("#e9bc52");
    await preview.locator('[data-rig-slot="dread-0"] [data-piece-zones-v148="dreads"]').waitFor({ state: "attached" });
    await pieces.getByRole("button", { name: "Confirmer les plaques et les couleurs", exact: true }).click();
    assert.equal(await ringColor.inputValue(), "#e9bc52");
    assert.equal(await pieces.getByRole("button", { name: "Confirmer les couleurs", exact: true }).isDisabled(), true);
    await pieces.getByRole("tab", { name: "Lumières", exact: true }).click();
    await pieces.locator('[data-hunter-laser-preset="electric"]').click();
    const laserControl = pieces.locator("[data-hunter-laser-color]");
    const spectrum = await laserControl.inputValue();
    assert.match(spectrum, /^#[a-f\d]{6}$/i);
    const laser = "#36d1ff";
    await laserControl.fill(laser);
    await exercise.getByRole("button", { name: "Viser dans l’aperçu", exact: true }).click();
    await preview.locator('[data-hunter-laser-emitter][data-hunter-laser-hex="' + laser + '"]').waitFor();
    await preview.locator('[data-hunter-rig-reticle][data-hunter-laser-hex="' + laser + '"]').waitFor();
    assert.equal(await preview.locator("[data-hunter-laser-beam]").count(), 3);
    await pieces.locator("[data-hunter-laser-reset]").click();
    assert.equal(await laserControl.inputValue(), spectrum);
    await laserControl.fill(laser);
    await pieces.getByRole("button", { name: "Confirmer les couleurs", exact: true }).click();
    assert.equal(await laserControl.inputValue(), laser);
    await preview.screenshot({ path: resolve(output, "apparence-atelier.png") });

    await page.locator("[data-dev-appearance-hunt]").click();
    const session = page.locator('[data-dev-session="dev-hunter-appearance"][data-dev-stage="hunt"]');
    await session.locator("canvas.hunt-canvas").waitFor({ timeout: 80000 });
    const intro = page.locator("[data-mission-opening-v78]").getByRole("button", { name: "Commencer la chasse", exact: true });
    const running = session.locator("summary").filter({ hasText: /^Détails · (?!00:00)\d{2}:\d{2}$/ });
    await intro.or(running).first().waitFor({ timeout: 80000 });
    if (await intro.isVisible()) await intro.click();
    await running.waitFor({ timeout: 80000 });
    await page.waitForFunction(([drawn, chest]) => drawn.has(chest) && drawn.has("shoulder-feral") && drawn.has("ringed"),
      [layersDrawn, chestId]);
    await layersDrawn.dispose();
    await session.locator("canvas.hunt-canvas").screenshot({ path: resolve(output, "apparence-chasse.png") });
    await page.locator("[data-dev-reset]").click();
    await openDrawer("Dreads");
    await basics.getByLabel("Coiffure", { exact: true }).waitFor();
    assert.notEqual(await basics.getByLabel("Coiffure", { exact: true }).inputValue(), "ringed");
  });
  await run("queen-hunt-cinquieme-palier", async () => {
    await open("dev-queen-descent");
    const scene = page.locator("[data-queen-descent]");
    await scene.getByRole("button", { name: "Entrer dans la ruche", exact: true }).click();
    for (let floor = 1; floor <= 5; floor++) {
      const encounter = scene.locator("[data-descent-floor]");
      assert.equal(await encounter.getAttribute("data-descent-floor"), String(floor));
      assert.equal(await encounter.getAttribute("data-descent-queen"), String(floor === 5));
      for (let i = 0; i < 18 && (await encounter.getAttribute("data-descent-enemy-health")) !== "0"; i++) {
        const turn = Number(await encounter.getAttribute("data-descent-turn"));
        const strike = scene.getByRole("button", { name: "Frapper à l’ouverture", exact: true });
        if (await strike.isEnabled()) await strike.click();
        else await scene.getByRole("button", { name: "Tenir la garde", exact: true }).click();
        await scene.locator('[data-descent-turn="' + (turn + 1) + '"]').waitFor();
      }
      assert.equal(await encounter.getAttribute("data-descent-enemy-health"), "0");
      if (floor < 5) await scene.getByRole("button", { name: "Descendre au palier suivant", exact: true }).click();
    }
    await scene.screenshot({ path: resolve(output, "queen-hunt-palier-05.png") });
    await scene.getByRole("button", { name: "Remonter et archiver", exact: true }).click();
    assert.match(await scene.locator("[data-queen-descent-last]").innerText(), /Remontée confirmée · 5 paliers sécurisés/);
    assert.match(await scene.locator("[data-queen-descent-record]").innerText(), /Chitine archivée 5 · Fragments royaux 1/);
    await page.locator("[data-dev-reset]").click();
    await scene.getByRole("button", { name: "Entrer dans la ruche", exact: true }).waitFor();
    assert.match(await scene.locator("[data-queen-descent-record]").innerText(), /Chitine archivée 0/);
  });
  await run("warp-1719-releve-et-retour", async () => {
    await open("dev-warp-w04");
    await page.getByRole("button", { name: /Engager le voyage/i }).click();
    const field = page.locator("[data-warp-plains]");
    await walkWarp(field, "plains", 4);
    await field.locator('[data-plains-action="observed"]').click();
    await walkWarp(field, "plains", 12);
    const track = field.locator('[data-plains-action="tracked"]');
    assert.equal(await track.isEnabled(), false);
    await field.locator("[data-plains-crouch]").click();
    await track.click();
    await walkWarp(field, "plains", 0);
    await field.locator('[data-plains-action="returned"]').click();
    const register = page.locator("[data-warp-plains-register]");
    await register.waitFor();
    assert.match(await register.innerText(), /1719|empreintes/i);
    await register.screenshot({ path: resolve(output, "warp-1719-releve.png") });
    await testWarpEncounter("W-04", 8, ["guard", "attack", "attack", "guard", "lower", "attack"], /Pointe de défi/);
    await testWarpContract("W-04", ["forward","forward","down","cover","wait","forward","inspect","forward","forward","wait","up","forward","up","forward","inspect","back","back","back","back","down","back","back","back","return"]);
  });
  await run("warp-1942-reperes-sol-air", async () => {
    await open("dev-warp-w05");
    await page.getByRole("button", { name: "Engager le voyage" }).click();
    const field = page.locator("[data-warp-airfield]");
    const action = stage => field.locator('[data-w05-action="' + stage + '"]');
    await field.waitFor();
    assert.equal(await action("observed").isDisabled(), true);
    const terrain = field.getByRole("group", { name: "Hangar et piste" });
    await terrain.focus();
    for (let step = 0; step < 4; step++) await page.keyboard.press("ArrowRight");
    await action("observed").click();
    await walkWarp(field, "w05", 8);
    await action("powered").click();
    await walkWarp(field, "w05", 12);
    assert.equal(await action("logged").isDisabled(), true);
    await field.locator('[data-w05-dial="anneau"]').click();
    await action("logged").click();
    await walkWarp(field, "w05", 13);
    assert.equal(await field.locator('[data-w05-walk="right"]').isDisabled(), true);
    await field.locator("[data-w05-cover]").click();
    async function waitForShadow() {
      for (let attempt = 0; attempt < 3 && await field.getAttribute("data-w05-phase") !== "2"; attempt++) {
        await field.locator("[data-w05-wait]").click();
      }
      assert.equal(await field.getAttribute("data-w05-phase"), "2");
    }
    await waitForShadow();
    await walkWarp(field, "w05", 18);
    await action("launched").click();
    assert.equal(await action("cloud").isDisabled(), true);
    const sky = field.getByRole("group", { name: "Couloirs du vol de reconnaissance" });
    await sky.focus();
    await page.keyboard.press("ArrowDown");
    await action("cloud").click();
    await field.locator('[data-w05-altitude="haut"]').click();
    await action("wake").click();
    await field.locator('[data-w05-altitude="milieu"]').click();
    await action("ridge").click();
    await field.screenshot({ path: resolve(output, "warp-1942-vol.png") });
    await field.locator('[data-w05-altitude="bas"]').click();
    await action("landed").click();
    await walkWarp(field, "w05", 16);
    await waitForShadow();
    await walkWarp(field, "w05", 0);
    await action("returned").click();
    const register = page.locator("[data-warp-airfield-register]");
    await register.waitFor();
    assert.match(await register.innerText(), /trois repères aériens/);
    assert.equal(await page.locator("[data-warp-epochs-v165]").getAttribute("data-warp-return"), "utilisee");
    await register.screenshot({ path: resolve(output, "warp-1942-registre.png") });
    await testWarpEncounter("W-05", 6, ["attack", "ArrowDown", "attack", "guard", "raise", "raise", "lower", "attack", "attack"], /Insigne de la patrouille/);
  });
  await run("greyback-crique-deux-feux", async () => {
    await open("dev-warp-wgb");
    await page.getByRole("button", { name: "Engager le voyage" }).click();
    const field = page.locator("[data-warp-greyback]");
    const action = stage => field.locator('[data-greyback-action="' + stage + '"]');
    await field.waitFor();
    await walkWarp(field, "greyback", 4);
    await action("observed").click();
    await walkWarp(field, "greyback", 8);
    assert.equal(await field.locator('[data-greyback-walk="right"]').isDisabled(), true);
    await field.locator("[data-greyback-crouch]").click();
    await walkWarp(field, "greyback", 9);
    assert.equal(await action("matched").isDisabled(), true);
    await field.locator('[data-greyback-signal="0"]').click();
    await field.locator('[data-greyback-signal="1"]').click();
    await action("matched").click();
    await walkWarp(field, "greyback", 14);
    await action("freed").click();
    await walkWarp(field, "greyback", 17);
    await action("traced").click();
    await walkWarp(field, "greyback", 0);
    await action("returned").click();
    const register = page.locator("[data-warp-greyback-register]");
    await register.waitFor();
    assert.match(await register.innerText(), /signe de Greyback/);
    assert.equal(await page.locator("[data-warp-epochs-v165]").getAttribute("data-warp-return"), "utilisee");
    await register.screenshot({ path: resolve(output, "warp-greyback-registre.png") });
    await testWarpEncounter("W-GB", 7, ["raise", "attack", "attack", "guard", "lower", "lower", "raise", "raise", "attack"], /Contrepoids de la crique/);
  });
  await run("terre-gobi-reperes-et-extraction", async () => {
    await open("dev-earth-field");
    const selection = page.getByRole("combobox", { name: "Contrat terrestre", exact: true });
    await selection.waitFor();
    assert.equal(await selection.locator("option").count(), 63);
    await selection.selectOption("T-CT-13A");
    const field = page.locator('[data-earth-field-active="T-CT-13A"]');
    await field.waitFor();
    assert.equal(await field.locator("[data-earth-field-extract]").isEnabled(), false);
    const board = field.getByRole("group", { name: "Terrain de chasse", exact: true });
    for (const command of "RRRRDMCIRRRUTIRRRIX") {
      const key = ({ R: "ArrowRight", L: "ArrowLeft", U: "ArrowUp", D: "ArrowDown" })[command];
      if (key) await board.press(key);
      else if (command === "M") await field.locator('[data-earth-field-visor="movement"]').click();
      else if (command === "T") await field.locator('[data-earth-field-visor="thermal"]').click();
      else if (command === "C") await field.locator("[data-earth-field-crouch]").click();
      else if (command === "I") await field.locator("[data-earth-field-interact]").click();
      else if (command === "X") await field.locator("[data-earth-field-extract]").click();
    }
    const archive = page.locator('[data-earth-field-archive="T-CT-13A"]');
    await archive.waitFor();
    await archive.screenshot({ path: resolve(output, "terre-gobi-archive.png") });
    await page.getByRole("button", { name: "Recommencer ce terrain", exact: true }).click();
    await field.waitFor();
    assert.equal(await archive.count(), 0);
  });
  await run("thar-kesh-veille-et-debrief", async () => {
    await open("dev-earth-field");
    const selection = page.getByRole("combobox", { name: "Contrat terrestre", exact: true });
    await selection.waitFor();
    await selection.selectOption("T-CT-PAT-01");
    const field = page.locator('[data-earth-field-active="T-CT-PAT-01"]');
    const board = field.getByRole("group", { name: "Terrain de chasse", exact: true });
    const action = field.locator("[data-earth-field-interact]");
    const move = async (key, steps = 1) => {
      for (let i = 0; i < steps; i++) await board.press(key);
    };
    await field.waitFor();
    await move("ArrowRight", 3);
    await field.locator('[data-earth-field-visor="thermal"]').click();
    await action.click();
    await move("ArrowRight", 3);
    await field.locator("[data-earth-field-crouch]").click();
    await move("ArrowUp");
    await field.locator('[data-earth-field-visor="movement"]').click();
    await field.locator("[data-field-contact=hunter]").waitFor();
    assert.equal(await action.isEnabled(), false);
    await field.locator("[data-earth-field-wait]").click();
    await field.locator("[data-earth-field-wait]").click();
    await field.locator("[data-field-contact=quarry]").waitFor();
    await action.click();
    await move("ArrowRight", 4);
    await field.locator('[data-earth-field-visor="normal"]').click();
    await action.click();
    await move("ArrowDown");
    await move("ArrowRight", 4);
    await field.locator("[data-earth-field-extract]").click();
    const archive = page.locator('[data-earth-field-archive="T-CT-PAT-01"]');
    await archive.waitFor();
    await archive.screenshot({ path: resolve(output, "terre-thar-kesh-archive.png") });
  });
  await run("campagne-et-stockage-preserves", async () => {
    const data = await page.evaluate(() => ({
      saved: localStorage.getItem("qa.campagne-existante"), isles: localStorage.getItem("yautja.isles.profile.v1"),
      local: localStorage.length, session: sessionStorage.length,
    }));
    assert.deepEqual(data, { saved: "à conserver", isles: "profil des Îles existant", local: 2, session: 0 });
    assert.deepEqual(report.storageWrites, []);
    assert.deepEqual(report.errors, []);
  });
  assert.deepEqual(report.failures.map(failure => failure.name), []);
  if (selectedCases.size) assert.deepEqual(new Set(report.checks), selectedCases);
} finally {
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  await browser?.close();
  if (server && server.exitCode === null) server.kill("SIGTERM");
  log.end();
}
