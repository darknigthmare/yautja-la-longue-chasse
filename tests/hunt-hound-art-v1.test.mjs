import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const prefixes = ["tracker-hound-2010", "assassin-hound-2018"];
const ids = prefixes.flatMap(prefix => ["idle-right", "stride-a-right", "stride-b-right", "bite-right"].map(pose => `${prefix}-${pose}`));
const fixture = { schemaVersion: 1, assets: ids.map(id => ({ id, src: `/assets/hunt-support-v1/${id}.png`, width: 512, height: 256,
  bounds: { x: 32, y: 30, width: 440, height: 196 }, pivot: { x: 252, y: 226 }, nativeFacing: "right",
  artStatus: "generated-unvalidated", sourceUrls: [], sha256: "1".repeat(64) })) };
const require = createRequire(import.meta.url);
const paints = [];
const document = { createElement(tag) {
  assert.equal(tag, "canvas");
  const surface = { tag: "painted-animal-fixture", width: 0, height: 0, getContext() {
    return { globalAlpha: 1, drawImage() {}, scale() {}, translate() {},
      fillRect(...rect) { paints.push({ color: this.fillStyle, alpha: this.globalAlpha, rect }); },
    };
  } };
  return surface;
} };
async function load(art = fixture) {
  const bundle = await build({ stdin: { contents: `
    export * from './app/game/huntHoundArtV1.ts';
    export * from './app/game/huntHoundCatalogueV1.ts';
    export {HOUND_CATALOGUE_V147, kennelCandidatesV147, recruitAtKennelV147} from './app/game/systems/houndKennelV147.ts';
    export {houndAptitudeV147, emptyHuntingHoundsV147, HOUND_KENNEL_LOCATION_V147} from './app/game/systems/huntingHoundsV147.ts';
    export {default as originalCatalogue} from './app/game/data/companionCatalogueV56.json';
  `, resolveDir: root, loader: "ts" }, bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
    write: false, logLevel: "silent", plugins: [{ name: "synthetic-art-metadata", setup(build) {
      build.onLoad({ filter: /huntSupportArtV1\.json$/ }, () => ({ contents: JSON.stringify(art), loader: "json" }));
    } }],
  });
  const loaded = { exports: {} };
  runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require, document });
  return loaded.exports;
}
const m = await load();
const plain = value => JSON.parse(JSON.stringify(value));
const bank = () => Object.fromEntries(ids.map(id => [id, { id, naturalWidth: 512, naturalHeight: 256 }]));
const state = (patch = {}) => ({ x: 410, y: 300, facing: 1, phase: "idle", clockSeconds: 0, ...patch });
function canvas() {
  const calls = [], stack = [];
  const ctx = { globalAlpha: 1, save() { stack.push(this.globalAlpha); }, restore() { this.globalAlpha = stack.pop(); },
    translate(x, y) { calls.push({ type: "translate", x, y }); }, rotate(angle) { calls.push({ type: "rotate", angle }); },
    scale(x, y) { calls.push({ type: "scale", x, y }); },
    drawImage(image, ...args) { calls.push({ type: "image", id: image.id ?? image.tag, args, opacity: this.globalAlpha }); },
  };
  return { ctx, calls, stack };
}

test("the 2010 catalogue row derives real manifest geometry and adds one identity without replacing V56 companions", () => {
  const additions = m.huntHoundCatalogueAdditionsV1();
  assert.equal(additions.length, 1); const row = additions[0];
  assert.equal(row.id, "tracker-hound-2010"); assert.equal(row.name, "Tracker — molosse 2010");
  assert.equal(row.width, 512); assert.equal(row.height, 256); assert.deepEqual(plain(row.alphaBounds), [32, 30, 472, 226]);
  assert.equal(row.imagePath, "/assets/hunt-support-v1/tracker-hound-2010-idle-right.png");
  assert.equal(m.HOUND_CATALOGUE_V147.length, m.originalCatalogue.entries.length + 1);
  for (const original of m.originalCatalogue.entries) {
    const installed = m.HOUND_CATALOGUE_V147.find(entry => entry.id === original.id);
    assert.ok(installed);
    for (const key of ["name", "description", "imagePath", "facing", "width", "height"]) assert.equal(installed[key], original[key]);
    assert.deepEqual(plain(installed.alphaBounds), plain(original.alphaBounds));
  }
  assert.equal(m.HOUND_CATALOGUE_V147.filter(entry => entry.id === "user-preddog-2018").length, 1);
  assert.equal(m.huntHoundIdentityV1("original-companion-05"), null);
});

