// The Isles · l'événement rare d'infestation en chasse libre : ses nuits sont gardées dans le profil (islesSaveV1),
// et la note de chronologie de la campagne (islesInfestationKitChronologyV1).
import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesSaveV1";
export * from "./app/game/isles/islesInfestationKitChronologyV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const S = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const storage = () => { const data = new Map(); return {data, getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value)}; };

test('les nuits de l’événement passent la sauvegarde ; une valeur abîmée est oubliée, un ancien profil n’en a pas', () => {
  const device = storage(), profile = S.defaultIslesProfileV1();
  assert.equal(profile.infestationFreeHuntV1, undefined);
  profile.infestationFreeHuntV1 = {lastRollNight: 41, lastEventNight: null};
  assert.ok(S.saveIslesProfileV1(device, profile));
  assert.deepEqual(S.loadIslesProfileV1(device).profile.infestationFreeHuntV1, {lastRollNight: 41, lastEventNight: null});
  const [key] = [...device.data.keys()], raw = JSON.parse(device.data.get(key));
  const holder = raw.profile ?? raw; holder.infestationFreeHuntV1 = {lastRollNight: 'x', lastEventNight: 2};
  device.setItem(key, JSON.stringify(raw));
  assert.equal(S.loadIslesProfileV1(device).profile.infestationFreeHuntV1, undefined);
});

test('le tirage de la nuit : une fois par nuit, jamais le jour, et la campagne n’en garde qu’une note datée', () => {
  const rules = S.ISLES_INFESTATION_CHRONOLOGY_RULES_V1, base = {seed: 7, worldDay: 40, lastEventNight: null, lastRollNight: null, reputation: 9, islandId: 'halcyon-cay', ongoing: []};
  assert.equal(S.infestationFreeHuntRollV1(rules, {...base, hour: 13}).rolled, false);
  const night = S.infestationFreeHuntRollV1(rules, {...base, hour: 23});
  assert.equal(night.rolled, true);
  assert.equal(S.infestationFreeHuntRollV1(rules, {...base, hour: 23.5, lastRollNight: night.night}).rolled, false);
  assert.equal(S.infestationFreeHuntRollV1(rules, {...base, hour: 23, ongoing: ['room']}).trigger, false);
  const note = S.infestationCampaignEntryV1(rules, {flags: [], rank: 'blooded'});
  assert.ok(note.dateLabel.includes('13 décembre') && note.summary.length > 0);
});
