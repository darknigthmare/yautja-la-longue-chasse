/** Focused browser review of installed series03 artwork through production components. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const runtimeDependencies = Object.fromEntries(["esbuild", "react", "react-dom", "playwright-core"].map(name => [name, require(name + "/package.json").version]));
const repositoryPackage = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
const dependencyDifferences = Object.entries(runtimeDependencies).flatMap(([name, observed]) => {
  const declared = repositoryPackage.dependencies?.[name] ?? repositoryPackage.devDependencies?.[name];
  return declared && declared !== observed ? [{ name, declared, observed }] : [];
});
const out = resolve(root, process.env.USER_VARIANTS_REPORT_DIR || "production/user-variants-series03/browser");
const catalogue = JSON.parse(readFileSync(resolve(root, "app/game/data/userHunterVariants.json"), "utf8"));
const arsenal = JSON.parse(readFileSync(resolve(root, "app/game/data/producedArsenal.json"), "utf8"));
const requestedIds = process.env.USER_VARIANTS_REVIEW_IDS || "series03-black-panther-horned-leader,series03-ivory-mask-red-slits";
const ids = requestedIds === "all-series03" ? catalogue.variants.filter(row => row.id.startsWith("series03-")).map(row => row.id)
  : requestedIds.split(",").filter(Boolean);
assert.ok(ids.length && new Set(ids).size === ids.length, "Review needs distinct installed character IDs");
const variants = ids.map(id => {
  const variant = catalogue.variants.find(row => row.id === id);
  assert.ok(variant && id.startsWith("series03-"), `Aggregate the reviewed series03 export before browser QA: ${id}`);
  return variant;
});
const requestedAccessoryIds = process.env.USER_VARIANTS_ACCESSORY_IDS || "";
const accessoryIds = requestedAccessoryIds === "all-series03"
  ? (catalogue.accessoryCollections ?? []).filter(row => row.id.startsWith("series03-")).map(row => row.id)
  : requestedAccessoryIds.split(",").filter(Boolean);
const accessoryCollections = accessoryIds.map(id => {
  const collection = (catalogue.accessoryCollections ?? []).find(row => row.id === id);
  assert.ok(collection && id.startsWith("series03-"), `Aggregate the reviewed collection before browser QA: ${id}`);
  return collection;
});
const accessoriesOnly = process.env.USER_VARIANTS_ACCESSORIES_ONLY === "1";
assert.ok(!accessoriesOnly || accessoryCollections.length, "Accessory-only QA requires collection IDs");
mkdirSync(out, { recursive: true });
const bundle = await build({ absWorkingDir: root, entryPoints: ["tests/browser/user-hunter-variants.fixture.tsx"],
  bundle: true, write: false, jsx: "automatic", platform: "browser", target: "es2022",
  external: ["/game/*", "/assets/*"], outfile: "/tmp/series03-browser/fixture.js", logLevel: "silent",
  plugins: [{ name: "distinct-biomask-modules", setup(builder) {
    builder.onResolve({ filter: /\/[bB]iomaskEditions$/ }, args => ({
      path: resolve(args.resolveDir, args.path + (args.path.endsWith("/BiomaskEditions") ? ".tsx" : ".ts")),
    }));
  } }, { name: "stable-reviewed-catalogues", setup(builder) {
    builder.onLoad({ filter: /[/\\]data[/\\]userHunterVariants\.json$/ }, () => ({ contents: JSON.stringify(catalogue), loader: "json" }));
    builder.onLoad({ filter: /[/\\]data[/\\]producedArsenal\.json$/ }, () => ({ contents: JSON.stringify(arsenal), loader: "json" }));
  } }],
});
const js = bundle.outputFiles.find(file => file.path.endsWith(".js"));
const css = bundle.outputFiles.find(file => file.path.endsWith(".css"));
const html = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Variantes Yautja · série 03</title><link rel="stylesheet" href="/fixture.css"><style>body{margin:0;padding:24px;background:#0b1412;color:#edf6ee;font:16px Arial,sans-serif}button,input,select{font:inherit}button{padding:9px 12px;border:1px solid #6d8070;border-radius:4px;background:#24372c;color:#edf6ee;cursor:pointer}select{max-width:100%}button:disabled{opacity:.55}button[aria-pressed=true]{border-color:#d6b971}h1{font-size:25px}h2{font-size:19px}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>';
const publicRoot = resolve(root, "public"), missing = new Set(), historical = new Map();
const executeFile = promisify(execFile);
const mime = { ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url || "/", "http://localhost").pathname;
  if (pathname === "/" || pathname === "/fixture.js" || pathname === "/fixture.css") {
    response.writeHead(200, { "Content-Type": pathname === "/" ? "text/html; charset=utf-8" : pathname.endsWith(".js") ? "text/javascript; charset=utf-8" : "text/css; charset=utf-8" });
    response.end(pathname === "/" ? html : pathname.endsWith(".js") ? js.contents : css?.contents || ""); return;
  }
  if (pathname === "/favicon.ico") { response.writeHead(204); response.end(); return; }
  const path = resolve(publicRoot, "." + decodeURIComponent(pathname));
  let content;
  if (path.startsWith(publicRoot + sep) && existsSync(path)) content = readFileSync(path);
  else if (/^\/(?:game|assets\/produced-arsenal)\/[a-zA-Z0-9._/-]+$/.test(pathname) && !pathname.includes("..")) {
    if (!historical.has(pathname)) historical.set(pathname, executeFile("git", ["show", `HEAD:public${pathname}`],
      { cwd: root, maxBuffer: 8 * 1024 * 1024, timeout: 45000, encoding: "buffer" }).then(result => result.stdout, () => null));
    content = await historical.get(pathname);
  }
  if (content) { response.writeHead(200, { "Content-Type": mime[extname(path)] || "application/octet-stream" }); response.end(content); }
  else { missing.add("public" + pathname); response.writeHead(404); response.end(); }
});
let browser, page, failure, browserVersion;
const results = [], poses = [], errors = [];
const state = async () => JSON.parse(await page.locator("[data-user-fixture-state]").textContent());
const ready = async () => {
  await page.locator('[data-user-canvas-status="ready"]').waitFor();
  for (const scope of ["[data-user-fixture-rig]", "[data-user-homeworld-rig]"]) {
    await page.locator(`${scope} [data-user-variant-status="modular"]`).waitFor();
    const decoded = await page.locator(`${scope} img`).evaluateAll(async images => Promise.all(images.map(async image => {
      try { await image.decode(); return image.naturalWidth > 0; } catch { return false; }
    })));
    assert.ok(decoded.length && decoded.every(Boolean), `${scope}: every actual PNG must decode`);
  }
  await page.evaluate(() => new Promise(resolveFrame => requestAnimationFrame(() => requestAnimationFrame(resolveFrame))));
};
const reset = async () => { await page.locator("[data-user-variant-reset]").click(); await ready(); };
const reload = async () => { await page.reload({ waitUntil: "domcontentloaded" }); await ready(); };
const canvasCoverage = async () => {
  assert.equal(await page.locator("[data-user-canvas-status]").getAttribute("data-user-canvas-framing"), "contain");
  const coverage = await page.locator("[data-user-canvas-status]").evaluate(canvas => {
    const { width, height } = canvas;
    const pixels = canvas.getContext("2d").getImageData(0, 0, width, height).data;
    let visiblePixels = 0, borderPixels = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (!pixels[(y * width + x) * 4 + 3]) continue;
      visiblePixels++;
      if (x < 4 || y < 4 || x >= width - 4 || y >= height - 4) borderPixels++;
    }
    return { visiblePixels, borderPixels };
  });
  assert.ok(coverage.visiblePixels > 2000, "The actual Canvas contains the rendered character");
  assert.equal(coverage.borderPixels, 0, "The inspection camera keeps the complete native silhouette inside its frame");
  return coverage;
};
const capture = async label => {
  await page.locator("[data-user-fixture-rig]").screenshot({ path: resolve(out, label + "-dom.png") });
  await page.locator("[data-user-canvas-status]").screenshot({ path: resolve(out, label + "-canvas.png") });
};
async function scenario(name, run) {
  try { await run(); results.push({ name, status: "PASS" }); console.log(JSON.stringify({ scenario: name, status: "PASS" })); }
  catch (error) { results.push({ name, status: "FAIL", error: String(error) }); throw error; }
}
try {
  await new Promise((resolveListening, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolveListening); });
  const providerModule = process.env.USER_VARIANTS_BROWSER_PROVIDER ? createRequire(import.meta.url)(process.env.USER_VARIANTS_BROWSER_PROVIDER) : null;
  const provider = providerModule?.default ?? providerModule;
  browser = await chromium.launch(provider ? { executablePath: await provider.executablePath(), args: provider.args, headless: true }
    : { executablePath: process.env.USER_VARIANTS_CHROMIUM_PATH || "/usr/bin/chromium", args: ["--no-sandbox", "--disable-dev-shm-usage"], headless: true });
  browserVersion = browser.version();
  page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
  page.setDefaultTimeout(20000);
  page.on("pageerror", error => errors.push(error.message));
  // The same inspection camera is needed for broad full characters, not only
  // accessory collections. This changes fixture framing, never world rendering.
  await page.goto(`http://127.0.0.1:${server.address().port}/?reset=1&variant=${encodeURIComponent(ids[0])}&accessory-fit=1`, { waitUntil: "domcontentloaded" });
  await ready();
  for (const variant of accessoriesOnly ? [] : variants) {
    const own = catalogue.parts.filter(part => variant.defaultPartIds.includes(part.id));
    const anatomy = own.filter(part => !part.removable), gear = own.filter(part => part.removable);
    const linkedCollection = variant.equipmentCollectionId
      ? catalogue.accessoryCollections.find(collection => collection.id === variant.equipmentCollectionId) : null;
    assert.ok(!variant.equipmentCollectionId || linkedCollection, `${variant.id}: linked equipment collection exists`);
    const availableWeaponIds = [...new Set([...variant.weaponEntryIds, ...(linkedCollection?.weaponEntryIds ?? [])])];
    assert.equal(anatomy.length, 15);
    await page.locator("[data-user-variant-select]").selectOption(variant.id); await ready(); await reset();
    await scenario(`${variant.id}: complete preset, original reference and saved selection`, async () => {
      assert.equal((await state()).appearance.userVariant.variantId, variant.id);
      assert.equal(await page.locator('[data-user-fixture-rig] [data-rig-slot^="user-variant-"]').count(), own.length);
      const selected = (await state()).appearance.userVariant; await reload();
      assert.deepEqual((await state()).appearance.userVariant, selected);
      for (const [label, mode, src] of [["Personnage entier", "complete", variant.fullBodySrc], ["Référence d’origine", "reference", variant.referenceSrc]]) {
        await page.getByRole("button", { name: label, exact: true }).click();
        const image = page.locator(`[data-user-variant-comparison="${mode}"] img`);
        assert.equal(await image.getAttribute("src"), src); await image.evaluate(image => image.decode());
        await page.locator(`[data-user-variant-comparison="${mode}"]`).screenshot({ path: resolve(out, variant.id + "-" + mode + ".png") });
      }
      await page.getByRole("button", { name: "Pièces assemblées", exact: true }).click(); await capture(variant.id + "-assembled");
    });
    await scenario(`${variant.id}: every removable part and the combined underbody survive the real save writer`, async () => {
      for (const part of gear) {
        await page.locator(`[data-user-part-slot="${part.slot}"]`).selectOption("none"); await ready();
        for (const scope of ["[data-user-fixture-rig]", "[data-user-homeworld-rig]"]) {
          assert.equal(await page.locator(`${scope} [data-rig-slot="user-variant-${part.slot}"]`).count(), 0);
          assert.equal(await page.locator(`${scope} [data-rig-slot^="user-variant-"]`).count(), own.length - 1);
        }
        assert.equal((await state()).appearance.userVariant.partOverrides[part.slot], null); await reset();
      }
      for (const part of gear) await page.locator(`[data-user-part-slot="${part.slot}"]`).selectOption("none");
      await ready(); const selected = (await state()).appearance.userVariant; await reload();
      assert.deepEqual((await state()).appearance.userVariant, selected);
      for (const scope of ["[data-user-fixture-rig]", "[data-user-homeworld-rig]"]) {
        assert.equal(await page.locator(`${scope} [data-rig-slot^="user-variant-"]`).count(), 15);
        for (const part of anatomy) assert.equal(await page.locator(`${scope} img[data-rig-slot="user-variant-${part.slot}"]`).getAttribute("src"), part.src);
      }
      await canvasCoverage(); await capture(variant.id + "-underbody");
      await page.getByLabel("Pose", { exact: true }).selectOption("run");
      for (const facing of [1, -1]) {
        if ((await state()).facing !== facing) await page.locator("[data-user-facing]").click();
        await ready(); await canvasCoverage();
        assert.equal(await page.locator('[data-user-fixture-rig] [data-rig-slot^="user-variant-"]').count(), 15);
        await capture(variant.id + "-underbody-run-" + (facing === 1 ? "right" : "left"));
      }
      await page.getByLabel("Pose", { exact: true }).selectOption("idle");
      if ((await state()).facing !== 1) await page.locator("[data-user-facing]").click();
      await ready(); await reset();
      assert.deepEqual((await state()).appearance.userVariant.partOverrides, {});
    });
    await scenario(`${variant.id}: a foreign mask replaces only the mask and persists`, async () => {
      const foreign = catalogue.parts.find(part => part.slot === "mask" && catalogue.variants.some(other => other.id !== variant.id && other.defaultPartIds.includes(part.id)));
      assert.ok(foreign, "The installed catalogue must provide a mask from another character, including a one-preset review");
      await page.locator('[data-user-part-slot="mask"]').selectOption(foreign.id); await ready();
      const selected = (await state()).appearance.userVariant; await reload();
      assert.deepEqual((await state()).appearance.userVariant, selected);
      assert.deepEqual(selected.partOverrides, { mask: foreign.id });
      assert.equal(await page.locator('[data-user-fixture-rig] img[data-rig-slot="user-variant-mask"]').getAttribute("src"), foreign.src);
      await capture(variant.id + "-foreign-mask"); await reset();
    });
    await scenario(`${variant.id}: six poses and two facings use the production DOM and Canvas parts`, async () => {
      for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) for (const facing of [1, -1]) {
        await page.getByLabel("Pose", { exact: true }).selectOption(pose);
        if ((await state()).facing !== facing) await page.locator("[data-user-facing]").click();
        await ready();
        assert.equal(await page.locator('[data-user-fixture-rig] [data-rig-slot^="user-variant-"]').count(), own.length);
        assert.equal(await page.locator("[data-user-canvas-parts]").textContent(), `${own.length} pièces`);
        const coverage = await canvasCoverage();
        poses.push({ variant: variant.id, pose, facing, parts: own.length, ...coverage });
        await capture(variant.id + "-" + pose + (facing === 1 ? "-right" : "-left"));
      }
      await page.getByLabel("Pose", { exact: true }).selectOption("idle");
      if ((await state()).facing !== 1) await page.locator("[data-user-facing]").click(); await ready();
    });
    for (const id of availableWeaponIds) await scenario(`${id}: native weapon selection and loadout survive reload on ${variant.id}`, async () => {
      const entry = arsenal.entries.find(row => row.id === id), asset = arsenal.assets.find(row => row.id === entry?.defaultAssetId);
      assert.ok(entry && asset); await page.locator(`[data-user-weapon="${id}"]`).click(); await ready();
      const expected = await state(); assert.ok(Object.values(expected.appearance.producedArsenalSelections).includes(id));
      await reload();
      assert.deepEqual((await state()).appearance.producedArsenalSelections, expected.appearance.producedArsenalSelections);
      assert.deepEqual((await state()).loadout, expected.loadout);
      await page.getByLabel("Montrer les armes équipées", { exact: true }).check(); await ready();
      const renderedCasterId = expected.loadout.weaponIds.includes("plasma-caster")
        ? expected.appearance.producedArsenalSelections?.["plasma-caster"] : null;
      for (const scope of ["[data-user-fixture-rig]", "[data-user-homeworld-rig]"]) {
        assert.ok((await page.locator(`${scope} img`).evaluateAll(images => images.map(image => image.getAttribute("src")))).includes(asset.src));
        for (const part of own.filter(part => part.slot === "backpack" || part.carriedWeaponEntryId)) {
          const replaced = part.carriedWeaponEntryId && part.carriedWeaponEntryId === renderedCasterId;
          assert.equal(await page.locator(`${scope} img[data-rig-slot="user-variant-${part.slot}"]`).count(), replaced ? 0 : 1,
            `${id}: only the exact rendered native weapon replaces its carried copy ${part.id}`);
        }
      }
      await capture(id + "-equipped");
    });
    await page.getByLabel("Montrer les armes équipées", { exact: true }).uncheck(); await ready();
    for (const part of own.filter(part => part.carriedWeaponEntryId)) for (const scope of ["[data-user-fixture-rig]", "[data-user-homeworld-rig]"]) {
      assert.equal(await page.locator(`${scope} img[data-rig-slot="user-variant-${part.slot}"]`).count(), 1,
        `${part.id}: the carried equipment returns when the active weapon is not rendered`);
    }
  }
  for (const collection of accessoryCollections) {
    const base = variants[0], gear = catalogue.parts.filter(part => part.variantId === collection.id);
    const anatomy = catalogue.parts.filter(part => base.defaultPartIds.includes(part.id) && !part.removable);
    assert.equal(anatomy.length, 15); assert.ok(gear.length && gear.every(part => part.removable));
    assert.ok(!catalogue.variants.some(variant => variant.id === collection.id), "A portrait collection is never a body preset");
    await page.locator("[data-user-variant-select]").selectOption(base.id); await ready(); await reset();
    for (const control of await page.locator('[data-user-variant-parts="equipment"] select').all()) await control.selectOption("none");
    const loadoutBefore = (await state()).loadout;
    for (const part of gear) await page.locator(`[data-user-part-slot="${part.slot}"]`).selectOption(part.id);
    await ready();
    const expectedCount = 15 + gear.length;
    const assertAssembly = async (absent = null) => {
      for (const scope of ["[data-user-fixture-rig]", "[data-user-homeworld-rig]"]) {
        assert.equal(await page.locator(`${scope} [data-rig-slot^="user-variant-"]`).count(), expectedCount - (absent ? 1 : 0));
        for (const part of [...anatomy, ...gear]) {
          const image = page.locator(`${scope} img[data-rig-slot="user-variant-${part.slot}"]`);
          if (part === absent) assert.equal(await image.count(), 0);
          else assert.equal(await image.getAttribute("src"), part.src);
        }
      }
      assert.deepEqual((await state()).loadout, loadoutBefore);
    };
    await scenario(`${collection.id}: the complete accessory collection equips and saves on an existing fifteen-part body`, async () => {
      await assertAssembly(); const selected = (await state()).appearance.userVariant; await reload();
      assert.deepEqual((await state()).appearance.userVariant, selected); await assertAssembly();
      assert.equal(await page.locator(`[data-user-variant-select] option[value="${collection.id}"]`).count(), 0);
      await page.locator("[data-user-accessory-references] summary").click();
      assert.ok((await page.locator("[data-user-accessory-references]").textContent()).includes(collection.name));
      assert.equal(await page.locator(`[data-user-accessory-references] a[href="${collection.referenceSrc}"]`).count(), 1);
      await page.locator("[data-user-accessory-references] summary").click();
      await capture(collection.id + "-combined");
    });
    await scenario(`${collection.id}: every accessory detaches and reloads independently while all anatomical parts remain`, async () => {
      for (const part of gear) {
        await page.locator(`[data-user-part-slot="${part.slot}"]`).selectOption("none"); await ready();
        await assertAssembly(part); const selected = (await state()).appearance.userVariant; await reload();
        assert.deepEqual((await state()).appearance.userVariant, selected);
        assert.equal(selected.partOverrides[part.slot], null); await assertAssembly(part);
        await capture(collection.id + "-without-" + part.slot);
        await page.locator(`[data-user-part-slot="${part.slot}"]`).selectOption(part.id); await ready();
      }
      await assertAssembly();
    });
    await scenario(`${collection.id}: six poses in both directions render the selected accessories in DOM and Canvas`, async () => {
      for (const pose of ["idle", "run", "jump", "fall", "climb", "extract"]) for (const facing of [1, -1]) {
        await page.getByLabel("Pose", { exact: true }).selectOption(pose);
        if ((await state()).facing !== facing) await page.locator("[data-user-facing]").click();
        await ready(); await assertAssembly();
        assert.equal(await page.locator("[data-user-canvas-parts]").textContent(), `${expectedCount} pièces`);
        const coverage = await canvasCoverage();
        poses.push({ variant: base.id, collection: collection.id, pose, facing, parts: expectedCount, ...coverage });
        if (pose === "idle" || pose === "run") await capture(collection.id + "-" + pose + (facing === 1 ? "-right" : "-left"));
      }
      await page.getByLabel("Pose", { exact: true }).selectOption("idle");
      if ((await state()).facing !== 1) await page.locator("[data-user-facing]").click(); await ready();
    });
    for (const id of collection.weaponEntryIds ?? []) await scenario(`${id}: collection weapon selects, saves and replaces only its linked carried image`, async () => {
      const entry = arsenal.entries.find(row => row.id === id), asset = arsenal.assets.find(row => row.id === entry?.defaultAssetId);
      assert.ok(entry && asset, `${id}: collection weapon has a native source`);
      await page.locator(`[data-user-weapon="${id}"]`).click(); await ready();
      const selected = await state();
      assert.ok(Object.values(selected.appearance.producedArsenalSelections).includes(id));
      await reload();
      assert.deepEqual((await state()).appearance.producedArsenalSelections, selected.appearance.producedArsenalSelections);
      assert.deepEqual((await state()).loadout, selected.loadout);
      await page.getByLabel("Montrer les armes équipées", { exact: true }).check(); await ready();
      const casterId = selected.loadout.weaponIds.includes("plasma-caster")
        ? selected.appearance.producedArsenalSelections?.["plasma-caster"] : null;
      for (const scope of ["[data-user-fixture-rig]", "[data-user-homeworld-rig]"]) {
        const sources = await page.locator(`${scope} img`).evaluateAll(images => images.map(image => image.getAttribute("src")));
        assert.ok(sources.includes(asset.src), `${id}: actual equipped PNG renders in ${scope}`);
        for (const part of gear.filter(part => part.carriedWeaponEntryId)) {
          assert.equal(await page.locator(`${scope} img[data-rig-slot="user-variant-${part.slot}"]`).count(),
            part.carriedWeaponEntryId === casterId ? 0 : 1, `${id}: exact carried model replacement`);
        }
      }
      await capture(id + "-collection-equipped");
    });
    await page.getByLabel("Montrer les armes équipées", { exact: true }).uncheck(); await ready();
    for (const part of gear.filter(part => part.carriedWeaponEntryId)) for (const scope of ["[data-user-fixture-rig]", "[data-user-homeworld-rig]"]) {
      assert.equal(await page.locator(`${scope} img[data-rig-slot="user-variant-${part.slot}"]`).count(), 1,
        `${part.id}: carried model returns after hiding active weapons`);
    }
  }
  assert.deepEqual(errors, []); assert.deepEqual([...missing], [], "All requested native PNGs exist");
} catch (error) { failure = String(error); console.error(error); }
finally {
  if (page && failure) { try { await page.screenshot({ path: resolve(out, "failure.png"), fullPage: true }); } catch {} }
  writeFileSync(resolve(out, "verification.json"), JSON.stringify({ date: new Date().toISOString(), status: failure ? "FAIL" : "PASS",
    scope: accessoriesOnly ? "Installed series03 accessory collections on one existing fifteen-part body: combined selection, independent removal, real save/reload and six poses in both directions through production DOM, Homeworld and shared Canvas. No artistic 1:1 certification or new bodies."
      : "Installed series03 production editor, full/reference cards, independent removal, underbody, save/reload, foreign mask, weapon loadout, and six poses in both directions. No artistic 1:1 certification or full mission completion.",
    browser: browserVersion, runtimeDependencies, dependencyDifferences,
    dependencyScope: dependencyDifferences.length ? "Functional QA with the available isolated dependencies; the exact repository lockfile has not been exercised." : "Declared direct runtime dependencies match this review environment.",
    catalogueSha256: createHash("sha256").update(JSON.stringify(catalogue)).digest("hex"),
    arsenalSha256: createHash("sha256").update(JSON.stringify(arsenal)).digest("hex"),
    reviewedPresetIds: accessoriesOnly ? [] : ids, accessoryBodyId: accessoryIds.length ? ids[0] : null,
    reviewedAccessoryIds: accessoryIds, results, poses, errors, missingAssets: [...missing], failure }, null, 2) + "\n");
  await browser?.close(); if (server.listening) await new Promise(resolveClose => server.close(resolveClose));
}
if (failure) process.exitCode = 1;
