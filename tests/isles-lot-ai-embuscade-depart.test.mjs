// Lot AI (Story ISLES-LOT-AI) · la frappe d'embuscade du lot AE, telle que la recette du navigateur l'a trouvée.
// Constat joué (scripts/qa-isles-lot-ai-20261219.mjs) : une lame porte à moins de `nearMeters` (3 m), où toute personne voit
// le chasseur sans cône de vue ; la proie « voit » donc toujours à l'impact, et l'embuscade à la lame n'arrivait jamais.
// Règle retenue (`perchoir.frappe.vueAuDepart`, islesLevelDesignPlayV1.json) : une fois le perchoir quitté, c'est le regard
// de la proie au dernier pas passé sur le perchoir qui compte. Tirée du perchoir, la frappe garde le regard du moment.
// Doc : docs/campagne/ISLES_LOT_AI_ENTRAINEMENT_RECETTES_20261219.md.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';

const bundled = await build({stdin: {contents: `export * from "./app/game/isles/islesLevelDesignPlayV1";
export * from "./app/game/isles/islesLevelDesignPlayHostV1";
export {createArchipelagoWorldV1} from "./app/game/isles/islesArchipelagoGenV1";
export {createIslesPeopleV1} from "./app/game/isles/islesPeopleV1";`, resolveDir: process.cwd(), loader: 'ts'},
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent'});
const F = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'));
const RULES = json('islesLevelDesignPlayV1'), LIVING = json('islesLivingWorldV1'), SOURCE = json('islesArchipelagoV1');
const SITES = F.createArchipelagoWorldV1(SOURCE).sites.map(site => ({id: site.id, x: site.x, z: site.z}));
const T = RULES.tileMeters, FRAPPE = RULES.perchoir.frappe;
const tower = (x, z, top, half = 3) => (tx, tz) => Math.abs((tx + 0.5) * T - x) <= half && Math.abs((tz + 0.5) * T - z) <= half ? top : 0;
/** A host with the hunter on the north ledge of Halcyon Cay at `seconds`, and the helpers of a scene. */
function scene() {
  const host = F.createIslesLevelDesignPlayHostV1(SITES), perch = host.points.find(point => point.id === 'hc-corniche-haut');
  const step = (x, y, z, seconds) => host.step({actor: {x, y, z, grounded: true, swimming: false}, seconds, inside: false, nuit: false, heightAt: tower(x, z, y), propAt: null, couloir: null});
  const people = seeing => ({...F.createIslesPeopleV1(3), people: [{id: 'garde', dead: false, seeing: seeing.includes('garde')}, {id: 'vigile', dead: false, seeing: seeing.includes('vigile')}]});
  const onPerch = (seconds, seeing = []) => { step(perch.x, perch.hauteurMetres, perch.z, seconds); host.alarm(people(seeing), LIVING.people, seconds); };
  const below = (seconds, seeing = []) => { step(perch.x + 200, 0, perch.z + 200, seconds); host.alarm(people(seeing), LIVING.people, seconds); };
  return {host, perch, onPerch, below};
}

test('lot AI · la donnée : le regard au départ du perchoir est une règle écrite, avec sa raison', () => {
  assert.equal(FRAPPE.vueAuDepart, true);
  assert.match(RULES.perchoir.why, /vueAuDepart/);
});

test('lot AI · descendu du perchoir, la lame porte l’embuscade sur une proie qui ne le voyait pas d’en haut, même si elle le voit au contact', () => {
  const {host, perch, onPerch, below} = scene();
  onPerch(10);
  below(11, ['garde']);
  assert.equal(host.etat().embuscade, perch.id, 'l’embuscade tient encore');
  const blow = host.frappe(11.2, true, true, 'garde');
  assert.equal(blow.degats, FRAPPE.degats);
  assert.equal(blow.unseen, FRAPPE.sansTemoin ? true : undefined);
  assert.match(blow.text, /^Embuscade d’en haut · Corniche nord$/);
  assert.equal(host.frappe(11.6, true, true, 'garde').degats, 1, 'dépensée : le coup suivant est ordinaire');
});

test('lot AI · une proie qui le voyait déjà sur le perchoir n’est pas surprise', () => {
  const {host, onPerch, below} = scene();
  onPerch(10, ['garde']);
  below(11, ['garde']);
  const blow = host.frappe(11.2, true, true, 'garde');
  assert.equal(blow.degats, 1); assert.equal(blow.unseen, undefined); assert.equal(blow.text, null);
  // The other one, who did not see him up there, still is.
  assert.equal(host.frappe(11.4, true, true, 'vigile').degats, FRAPPE.degats);
});

test('lot AI · le délai tient : passé `delaiSecondes`, plus d’embuscade', () => {
  const {host, onPerch, below} = scene();
  onPerch(10);
  below(10 + FRAPPE.delaiSecondes + 0.5, ['garde']);
  assert.equal(host.etat().embuscade, null);
  assert.equal(host.frappe(10 + FRAPPE.delaiSecondes + 0.6, true, true, 'garde').degats, 1);
});

test('lot AI · tirée du perchoir, la frappe garde le regard du moment ; sans identité de proie, la règle du lot AE est inchangée', () => {
  const {host, onPerch} = scene();
  onPerch(10);
  assert.equal(host.frappe(10.1, true, true, 'garde').degats, 1, 'sur le perchoir, une proie qui voit n’est pas surprise');
  assert.equal(host.frappe(10.2, false, true, 'garde').degats, FRAPPE.degats, 'sur le perchoir, une proie qui ne voit pas l’est');
  const other = scene();
  other.onPerch(10); other.below(11, ['garde']);
  assert.equal(other.host.frappe(11.2, true, true).degats, 1, 'sans identité : le regard du moment');
  const third = scene();
  third.onPerch(10); third.below(11);
  assert.equal(third.host.frappe(11.2, false, false, 'garde').degats, 1, 'le coup d’un autre que le chasseur ne compte jamais');
});

test('lot AI · IslesModeV1 donne l’identité de la proie à la frappe', () => {
  assert.match(readFileSync('app/game/IslesModeV1.tsx', 'utf8'), /grille\?\.frappe\(seconds, !!victim\?\.seeing, !impact\.source \|\| impact\.source === "hunter", human\.id\)/);
});
