import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('..', import.meta.url));
const built = await build({ stdin: { contents: `
export * from './systems/badBloodContentV1';
export { USER_HUNTER_VARIANTS, USER_HUNTER_PARTS, selectUserHunterVariant, selectUserHunterPart,
  userHunterAppearanceForStandingV1 } from './userHunterVariants';
export { PRODUCED_ARSENAL, equipProducedArsenal } from './producedArsenal';
export { defaultSave, normalizeSave } from './save';`,
  resolveDir: fileURLToPath(new URL('../app/game/', import.meta.url)), loader: 'ts' },
  bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'silent',
  loader: { '.png': 'empty', '.webp': 'empty', '.css': 'empty' } });
const mod = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports);
const g = mod.exports;
const content = JSON.parse(readFileSync(`${root}app/game/data/badBloodContentV1.json`, 'utf8'));
const RESERVED_LOOK = content.variantIds[0];
const RESERVED_MODEL = content.arsenalEntryIds[0];
const OPEN_LOOK = g.USER_HUNTER_VARIANTS.find(variant => !g.isBadBloodVariantV1(variant.id)).id;
const withStanding = (save, declaration) => ({ ...save, justice: { ...save.justice, declaration } });

test('every reserved id names real content, and only the Bad Blood declaration opens it', () => {
  for (const id of content.variantIds) assert.ok(g.USER_HUNTER_VARIANTS.some(variant => variant.id === id), id);
  for (const id of content.arsenalEntryIds) assert.ok(g.PRODUCED_ARSENAL.some(entry => entry.id === id), id);
  assert.equal(g.badBloodContentAllowedV1('bad-blood'), true);
  for (const standing of ['recognized', 'exiled', 'accused', 'conditional', undefined, null])
    assert.equal(g.badBloodContentAllowedV1(standing), false, String(standing));
  assert.equal(g.isBadBloodVariantV1(OPEN_LOOK), false);
});

test('a recognised hunter loses a reserved look; a Bad Blood keeps it', () => {
  const base = g.defaultSave('2026-01-01T00:00:00.000Z').appearance;
  const worn = g.selectUserHunterVariant(base, RESERVED_LOOK);
  assert.equal(worn.userVariant.variantId, RESERVED_LOOK);
  assert.equal(g.userHunterAppearanceForStandingV1(worn, 'recognized').userVariant, undefined);
  assert.equal(g.userHunterAppearanceForStandingV1(worn, 'bad-blood'), worn);
  const open = g.selectUserHunterVariant(base, OPEN_LOOK);
  assert.equal(g.userHunterAppearanceForStandingV1(open, 'recognized'), open);
});

test('a reserved part mounted on another body is removed, the other choices stay', () => {
  const part = g.USER_HUNTER_PARTS.find(item => g.isBadBloodPartV1(item) && item.slot === 'face-cover');
  assert.ok(part, 'the reserved looks include a face cover');
  const mixed = g.selectUserHunterPart(g.selectUserHunterVariant(g.defaultSave('2026-01-01T00:00:00.000Z').appearance, OPEN_LOOK), 'face-cover', part.id);
  assert.equal(mixed.userVariant.partOverrides['face-cover'], part.id);
  const kept = g.userHunterAppearanceForStandingV1(mixed, 'exiled');
  assert.equal(kept.userVariant.variantId, OPEN_LOOK);
  assert.equal('face-cover' in kept.userVariant.partOverrides, false);
});

test('the save keeps reserved content only for a declared Bad Blood', () => {
  const fresh = g.defaultSave('2026-01-01T00:00:00.000Z');
  const dressed = { ...fresh, appearance: g.selectUserHunterVariant(fresh.appearance, RESERVED_LOOK) };
  assert.equal(g.normalizeSave(withStanding(dressed, 'recognized')).appearance.userVariant, undefined);
  assert.equal(g.normalizeSave(withStanding(dressed, 'bad-blood')).appearance.userVariant?.variantId, RESERVED_LOOK);
});

test('a reserved arsenal model is refused to anyone who is not Bad Blood', () => {
  const entry = g.PRODUCED_ARSENAL.find(item => item.id === RESERVED_MODEL);
  const fresh = g.defaultSave('2026-01-01T00:00:00.000Z');
  const owner = { ...fresh, inventory: { ...fresh.inventory,
    unlockedWeaponIds: [...new Set([...fresh.inventory.unlockedWeaponIds, entry.binding.id])] } };
  assert.equal(g.equipProducedArsenal(withStanding(owner, 'recognized'), RESERVED_MODEL).failure, 'bad-blood-only');
  assert.notEqual(g.equipProducedArsenal(withStanding(owner, 'bad-blood'), RESERVED_MODEL).failure, 'bad-blood-only');
});
