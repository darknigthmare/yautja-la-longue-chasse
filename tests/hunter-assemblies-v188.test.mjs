import test from "node:test";
import assert from "node:assert/strict";
import {
  progressFromSaveV196, validateAssembliesV188, normalizeAssembliesV188, isUnlockedV188, triLaserDotColorsV188,
  dreadOrnamentColorV188, CASTER_BONES_V188,
} from "../app/game/hunterAssembliesV188.ts";

const codes = (a, p) => validateAssembliesV188(a, p).map(i => i.code);

test("V188 caster : socle + 1..3 articulations + 1..4 segments de canon", () => {
  assert.deepEqual(codes({ caster: { baseId: "b", articulationIds: ["a1", "a2"], cannonSegmentIds: ["c", "barrel", "muzzle"], mountSide: "left" } }), []);
  assert.ok(codes({ caster: { baseId: "b", articulationIds: [], cannonSegmentIds: ["c"], mountSide: "left" } }).includes("caster-articulations"));
  assert.ok(codes({ caster: { baseId: "b", articulationIds: ["a"], cannonSegmentIds: ["1", "2", "3", "4", "5"], mountSide: "left" } }).includes("caster-cannon"));
  assert.deepEqual([...CASTER_BONES_V188.cannon], ["casterCannon", "casterBarrel", "casterMuzzle"]);
});

test("V188 tri-laser : couleur commune et surcharge par point", () => {
  assert.deepEqual(triLaserDotColorsV188({ color: "#00ff00", dotColors: [null, "#0000ff", null] }), ["#00ff00", "#0000ff", "#00ff00"]);
  assert.ok(codes({ triLaser: { color: "vert" } }).includes("bad-color"));
  assert.ok(codes({ triLaser: { color: "#ff0000", intensity: 3 } }).includes("laser-intensity"));
});

test("V188 wristblades : boîtier + 1..4 lames, un ensemble par côté", () => {
  assert.deepEqual(codes({ wristblades: [{ side: "right", housingId: "h", bladeIds: ["l1", "l2"], bladeStaggerMs: [0, 40] }] }), []);
  const bad = codes({ wristblades: [{ side: "right", housingId: "", bladeIds: [] }, { side: "right", housingId: "h", bladeIds: ["a"], bladeStaggerMs: [0, 1] }] });
  for (const c of ["wristblades-housing-missing", "wristblades-count", "wristblades-duplicate-side", "wristblades-stagger"]) assert.ok(bad.includes(c), c);
});

test("V188 backpack : ouverture, compartiments, capacité et types", () => {
  assert.deepEqual(codes({ backpack: { modelId: "field-pack", state: "open", contents: { main: [{ itemId: "m", kind: "medicomp" }] } } }), []);
  assert.ok(codes({ backpack: { modelId: "trophy-frame", state: "open", contents: {} } }).includes("backpack-not-openable"));
  const c = codes({ backpack: { modelId: "field-pack", state: "open", contents: { side: [{ itemId: "x", kind: "medicomp" }, { itemId: "y", kind: "cell" }, { itemId: "z", kind: "cell" }] } } });
  assert.ok(c.includes("backpack-capacity")); assert.ok(c.includes("backpack-item-kind"));
});

test("V188 biomask : accroches conditionnelles, emplacement unique, laser dégagé", () => {
  const locked = codes({ maskAttachments: [{ attachmentId: "xeno-jaw", socket: "chin" }] }, {});
  assert.ok(locked.includes("mask-locked"));
  assert.deepEqual(codes({ maskAttachments: [{ attachmentId: "xeno-jaw", socket: "chin" }] }, { trophies: { xenomorph: 1 } }), []);
  const c = codes({ maskAttachments: [{ attachmentId: "teeth-row", socket: "chin" }, { attachmentId: "finger-bones", socket: "chin" }, { attachmentId: "crest-plate", socket: "crest" }] }, { clanId: "k" });
  for (const x of ["mask-socket-taken", "mask-socket", "mask-blocks-laser"]) assert.ok(c.includes(x), x);
  assert.ok(isUnlockedV188({ type: "trophy-of", species: "any", count: 5 }, { trophies: { a: 2, b: 3 } }));
});

