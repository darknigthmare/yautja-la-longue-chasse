import assert from "node:assert/strict";
import { after, test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const temporary = await mkdtemp(join(tmpdir(), "hunter-weapon-skin-forge-v5-"));
after(() => rm(temporary, { recursive: true, force: true }));

// Execute the actual Forge and skin-select handlers, including their functional
// state updates. Hooks are held in memory; this is not a browser/rendering test.
// Unrelated image editors are boundaries, while save/skin/outfit logic is real.
const hooks = `
let active;
const same = (a,b) => a && b && a.length === b.length && a.every((v,i)=>Object.is(v,b[i]));
export const hookState = () => ({slots:[],cursor:0,changed:false,effects:new Map()});
export function useState(initial) {
  const owner=active,index=owner.cursor++;
  if(!(index in owner.slots)) owner.slots[index]={value:typeof initial==='function'?initial():initial};
  const slot=owner.slots[index];
  return [slot.value,update=>{const next=typeof update==='function'?update(slot.value):update;
    if(!Object.is(next,slot.value)){slot.value=next;owner.changed=true;}}];
}
export function useId(){
  const owner=active,index=owner.cursor++;
  if(!(index in owner.slots)) owner.slots[index]={value:':forge-id-'+index+':'};
  return owner.slots[index].value;
}
export function useMemo(create,deps){
  const owner=active,index=owner.cursor++,prior=owner.slots[index];
  if(!prior||!same(prior.deps,deps))owner.slots[index]={value:create(),deps};
  return owner.slots[index].value;
}
export function useEffect(effect,deps){
  const owner=active,index=owner.cursor++,prior=owner.slots[index];
  if(!prior||!same(prior.deps,deps)){owner.slots[index]={deps};owner.effects.set(index,effect);}
}
export function renderHooks(Component,props,owner){
  let tree,passes=0;
  do{owner.changed=false;owner.cursor=0;active=owner;tree=Component(props);
    if(++passes>10)throw Error('component state did not settle');}while(owner.changed);
  active=null;
  const effects=[...owner.effects.values()];owner.effects.clear();
  for(const effect of effects)effect();
  return tree;
}
`;
const outfile = join(temporary, "forge.mjs");
await build({ stdin: { contents: [
  'export { default as Forge } from "./app/game/HunterPieceForgeV146.tsx";',
  'export { default as SkinControls } from "./app/game/HunterWeaponSkinControlsV5.tsx";',
  'export { hookState, renderHooks } from "react";',
  'export { defaultSave, normalizeSave, normalizeHunterAppearanceV146 } from "./app/game/save.ts";',
  'export { appearanceForPreset } from "./app/game/hunterLore.ts";',
  'export { emptyCustomizationV146, saveOutfitV146 } from "./app/game/systems/hunterCustomizationV146.ts";',
  'export { commitHunterCustomizationV146 } from "./app/game/systems/hunterCustomizationPersistenceV146.ts";',
  'export { applyBiomaskPigmentV116 } from "./app/game/systems/hunterChromaticPersistenceV116.ts";',
  'export { maskOriginForCustomizationV135 } from "./app/game/hunterChromaticsV113.ts";',
  'export { maskClassForAppearanceV132 } from "./app/game/phgBiomaskStudiesV132.ts";',
  'export { alphaMaskEligibleV131 } from "./app/game/phgBiomaskTintsV131.ts";',
].join("\n"), loader: "ts", resolveDir: root }, outfile,
bundle: true, platform: "node", format: "esm", jsx: "automatic", logLevel: "silent",
plugins: [{ name: "forge-handler-boundaries", setup(builder) {
  builder.onResolve({ filter: /^react$/ }, () => ({ path: "hooks", namespace: "forge-test" }));
  builder.onResolve({ filter: /^react\/jsx-runtime$/ }, () => ({ path: "jsx", namespace: "forge-test" }));
  builder.onResolve({ filter: /\.module\.css$/ }, () => ({ path: "styles", namespace: "forge-test" }));
  builder.onResolve({ filter: /(?:^|\/)(?:HunterColorLibrary|HunterAssembliesForgeV188|UserHunterVariantEditor|BiomaskFitEditorV1|ProducedBodyStudy|HunterOfficialVariantArchiveV181)(?:\.tsx)?$/ }, () => ({ path: "editor", namespace: "forge-test" }));
  builder.onLoad({ filter: /.*/, namespace: "forge-test" }, args => ({ loader: "js", contents:
    args.path === "hooks" ? hooks : args.path === "jsx"
      ? 'export const Fragment="fragment";export const jsx=(type,props,key)=>({type,props:props??{},key});export const jsxs=jsx;'
      : args.path === "styles" ? "export default {};"
        : "export default function Editor(){return null;}export function HunterPigmentPicker(){return null;}export const OFFICIAL_SLOT_LABELS_V181={};" }));
} }], });
const api = await import(pathToFileURL(outfile).href);
const NOW = "2026-12-11T22:10:00.000Z";
const colors = primary => ({ primary, secondary: null, accent: null, light: null });
const nodes = tree => Array.isArray(tree) ? tree.flatMap(nodes) : !tree || typeof tree !== "object" ? []
  : [tree, ...nodes(tree.props?.children)];
const text = tree => Array.isArray(tree) ? tree.map(text).join("") : tree && typeof tree === "object"
  ? text(tree.props?.children) : tree === null || tree === undefined || typeof tree === "boolean" ? "" : String(tree);

function fixture() {
  const save = api.defaultSave(NOW);
  save.loadout = { ...save.loadout, weaponIds: ["wristblades", "plasma-caster"], gearIds: [] };
  save.appearance.weaponSkinsV5 = { "plasma-caster": "field-patina", wristblades: null };
  const outfit = api.normalizeHunterAppearanceV146({ ...save.appearance,
    weaponSkinsV5: { "plasma-caster": "tempered-steel", wristblades: "clan-ochre", "smart-disc": "field-patina" },
    piecesV146: { caster: colors("#224488"), chest: colors("#aa6622") },
    chromaticsV113: { ...save.appearance.chromaticsV113, armorHex: "#443322" },
  });
  save.customizationV146 = api.saveOutfitV146(api.emptyCustomizationV146(), 0, "Tenue essayée", outfit, NOW);
  return save;
}

function workshop(initial, failWrites = false) {
  let durable = structuredClone(initial), preview = null, tree, attempts = 0;
  const forgeHooks = api.hookState(), controlHooks = api.hookState();
  const props = { save: durable, onPreview: value => { preview = value; }, onCommit(apply) {
    attempts++;
    const result = api.commitHunterCustomizationV146({ current: durable, expectedOwnerCreatedAt: initial.createdAt, apply,
      write(next) { return { save: api.normalizeSave(next), persisted: !failWrites, failure: failWrites ? "protected-save" : null }; },
      reconcile() { throw Error("a protected write cannot reconcile"); },
    });
    if (!result.ok) return false;
    durable = result.save; props.save = durable;
    return true;
  } };
  const render = () => { tree = api.renderHooks(api.Forge, props, forgeHooks); return tree; };
  const find = predicate => { const node = nodes(tree).find(predicate); assert.ok(node, "expected Forge control exists"); return node; };
  const click = label => {
    const button = find(node => node.type === "button" && text(node) === label);
    assert.ok(!button.props.disabled, `${label} is enabled`);
    button.props.onClick(); render();
  };
  const control = () => api.renderHooks(api.SkinControls, find(node => node.type === api.SkinControls).props, controlHooks);
  render();
  return {
    click, render, get durable() { return durable; }, get preview() { return preview; }, get attempts() { return attempts; },
    get tree() { return tree; }, set failWrites(value) { failWrites = value; },
    selectedSkin() { return nodes(control()).find(node => node.type === "select" && node.props["aria-label"] === "Skin de l’arme").props.value; },
    choose(equipmentId, skin) {
      nodes(control()).find(node => node.type === "select" && node.props["aria-label"] === "Arme à habiller")
        .props.onChange({ target: { value: equipmentId } });
      nodes(control()).find(node => node.type === "select" && node.props["aria-label"] === "Skin de l’arme")
        .props.onChange({ target: { value: skin } });
      render();
    },
  };
}

test("trying an outfit then changing one weapon skin preserves its other skins, pigments and draft-only state", () => {
  const save = fixture(), before = JSON.stringify(save), editor = workshop(save);
  editor.click("Tenues"); editor.click("Essayer");
  const tried = structuredClone(editor.preview);
  editor.click("Habillages d’armes");
  assert.equal(editor.selectedSkin(), "tempered-steel", "the control shows the tried outfit, not the saved base");
  editor.choose("plasma-caster", "clan-ochre");
  assert.deepEqual(editor.preview.weaponSkinsV5, { ...tried.weaponSkinsV5, "plasma-caster": "clan-ochre" });
  assert.deepEqual(editor.preview.piecesV146, tried.piecesV146);
  assert.deepEqual(editor.preview.chromaticsV113, tried.chromaticsV113);
  assert.equal(editor.attempts, 0, "skin selection does not write or reset the neighbouring chromatic editor");
  assert.equal(JSON.stringify(editor.durable), before);
  assert.equal(JSON.stringify(save), before);
});

test("cancel after trying and recoloring a weapon restores the saved appearance and selector without a write", () => {
  const editor = workshop(fixture()), saved = structuredClone(editor.durable.appearance);
  editor.click("Tenues"); editor.click("Essayer"); editor.click("Habillages d’armes");
  editor.choose("plasma-caster", "clan-ochre"); editor.click("Annuler");
  assert.deepEqual(editor.preview, api.normalizeHunterAppearanceV146(saved));
  assert.equal(editor.selectedSkin(), "field-patina");
  assert.equal(editor.attempts, 0);
  assert.deepEqual(editor.durable.appearance, saved);
});

test("refused confirmation keeps the edited skin draft and exact durable save, then retry persists the complete outfit", () => {
  const editor = workshop(fixture(), true), before = JSON.stringify(editor.durable);
  editor.click("Tenues"); editor.click("Essayer"); editor.click("Habillages d’armes");
  editor.choose("plasma-caster", "clan-ochre");
  const expected = structuredClone(editor.preview);
  editor.click("Confirmer les couleurs");
  assert.equal(editor.attempts, 1);
  assert.equal(JSON.stringify(editor.durable), before);
  assert.deepEqual(editor.preview, expected);
  assert.match(text(editor.tree), /Changement non enregistré/);
  editor.failWrites = false;
  editor.click("Confirmer les couleurs");
  assert.equal(editor.attempts, 2);
  assert.deepEqual(editor.durable.appearance.weaponSkinsV5, expected.weaponSkinsV5);
  assert.deepEqual(editor.durable.appearance.piecesV146, expected.piecesV146);
  assert.deepEqual(editor.durable.appearance.chromaticsV113, expected.chromaticsV113);
  assert.equal(nodes(editor.tree).find(node => node.type === "button" && text(node) === "Annuler").props.disabled, true);
});

test("the first weapon skin keeps the effective Alpha or Samurai mask origin in the Forge draft", () => {
  for (const preset of ["alpha", "samurai"]) {
    const save = fixture();
    save.appearance = api.normalizeHunterAppearanceV146(api.appearanceForPreset(preset));
    const editor = workshop(save);
    assert.equal(editor.preview.chromaticsV113.maskOriginId, null);
    editor.click("Habillages d’armes"); editor.choose("plasma-caster", "clan-ochre");
    assert.equal(editor.preview.presetId, "custom");
    assert.equal(api.maskOriginForCustomizationV135(editor.preview), preset);
    assert.equal(api.maskClassForAppearanceV132(editor.preview), preset);
    const chromaticDraft = { ...save.appearance.chromaticsV113, armorHex: "#118833" };
    const combined = api.applyBiomaskPigmentV116(editor.preview, chromaticDraft);
    assert.equal(api.maskClassForAppearanceV132(combined), preset, "the combined preview retains the effective mask owner");
    assert.equal(combined.chromaticsV113.armorHex, "#118833", "the other chromatic draft keeps its pigment");
    assert.deepEqual(combined.weaponSkinsV5, editor.preview.weaponSkinsV5);
    assert.equal(chromaticDraft.maskOriginId, null, "preview composition does not mutate the chromatic draft");
    assert.equal(editor.durable.appearance.presetId, preset);
    assert.equal(editor.attempts, 0);
  }
});

test("preview origin inheritance never equips a removed mask or admits an unrelated shell", () => {
  for (const preset of ["alpha", "samurai"]) {
    const base = api.normalizeHunterAppearanceV146(api.appearanceForPreset(preset));
    for (const biomaskId of [null, "jungle"]) {
      const appearance = { ...base, presetId: "custom", biomaskId,
        chromaticsV113: { ...base.chromaticsV113, maskOriginId: preset } };
      const combined = api.applyBiomaskPigmentV116(appearance, base.chromaticsV113);
      assert.equal(combined.biomaskId, biomaskId);
      assert.equal(combined.chromaticsV113.maskHex, null);
      assert.equal(combined.chromaticsV113.maskMaterialId, null);
      assert.equal(api.maskClassForAppearanceV132(combined), null);
      assert.equal(api.alphaMaskEligibleV131(combined), false);
    }
  }
});
