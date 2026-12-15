import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import { createServer } from "vite";
import { okavangoAdmissionV171, qa, saves } from "../tests/helpers/earth-okavango-fixture-v171.mjs";

const output = resolve(process.env.QA_ORBITAL_OUTPUT ?? "outputs/qa-orbital-signals-v175");
await mkdir(output, { recursive: true });
const allViewports = [{ width: 1440, height: 980 }, { width: 390, height: 844 }, { width: 320, height: 844 }];
const width = process.env.QA_ORBITAL_WIDTH;
const viewports = allViewports.filter(view => width === undefined || String(view.width) === width);
// With the standard campaign this itinerary meets passing ships only.
// Each of the 24 connections must still be played through the route panel.
const itinerary = [
  "oseris", "nivalis", "cinder", "pelagos", "aruun", "velsith",
  "thren", "khar-sul", "sequoia", "eryndor", "kaail", "vardos",
  "umbra", "tempest", "mycora", "naraka", "serekh", "acheron",
].map(name => "system-" + name);
const report = {
  schema: "yautja.orbital-signals.browser.v3",
  commit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  sourceAppTree: execFileSync("git", ["rev-parse", "HEAD:app"], { encoding: "utf8" }).trim(),
  admission: "Les réducteurs M021/M023 préparent la coque. Tous les trajets et gestes orbitaux sont ensuite joués dans le vrai GameClient.",
  scope: "Chromium sur bureau ou écran tactile émulé. Aucun téléphone physique, combat spatial, abordage ou renouvellement à l’ellipse qualifié.",
  viewports, allViewportsPassed: false, itinerary,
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
  assert(viewports.length, "QA_ORBITAL_WIDTH accepte 1440, 390 ou 320.");
  assert.equal(GALAXY_SYSTEM_REGISTRY.length, 18);
  assert.deepEqual([...itinerary].sort(), GALAXY_SYSTEM_REGISTRY.map(system => system.id).sort());
  const signals = itinerary.flatMap(systemId => orbitalSignalsInV175(systemId));
  const expectedIds = signals.map(signal => signal.id);
  assert.equal(expectedIds.length, 30);
  assert.equal(new Set(expectedIds).size, 30);
  assert.deepEqual([...expectedIds].sort(), ORBITAL_SIGNALS_V175.map(signal => signal.id).sort());
  assert.equal(signals.filter(signal => signal.id.startsWith("releve-system-")).length, 16);
  for (const signal of signals) assert.equal(signal.steps.length, 3, signal.id);
  report.expectedSignals = expectedIds;
  server = await createServer({ configFile: resolve("desktop/vite.config.ts"),
    server: { host: "127.0.0.1", port, strictPort: true } });
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE, args: ["--no-sandbox"] });
  for (const viewport of viewports) {
    const mobile = viewport.width < 600;
    const context = await browser.newContext({ viewport, hasTouch: mobile, isMobile: mobile, reducedMotion: "reduce" });
    const trace = { viewport, touchEmulated: mobile, physicalTouchDevice: false, systems: [], routes: [], contactsPassed: [], corridorHits: [], gestures: 0, disabledAtDistance: 0, reloads: 0, captures: [], profilePreserved: false };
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
    const marker = id => page.locator('[data-orbital-marker="' + id + '"]');
    async function openDrawer(id) {
      const drawer = page.locator('[data-stellar-drawer="' + id + '"]');
      if (await drawer.getAttribute("data-open") !== "true") {
        const rail = page.locator('[data-stellar-rail="' + id + '"]');
        if (id === "couloirs" && await page.locator('[data-stellar-drawer="capteurs"][data-open="true"]').count()) {
          // Measure before closing Capteurs. A successful click afterwards would
          // otherwise conceal an overlap between the sensors and the HUD.
          const hit = await rail.evaluate(async button => {
            // Let the measured HUD height reach the drawer through ResizeObserver.
            await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
            const rect = button.getBoundingClientRect();
            const x = rect.left + rect.width / 2;
            const y = rect.top + rect.height / 2;
            const target = document.elementFromPoint(x, y);
            return { x, y, clickable: !button.disabled && button.contains(target),
              target: target?.tagName, className: target?.getAttribute("class") };
          });
          trace.corridorHits.push(hit);
          assert(hit.clickable, viewport.width + " px · Couloirs inaccessible depuis Capteurs " + JSON.stringify(hit));
        }
        // Use the visible close control before switching tools at every width.
        await closeDrawers();
        await rail.click();
        await page.locator('[data-stellar-drawer="' + id + '"][data-open="true"]').waitFor();
        assert.equal(await rail.getAttribute("aria-expanded"), "true", id);
      }
    }
    async function closeDrawers() {
      const open = page.locator('[data-stellar-drawer][data-open="true"]');
      while (await open.count()) {
        const drawer = open.first();
        const id = await drawer.getAttribute("data-stellar-drawer");
        await drawer.locator("[data-stellar-drawer-close]").click();
        await page.locator('[data-stellar-drawer="' + id + '"][data-open="true"]').waitFor({ state: "detached" });
        await page.locator('[data-stellar-drawer="' + id + '"]').waitFor({ state: "hidden" });
      }
    }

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
    async function selectDestination({ id, name }, nextLevel) {
      const target = stage().locator('.galaxy-v10-node[data-node-id="' + id + '"]');
      await target.scrollIntoViewIfNeeded();
      report.navigationHits.push({ viewport, id, name, nextLevel, ...await target.evaluate(element => {
        const { x, y, width, height } = element.getBoundingClientRect();
        const hit = document.elementFromPoint(x + width / 2, y + height / 2);
        const drawer = document.querySelector("[data-stellar-context-card]");
        return { target: { x, y, width, height }, hit: hit ? { tag: hit.tagName, className: hit.className, text: hit.textContent?.slice(0, 120) } : null,
          drawer: drawer ? { pointerEvents: getComputedStyle(drawer).pointerEvents } : null };
      }) });
      const enter = page.locator('[data-stellar-context-card] [data-stellar-card-action="enter"]');
      if (mobile) await target.tap();
      else await target.click();
      try {
        if (mobile) await enter.tap();
        else await enter.click();
      } catch (err) {
        const status = await page.locator("[data-stellar-context-card]").allInnerTexts();
        console.log("ORBITAL_DESTINATION", JSON.stringify({ id, name, status, lastHit: report.navigationHits.at(-1) }));
        throw err;
      }
      await page.locator('[data-galaxy-v10-level="' + nextLevel + '"]').waitFor();
    }
    async function openSystem(id) {
      await closeDrawers();
      const sector = GALAXY_NAVIGATION.sectors.find(entry => entry.systems.some(system => system.id === id));
      assert.ok(sector, id);
      const system = sector.systems.find(entry => entry.id === id);
      if (await stage().getAttribute("data-galaxy-v10-level") !== "galaxy") {
        await page.getByRole("button", { name: /^Vue galaxie/ }).click();
        await page.locator('[data-galaxy-v10-level="galaxy"]').waitFor();
      }
      await selectDestination(sector, "sector");
      await selectDestination(system, "system");
    }
    async function confirmDepartureIfRequested() {
      const confirm = page.locator("[data-temporal-departure-warning-v1] [data-temporal-confirm]");
      if (await confirm.isVisible()) {
        await confirm.click();
        await confirm.waitFor({ state: "detached" });
      }
    }
    async function travelTo(systemId) {
      const before = (await read()).spaceRoutesV159;
      const origin = before?.currentSystemId ?? "system-oseris";
      const plan = planSpaceRouteV159(origin, systemId);
      assert.ok(plan, systemId);
      for (const { route, toSystemId } of plan.segments) {
        await openDrawer("couloirs");
        const row = routes().locator('[data-route-id="' + route.id + '"]');
        await row.getByRole("button", { name: "Engager la route", exact: true }).click();
        await confirmDepartureIfRequested();
        await page.locator('[data-space-routes-v159][data-location="route"]').waitFor();
        for (let count = 0; count < 12 && (await read()).spaceRoutesV159.trip; count += 1) {
          const incident = routes().locator('[data-incident-id] button[data-choice="0"]');
          const contact = routes().locator("[data-space-travel-contact]");
          if (await incident.isVisible()) await incident.click();
          else if (await contact.isVisible()) {
            const pass = contact.locator("[data-space-travel-pass]");
            assert(await pass.isVisible(), route.id + " exige un abordage hors du parcours orbital.");
            const id = await contact.getAttribute("data-space-travel-contact");
            await pass.click();
            await contact.waitFor({ state: "detached" });
            trace.contactsPassed.push(id);
          } else {
            await routes().getByRole("button", { name: /Parcourir l’étape suivante|Achever le trajet/ }).click();
          }
          await confirmDepartureIfRequested();
        }
        const arrived = (await read()).spaceRoutesV159;
        assert.equal(arrived.trip, null, route.id);
        assert.equal(arrived.currentSystemId, toSystemId, route.id);
        assert.equal(arrived.arrivals.at(-1).routeId, route.id);
        trace.routes.push(route.id);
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
        assert(control.height >= 43, signal.id + ": commande tactile d’au moins 44 px.");
        assert(control.x >= -1 && control.x + control.width <= viewport.width + 1, signal.id + ": commande entière visible horizontalement.");
      }
    }
    async function playStep(signal, index) {
      await openDrawer("capteurs");
      const action = receipt(signal.id).locator('[data-orbital-order="' + signal.steps[index].order + '"]');
      await stage().locator('[data-flight-mode="manual"]').waitFor();
      assert.equal(await marker(signal.id).getAttribute("data-near"), "false", signal.id);
      assert(await action.isDisabled(), signal.id + " · geste impossible avant de rejoindre le repère.");
      trace.disabledAtDistance += 1;
      await inspectLayout(signal);
      if (index === 0) {
        await closeDrawers();
        await marker(signal.id).click();
      } else await receipt(signal.id).locator("[data-orbital-course]").click();
      assert(await stage().evaluate(element => element === document.activeElement), "Le pilote conserve le focus de la carte.");
      await stage().locator('[data-flight-mode="manual"]').waitFor();
      await page.waitForFunction(({ id, order }) =>
        document.querySelector('[data-orbital-receipt="' + id + '"] [data-orbital-order="' + order + '"]')?.disabled === false,
      { id: signal.id, order: signal.steps[index].order });
      assert.equal(await marker(signal.id).getAttribute("data-near"), "true", signal.id);
      await openDrawer("capteurs");
      await action.click();
      await page.locator('[data-orbital-receipt="' + signal.id + '"][data-orbital-progress="' + (index + 1) + '"]').waitFor();
      const durable = (await read()).spaceRoutesV159.orbitalSignals.find(entry => entry.signalId === signal.id);
      assert.equal(durable.observations.length, index + 1);
      assert.equal(durable.observations[index].order, signal.steps[index].order);
      assert.equal(durable.shipId, fixture.fleet.selectedShipId);
      trace.gestures += 1;
      const ledger = page.getByRole("group", { name: "Suivi des signaux" });
      const totals = await ledger.locator("b").allTextContents();
      assert.equal(totals[2], trace.gestures + "/90");
      assert.equal(totals[1], Math.floor(trace.gestures / 3) + "/30");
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
    for (const id of itinerary) {
      const system = GALAXY_SYSTEM_REGISTRY.find(entry => entry.id === id);
      const local = orbitalSignalsInV175(system.id);
      const before = (await read()).spaceRoutesV159;
      if ((before?.currentSystemId ?? "system-oseris") !== system.id) {
        await openSystem(system.id);
        assert.equal(await page.locator("[data-orbital-marker]").count(), 0, "Inspection distante sans geste de vol.");
        await openDrawer("capteurs");
        await page.getByText("Rejoins ce système avec le registre des routes.", { exact: true }).first().waitFor();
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
          if (index === 0 && ["oseris-sonde", "cinder-forge-sonde", "releve-system-thren"].includes(signal.id)) {
            await reloadMap(system.id);
            assert.deepEqual((await read()).spaceRoutesV159.orbitalSignals.find(entry => entry.signalId === signal.id), partial);
          }
        }
        await receipt(signal.id).getByText(signal.report, { exact: true }).waitFor();
        assert.equal(await marker(signal.id).count(), 0, "Le signal achevé ne laisse pas un marqueur réutilisable.");
      }
      trace.systems.push({ id: system.id, encounters: local.map(signal => signal.id) });
      report.checks.push(viewport.width + "px: " + system.id + ", tous les gestes et rapports conservés.");
      if (["system-oseris", "system-cinder", "system-tempest", "system-thren"].includes(system.id)) {
        const filename = viewport.width + "-" + system.id + ".png";
        await page.getByRole("region", { name: "Signaux orbitaux", exact: true }).screenshot({ path: resolve(output, filename) });
        trace.captures.push(filename);
      }
    }
    const final = (await read()).spaceRoutesV159;
    assert.deepEqual(final.orbitalSignals.map(entry => entry.signalId), expectedIds);
    for (const [index, entry] of final.orbitalSignals.entries()) {
      assert.equal(entry.shipId, fixture.fleet.selectedShipId);
      assert.deepEqual(entry.observations.map(step => step.order), signals[index].steps.map(step => step.order), entry.signalId);
    }
    assert.equal(trace.gestures, 90);
    assert.equal(trace.disabledAtDistance, 90);
    assert.equal(trace.routes.length, 24);
    assert.equal(trace.corridorHits.length, itinerary.length - 1, "Couloirs contrôlé depuis chacun des 17 systèmes distants.");
    assert.equal(trace.contactsPassed.length, 7);
    assert.equal(final.currentSystemId, itinerary.at(-1));
    await reloadMap(final.currentSystemId);
    assert.equal(trace.reloads, 4);
    assert.deepEqual((await read()).profile, profileBefore, "Les relevés ne donnent ni rang ni récompense de campagne.");
    trace.profilePreserved = true;
    await context.close();
  }
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.httpErrors, []);
  assert.deepEqual(report.requestFailures, []);
  report.passed = true;
  report.allViewportsPassed = viewports.length === allViewports.length;
  report.status = report.allViewportsPassed ? "PASS" : "PASS_VIEWPORT";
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
  console.log("ORBITAL_SIGNALS_V175_BROWSER " + JSON.stringify({
    status: report.status, commit: report.commit, allViewportsPassed: report.allViewportsPassed,
    contexts: report.contexts, errors: report.errors, httpErrors: report.httpErrors, requestFailures: report.requestFailures,
    reportPath: resolve(output, "report.json"),
  }));
  await browser?.close();
  await server?.close();
}
