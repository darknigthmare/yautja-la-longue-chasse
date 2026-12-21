import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({
  stdin: { contents: [
    'export { HunterRigPreview } from "./app/game/HunterRigPreview.tsx";',
    'export { default as HunterPlasmacasterWorkbenchV1 } from "./app/game/HunterPlasmacasterWorkbenchV1.tsx";',
    'export { defaultSave } from "./app/game/save.ts";',
    'export { casterWorkshopSelectionV1 } from "./app/game/hunterPlasmacasterWorkshopV1.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  jsx: "automatic", write: false, logLevel: "silent", loader: { ".module.css": "empty" },
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const api = loaded.exports;

const appearanceFor = (modelId, side = "reference") => ({
  ...api.defaultSave().appearance,
  producedArsenalSelections: { ...(modelId ? { "plasma-caster": modelId } : {}), "articulated-arm": "wolf-articulated-arm" },
  assembliesV188: { caster: { baseId: "standard-base", articulationIds: ["standard-link"],
    cannonSegmentIds: ["standard-barrel"], mountSide: side, colors: { energy: "#a040ed" } } },
});
const preview = (appearance, extra = {}) => renderToStaticMarkup(createElement(api.HunterRigPreview, {
  appearance, armorId: "hunter", weaponIds: ["plasma-caster"], facing: 1, pose: "idle", phase: 1.21,
  maskWorn: true, aiming: true, aimAngle: -12 * Math.PI / 180,
  casterDeployment: 1, casterCharge: .92, recoil: .92, ...extra,
}));
const tags = markup => [...markup.matchAll(/<[a-z][^>]*>/g)].map(match => match[0]);
const withAttribute = (markup, name, value) => tags(markup).filter(tag => value === undefined
  ? new RegExp(`\\b${name}(?:=|\\s|>)`).test(tag)
  : tag.includes(`${name}="${value}"`));
const styleValue = (tag, property) => {
  const style = tag.match(/\bstyle="([^"]*)"/)?.[1] ?? "";
  return style.split(";").find(declaration => declaration.startsWith(`${property}:`))?.slice(property.length + 1);
};
const singleTag = (markup, name, value) => {
  const found = withAttribute(markup, name, value);
  assert.equal(found.length, 1, `${name}${value ? `=${value}` : ""}: expected one rendered element`);
  return found[0];
};
const slots = markup => withAttribute(markup, "data-rig-slot")
  .map(tag => tag.match(/\bdata-rig-slot="([^"]+)"/)[1]);

test("switching a bare cannon to a complete shoulder kit renders one support without changing the saved loadout", () => {
  const original = appearanceFor("jungle-plasmacaster");
  const loadout = Object.freeze(["articulated-arm", "plasma-caster"]);
  const before = structuredClone(original);
  for (const id of ["wolf-plasma-caster-avpr", "scar-plasma-caster-avp", "celtic-plasma-caster-avp", "chopper-plasma-caster-avp"]) {
    const appearance = { ...original,
      producedArsenalSelections: api.casterWorkshopSelectionV1(original.producedArsenalSelections, id) };
    const rendered = slots(preview(appearance, { weaponIds: loadout }));
    assert.equal(rendered.filter(slot => slot === "produced-caster-mount-base").length, 1, id);
    assert.equal(rendered.filter(slot => slot === "produced-caster-support-arm").length, 1, id);
    assert.ok(!rendered.some(slot => slot.startsWith("produced-articulated-arm")), `${id}: no duplicate equipped support`);
    assert.ok(!rendered.includes("caster-mount"), `${id}: no generic support behind the complete kit`);
    assert.equal(appearance.producedArsenalSelections["articulated-arm"], "wolf-articulated-arm");
  }
  assert.deepEqual(original, before, "rendering and changing the cannon cannot discard an arm selection");
  assert.deepEqual(loadout, ["articulated-arm", "plasma-caster"]);
});

test("a separately equipped support remains visible with a bare cannon or when no caster is equipped", () => {
  for (const [id, weaponIds] of [
    ["jungle-plasmacaster", ["articulated-arm", "plasma-caster"]],
    ["wolf-plasma-caster-avpr", ["articulated-arm"]],
  ]) {
    const rendered = slots(preview(appearanceFor(id), { weaponIds }));
    assert.equal(rendered.filter(slot => slot === "produced-articulated-arm-mount-base").length, 1, id);
    assert.equal(rendered.filter(slot => slot === "produced-articulated-arm-support-arm").length, 1, id);
    assert.ok(!rendered.includes("caster-mount"), `${id}: no second generic support`);
    if (!weaponIds.includes("plasma-caster")) assert.ok(!rendered.some(slot => slot.startsWith("produced-caster")));
  }
});

test("the far shoulder charge and shot share the cannon's depth instead of glowing over the face", () => {
  for (const facing of [-1, 1]) {
    const markup = preview(appearanceFor("scar-plasma-caster-avp", "right"), {
      facing, aimAngle: facing > 0 ? -12 * Math.PI / 180 : Math.PI + 12 * Math.PI / 180,
    });
    const cannon = singleTag(markup, "data-rig-placement", "produced-caster-cannon");
    // CSS depths are integers: the modular weapon's wrapper carries the body
    // depth and its pieces are ordered inside that stacking context.
    const cannonAt = markup.indexOf(cannon);
    const wrapperAt = markup.lastIndexOf("<span", markup.lastIndexOf("data-modular-visual=", cannonAt));
    const wrapper = markup.slice(wrapperAt, markup.indexOf(">", wrapperAt) + 1);
    const cannonDepth = Number(styleValue(wrapper, "z-index"));
    assert.equal(cannonDepth, 24);
    assert.ok(Number.isInteger(Number(styleValue(cannon, "z-index"))));
    const charge = singleTag(markup, "data-caster-charge-v1");
    const shot = singleTag(markup, "data-caster-shot-v1");
    assert.equal(styleValue(charge, "z-index"), "25");
    assert.equal(styleValue(shot, "z-index"), "25");
    assert.ok(Number(styleValue(charge, "z-index")) > cannonDepth, "glow remains immediately over its cannon");
    assert.ok(Number(styleValue(charge, "z-index")) < 34, "torso, head and mask must occlude the far-side glow");
    assert.ok(charge.includes('data-caster-energy-color="#a040ed"'));
    assert.equal(styleValue(singleTag(markup, "data-hunter-rig-reticle"), "z-index"), "81",
      "the independent aiming reticle remains visible");
  }
  const native = preview(appearanceFor(undefined));
  assert.equal(styleValue(singleTag(native, "data-caster-charge-v1"), "z-index"), "61");
  assert.equal(styleValue(singleTag(native, "data-caster-shot-v1"), "z-index"), "61");
});

test("a monobloc model presents rest and aiming controls and discloses the unavailable articulated fold", () => {
  const appearance = appearanceFor("boar-removable-shoulder-cannon-neca");
  const markup = renderToStaticMarkup(createElement(api.HunterPlasmacasterWorkbenchV1, {
    appearance, onChange() { throw new Error("SSR must not write the appearance"); },
  }));
  assert.match(markup, />Au repos<\/button>/);
  assert.match(markup, />En visée<\/button>/);
  assert.doesNotMatch(markup, />Replié<\/button>|>Déployé<\/button>/);
  assert.match(markup, /Le repli articulé reste indisponible sur ce modèle complet\./);
  const closed = singleTag(preview(appearance, { casterDeployment: 0 }), "data-rig-placement", "produced-caster");
  const opened = singleTag(preview(appearance, { casterDeployment: 1 }), "data-rig-placement", "produced-caster");
  assert.equal(styleValue(closed, "transform"), styleValue(opened, "transform"),
    "a monobloc's source geometry must not acquire a fictional articulation to match the controls");
  const articulated = renderToStaticMarkup(createElement(api.HunterPlasmacasterWorkbenchV1, {
    appearance: appearanceFor("scar-plasma-caster-avp"), onChange() {},
  }));
  assert.match(articulated, />Replié<\/button>/);
  assert.match(articulated, />Déployé<\/button>/);
  assert.doesNotMatch(articulated, /Le repli articulé reste indisponible/);
});
