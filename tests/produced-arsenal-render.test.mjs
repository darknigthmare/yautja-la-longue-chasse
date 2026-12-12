import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";
import { confirmedBadlandsEraFixtureV1 } from './helpers/badlands-era-fixture-v1.mjs';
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
    export { createSpaceRoutesV159, SPACE_ROUTES_V159 } from "./app/game/systems/spaceRoutesV159.ts";
    export { WEAPONS, GEAR } from "./app/game/data.ts";
    export * from "./app/game/producedArsenal.ts";
    export { modularWeaponKit } from "./app/game/modularWeapons.ts";
    export { CLAN_LEADER_TENTACLE_V264, clanLeaderTentacleSourcesV266 } from "./app/game/hunterClanLeaderTentacleV266.ts";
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
  Object.assign(save, confirmedBadlandsEraFixtureV1(m, save.createdAt));
  save.inventory.unlockedWeaponIds = m.WEAPONS.map(weapon => weapon.id);
  save.inventory.unlockedGearIds = m.GEAR.map(gear => gear.id);
  return save;
}
// Models reserved for Bad Bloods are rendered on a hunter the clan has declared one.
const BAD_BLOOD_MODELS = new Set(JSON.parse(readFileSync(new URL("../app/game/data/badBloodContentV1.json", import.meta.url), "utf8")).arsenalEntryIds);
function select(id) {
  const owner = saveFixture();
  if (BAD_BLOOD_MODELS.has(id)) owner.justice = { ...owner.justice, declaration: "bad-blood" };
  const result = m.equipProducedArsenal(owner, id);
  assert.equal(result.ok, true, id);
  return result.save;
}
// SSR does not run the decoder effect. This owner models a completed decode
// only for structural assertions; the pending case below retains the real hook.
const readyImageRecovery = {
  status: "ready", error: null, pending: false, attempt: 0,
  imageFor: () => undefined, invalidate: () => {}, retry: () => {},
};
function preview(save, overrides = {}) {
  return renderToStaticMarkup(createElement(m.HunterRigPreview, {
    appearance: save.appearance, armorId: save.loadout.armorId, weaponIds: save.loadout.weaponIds,
    gearIds: save.loadout.gearIds, bladesExtended: true,
    optionalImageRecoveryV259: { equipment: readyImageRecovery, lasershot: readyImageRecovery }, ...overrides,
  }));
}
function producedImages(markup) {
  return [...markup.matchAll(/<img\b[^>]*\bsrc="(\/assets\/(?:produced-arsenal|modular-weapons)\/[^" ]+)"[^>]*>/g)].map(match => match[1]);
}
function assertNativeVisuals(markup, visuals, label) {
  const actual = producedImages(markup);
  const expected = visuals.flatMap(visual => {
    const instances = visual.id === "exalted-dual-swords-phg" ? 2 : 1;
    const kit = m.modularWeaponKit(visual.id);
    // V266 has an independent decoder. The ready equipment fixture above
    // must not stand in for its seven real image decodes in a browser.
    if (visual.id === m.CLAN_LEADER_TENTACLE_V264.visualId) {
      const parts = m.clanLeaderTentacleSourcesV266(visual);
      assert.equal(parts.length, 7, label);
      assert.equal(actual.filter(src => src === visual.src).length, 1, label + ": one pending master");
      assert.ok(!markup.includes(`data-modular-model="${kit.modelId}"`), label + ": pending");
      for (const part of parts) assert.ok(!actual.includes(part.src), label + ": no partial assembly");
      return [visual.src];
    }
    if (!kit) return Array(instances).fill(visual.src);
    assert.ok(kit.parts.length > 0, `${label}:${visual.id}: nonempty modular assembly`);
    assert.ok(markup.includes(`data-modular-model="${kit.modelId}"`), `${label}:${visual.id}: model wrapper`);
    assert.equal(actual.filter(src => src === visual.src).length, 0, `${label}:${visual.id}: no master duplicated behind the parts`);
    for (const part of kit.parts) assert.equal(actual.filter(src => src === part.src).length, instances,
      `${label}:${visual.id}:${part.id}: every authored piece appears once per held sword`);
    return Array.from({ length: instances }, () => kit.parts.map(part => part.src)).flat();
  });
  assert.deepEqual(actual.sort(), expected.sort(), `${label}: exact native images, with no missing, duplicated or unrelated layer`);
}
function placementSpan(markup, slot) {
  const ancestors = [];
  for (const [tag] of markup.matchAll(/<\/?span\b[^>]*>/g)) {
    if (tag.startsWith("</")) { ancestors.pop(); continue; }
    if (tag.includes(`data-rig-placement="${slot}"`)) return { tag, ancestors: [...ancestors] };
    ancestors.push(tag);
  }
  return null;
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
  assert.equal([...markup.matchAll(/data-weapon-part="/g)].length, 0,
    'closed catalogue details do not mount every native part image');
  assert.ok(m.PRODUCED_ARSENAL.some(entry => entry.id === "warrior-flail-neca"));
  for (const entry of m.PRODUCED_ARSENAL.slice(0, 12)) {
    const body = card(markup, entry.id);
    const visual = m.producedArsenalEntryVisual(entry);
    assert.ok(body.includes(`src="/assets/produced-arsenal/previews/${visual.id}.webp"`), entry.id+' reduced catalogue card');
    assert.ok(body.includes(`href="${visual.src}"`), entry.id+' full native view remains accessible');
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
  assertNativeVisuals(preview(save), [entry.visuals.find(visual => visual.id === "feral-combistick-collapsed")], entry.id);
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

test("Lasershot retains the native hand while decoding and replaces it only with a ready image owner", () => {
  const save = select("lasershot-cyber-claw");
  const pending = preview(save, { optionalImageRecoveryV259: undefined });
  assert.match(pending, /data-rig-slot="body-hand-back"/);
  assert.doesNotMatch(pending, /data-modular-model="lasershot-cyber-claw"/);
  assert.deepEqual(producedImages(pending), [], "the pending claw cannot replace the loaded native hand");

  const ready = preview(save);
  assertNativeVisuals(ready, m.producedArsenalVisualsFor(save.appearance, "wristblades"), "Lasershot: ready");
  assert.doesNotMatch(ready, /data-rig-slot="body-hand-back"/);
});

test("each equipped model is present in the real hunter DOM, including decoded assemblies, the pending master, paired blades and gear", t => {
  let modularVisuals = 0, modularParts = 0;
  for (const entry of m.PRODUCED_ARSENAL) {
    const save = select(entry.id);
    // Shield default artwork is its deployed guard; the idle pose deliberately
    // uses the separately authored folded visual. Verify both, not a hybrid.
    const shield = entry.binding.id === "wrist-shield";
    const markup = preview(save, shield ? { aiming: true } : {});
    const visuals = m.producedArsenalVisualsFor(save.appearance, entry.binding.id);
    assertNativeVisuals(markup, visuals, entry.id);
    if (shield) assertNativeVisuals(preview(save, { aiming: false }),
      m.producedArsenalVisualsFor(save.appearance, entry.binding.id, "folded"), `${entry.id}: folded at rest`);
    for (const visual of visuals) {
      const kit = m.modularWeaponKit(visual.id);
      if (kit && visual.id !== m.CLAN_LEADER_TENTACLE_V264.visualId) {
        modularVisuals++; modularParts += kit.parts.length;
      }
    }
    assert.doesNotMatch(markup, /(?:matrix|left|top|width|height)[^"<]*(?:NaN|Infinity)/, entry.id);
    const section = renderToStaticMarkup(createElement(m.ProducedArsenalSection, { save, onEquip: () => true }));
    assert.equal([...section.matchAll(/data-produced-arsenal="/g)].length, 12);
    if (m.PRODUCED_ARSENAL.indexOf(entry) < 12) assert.match(card(section, entry.id), /disabled="">Équipé<\/button>/, entry.id);
    else assert.ok(!section.includes(`data-produced-arsenal="${entry.id}"`), "equipped models do not mount a hidden extra card");
  }
  t.diagnostic(`${m.PRODUCED_ARSENAL.length} equipped models; ${modularVisuals} SSR modular visuals and ${modularParts} component images checked`);
});

test("stored models follow the real climbing/extraction pose state without adding inventory items", () => {
  const cases = [
    ["city-combistick", "city-combistick-extended", "city-combistick-collapsed"],
    ["kwei-combi-sword-neca", "kwei-yautja-sword-extended-neca", "kwei-yautja-sword-collapsed-neca"],
    ["dek-whip-neca", "dek-razor-grass-whip-extended-neca", "dek-razor-grass-whip-coiled-neca"],
  ];
  for (const [id, open, stored] of cases) {
    const save = select(id);
    const entry = m.producedArsenalById(id);
    assertNativeVisuals(preview(save), [entry.visuals.find(visual => visual.id === open)], id);
    for (const pose of ["climb", "extract"]) {
      assertNativeVisuals(preview(save, { pose }), [entry.visuals.find(visual => visual.id === stored)], `${id}:${pose}`);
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

test("complete shoulder assemblies keep their own support and modular cannons preserve the historical mount and depth contracts", () => {
  const entries = m.PRODUCED_ARSENAL.filter(entry => entry.binding.id === "plasma-caster");
  assert.ok(entries.some(entry => entry.id.startsWith("user-ref")));
  assert.ok(entries.some(entry => entry.id === "user-series03-black-panther-horned-leader-weapon-2"));
  for (const entry of entries) {
    const markup = preview(select(entry.id));
    const visual = m.producedArsenalEntryVisual(entry), kit = m.modularWeaponKit(visual.id);
    const userAssembly = entry.id.startsWith("user-ref") || entry.id.startsWith("user-series");
    const complete = userAssembly || entry.id === "boar-removable-shoulder-cannon-neca" || kit?.includesMount === true;
    for (const slot of ["caster-mount", "caster-upper-arm", "caster-lower-arm", "caster-yoke"]) {
      assert.equal(markup.includes(`data-rig-slot="${slot}"`), !complete, `${entry.id}:${slot}`);
    }
    assertNativeVisuals(markup, [visual], entry.id);
    const depth = userAssembly || kit?.includesMount === true ? 24 : 60;
    const layers = kit ? kit.parts.map(part => ({ slot: `produced-caster-${part.id}`, z: Math.round(part.z) }))
      : [{ slot: "produced-caster", z: depth }];
    for (const layer of layers) {
      assert.ok(markup.includes(`data-rig-slot="${layer.slot}"`), `${entry.id}:${layer.slot}: caster image`);
      const placement = placementSpan(markup, layer.slot);
      assert.ok(placement, `${entry.id}:${layer.slot}: placement wrapper`);
      const actualDepth = Number(placement.tag.match(/z-index:([-\d.]+)/)?.[1]);
      assert.equal(actualDepth, layer.z, `${entry.id}:${layer.slot}: integer local depth`);
      if (kit) {
        // The weapon owns its body depth; its pieces sort inside that context.
        const parent = [...placement.ancestors].reverse().find(tag =>
          tag.includes(`data-modular-visual="${visual.src}"`) && tag.includes(`data-modular-model="${kit.modelId}"`));
        assert.ok(parent, `${entry.id}:${layer.slot}: actual modular parent`);
        assert.equal(Number(parent.match(/z-index:([-\d.]+)/)?.[1]), depth, `${entry.id}: whole weapon depth`);
      }
    }
  }
});

test("independent articulated arms replace only the support and retain a complete legacy or selected native cannon", () => {
  const arms = m.PRODUCED_ARSENAL.filter(entry => entry.binding.kind === "weapon" && entry.binding.id === "articulated-arm");
  assert.ok(arms.some(entry => entry.id === "jungle-articulated-arm"));
  assert.ok(arms.some(entry => entry.id === "scar-articulated-arm-avp"));
  for (const entry of arms) {
    const save = select(entry.id), markup = preview(save);
    assert.deepEqual(save.loadout.weaponIds, ["articulated-arm", "plasma-caster"]);
    assertNativeVisuals(markup, m.producedArsenalVisualsFor(save.appearance, "articulated-arm"), entry.id);
    for (const slot of ["caster-mount", "caster-upper-arm", "caster-lower-arm", "caster-yoke"])
      assert.ok(!markup.includes(`data-rig-slot="${slot}"`), `${entry.id}: no duplicate legacy ${slot}`);
    for (const slot of ["caster-cannon", "caster-barrel", "caster-muzzle"])
      assert.ok(markup.includes(`data-rig-slot="${slot}"`), `${entry.id}: retained legacy ${slot}`);

    const chosen = m.equipProducedArsenal(save, "city-plasma-caster"); assert.equal(chosen.ok, true);
    assert.deepEqual(chosen.save.loadout.weaponIds, ["articulated-arm", "plasma-caster"]);
    const native = preview(chosen.save);
    assertNativeVisuals(native, [
      ...m.producedArsenalVisualsFor(chosen.save.appearance, "articulated-arm"),
      ...m.producedArsenalVisualsFor(chosen.save.appearance, "plasma-caster"),
    ], `${entry.id}: equipped with native City cannon`);
    for (const slot of ["caster-mount", "caster-upper-arm", "caster-lower-arm", "caster-yoke", "caster-cannon", "caster-barrel", "caster-muzzle"])
      assert.ok(!native.includes(`data-rig-slot="${slot}"`), `${entry.id}: native pair replaces ${slot}`);
  }
});

test("the actual field HUD resolves all twenty playable weapon families, including all four supports, to existing artwork sources", () => {
  assert.deepEqual(m.WEAPONS.map(weapon => weapon.id).sort(), [
    "wristblades", "combistick", "plasma-caster", "smart-disc", "yautja-bow", "polearm", "sword", "heavy-melee",
    "rifle", "energy-rifle", "wrist-cannon", "spear-gun", "shuriken", "hook", "grappling-hook", "whip",
    "wrist-gauntlet", "wrist-shield", "articulated-arm", "recon-drone",
  ].sort());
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
