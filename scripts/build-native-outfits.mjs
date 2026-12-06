/** Compose immutable native bodies + fitted equipment, then extract each layer.
 * The resulting 96 compact armour PNGs are the production assets. All geometry
 * is baked once by Chromium Canvas; source matrices remain authoring metadata.
 * Rebuild: USER_VARIANTS_BROWSER_PROVIDER=/path/to/provider node scripts/build-native-outfits.mjs
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { build } from "esbuild";
import { chromium } from "playwright-core";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const stage = "production/native-outfits-20261206";
const assetRoot = "/game/assets/v3/actors/yautja/hunter/outfits-fitted";
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const run = promisify(execFile);
const output = await build({ absWorkingDir: root, entryPoints: ["scripts/native-outfit-blueprint.ts"], bundle: true, platform: "node", format: "esm", write: false, logLevel: "silent" });
const { nativeOutfitBlueprint } = await import("data:text/javascript;base64," + Buffer.from(output.outputFiles[0].text).toString("base64"));
const blueprint = nativeOutfitBlueprint();
const sources = {}, cached = new Map();
const source = async pathname => {
  if (!cached.has(pathname)) cached.set(pathname, (async () => {
    const file = resolve(root, "public", "." + pathname);
    assert.ok(file.startsWith(resolve(root, "public") + sep));
    const bytes = await readFile(file).catch(async () => (await run("git", ["show", `HEAD:public${pathname}`], { cwd: root, maxBuffer: 10 * 1024 * 1024, encoding: "buffer" })).stdout);
    sources[pathname] = hash(bytes);
    return bytes;
  })());
  return cached.get(pathname);
};
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;
  if (pathname === "/") { res.end("<!doctype html><title>Native outfit extraction</title>"); return; }
  try {
    const bytes = await source(pathname);
    res.writeHead(200, { "Content-Type": ({ ".webp": "image/webp", ".svg": "image/svg+xml", ".png": "image/png" })[extname(pathname)] || "application/octet-stream" }); res.end(bytes);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(ok => server.listen(0, "127.0.0.1", ok));
const providerModule = process.env.USER_VARIANTS_BROWSER_PROVIDER ? createRequire(import.meta.url)(process.env.USER_VARIANTS_BROWSER_PROVIDER) : null;
const provider = providerModule?.default ?? providerModule;
let browser;
const manifest = { schema: 1, status: "generated-unvalidated", canvas: blueprint.canvas,
  sourceArt: blueprint.sourceArt, exportRecipe: "scripts/native-outfit-blueprint.ts", equipmentInventory: blueprint.accessoryInventory,
  sourceHashes: sources, morphs: {}, counts: {}, verification: {} };
const runtime = {};
const savePng = async (path, uri) => {
  const bytes = Buffer.from(uri.split(",")[1], "base64");
  const file = resolve(root, path);
  await mkdir(resolve(file, ".."), { recursive: true }); await writeFile(file, bytes);
  return { path, sha256: hash(bytes) };
};
try {
  browser = await chromium.launch(provider ? { executablePath: await provider.executablePath(), args: provider.args, headless: true }
    : { executablePath: process.env.USER_VARIANTS_CHROMIUM_PATH || "/usr/bin/chromium", headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  for (const spec of blueprint.morphs) {
    await source(spec.originalBody);
    const result = await page.evaluate(async ({ spec, presets, chests, shoulders }) => {
      const W = 256, H = 384;
      const images = new Map();
      const load = async src => {
        if (!images.has(src)) images.set(src, (async () => { const img = new Image(); img.src = src; await img.decode(); return img; })());
        return images.get(src);
      };
      const canvas = (width = W, height = H) => { const c = document.createElement("canvas"); c.width = width; c.height = height;
        c.getContext("2d", { willReadFrequently: true }); return c; };
      const raw = c => c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
      const equal = (a, b) => { const x = raw(a), y = raw(b); let n = 0; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) n++; return n; };
      const body = new Map(await Promise.all(spec.body.map(async part => [part.id, await load(part.src)])));
      const layers = new Map();
      const exports = [];
      for (const [group, items] of [["armor", spec.plates], ["accessory", spec.accessories]]) for (const item of items) {
        const layer = canvas(), ctx = layer.getContext("2d");
        const m = item.matrix; ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
        if (item.keep) { ctx.beginPath(); for (const rect of item.keep) ctx.rect(...rect); ctx.clip(); }
        ctx.drawImage(await load(item.src), 0, 0, W, H);
        const pixels = raw(layer); let minX = W, minY = H, maxX = -1, maxY = -1, solidPixels = 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (pixels[(y * W + x) * 4 + 3]) {
          minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); solidPixels++;
        }
        if (maxX < 0) throw new Error(`${spec.morph}/${item.key}: empty extraction`);
        const placement = { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
        const cut = canvas(placement.width, placement.height);
        // Copy premultiplied pixels directly. getImageData/putImageData would
        // round-trip through straight alpha and change a few fringe channels.
        cut.getContext("2d").drawImage(layer, placement.x, placement.y, placement.width, placement.height, 0, 0, placement.width, placement.height);
        const restored = canvas(); restored.getContext("2d").drawImage(cut, placement.x, placement.y);
        const mismatch = equal(layer, restored);
        if (mismatch) throw new Error(`${spec.morph}/${item.key}: ${mismatch} channel differences after extraction`);
        let contactPixels;
        if (item.contactPart) {
          const owner = canvas(); owner.getContext("2d").drawImage(body.get(item.contactPart), 0, 0); const ownerPixels = raw(owner);
          contactPixels = 0; for (let p = 3; p < pixels.length; p += 4) if (pixels[p] >= 32 && ownerPixels[p] >= 32) contactPixels++;
          if (!contactPixels) throw new Error(`${spec.morph}/${item.key}: no contact with ${item.contactPart}`);
        }
        layers.set(item.key, { item, layer, cut, placement });
        exports.push({ group, ...item, placement, solidPixels, contactPixels, mismatch, layerPng: layer.toDataURL(), cutPng: cut.toDataURL() });
      }
      function composition(chest, shoulder, cropped, accessories = false, scout = false, nativeGauntlet = false) {
        const out = canvas(), ctx = out.getContext("2d");
        const events = spec.body.map(part => ({ z: part.z, key: `body:${part.id}`, draw: () => ctx.drawImage(body.get(part.id), 0, 0) }));
        const selected = spec.plates.filter(item => item.id.startsWith("chest-") ? item.id === chest
          : item.id.startsWith("shoulder-") ? item.id === shoulder : !scout || item.id === "belt");
        if (accessories) selected.push(...spec.accessories.filter(item => !item.key.startsWith(nativeGauntlet ? "gauntlet-factory-" : "gauntlet-native-")));
        for (const item of selected) {
          const entry = layers.get(item.key);
          const draw = context => {
            if (item.side === "back") context.filter = "brightness(.72)";
            if (cropped) context.drawImage(entry.cut, entry.placement.x, entry.placement.y);
            else context.drawImage(entry.layer, 0, 0);
            context.filter = "none";
          };
          events.push({ z: item.z, key: item.key, draw: () => draw(ctx) });
          if (item.wrap) events.push({ z: item.wrap.z, key: `${item.key}:wrap`, draw: () => {
            const wrap = canvas(), wc = wrap.getContext("2d"); draw(wc); wc.globalCompositeOperation = "destination-in"; wc.drawImage(body.get(item.wrap.part), 0, 0); ctx.drawImage(wrap, 0, 0);
          } });
        }
        events.sort((a, b) => a.z - b.z); for (const event of events) event.draw();
        return { canvas: out, stack: events.map(({ z, key }) => ({ z, key })) };
      }
      const masters = [];
      for (const [style, parts] of Object.entries(presets)) {
        const original = composition(parts.chest, parts.shoulder, false), rebuilt = composition(parts.chest, parts.shoulder, true);
        const mismatch = equal(original.canvas, rebuilt.canvas);
        if (mismatch) throw new Error(`${spec.morph}/${style}: master reconstruction mismatch ${mismatch}`);
        masters.push({ id: style, chest: parts.chest, shoulder: parts.shoulder, stack: original.stack, mismatch, png: original.canvas.toDataURL() });
      }
      const mixedChecks = [];
      for (const chest of chests) for (const shoulder of shoulders) for (const scout of [false, true]) {
        const a = composition(chest, shoulder, false, false, scout), b = composition(chest, shoulder, true, false, scout);
        const mismatch = equal(a.canvas, b.canvas);
        if (mismatch) throw new Error(`${spec.morph}/${chest}/${shoulder}: mix mismatch`);
        mixedChecks.push({ chest, shoulder, armor: scout ? "scout" : "hunter-or-berserker", mismatch });
      }
      const equipped = composition("chest-classic", "shoulder-classic", false, true);
      const restoredEquipment = composition("chest-classic", "shoulder-classic", true, true);
      const nativeEquipment = composition("chest-classic", "shoulder-classic", true, true, false, true);
      const equipmentMismatch = equal(equipped.canvas, restoredEquipment.canvas);
      if (equipmentMismatch) throw new Error("Equipped master mismatch");
      return { exports, masters, mixedChecks, accessoryMaster: { png: equipped.canvas.toDataURL(), stack: equipped.stack, mismatch: equipmentMismatch },
        nativeAccessoryMaster: { png: nativeEquipment.canvas.toDataURL(), stack: nativeEquipment.stack } };
    }, { spec, presets: blueprint.presets, chests: blueprint.chests, shoulders: blueprint.shoulders });
    const entry = { originalBody: spec.originalBody, body: spec.body, plates: [], accessories: [], masters: [], mixes: result.mixedChecks };
    runtime[spec.morph] = {};
    for (const item of result.exports) {
      const { layerPng, cutPng, ...metadata } = item;
      const layer = await savePng(`${stage}/layers/${spec.morph}/${item.key}.png`, layerPng);
      const path = item.group === "armor" ? `public${assetRoot}/${spec.morph}/${item.key}.png` : `${stage}/accessories/${spec.morph}/${item.key}.png`;
      const cutout = await savePng(path, cutPng);
      const record = { ...metadata, layer, cutout };
      (item.group === "armor" ? entry.plates : entry.accessories).push(record);
      if (item.group === "armor") runtime[spec.morph][item.key] = { src: `${assetRoot}/${spec.morph}/${item.key}.png`, placement: item.placement };
    }
    for (const { png, ...master } of result.masters) entry.masters.push({ ...master,
      ...await savePng(`${stage}/masters/${spec.morph}-${master.id}.png`, png) });
    const { png, ...accessory } = result.accessoryMaster;
    entry.accessoryMaster = { ...accessory, ...await savePng(`${stage}/masters/${spec.morph}-equipped-accessories.png`, png) };
    const { png: nativePng, ...native } = result.nativeAccessoryMaster;
    entry.nativeAccessoryMaster = { ...native, ...await savePng(`${stage}/masters/${spec.morph}-native-gauntlet.png`, nativePng) };
    manifest.morphs[spec.morph] = entry;
    console.log(`${spec.morph}: ${entry.plates.length} runtime armour cuts, ${entry.accessories.length} accessory cuts, ${entry.masters.length} outfit masters; exact recomposition`);
  }
  manifest.counts = { bodies: 6, immutableBodySegments: 90, runtimeArmorCutouts: 96, accessoryReviewCutouts: 78, outfitMasters: 30, accessoryMasters: 6, nativeFallbackMasters: 6, mixedRecompositions: 192 };
  manifest.verification = { extractionChannelMismatches: 0, masterChannelMismatches: 0, bodyFilesOverwritten: 0, humanArtValidated: false };
  const proofRows = [];
  manifest.diskRecomposition = [];
  for (const morph of ["classic", "super"]) {
    const entry = manifest.morphs[morph], master = entry.masters.find(item => item.id === "classic");
    const uri = async path => "data:image/" + (path.endsWith(".webp") ? "webp" : "png") + ";base64," + (await readFile(resolve(root, path))).toString("base64");
    const body = await Promise.all(entry.body.map(async item => ({ ...item, uri: await uri("public" + item.src) })));
    const cuts = await Promise.all(entry.plates.map(async item => ({ key: item.key, side: item.side, wrap: item.wrap, placement: item.placement, uri: await uri(item.cutout.path) })));
    const proof = await page.evaluate(async ({ body, cuts, master, reference }) => {
      const canvas = () => { const c = document.createElement("canvas"); c.width = 256; c.height = 384; c.getContext("2d", { willReadFrequently: true }); return c; };
      const load = async uri => { const image = new Image(); image.src = uri; await image.decode(); return image; };
      const bodies = new Map(await Promise.all(body.map(async item => [item.id, await load(item.uri)])));
      const pieces = new Map(await Promise.all(cuts.map(async item => [item.key, { ...item, image: await load(item.uri) }])));
      const rebuilt = canvas(), context = rebuilt.getContext("2d"), equipment = canvas(), ec = equipment.getContext("2d");
      const draw = (ctx, piece) => {
        const p = piece.placement; if (piece.side === "back") ctx.filter = "brightness(.72)";
        ctx.drawImage(piece.image, p.x, p.y, p.width, p.height); ctx.filter = "none";
      };
      for (const layer of master.stack) {
        if (layer.key.startsWith("body:")) { context.drawImage(bodies.get(layer.key.slice(5)), 0, 0); continue; }
        const isWrap = layer.key.endsWith(":wrap"), piece = pieces.get(layer.key.replace(/:wrap$/, ""));
        if (!isWrap) { draw(context, piece); draw(ec, piece); continue; }
        const mask = canvas(), mc = mask.getContext("2d"); draw(mc, piece); mc.globalCompositeOperation = "destination-in";
        mc.drawImage(bodies.get(piece.wrap.part), 0, 0); context.drawImage(mask, 0, 0);
      }
      const comparison = canvas(); comparison.getContext("2d").drawImage(await load(reference), 0, 0);
      const first = comparison.getContext("2d").getImageData(0, 0, 256, 384).data, second = context.getImageData(0, 0, 256, 384).data;
      let changedChannels = 0, maximumDelta = 0;
      for (let index = 0; index < first.length; index++) if (first[index] !== second[index]) { changedChannels++; maximumDelta = Math.max(maximumDelta, Math.abs(first[index] - second[index])); }
      return { changedChannels, maximumDelta, rebuilt: rebuilt.toDataURL(), equipment: equipment.toDataURL() };
    }, { body, cuts, master, reference: await uri(master.path) });
    assert.equal(proof.changedChannels, 0, `${morph}: disk PNG recomposition must exactly reproduce the saved master`);
    const rebuilt = await savePng(`${stage}/proof/${morph}-reassembled-from-cuts.png`, proof.rebuilt);
    const equipment = await savePng(`${stage}/proof/${morph}-equipment-only.png`, proof.equipment);
    manifest.diskRecomposition.push({ morph, master: master.path, rebuilt, changedChannels: proof.changedChannels, maximumDelta: proof.maximumDelta });
    proofRows.push([
      { path: "public" + entry.originalBody, label: `${morph} / corps original` }, { path: master.path, label: "Master equipe" },
      { path: equipment.path, label: "10 decoupes / positions conservees" }, { path: rebuilt.path, label: "Reassemble / 0 canal different" },
    ]);
  }
  // Preserve an explicit source fingerprint independently of generated artwork.
  await writeFile(resolve(root, `${stage}/manifest.json`), JSON.stringify(manifest, null, 2) + "\n");
  await writeFile(resolve(root, "app/game/hunterNativeOutfitData.json"), JSON.stringify(runtime, null, 2) + "\n");
  // Labelled sheets use the actual produced PNGs, never a new illustrative redraw.
  const labels = (text, width) => Buffer.from(`<svg width="${width}" height="28"><rect width="100%" height="100%" fill="#15211e"/><text x="12" y="20" font-family="sans-serif" font-size="14" fill="#e8f4ed">${text}</text></svg>`);
  const sheets = [
    { name: "all-native-outfits.png", columns: 5, rows: 6, paths: blueprint.morphs.flatMap(spec => Object.keys(blueprint.presets).map(style => ({ path: `${stage}/masters/${spec.morph}-${style}.png`, label: `${spec.morph} / ${style}` }))) },
    { name: "all-native-accessories.png", columns: 6, rows: 1, paths: blueprint.morphs.map(spec => ({ path: `${stage}/masters/${spec.morph}-equipped-accessories.png`, label: spec.morph })) },
    { name: "composition-extraction-proof.png", columns: 4, rows: 2, paths: proofRows.flat() },
  ];
  for (const sheet of sheets) {
    const composites = [];
    for (let index = 0; index < sheet.paths.length; index++) {
      const { path, label } = sheet.paths[index], left = index % sheet.columns * 256, top = Math.floor(index / sheet.columns) * 412;
      composites.push({ input: labels(label, 256), left, top }, { input: await readFile(resolve(root, path)), left, top: top + 28 });
    }
    await sharp({ create: { width: sheet.columns * 256, height: sheet.rows * 412, channels: 4, background: "#192a24" } }).composite(composites).png().toFile(resolve(root, `${stage}/${sheet.name}`));
  }
  console.log(JSON.stringify(manifest.counts));
} finally { await browser?.close(); await new Promise(ok => server.close(ok)); }
