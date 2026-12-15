// The Isles · l'événement rare d'infestation en chasse libre : ses nuits sont gardées dans le profil (islesSaveV1),
// et la note de chronologie de la campagne (islesInfestationKitChronologyV1).
import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesSaveV1";
export * from "./app/game/isles/islesInfestationKitChronologyV1";
export {islesCordonOpenV1, islesCordonEnterV1, islesCordonLastStageV1} from "./app/game/isles/islesCordonV1";`, resolveDir: process.cwd(), loader: 'ts'},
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

test('le cordon d’ARGOS : une île fermée bloque le tirage, et l’événement ne l’ouvre pas comme le rite', async () => {
  const rules = S.ISLES_INFESTATION_CHRONOLOGY_RULES_V1, cordon = JSON.parse(await readFile('app/game/data/islesCordonV1.json', 'utf8'));
  const last = S.islesCordonLastStageV1(cordon);
  // Halcyon Cay n’ouvre qu’à une étape tardive du cordon : à l’étape 1, elle est fermée.
  assert.equal(S.islesCordonOpenV1(cordon, 1, 'halcyon-cay'), false);
  const ongoing = S.infestationFreeHuntOngoingV1({mission: false, room: false, boss: false, cordonClosed: !S.islesCordonOpenV1(cordon, 1, 'halcyon-cay')});
  assert.deepEqual(ongoing, ['cordon']);
  const base = {seed: 7, worldDay: 40, hour: 23, lastEventNight: null, lastRollNight: null, reputation: 9, islandId: 'halcyon-cay'};
  const blocked = S.infestationFreeHuntRollV1(rules, {...base, ongoing});
  assert.equal(blocked.reason, 'blocked');
  assert.equal(blocked.rolled, false, 'la nuit n’est pas dépensée sur une île fermée');
  assert.notEqual(S.infestationFreeHuntRollV1(rules, {...base, ongoing: S.infestationFreeHuntOngoingV1({mission: false, room: false, boss: false, cordonClosed: false})}).reason, 'blocked');
  assert.deepEqual(S.infestationFreeHuntOngoingV1({mission: true, room: true, boss: true, cordonClosed: true}), ['mission', 'cordon', 'room', 'boss']);
  // Pendant l’événement, l’étape suivie reste celle de la chasse libre : entrer sur l’île fermée appelle l’armée.
  const during = S.infestationCordonStageV1({rite: false, own: 1, room: null, last});
  assert.equal(during, 1);
  assert.ok(S.islesCordonEnterV1(cordon, during, 'verdant', 'halcyon-cay'), 'le cordon bloque comme en chasse libre');
  assert.equal(S.infestationCordonStageV1({rite: false, own: 1, room: 3, last}), 3, 'dans une salle, l’étape de la salle');
  // Le rite choisi au menu, lui, se tient sur une île que le cordon ne ferme pas.
  assert.equal(S.infestationCordonStageV1({rite: true, own: 1, room: null, last}), last);
  assert.equal(S.islesCordonEnterV1(cordon, last, 'verdant', 'halcyon-cay'), null);
});

test('le HUD de l’événement ne montre aucune vie ; celui du rite garde les siennes', async () => {
  const panel = await build({stdin: {contents: `import {createElement} from "react";import {renderToStaticMarkup} from "react-dom/server";
import {IslesInfestationPanelV1} from "./app/game/isles/IslesInfestationPanelsV1";
export const render = hud => renderToStaticMarkup(createElement(IslesInfestationPanelV1, {hud, captions: [], cameraYaw: 0, onQuit() {}, onRestart() {}}));`,
  resolveDir: process.cwd(), loader: 'tsx'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent', jsx: 'automatic',
  loader: {'.module.css': 'local-css'}, outdir: 'out', external: ['react', 'react-dom']});
  const js = panel.outputFiles.find(file => file.path.endsWith('.js')).text;
  const {writeFile, mkdtemp, rm} = await import('node:fs/promises'), path = await import('node:path');
  // Module ESM écrit dans le dépôt pour résoudre react depuis node_modules, puis retiré.
  const dir = await mkdtemp(path.join(process.cwd(), 'tests', '.tmp-hud-')), file = path.join(dir, 'panel.mjs');
  await writeFile(file, js);
  try {
    const {render} = await import(file);
    const hud = {island: 'Halcyon Cay', difficulty: 'Apprenti', time: 60, count: {eggs: 3, parasites: 0, carriers: 0, larvae: 0, adults: 0, queens: 0, hives: 0, total: 3, resinShare: 0, alertLevel: 0, civilShare: 1},
      seeder: {phase: 'rolling', label: 'Le Semeur roule', reserve: 3, distance: null, heading: null}, lives: 3, deaths: 0, grab: null, gestation: null, extraction: null,
      fire: {fuel: 10, max: 10, burning: false}, tracker: {on: false, summary: '', markers: 0, danger: 0}, wear: {armor: 1, blade: 1}, honor: 0, outcome: null, log: []};
    assert.match(render(hud), /vies 3/);
    const event = render({...hud, lives: null, event: true});
    assert.doesNotMatch(event, /vies/);
    assert.match(event, /data-isles-infestation-lives="aucune"/);
    assert.match(event, /honneur 0/);
  } finally { await rm(dir, {recursive: true, force: true}); }
});

test('les drapeaux de campagne du rite passent la sauvegarde (champ additif, borné)', () => {
  const device = storage(), profile = S.defaultIslesProfileV1();
  assert.equal(profile.infestationCampaignFlagsV1, undefined);
  profile.infestationCampaignFlagsV1 = [S.ISLES_INFESTATION_CHRONOLOGY_RULES_V1.campaign.flag];
  assert.ok(S.saveIslesProfileV1(device, profile));
  assert.deepEqual(S.loadIslesProfileV1(device).profile.infestationCampaignFlagsV1, ['isles-infestation-rite']);
  assert.deepEqual(S.infestationCampaignFlagsOfV1(device.data.get(S.ISLES_PROFILE_KEY_V1)), ['isles-infestation-rite']);
});
