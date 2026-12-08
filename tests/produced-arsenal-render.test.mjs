import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const bundle = await build({
  stdin: { contents: `
    export { default as ProducedArsenalSection } from "./app/game/ProducedArsenalSection.tsx";
    export { HunterRigPreview } from "./app/game/HunterRigPreview.tsx";
    export { HuntWeaponIcon } from "./app/game/HuntFieldHud.tsx";
    export { defaultSave } from "./app/game/save.ts";
    export { WEAPONS, GEAR } from "./app/game/data.ts";
    export * from "./app/game/producedArsenal.ts";
  `, resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  external: ["/game/*", "/assets/*"],
  jsx: "automatic", outfile: "produced-arsenal-ssr.cjs", write: false, logLevel: "silent",
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;

function saveFixture() {
  const save = m.defaultSave("2026-12-04T10:00:00.000Z");
  save.inventory.unlockedWeaponIds = m.WEAPONS.map(weapon => weapon.id);
  save.inventory.unlockedGearIds = m.GEAR.map(gear => gear.id);
  return save;
}
function select(id) {
  const result = m.equipProducedArsenal(saveFixture(), id);
  assert.equal(result.ok, true, id);
  return result.save;
}
function preview(save, overrides = {}) {
  return renderToStaticMarkup(createElement(m.HunterRigPreview, {
    appearance: save.appearance, armorId: save.loadout.armorId, weaponIds: save.loadout.weaponIds,
    gearIds: save.loadout.gearIds, bladesExtended: true, ...overrides,
  }));
}
function producedImages(markup) {
  return [...markup.matchAll(/<img\b[^>]*\bsrc="(\/assets\/produced-arsenal\/[^" ]+)"[^>]*>/g)].map(match => match[1]);
}
function card(markup, id) {
  const result = markup.match(new RegExp(`<article\\b[^>]*data-produced-arsenal="${id}"[^>]*>[\\s\\S]*?<\\/article>`));
  assert.ok(result, id);
  return result[0];
}

test("the actual arsenal section initially mounts twelve models with native defaults and bounded navigation", () => {
  const markup = renderToStaticMarkup(createElement(m.ProducedArsenalSection, {
    save: saveFixture(), onEquip: () => true,
  }));
  assert.equal([...markup.matchAll(/data-produced-arsenal="/g)].length, 12);
  assert.match(markup, /data-gallery-page="1" data-gallery-page-size="12"/);
  assert.match(markup, /Pages des armes produites/);
  assert.ok(m.PRODUCED_ARSENAL.some(entry => entry.id === "warrior-flail-neca"));
  for (const entry of m.PRODUCED_ARSENAL.slice(0, 12)) {
    const body = card(markup, entry.id);
    const visual = m.producedArsenalEntryVisual(entry);
    assert.ok(body.includes(`src="${visual.src}"`), entry.id);
    assert.ok(body.includes(`width="${visual.width}" height="${visual.height}"`), entry.id);
    assert.equal([...body.matchAll(/aria-label="Équiper /g)].length, 1, entry.id);
  }
  assert.match(card(markup, "alpha-wrist-blades"), /Seconde lame/);
  // Later models and inspection views are reached by real page/filter actions
  // in qa-bounded-gallery-v252.mjs; SSR must not retain their image elements.
  for (const entry of m.PRODUCED_ARSENAL.slice(12)) assert.ok(!markup.includes(`data-produced-arsenal="${entry.id}"`));
});

test("Feral's separated blade is available for inspection but never replaces the complete equipped weapon", () => {
  const entry = m.producedArsenalById("feral-combistick");
  const detached = entry.visuals.find(visual => visual.id === "feral-combistick-blade-half-neca");
  assert.equal(detached.role, "component");
  assert.equal(detached.state, "alternate");
  const save = select(entry.id);
  for (const state of ["default", "folded", "extended", "alternate"]) {
    assert.equal(m.producedArsenalEntryVisual(entry, state).id, "feral-combistick-collapsed");
    assert.deepEqual(m.producedArsenalVisualsFor(save.appearance, "combistick", state)
      .map(visual => visual.id), ["feral-combistick-collapsed"]);
  }
  assert.deepEqual(producedImages(preview(save)), ["/assets/produced-arsenal/feral-combistick-collapsed.png"]);
});

test("the Assassin blade equips the existing wrist housing and follows its deployment state", () => {
  const entry = m.producedArsenalById("assassin-wristblade-neca");
  assert.deepEqual(entry.binding, { kind: "weapon", id: "wristblades" });
  assert.deepEqual(entry.visuals.map(visual => visual.role), ["main"]);
  const save = select(entry.id);
  assert.equal(save.loadout.weaponIds[0], "wristblades");
  const equipped = m.producedArsenalVisualsFor(save.appearance, "wristblades");
  assert.deepEqual(equipped.map(visual => visual.id), ["assassin-wristblade-neca"]);
  for (const bladesExtended of [false, true]) {
    const markup = preview(save, { bladesExtended });
    assert.match(markup, /data-rig-slot="blade-housing"/);
    assert.doesNotMatch(markup, /data-rig-slot="wristblades"/);
    const blade = markup.match(/<img\b[^>]*data-rig-slot="produced-wristblades-assassin-wristblade-neca"[^>]*>/);
    assert.ok(blade, "the selected native blade has its own wrist layer");
    assert.match(blade[0], new RegExp(`opacity:${bladesExtended ? 1 : 0}(?:;|\")`));
    assert.deepEqual(producedImages(markup), ["/assets/produced-arsenal/assassin-wristblade-neca.png"]);
  }
});

test("each equipped model is present in the real hunter DOM, including paired blades and gear", () => {
  for (const entry of m.PRODUCED_ARSENAL) {
    const save = select(entry.id);
    const markup = preview(save);
    const expected = m.producedArsenalVisualsFor(save.appearance, entry.binding.id).map(visual => visual.src).sort();
    assert.deepEqual(producedImages(markup).sort(), expected, entry.id);
    assert.doesNotMatch(markup, /(?:matrix|left|top|width|height)[^"<]*(?:NaN|Infinity)/, entry.id);
    const section = renderToStaticMarkup(createElement(m.ProducedArsenalSection, { save, onEquip: () => true }));
    assert.equal([...section.matchAll(/data-produced-arsenal="/g)].length, 12);
    if (m.PRODUCED_ARSENAL.indexOf(entry) < 12) assert.match(card(section, entry.id), /disabled="">Équipé<\/button>/, entry.id);
    else assert.ok(!section.includes(`data-produced-arsenal="${entry.id}"`), "equipped models do not mount a hidden extra card");
  }
});

test("stored models follow the real climbing/extraction pose state without adding inventory items", () => {
  const cases = [
    ["city-combistick", "city-combistick-extended", "city-combistick-collapsed"],
    ["kwei-combi-sword-neca", "kwei-yautja-sword-extended-neca", "kwei-yautja-sword-collapsed-neca"],
    ["dek-whip-neca", "dek-razor-grass-whip-extended-neca", "dek-razor-grass-whip-coiled-neca"],
  ];
  for (const [id, open, stored] of cases) {
    const save = select(id);
    assert.deepEqual(producedImages(preview(save)), [`/assets/produced-arsenal/${open}.png`], id);
    for (const pose of ["climb", "extract"]) {
      assert.deepEqual(producedImages(preview(save, { pose })), [`/assets/produced-arsenal/${stored}.png`], `${id}:${pose}`);
    }
    assert.equal(save.loadout.weaponIds.length, 2, id);
  }
});

test("legacy art stays visible until selected and inactive saved models stay off the rig", () => {
  const save = saveFixture();
  assert.deepEqual(producedImages(preview(save)), []);
  const selectedButInactive = { ...save, appearance: { ...save.appearance, producedArsenalSelections: {
    rifle: "emissary-neca-rifle", sword: "kwei-combi-sword-neca", "plasma-caster": "boar-removable-shoulder-cannon-neca",
  } }, loadout: { ...save.loadout, weaponIds: ["wristblades", "combistick"] } };
  assert.deepEqual(producedImages(preview(selectedButInactive)), []);
});

test("a source containing the complete Boar caster arm does not duplicate the legacy articulation", () => {
  const boar = preview(select("boar-removable-shoulder-cannon-neca"));
  assert.match(boar, /data-rig-slot="produced-caster"/);
  for (const slot of ["caster-mount", "caster-upper-arm", "caster-lower-arm", "caster-yoke"]) {
    assert.ok(!boar.includes(`data-rig-slot="${slot}"`), slot);
  }
});

test("user-reference shoulder assemblies contain their own support while historical caster models stay unchanged", () => {
  const entries = m.PRODUCED_ARSENAL.filter(entry => entry.binding.id === "plasma-caster");
  assert.ok(entries.some(entry => entry.id.startsWith("user-ref")));
  for (const entry of entries) {
    const markup = preview(select(entry.id));
    const complete = entry.id.startsWith("user-ref") || entry.id === "boar-removable-shoulder-cannon-neca";
    for (const slot of ["caster-mount", "caster-upper-arm", "caster-lower-arm", "caster-yoke"]) {
      assert.equal(markup.includes(`data-rig-slot="${slot}"`), !complete, `${entry.id}:${slot}`);
    }
    assert.match(markup, /data-rig-slot="produced-caster"/);
    const wrapper = markup.match(/<span\b[^>]*data-rig-placement="produced-caster"[^>]*>/)?.[0];
    assert.ok(wrapper);
    assert.match(wrapper, entry.id.startsWith("user-ref") ? /z-index:24(?:;|")/ : /z-index:60(?:;|")/);
  }
});

test("the actual field HUD resolves all sixteen weapon families to existing artwork sources", () => {
  assert.equal(m.WEAPONS.length, 16);
  for (const weapon of m.WEAPONS) {
    const markup = renderToStaticMarkup(createElement(m.HuntWeaponIcon, { id: weapon.id, shotLocked: false }));
    const produced = m.producedArsenalVisualFor({}, weapon.id);
    const expected = produced?.src ?? `/game/interface/v209/climat/arme-${weapon.id}.webp`;
    assert.ok(markup.includes(`background-image:url(${expected})`), weapon.id);
    assert.ok(markup.includes(`data-hunt-weapon-icon="${weapon.id}"`), weapon.id);
    assert.match(markup, /data-launch-locked="false"/);
    if (produced) assert.doesNotMatch(markup, /\/game\/interface\/v209\/climat\/arme-/);
  }
});

test("the field HUD uses each explicitly selected weapon model and retains the shot lock state", () => {
  for (const entry of m.PRODUCED_ARSENAL.filter(item => item.binding.kind === "weapon")) {
    const save = select(entry.id);
    const visual = m.producedArsenalVisualFor(save.appearance, entry.binding.id);
    const markup = renderToStaticMarkup(createElement(m.HuntWeaponIcon, {
      id: entry.binding.id, appearance: save.appearance, shotLocked: true,
    }));
    assert.ok(markup.includes(`background-image:url(${visual.src})`), entry.id);
    assert.ok(markup.includes(`data-produced-asset="${visual.id}"`), entry.id);
    assert.match(markup, /data-launch-locked="true"/);
    assert.doesNotMatch(markup, /\/game\/interface\/v209\/climat\/arme-/);
  }
});
