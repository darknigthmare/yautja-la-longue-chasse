// Lot AB · la lame de poignet frappe les pièces de boss que la donnée déclare sensibles à la lame (`parts[].damageTaken.blade`) :
// l'arme d'épaule de Hale (islesBossesV1.json), le brouilleur de Petrov (islesSiegeIronhookV1.json), le bracelet de Mara.
// Avant, seule Mara dirigeait la lame vers sa pièce : la lame de Hale tombait sur le corps, tenu par `holdHealth`.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: 'export * from "./app/game/isles/islesBossV1";', resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const B = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const BOSSES = JSON.parse(readFileSync('app/game/data/islesBossesV1.json', 'utf8'));
const SIEGE = JSON.parse(readFileSync('app/game/data/islesSiegeIronhookV1.json', 'utf8'));
const GRAY = JSON.parse(readFileSync('app/game/data/islesGrayhavenCampaignV1.json', 'utf8'));
const HALE = BOSSES.bosses?.hale ?? BOSSES.hale;
const full = def => Object.fromEntries(def.parts.map(part => [part.id, part.health]));
const findParts = (node) => { if (!node || typeof node !== 'object') return null; if (Array.isArray(node.parts) && node.parts.some(p => p.id === 'bracelet')) return node.parts;
  for (const value of Object.values(node)) { const found = findParts(value); if (found) return found; } return null; };

test('la lame vise l’arme d’épaule de Hale, sensible à la lame selon la donnée', () => {
  const gun = HALE.parts.find(part => part.id === 'shoulderGun');
  assert.ok(gun.damageTaken.blade > 0);
  assert.equal(B.islesBossHitTargetV1(HALE.parts, full(HALE), 'blade'), 'shoulderGun');
  assert.equal(B.islesBossHitTargetV1(HALE.parts, full(HALE), 'plasma'), 'shoulderGun');
});

test('l’arme d’épaule détruite, la lame revient au corps ; une impulsion de statut ne vise jamais une pièce', () => {
  assert.equal(B.islesBossHitTargetV1(HALE.parts, {shoulderGun: 0}, 'blade'), undefined);
  assert.equal(B.islesBossHitTargetV1(HALE.parts, full(HALE), 'blade', true), undefined);
});

test('le brouilleur de Petrov et le bracelet de Mara suivent la même donnée ; le plasma reste absorbé par le bracelet', () => {
  assert.equal(B.islesBossHitTargetV1(SIEGE.boss.parts, full(SIEGE.boss), 'blade'), 'jammer');
  const bracelet = findParts(GRAY);
  assert.equal(B.islesBossHitTargetV1(bracelet, {bracelet: 90}, 'blade'), 'bracelet');
  assert.equal(B.islesBossHitTargetV1(bracelet, {bracelet: 90}, 'plasma'), 'bracelet');
  assert.equal(B.islesBossHitTargetV1(undefined, {x: 5}, 'blade'), undefined);
});

test('trois coups de lame sur l’arme d’épaule la détruisent et ouvrent la phase suivante de Hale', () => {
  const rules = {bosses: {hale: HALE}};
  let s = B.createIslesBossV1(rules, 'hale', {x: 0, y: 0, z: 0}, 7);
  const hunter = {x: 1, y: 0, z: 0}, events = [];
  for (let i = 0; i < 6 && (s.parts.shoulderGun ?? 0) > 0; i++) {
    const target = B.islesBossHitTargetV1(HALE.parts, s.parts, 'blade');
    const out = B.stepIslesBossV1(rules, s, {hunter, cloaked: false, moving: false, hits: [{damage: 60, weapon: 'blade', ...(target ? {target} : {})}], lineOfSight: true}, 0.1);
    s = out.state; events.push(...out.events);
  }
  assert.equal(s.parts.shoulderGun, 0);
  assert.ok(events.some(e => e.type === 'partDestroyed' && e.part === 'shoulderGun'));
});
