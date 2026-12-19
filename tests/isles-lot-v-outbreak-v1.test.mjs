// Lot V (Story ISLES-LOT-V): the nest of the free hunt, once purged, gives its skulls to the ship's trophy room and to the
// mask's bestiary; nothing for a nest lost, nothing twice; no career nor cosmetics (they stay the rite's); the save keeps them.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesInfestationRiteV1";
export * from "./app/game/isles/islesInfestationRewardsV1";
export {defaultIslesProfileV1, migrateIslesProfileV1} from "./app/game/isles/islesSaveV1";`,
resolveDir: process.cwd(), loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const W = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const KIT = JSON.parse(await readFile('app/game/data/islesInfestationKitV1.json', 'utf8'));
const R = KIT.rewards;
const kill = (more = {}) => ({type: 'kill', formId: 'forme-sanglier', caste: 'guard', rarity: 'common', ...more});
const ledgerOf = deeds => deeds.reduce((ledger, deed) => W.recordInfestationDeedV1(ledger, R, deed), W.createInfestationLedgerV1());
const labelOf = id => ({'forme-sanglier': 'Fouisseur des sangliers', 'forme-cerf': 'Fouisseur des cerfs'})[id] ?? id;
const nest = (more = {}) => ({runId: 'foyer-1', ledger: ledgerOf([kill(), kill(), kill({formId: 'forme-cerf'}), {type: 'egg'}]), purged: true, place: 'Halcyon Cay', worldSeconds: 7200, ...more});

test('le foyer reste un événement de la chasse libre, compté dans l’écosystème, le mode à part non', () => {
  assert.equal(KIT.chronology.freeHunt.countsInEcosystem, true);
  assert.equal(KIT.chronology.standalone.countsInEcosystem, false);
  assert.equal(KIT.chronology.freeHunt.scale.resinDefeat, false);
});

test('un foyer purgé range un crâne par forme pour la salle des trophées du vaisseau', () => {
  const profile = W.defaultIslesProfileV1();
  const out = W.islesInfestationOutbreakSpoilsV1(profile, nest(), {labelOf});
  assert.equal(out.trophies.length, 2, 'une forme tuée deux fois ne donne qu’un crâne');
  assert.equal(out.profile.trophies.length, 2);
  for (const trophy of out.profile.trophies) { assert.equal(trophy.place, 'Halcyon Cay'); assert.ok(trophy.kind.startsWith(R.trophy.kindPrefix)); }
  assert.deepEqual(out.profile.infestationRitesClosedV1, ['foyer-1']);
  assert.equal(out.profile.honor, profile.honor, 'l’honneur du foyer reste crédité par le mode, pas ici');
  assert.equal(out.profile.infestationCareerV1, undefined, 'pas de carrière ni de parure : elles restent au rite');
  assert.equal(profile.trophies.length, 0, 'le profil donné n’est pas modifié');
});

test('le crâne du foyer fait grandir le carnet du masque', () => {
  const out = W.islesInfestationOutbreakSpoilsV1(W.defaultIslesProfileV1(), nest(), {labelOf});
  assert.ok(out.profile.infestationBestiaryV1, 'le bestiaire est écrit');
  assert.ok(JSON.stringify(out.profile.infestationBestiaryV1).includes('forme-sanglier'));
});

test('un foyer perdu ou éteint à l’aube ne donne rien, un foyer n’est payé qu’une fois', () => {
  const profile = W.defaultIslesProfileV1();
  assert.equal(W.islesInfestationOutbreakSpoilsV1(profile, nest({purged: false}), {labelOf}).profile, profile);
  assert.equal(W.islesInfestationOutbreakSpoilsV1(profile, nest({runId: ''}), {labelOf}).profile, profile);
  const first = W.islesInfestationOutbreakSpoilsV1(profile, nest(), {labelOf}).profile;
  const again = W.islesInfestationOutbreakSpoilsV1(first, nest(), {labelOf});
  assert.equal(again.profile, first); assert.equal(again.trophies.length, 0);
});

test('la sauvegarde des Îles garde les crânes du foyer', () => {
  const out = W.islesInfestationOutbreakSpoilsV1(W.defaultIslesProfileV1(), nest(), {labelOf});
  const back = W.migrateIslesProfileV1(JSON.parse(JSON.stringify(out.profile)));
  assert.equal(back.trophies.length, 2);
  assert.deepEqual(back.infestationRitesClosedV1, ['foyer-1']);
});
