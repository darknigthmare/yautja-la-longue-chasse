import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import sharp from "sharp";
const bundle = await build({
  entryPoints: ["app/game/ClanWarAssaultSignal.tsx"], bundle: true, write: false,
  format: "cjs", platform: "node", jsx: "automatic", external: ["react/jsx-runtime"],
  loader: { ".module.css": "empty" }, logLevel: "silent",
});
const box = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: box, exports: box.exports, require: createRequire(import.meta.url) });
const { assaultSightReadout } = box.exports;
const ally = { id: "a", teamId: "t", unitId: "W3-U01", side: "ally", x: 36, hp: 9 };
const front = { id: "b", unitId: "W3-U02", side: "rival", x: 40, hp: 8 };
const rear = { ...front, id: "c", x: 43 };
const sight = (actors, orders, tick = 10, observer = ally) =>
  assaultSightReadout({ actors: [observer, ...actors], focusOrders: orders }, observer, 6, tick);
test("interposed, cloaked and dead rivals cannot leak into focus buttons", () => {
  assert.deepEqual(Array.from(sight([rear, front]).eligible, a => a.id), ["b"]);
  assert.equal(sight([rear, { ...front, assaultCloak: { active: true } }]).state, "undetected");
  assert.equal(sight([{ ...front, hp: 0 }]).state, "undetected");
  assert.equal(sight([rear]).state, "range");
  assert.equal(sight([front]).state, "visible");
});
test("only a live priority is displayed, an allied cloak suppresses firing", () => {
  const orders = { t: { targetId: "b", expiresAtTick: 11 } };
  assert.equal(sight([front], orders).state, "priority");
  assert.equal(sight([front], orders, 11).state, "visible");
  assert.equal(sight([front], orders, 10, { ...ally, assaultCloak: { active: true } }).state, "cloaked");
});
test("the five assault signals and four charter dials with their fill have transparent edges", async () => {
  for (const [family, ids, width] of [
    ["assault", ["undetected", "range", "visible", "priority", "cloaked"], 128],
    ["clan-charter", ["reserves", "coque", "moral", "fatigue", "fill"], 512],
  ]) for (const id of ids) {
    const image = sharp("public/game/interface/v208/" + family + "/" + id + ".webp");
    const m = await image.metadata();
    assert.deepEqual([m.width, m.height, m.hasAlpha], [width, 128, true]);
    const a = (await image.stats()).channels[3];
    assert.deepEqual([a.min, a.max], [0, 255]);
  }
});
test("all thirteen team and controller kit shapes retain their native bounds and transparency", async () => {
  const sets = [
    ["pit-team", ["arrivee","disponible","indisponible","intervention","ko","sortie","touche"].map(state=>"assistance-"+state),128,128],
    ["pit-team",["plaque-assistance"],384,96], ["pit-team",["jauge-equipe"],512,80],
    ["pit-team",["cellule-active","cellule-neutre"],64,32], ["rts-pad",["naviguer","valider"],128,128],
  ];
  for (const [family,files,width,height] of sets) for (const id of files) {
    const img=sharp("public/game/interface/v208/"+family+"/"+id+".webp");
    const meta=await img.metadata();
    assert.deepEqual([meta.width,meta.height,meta.hasAlpha],[width,height,true],id);
    const {min,max}=(await img.stats()).channels[3];
    assert.deepEqual([min,max],[0,255],id);
  }
});