test("V188 ceinture : emplacements compatibles, 2 objets max par point", () => {
  assert.deepEqual(codes({ belt: { beltId: "b", items: [{ mount: "hip-left", kind: "medicomp", itemId: "m" }, { mount: "back", kind: "combistick", itemId: "c" }] } }), []);
  const c = codes({ belt: { beltId: "b", items: [{ mount: "front", kind: "combistick", itemId: "c" },
    { mount: "hip-left", kind: "pouch", itemId: "1" }, { mount: "hip-left", kind: "pouch", itemId: "2" }, { mount: "hip-left", kind: "knife", itemId: "3" }] } });
  assert.ok(c.includes("belt-mount")); assert.ok(c.includes("belt-overloaded"));
});

test("V189 : trophées suspendus dans le dos (PHG)", () => {
  assert.deepEqual(codes({ belt: { beltId: "b", items: [{ mount: "back-hanging", kind: "trophy-skull", itemId: "wolf-skull" }] } }), []);
  assert.ok(codes({ belt: { beltId: "b", items: [{ mount: "back-hanging", kind: "combistick", itemId: "c" }] } }).includes("belt-mount"));
});

test("V188 dreads : couleur des mèches et des ornements indépendantes", () => {
  const d = { hair: "#2b2118", ornament: "#c9a227", ornamentOverrides: { "3": "#b0b0b0" } };
  assert.deepEqual(codes({ dreadColors: d }), []);
  assert.equal(dreadOrnamentColorV188(d, "3"), "#b0b0b0");
  assert.equal(dreadOrnamentColorV188(d, "1"), "#c9a227");
  assert.ok(codes({ dreadColors: { hair: "#000000", ornament: "or" } }).includes("bad-color"));
});

test("V188 normalisation : sauvegarde partiellement invalide nettoyée sans erreur", () => {
  assert.equal(normalizeAssembliesV188(undefined), undefined);
  const n = normalizeAssembliesV188({
    triLaser: { color: "#123456" },
    caster: { baseId: "b", articulationIds: [], cannonSegmentIds: ["c"], mountSide: "left" },
    backpack: { modelId: "field-pack", state: "open", contents: { nope: [] } },
    maskAttachments: [{ attachmentId: "xeno-jaw", socket: "chin" }, { attachmentId: "teeth-row", socket: "brow" }],
    belt: { beltId: "b", items: [{ mount: "front", kind: "combistick", itemId: "c" }, { mount: "back", kind: "trap", itemId: "t" }] },
    wristblades: [{ side: "left", housingId: "h", bladeIds: ["a"] }, { side: "left", housingId: "h2", bladeIds: ["b"] }],
  }, {});
  assert.deepEqual(n.triLaser, { color: "#123456" });
  assert.equal(n.caster, undefined);
  assert.deepEqual(n.backpack, { modelId: "field-pack", state: "closed", contents: {} });
  assert.deepEqual(n.maskAttachments.map(m => m.attachmentId), ["teeth-row"]);
  assert.deepEqual(n.belt.items.map(i => i.itemId), ["t"]);
  assert.equal(n.wristblades.length, 1);
});

test("V196 : chargement de sauvegarde sans progression — accroches conservées (contrôle structurel)", () => {
  const n = normalizeAssembliesV188({ maskAttachments: [{ attachmentId: "xeno-jaw", socket: "chin" }] });
  assert.deepEqual(n.maskAttachments.map(m => m.attachmentId), ["xeno-jaw"]);
  assert.ok(!validateAssembliesV188({ maskAttachments: [{ attachmentId: "xeno-jaw", socket: "chin" }] }).some(i => i.code === "mask-locked"));
});

test("V196 : progression depuis la sauvegarde (rang acquis, trophées)", () => {
  const p = progressFromSaveV196({ profile: { rankId: "blooded", acquiredRankIdV166: "elite" },
    trophies: [{ targetKind: "beast", definitionId: "xeno-drone-skull" }, { targetKind: "beast", definitionId: "boar-tusk" }, { targetKind: "human", definitionId: "skull" }] });
  assert.equal(p.rank, 3);
  assert.deepEqual(p.trophies, { xenomorph: 1, beast: 1, human: 1 });
  assert.ok(!validateAssembliesV188({ maskAttachments: [{ attachmentId: "xeno-jaw", socket: "chin" }] }, p).length);
});
