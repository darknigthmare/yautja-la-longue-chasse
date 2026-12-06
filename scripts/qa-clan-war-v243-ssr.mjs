import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'esbuild';
import { runRts11NativeV242 } from './qa-clan-war-rts11-v242.mjs';
import { runRts17NativeV243 } from './qa-clan-war-rts17-v243.mjs';

const bundle = await build({
  stdin: { contents: [
    "export {default as Rts} from './app/game/ClanWarRts25dV234';",
    "export {default as Panel} from './app/game/ClanWarRtsMissionPanelV243';",
    "export {default as Logistics} from './app/game/ClanWarRtsLogisticsPanelV235';",
    "export {default as Gallery} from './app/game/ClanWarArtGalleryV235';",
    "export {default as Operations} from './app/game/ClanWarOperationsV115';",
    "export * from './app/game/systems/clanWarRtsPassageMissionsV242';",
    "export * from './app/game/systems/clanWarRtsIceMissionsV243';",
    "export * from './app/game/systems/clanWarRtsLogisticsV235';",
    "export * from './app/game/systems/clanWarBibleV6';",
  ].join('\n'), resolveDir: process.cwd() },
  bundle: true, write: false, format: 'cjs', platform: 'node', target: 'node22', jsx: 'automatic', packages: 'external', logLevel: 'silent',
  plugins: [{ name: 'ssr-css-stub', setup(builder) {
    builder.onLoad({ filter: /\.css$/ }, () => ({ contents: 'export default {};', loader: 'js' }));
  } }],
});
const holder = { exports: {} };
new Function('require', 'module', 'exports', bundle.outputFiles[0].text)(createRequire(import.meta.url), holder, holder.exports);
const api = holder.exports, rules = api.DEFAULT_WAR_RULES_V6, noop = () => {};
const panel = mission => {
  const state = api.createWarRts25dV243(mission, rules);
  return { state, selected: state.units.filter(person => person.side === 'ally').map(person => person.id), targetId: null,
    blocked: false, feedback: 'Recette de rendu serveur', activeLevel: 0, onCommand: () => false,
    onLevel: noop, onFocus: noop, onSelect: noop, onClose: noop };
};
const cases = [
  ['rts17-native-briefing', api.Rts, { rules, standalone: true, initialMissionId: 'W3-RTS17' }, 'Le convoi sur la fissure'],
  ['rts17-native-panel', api.Panel, panel('W3-RTS17'), 'Glace, convoi et secours'],
  ['rts17-fixed-roster-logistics', api.Logistics, { state: api.createWarRts25dV243('W3-RTS17', rules), selected: [], postId: null, blocked: false,
    fixedRosterNotice: 'Ce départ conserve ses huit chasseurs. Aucun renfort ne sera recruté ; ramenez chaque personne encore présente.',
    onPost: noop, onFocus: noop, onCommand: () => false, onClose: noop }, 'Aucun renfort ne sera recruté'],
  ['rts11-native-briefing', api.Rts, { rules, standalone: true, initialMissionId: 'W3-RTS11' }, 'La piste n’est pas la cible'],
  ['rts11-native-panel', api.Panel, panel('W3-RTS11'), 'Pistes et traversée'],
  ['rts15-native-briefing', api.Rts, { rules, standalone: true, initialMissionId: 'W3-RTS15' }, 'Le faux feu de l’île'],
  ['rts15-native-panel', api.Panel, panel('W3-RTS15'), 'Faux phare et retour'],
  ['rts14-native-panel', api.Panel, panel('W3-RTS14'), 'Traction'],
  ['registered-art-gallery', api.Gallery, {}, 'Travail'],
  ['operations-initial-hydration-gate', api.Operations, { rules, persist: false }, 'Lecture des mandats V115 et de leur archive'],
];
const warnings = [], originalError = console.error;
console.error = (...values) => warnings.push(values.map(String).join(' '));
const results = [];
try {
  for (const [name, Component, props, expected] of cases) {
    const markup = renderToStaticMarkup(React.createElement(Component, props));
    assert(markup.includes(expected), `${name}: missing visible label ${expected}`);
    if (name === 'rts17-native-panel') {
      assert(markup.includes('Annoncer : ramener les personnes d’abord') && markup.includes('Annoncer : ramener le blessé et la charge'), 'both departure choices remain available before the northern objects are seen');
      assert(!markup.includes('Résistance relevée'), 'an unobserved, unprobed plate has no measured capacity in the UI');
    }
    if (name === 'rts17-fixed-roster-logistics') assert(!markup.includes('Recrutez puis sélectionnez'), 'the fixed departure does not advertise an unavailable medic recruitment');
    results.push({ name, bytes: Buffer.byteLength(markup), sha256: createHash('sha256').update(markup).digest('hex') });
  }
  const { state: returned } = runRts11NativeV242(api);
  const markup = renderToStaticMarkup(React.createElement(api.Panel, { ...panel('W3-RTS11'), state: returned }));
  assert(markup.includes('Dernier constat') && markup.includes('État actuel à vérifier.'));
  assert(markup.includes('Position et activité actuelles inconnues.'));
  assert(!markup.includes('Charge consommée'), 'an unseen trap trigger must not become a current UI fact');
  assert(!markup.includes('A rejoint sa sortie ; arrivée observée.'), 'offscreen arrival must not become an observed arrival');
  results.push({ name: 'rts11-dated-observations-after-native-return', bytes: Buffer.byteLength(markup), sha256: createHash('sha256').update(markup).digest('hex') });
  const nativeIce = runRts17NativeV243(api);
  for (const [label, expected] of [['source-patient-carried', 'Porté par un membre U17'], ['same-sled-in-traction', 'Traction en cours'], ['physical-return', 'Revenu au refuge']]) {
    const state = api.restoreWarRts25dV243(nativeIce.snapshots[label], rules);
    assert(state, label + ': native checkpoint restores');
    const rendered = renderToStaticMarkup(React.createElement(api.Panel, { ...panel('W3-RTS17'), state }));
    assert(rendered.includes(expected), label + ': visible physical state');
    if (label === 'source-patient-carried') assert(rendered.includes('Déposer le blessé ici'), 'the carried patient has a real public drop control');
    if (label === 'same-sled-in-traction') assert(rendered.includes('Arrêter la traction et laisser la charge ici'), 'both porters can release the same sled through the UI');
    results.push({ name: 'rts17-' + label, bytes: Buffer.byteLength(rendered), sha256: createHash('sha256').update(rendered).digest('hex') });
  }
} finally { console.error = originalError; }
assert.deepEqual(warnings, []);
const output = process.argv[2] || 'art-source/clan-war-v243/validation-ssr.json';
await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, JSON.stringify({ schema: 'clan-war-ssr.v243', cases: results, warnings,
  cssStubbed: true, browserEffectsExecuted: false, canvasRendered: false,
  scope: 'Server rendering of actual RTS briefing, mission panels and gallery. Operations renders only its initial hydration gate. Not browser, interaction, layout or FPS validation.' }, null, 2) + '\n');
console.log(JSON.stringify({ cases: results.length, warnings: warnings.length, output }));
