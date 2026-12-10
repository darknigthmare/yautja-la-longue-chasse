import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url).pathname;
const bundled = await build({
  stdin: { resolveDir: root, loader: 'ts', contents: `
    export * from './app/game/hunterAnatomyReadinessV1.ts';
    export { HUNTER_HEAD_FAMILY_V62 } from './app/game/hunterHeadArtV62.ts';
    export { USER_HUNTER_VARIANTS, USER_HUNTER_BODY_SLOTS, userHunterVariantParts } from './app/game/userHunterVariants.ts';
  ` }, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent',
});
const m = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const appearance = (variantId, partOverrides = {}) => ({
  bodyMorphId: 'classic', headStyleId: 'reference',
  ...(variantId ? { userVariant: { variantId, partOverrides } } : {}),
});

test('embedded anatomy notices remain supported by the actual source catalogue', () => {
  for (const notice of m.HUNTER_EMBEDDED_ANATOMY_NOTICES_V1) {
    const variant = m.USER_HUNTER_VARIANTS.find(row => row.id === notice.variantId);
    assert.ok(variant, notice.variantId);
    assert.ok(variant.fidelityNote.includes(notice.catalogueEvidence), notice.id);
    assert.ok(notice.slots.every(slot => m.USER_HUNTER_BODY_SLOTS.includes(slot)), notice.id);
    const result = m.hunterAnatomyReadinessV1(appearance(variant.id));
    assert.ok(result.notices.some(row => row.id === notice.id && row.partIds.length), notice.id);
  }
});

test('a borrowed head carries its embedded helmet notice to the recipient body', () => {
  const recipient = appearance('observations-spiked-tail', { head: 'ref02-heavy-twin-cannon-head' });
  const result = m.hunterAnatomyReadinessV1(recipient);
  assert.deepEqual(result.notices, [{
    id: 'ref02-open-helmet',
    message: 'Le casque ouvert fait partie de l’image de tête et reste visible sans masque.',
    partIds: ['ref02-heavy-twin-cannon-head'],
  }]);
  const replaced = appearance('ref02-heavy-twin-cannon', { head: 'observations-spiked-tail-head' });
  assert.ok(!m.hunterAnatomyReadinessV1(replaced).notices.some(row => row.id === 'ref02-open-helmet'));
});

test('borrowed clothing follows the actual anatomical slots and not a removed accessory', () => {
  const recipient = appearance('observations-spiked-tail', {
    torso: 'series03-crescent-crown-turquoise-torso',
    mask: 'series03-crescent-crown-turquoise-mask',
  });
  const before = structuredClone(recipient);
  const result = m.hunterAnatomyReadinessV1(recipient);
  assert.deepEqual(result.notices.map(row => ({ id: row.id, partIds: row.partIds })), [{
    id: 'crescent-permanent-clothing', partIds: ['series03-crescent-crown-turquoise-torso'],
  }]);
  assert.deepEqual(recipient, before, 'inspection must preserve the saved equipment and appearance');
  assert.deepEqual(m.hunterAnatomyReadinessV1(appearance('observations-spiked-tail', {
    mask: 'series03-crescent-crown-turquoise-mask',
  })).notices, []);
});

test('all body presets report only selected anatomical sources, without qualification claims', () => {
  for (const variant of m.USER_HUNTER_VARIANTS) {
    const selected = appearance(variant.id);
    const body = new Set(m.userHunterVariantParts(selected, false)
      .filter(part => m.USER_HUNTER_BODY_SLOTS.includes(part.slot)).map(part => part.id));
    const result = m.hunterAnatomyReadinessV1(selected);
    assert.equal(result.sharedNativeHead, null);
    assert.equal(new Set(result.notices.map(row => row.id)).size, result.notices.length);
    assert.ok(result.notices.every(row => row.partIds.every(id => body.has(id))), variant.id);
    assert.equal(result.validated, undefined);
  }
});

test('native sharing notices reflect the live art families and leave legacy heads separate', () => {
  for (const [bodyMorphId, familyId] of Object.entries(m.HUNTER_HEAD_FAMILY_V62)) {
    const base = { ...appearance(), bodyMorphId };
    const shared = familyId !== bodyMorphId;
    const result = m.hunterAnatomyReadinessV1(base);
    assert.deepEqual(result.sharedNativeHead, shared ? { morphId: bodyMorphId, familyId } : null);
    assert.equal(result.notices.length, shared ? 1 : 0);
    assert.deepEqual(m.hunterAnatomyReadinessV1({ ...base, headStyleId: 'legacy-clan' }).notices, []);
  }
});
