import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const root = fileURLToPath(new URL('../', import.meta.url));
const built = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
  export * from './app/game/hunterMountedCarry';
  export * from './app/game/hunterMountedPose';
  export * from './app/game/producedArsenal';
  export { modularWeaponKit } from './app/game/modularWeapons';
  export { USER_HUNTER_MOUNT_ANIMATIONS } from './app/game/userHunterMountAnimations';
  export { selectUserHunterVariant } from './app/game/userHunterVariants';
  export { defaultSave } from './app/game/save';
  export { HunterRigPreview } from './app/game/HunterRigPreview';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false,
  jsx: 'automatic', external: ['/game/*', '/assets/*'], logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const appearance = m.defaultSave('2026-12-10T10:00:00.000Z').appearance;
const mount = m.USER_HUNTER_MOUNT_ANIMATIONS[0];
const pose = (current = appearance, facing = 1) => m.solveMountedHunterPose({ appearance: current,
  anchors: mount.clips[0].frames[0].anchors, riderScale: mount.riderScale, canvasWidth: mount.frameWidth, facing }).frame;
const owners = [
  { id: 'wrist-shield', model: 'feral-wrist-shield', anchor: 'wrist-shield', owner: 'far', slot: 'produced-wrist-shield' },
  { id: 'wrist-gauntlet', model: 'jungle-wrist-gauntlet', anchor: 'wrist-gauntlet', owner: 'far', slot: 'produced-wrist-gauntlet' },
  { id: 'articulated-arm', model: 'jungle-articulated-arm', anchor: 'articulated-arm', owner: 'far', slot: 'produced-articulated-arm' },
  { id: 'recon-drone', model: 'witch-scout-drone-phg', anchor: 'companion', owner: 'near', slot: 'produced-recon-drone' },
];

test('real attached models keep their existing owner and never occupy a generic hip or back carry slot', () => {
  const frame = pose();
  for (const owner of owners) {
    const current = { ...appearance, producedArsenalSelections: { [owner.id]: owner.model } };
    const selected = m.selectedProducedArsenal(current, owner.id);
    assert.equal(selected.id, owner.model);
    assert.equal(m.producedArsenalVisualFor(current, owner.id).registration.anchor, owner.anchor);
    assert.equal(m.isMountedHandWeapon(owner.id), false);
    assert.deepEqual(m.mountedHunterCarryLayers(current, [owner.id], frame), []);
  }
  for (const id of ['wristblades', 'plasma-caster', 'wrist-cannon']) assert.equal(m.isMountedHandWeapon(id), false);
  for (const id of ['combistick', 'smart-disc', 'yautja-bow', 'rifle', 'sword', 'whip']) assert.equal(m.isMountedHandWeapon(id), true);
  const current = { ...appearance, producedArsenalSelections: { combistick: 'city-combistick', 'wrist-shield': 'feral-wrist-shield' } };
  assert.deepEqual(m.mountedHunterCarryLayers(current, [...owners.map(entry => entry.id), 'combistick', 'combistick'], frame),
    m.mountedHunterCarryLayers(current, ['combistick'], frame), 'attached items must not shift a genuine carried weapon');
});

test('the real mounted renderer keeps exactly one attached presentation across far, near and grip passes', () => {
  const appearances = [appearance, m.selectUserHunterVariant(appearance, 'observations-spiked-tail')];
  for (const base of appearances) for (const facing of [-1, 1]) for (const owner of owners) {
    const current = { ...base, producedArsenalSelections: { [owner.id]: owner.model, combistick: 'city-combistick' } };
    const snapshot = structuredClone(current), frame = pose(current, facing);
    const fragments = Object.fromEntries(['far', 'near', 'grip'].map(pass => [pass, renderToStaticMarkup(createElement(m.HunterRigPreview,
      { appearance: current, armorId: 'hunter', weaponIds: [owner.id, 'combistick'], gearIds: [], rigFrame: frame,
        mountedCarry: true, layerVisibility: pass }))]));
    const combined = Object.values(fragments).join('');
    const visual = m.producedArsenalVisualFor(current, owner.id, owner.id === 'wrist-shield' ? 'folded' : 'default');
    const kit = m.modularWeaponKit(visual.id);
    const marker = kit ? `data-modular-model="${kit.modelId}"` : `data-rig-slot="${owner.slot}"`;
    assert.equal(combined.split(marker).length - 1, 1, `${owner.model}: one owned presentation`);
    assert.ok(fragments[owner.owner].includes(marker), `${owner.model}: existing owner pass retained`);
    assert.ok(!combined.includes(`data-equipment-id="${owner.id}"`), `${owner.model}: no hip/back duplicate`);
    assert.equal(combined.split('data-equipment-id="combistick"').length - 1, 1);
    assert.ok(fragments.near.includes('data-equipment-id="combistick"'));
    assert.ok(!combined.includes('data-rig-slot="produced-weapon-combistick'));
    assert.deepEqual(current, snapshot);
  }
});
