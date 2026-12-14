import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { okavangoAdmissionV171, qa, saves } from "../tests/helpers/earth-okavango-fixture-v171.mjs";

const output = resolve(process.env.QA_ORBITAL_OUTPUT ?? "outputs/qa-orbital-signals-v175");
await mkdir(output, { recursive: true });
const report = {
  schema: "yautja.orbital-signals.browser.v2",
  commit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  sourceAppTree: execFileSync("git", ["rev-parse", "HEAD:app"], { encoding: "utf8" }).trim(),
  admission: "Les réducteurs M021/M023 préparent la coque. Tous les trajets et gestes orbitaux sont ensuite joués dans le vrai GameClient.",
  scope: "Trois contextes Chromium : bureau et tactile émulé390/320. Aucun téléphone physique, combat spatial, abordage ou renouvellement à l’ellipse qualifié.",
  checks: [], contexts: [], layouts: [], navigationHits: [], readoutControls: [], assetsRequested: [], httpErrors: [], requestFailures: [], abortedRequests: [], errors: [], passed: false, status: "PENDING",
};
const { GALAXY_NAVIGATION } = qa.load("app/game/galaxyNavigation.ts");
const { GALAXY_SYSTEM_REGISTRY } = qa.load("app/game/galaxyRegistry.ts");
const { orbitalSignalsInV175, ORBITAL_SIGNALS_V175 } = qa.load("app/game/systems/orbitalSignalsV175.ts");
const { planSpaceRouteV159 } = qa.load("app/game/systems/spaceRoutesV159.ts");
const storageKey = saves.SAVE_STORAGE_KEY;
const port = Number(process.env.QA_ORBITAL_PORT ?? 4279);
let server, browser, activePage;
try {
  assert.equal(ORBITAL_SIGNALS_V175.length, 14);
  assert.equal(GALAXY_SYSTEM_REGISTRY.length, 12);
  server = await createServer({ configFile: resolve("desktop/vite.config.ts"),
    server: { host: "127.0.0.1", port, strictPort: true } });
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox"] });
  for (const viewport of [{ width: 1440, height: 980 }, { width: 390, height: 844 }, { width: 320, height: 844 }]) {
    const mobile = viewport.width < 600;
    const context = await browser.newContext({ viewport, hasTouch: mobile, isMobile: mobile, reducedMotion: "reduce" });
    const trace = { viewport, touchEmulated: mobile, physicalTouchDevice: false, systems: [], gestures: 0, reloads: 0, captures: [], profilePreserved: false };
    report.contexts.push(trace);
    const fixture = okavangoAdmissionV171();
    await context.addInitScript(({ save, fleet, fleetKey, storageKey }) => {
      if (sessionStorage.getItem("qaOrbitalV175")) return;
      sessionStorage.setItem("qaOrbitalV175", "1");
      localStorage.setItem(storageKey, JSON.stringify(save));
      localStorage.setItem(fleetKey, JSON.stringify(fleet));
    }, { ...fixture, storageKey });
    const page = await context.newPage();
    activePage = page;
    page.setDefaultTimeout(45000);
    page.on("pageerror", error => report.errors.push({ width: viewport.width, message: error.message }));
    page.on("response", response => {
      const url = new URL(response.url());
      if (url.origin !== "http://127.0.0.1:" + port) return;
      if (/\.(?:png|webp|jpe?g|svg|ogg|mp3|wav)$/i.test(url.pathname) && !report.assetsRequested.includes(url.pathname)) {
        report.assetsRequested.push(url.pathname);
      }
      if (response.status() >= 400) report.httpErrors.push({ width: viewport.width, path: url.pathname, status: response.status() });
    });
    page.on("requestfailed", request => {
      const error = request.failure()?.errorText ?? "unknown";
      const entry = { width: viewport.width, path: new URL(request.url()).pathname, error };
      // Reload cancels pending requests by design; keep those disclosed separately.
      if (error === "net::ERR_ABORTED") report.abortedRequests.push(entry);
      else report.requestFailures.push(entry);
    });
    await page.goto("http://127.0.0.1:" + port);
    const deck = () => page.locator(".physical-deck-screen").filter({ visible: true });
    const stage = () => page.locator("[data-galaxy-v10-level]");
    const routes = () => page.locator("[data-space-routes-v159]");
    const read = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
    const receipt = id => page.locator('[data-orbital-receipt="' + id + '"]');
    const marker = id => page.locator('[data-orbital-marker="' + id + '"]'); const openDrawer = async id => { if (await page.locator('[data-stellar-drawer="' + id + '"]').getAttribute("data-open") !== "true") await page.locator('[data-stellar-rail="' + id + '"]').click(); }; const closeDrawers = async () => { for (const close of await page.locator('[data-stellar-drawer][data-open="true"] [data-stellar-drawer-close]').all()) await close.click(); };

    async function continueToMap() {
      await page.locator("[data-campaign-menu]").waitFor({ timeout: 90000 });
      const menu = page.locator('[data-menu-section="campaign"]');
      if (await menu.isVisible()) await menu.click();
      await page.locator('[data-menu-action="continue"]').click();
      await deck().locator("[data-ship-interior]").waitFor({ timeout: 45000 });
      const quick = deck().getByRole("button", { name: "Accès rapide aux installations", exact: true });
      if (await quick.getAttribute("aria-expanded") !== "true") await quick.click();
      const shortcuts = deck().locator("[data-ship-shortcuts]");
      if (await shortcuts.getAttribute("open") === null) await shortcuts.locator("summary").click();
      await shortcuts.locator('[data-ship-shortcut="galaxy-map"]').click();
      await stage().waitFor();
    }
    async function selectDestination(name, nextLevel) {
      await closeDrawers(); const target = stage().locator(".galaxy-v10-node").filter({ has: page.getByText(name, { exact: true }) });
      await target.scrollIntoViewIfNeeded();
      report.navigationHits.push({ viewport, name, nextLevel, ...await target.evaluate(element => {
        const { x, y, width, height } = element.getBoundingClientRect();
        const hit = document.elementFromPoint(x + width / 2, y + height / 2);
        const drawer = document.querySelector("[data-stellar-context-card]");
        return { target: { x, y, width, height }, hit: hit ? { tag: hit.tagName, className: hit.className, text: hit.textContent?.slice(0, 120) } : null,
          drawer: drawer ? { pointerEvents: getComputedStyle(drawer).pointerEvents } : null };
      }) });
      await target.click();
      await page.locator('[data-stellar-context-card] [data-stellar-card-action="enter"]').click();
      await page.locator('[data-galaxy-v10-level="' + nextLevel + '"]').waitFor();
    }
    async function openSystem(id) {
      const sector = GALAXY_NAVIGATION.sectors.find(entry => entry.systems.some(system => system.id === id));
      assert.ok(sector, id);
      const system = sector.systems.find(entry => entry.id === id);
      if (await stage().getAttribute("data-galaxy-v10-level") !== "galaxy") {
        await page.getByRole("button", { name: /^Vue galaxie/ }).click();
        await page.locator('[data-galaxy-v10-level="galaxy"]').waitFor();
      }
      await selectDestination(sector.name, "sector");
      await selectDestination(system.name, "system");
    }
    async function travelTo(systemId) {
      const before = (await read()).spaceRoutesV159;
      const origin = before?.currentSystemId ?? "system-oseris";
      const plan = planSpaceRouteV159(origin, systemId);
      assert.ok(plan, systemId); await openDrawer("couloirs");
      for (const { route } of plan.segments) {
        const row = routes().locator('[data-route-id="' + route.id + '"]');
        await row.getByRole("button", { name: "Engager la route", exact: true }).click();
        await page.locator('[data-space-routes-v159][data-location="route"]').waitFor();
        for (let count = 0; count < 12 && (await read()).spaceRoutesV159.trip; count += 1) {
          const incident = routes().locator('[data-incident-id] button[data-choice="0"]');
          if (await incident.count()) await incident.click();
          else await routes().getByRole("button", { name: /Parcourir l’étape suivante|Achever le trajet/ }).click();
        }
        assert.equal((await read()).spaceRoutesV159.trip, null, route.id);
      }
      assert.equal((await read()).spaceRoutesV159?.currentSystemId ?? "system-oseris", systemId);
    }
    async function inspectLayout(signal) {
      const geometry = await receipt(signal.id).evaluate(element => {
        const rect = node => { const { x, y, width, height } = node.getBoundingClientRect(); return { x, y, width, height }; };
        const ancestors = [];
        for (let node = element; node && ancestors.length < 6; node = node.parentElement) {
          const style = getComputedStyle(node);
          ancestors.push({ tag: node.tagName, className: node.className, ...rect(node),
            clientWidth: node.clientWidth, scrollWidth: node.scrollWidth, minWidth: style.minWidth, gridColumns: style.gridTemplateColumns });
        }
        const frame = element.closest(".galaxy-v10-screen");
        const shell = frame?.querySelector(".galaxy-v10-shell");
        const box = node => {
          const style = getComputedStyle(node);
          return { tag: node.tagName, className: node.className, ...rect(node),
            clientWidth: node.clientWidth, scrollWidth: node.scrollWidth, scrollLeft: node.scrollLeft,
            display: style.display, flexWrap: style.flexWrap, flexBasis: style.flexBasis,
            minWidth: style.minWidth, maxWidth: style.maxWidth, overflowX: style.overflowX };
        };
        return { receipt: rect(element), controls: [...element.querySelectorAll("button")].map(node => ({ text: node.textContent, ...rect(node) })),
          ancestors, frame: frame ? box(frame) : null,
          shellChildren: shell ? [...shell.children].map(box) : [],
          headerChildren: shell ? [...shell.querySelectorAll("[data-stellar-hud-bar] > *")].map(box) : [],
          documentWidth: document.documentElement.scrollWidth, scrollX: window.scrollX };
      });
      const measured = { signalId: signal.id, viewport, ...geometry };
      report.layouts.push(measured);
      const inside = box => box.x >= -1 && box.x + box.width <= viewport.width + 1;
      if (!inside(geometry.receipt) || geometry.controls.some(box => !inside(box) || box.height < 43) ||
          !geometry.frame || geometry.frame.scrollWidth > geometry.frame.clientWidth + 1 || Math.abs(geometry.frame.scrollLeft) > 1) {
        const filename = viewport.width + "-layout-failure-" + signal.id + ".png";
        await page.screenshot({ path: resolve(output, filename), animations: "disabled" });
        measured.capture = filename;
        trace.captures.push(filename);
      }
      const box = await receipt(signal.id).boundingBox();
      assert.ok(box);
      assert(box.x >= -1 && box.x + box.width <= viewport.width + 1, signal.id + ": le dossier tient dans la largeur du viewport.");
      assert.ok(geometry.frame, signal.id + ": la station galactique reste identifiée.");
      assert(geometry.frame.scrollWidth <= geometry.frame.clientWidth + 1, signal.id + ": la station complète reste dans sa largeur disponible.");
      assert(Math.abs(geometry.frame.scrollLeft) <= 1, signal.id + ": le focus ne décale pas horizontalement les dossiers.");
      for (const button of await receipt(signal.id).locator("button").all()) {
        const control = await button.boundingBox();
        assert.ok(control);
        assert(control.height >= 43, signal.id + ": commande tactile d’au moins44px.");
        assert(control.x >= -1 && control.x + control.width <= viewport.width + 1, signal.id + ": commande entière visible horizontalement.");
      }
    }
    async function playStep(signal, index) { await openDrawer("capteurs");
      const action = receipt(signal.id).locator('[data-orbital-order="' + signal.steps[index].order + '"]');
      assert(await action.isDisabled(), signal.id + ": geste impossible avant de rejoindre le repère.");
      await inspectLayout(signal);
      if (index === 0) { await closeDrawers(); await marker(signal.id).click(); }
      else await receipt(signal.id).locator("[data-orbital-course]").click();
      assert(await stage().evaluate(element => element === document.activeElement), "Le pilote conserve le focus de la carte.");
      await stage().locator('[data-flight-mode="manual"]').waitFor();
      await page.waitForFunction(({ id, order }) =>
        document.querySelector('[data-orbital-receipt="' + id + '"] [data-orbital-order="' + order + '"]')?.disabled === false,
      { id: signal.id, order: signal.steps[index].order });
      await openDrawer("capteurs"); await action.click();
      await page.locator('[data-orbital-receipt="' + signal.id + '"][data-orbital-progress="' + (index + 1) + '"]').waitFor();
      const durable = (await read()).spaceRoutesV159.orbitalSignals.find(entry => entry.signalId === signal.id);
      assert.equal(durable.observations.length, index + 1);
      assert.equal(durable.observations[index].order, signal.steps[index].order);
      assert.equal(durable.shipId, fixture.fleet.selectedShipId);
      trace.gestures += 1;
      return durable;
    }
    async function reloadMap(systemId) {
      const before = (await read()).spaceRoutesV159;
      await page.reload();
      trace.reloads += 1;
      await continueToMap();
      await openSystem(systemId);
      assert.deepEqual((await read()).spaceRoutesV159, before);
    }

    await continueToMap();
    const profileBefore = (await read()).profile;
    for (const system of GALAXY_SYSTEM_REGISTRY) {
      const local = orbitalSignalsInV175(system.id);
      const before = (await read()).spaceRoutesV159;
      if ((before?.currentSystemId ?? "system-oseris") !== system.id) {
        await openSystem(system.id);
        assert.equal(await page.locator("[data-orbital-marker]").count(), 0, "Inspection distante sans geste de vol.");
        await openDrawer("capteurs"); await page.getByText("Rejoins ce système avec le registre des routes.", { exact: true }).first().waitFor();
        assert.deepEqual((await read()).spaceRoutesV159, before, "Inspecter une carte distante n’écrit pas de rencontre.");
      }
      await travelTo(system.id);
      await openSystem(system.id);
      if (trace.systems.length === 0) {
        const frame = page.locator(".galaxy-v10-screen");
        const selection = frame.locator("[data-stellar-context-card]");
        const readout = page.locator('[data-stellar-drawer="releve"]');
        const summary = selection.locator('[data-stellar-card-action="details"]');
        const separation = await selection.evaluate(element => {
          const map = element.closest(".galaxy-v10-shell")?.querySelector("[data-galaxy-v10-level]");
          if (!map) throw new Error("Missing actual flight surface");
          const bounds = node => { const { x, y, width, height } = node.getBoundingClientRect(); return { x, y, width, height }; };
          return { card: bounds(element), map: bounds(map), insideFlightSurface: map.contains(element), coveredNodes: [...map.querySelectorAll(".galaxy-v10-node-visual")].filter(node => { const box = node.getBoundingClientRect(); const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2); return !!hit && element.contains(hit); }).length };
        });
        assert.equal(separation.insideFlightSurface, false, "Le relevé garde ses commandes hors du plan de vol.");
        assert.equal(separation.coveredNodes, 0, "Le relevé n’empiète pas sur les points de la carte.");
        assert(separation.card.x >= -1 && separation.card.x + separation.card.width <= viewport.width + 1, "Le relevé entier tient dans sa station.");
        await summary.click();
        assert.equal(await readout.getAttribute("data-open"), "true", "Le relevé garde sa vraie commande d’ouverture.");
        await readout.locator("[data-stellar-drawer-close]").click();
        assert.equal(await readout.getAttribute("data-open"), "false", "Le relevé se referme sans bloquer la carte.");
        report.readoutControls.push({ viewport, separation, opened: true, closed: true, input: "Card Détails, then drawer close button", orbitalGesturesAdded: 0 });
      }
      for (const signal of local) {
        for (let index = 0; index < signal.steps.length; index += 1) {
          const partial = await playStep(signal, index);
          if (index === 0 && ["oseris-sonde", "cinder-forge-sonde"].includes(signal.id)) {
            await reloadMap(system.id);
            assert.deepEqual((await read()).spaceRoutesV159.orbitalSignals.find(entry => entry.signalId === signal.id), partial);
          }
        }
        await receipt(signal.id).getByText(signal.report, { exact: true }).waitFor();
        assert.equal(await marker(signal.id).count(), 0, "Le signal achevé ne laisse pas un marqueur réutilisable.");
      }
      trace.systems.push({ id: system.id, encounters: local.map(signal => signal.id) });
      report.checks.push(viewport.width + "px: " + system.id + ", tous les gestes et rapports conservés.");
      if (["system-oseris", "system-cinder", "system-tempest"].includes(system.id)) {
        const filename = viewport.width + "-" + system.id + ".png";
        await page.getByRole("region", { name: "Signaux orbitaux", exact: true }).screenshot({ path: resolve(output, filename) });
        trace.captures.push(filename);
      }
    }
    const final = (await read()).spaceRoutesV159;
    assert.equal(final.orbitalSignals.length, 14);
    assert(final.orbitalSignals.every(entry => entry.observations.length === 3));
    assert.equal(trace.gestures, 42);
    await reloadMap("system-tempest");
    assert.deepEqual((await read()).profile, profileBefore, "Les relevés ne donnent ni rang ni récompense de campagne.");
    trace.profilePreserved = true;
    await context.close();
  }
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.httpErrors, []);
  assert.deepEqual(report.requestFailures, []);
  report.passed = true;
  report.status = "PASS";
} catch (error) {
  report.status = "FAIL";
  report.error = error.stack;
  if (activePage && !activePage.isClosed()) {
    const trace = report.contexts.at(-1);
    const filename = (trace?.viewport.width ?? "unknown") + "-journey-failure.png";
    try {
      await activePage.screenshot({ path: resolve(output, filename), animations: "disabled" });
      trace?.captures.push(filename);
    } catch { /* The original journey failure remains the verdict. */ }
  }
  throw error;
} finally {
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log("ORBITAL_SIGNALS_V175_BROWSER " + JSON.stringify(report));
  await browser?.close();
  await server?.close();
}