test("missing or malformed delivery metadata cannot register a recruitable invisible 2010 animal", async () => {
  const absent = await load({ schemaVersion: 1, assets: [] });
  assert.equal(absent.huntHoundCatalogueAdditionsV1().length, 0);
  assert.equal(absent.kennelCandidatesV147(absent.emptyHuntingHoundsV147()).some(entry => entry.id === "tracker-hound-2010"), false);
  const invalid = structuredClone(fixture);
  invalid.assets.find(asset => asset.id === "tracker-hound-2010-idle-right").bounds.width = 900;
  const broken = await load(invalid);
  assert.equal(broken.huntHoundCatalogueAdditionsV1().length, 0);
});

test("the two explicit identities select their own loaded poses and never override an original companion", () => {
  const art = bank();
  for (const [catalogueId, prefix] of [["tracker-hound-2010", "tracker-hound-2010"], ["user-preddog-2018", "assassin-hound-2018"]]) {
    assert.equal(m.huntHoundSpriteIdV1(art, catalogueId, state()), `${prefix}-idle-right`);
    assert.equal(m.huntHoundSpriteIdV1(art, catalogueId, state({ phase: "bite" })), `${prefix}-bite-right`);
    assert.equal(m.huntHoundSpriteIdV1(art, catalogueId, state({ phase: "moving", clockSeconds: 0.02 })), `${prefix}-stride-a-right`);
    assert.equal(m.huntHoundSpriteIdV1(art, catalogueId, state({ phase: "moving", clockSeconds: 0.18 })), `${prefix}-stride-b-right`);
  }
  assert.equal(m.huntHoundSpriteIdV1(art, "original-companion-01", state()), null);
  assert.equal(m.huntHoundSpriteIdV1(art, "constructor", state()), null);
});

test("incomplete walk or bite art falls back to the real idle image, with no synthetic replacement", () => {
  const art = bank(); delete art["tracker-hound-2010-stride-b-right"]; delete art["tracker-hound-2010-bite-right"];
  for (const phase of ["moving", "bite"]) assert.equal(m.huntHoundSpriteIdV1(art, "tracker-hound-2010", state({ phase })), "tracker-hound-2010-idle-right");
  delete art["tracker-hound-2010-idle-right"];
  const c = canvas();
  assert.equal(m.drawHuntHoundV1(c.ctx, art, "tracker-hound-2010", state()), false);
  assert.equal(c.calls.length, 0);
});

test("native draw keeps a 54px footprint height and feet origin; left travel is an explicit mirrored display transform", () => {
  for (const facing of [-1, 1]) {
    const c = canvas(); assert.equal(m.drawHuntHoundV1(c.ctx, bank(), "tracker-hound-2010", state({ facing })), true);
    assert.deepEqual(c.calls.find(call => call.type === "translate"), { type: "translate", x: 410, y: 300 });
    assert.deepEqual(c.calls.find(call => call.type === "scale"), { type: "scale", x: facing, y: 1 });
    const image = c.calls.find(call => call.type === "image");
    assert.equal(image.id, "tracker-hound-2010-idle-right"); assert.ok(Math.abs(image.args.at(-1) - 54) < 1e-8); assert.ok(Math.abs(image.args.at(-3) + 54) < 1e-8);
    assert.equal(c.ctx.globalAlpha, 1); assert.equal(c.stack.length, 0);
  }
});

test("existing animal tint is painted on the selected new pose and the caller's context is restored", () => {
  paints.length = 0;
  const c = canvas();
  assert.equal(m.drawHuntHoundV1(c.ctx, bank(), "user-preddog-2018", state({ phase: "bite",
    appearance: { coat: "#456745", marking: "none", harness: null } })), true);
  assert.equal(c.calls.find(call => call.type === "image").id, "painted-animal-fixture");
  assert.ok(paints.some(paint => paint.color === "#456745" && paint.alpha === 0.42));
  assert.equal(c.ctx.globalAlpha, 1); assert.equal(c.stack.length, 0);
});
