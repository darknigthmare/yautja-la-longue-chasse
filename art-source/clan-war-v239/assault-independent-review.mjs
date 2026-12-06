import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
const repo = process.cwd();
process.chdir(repo);
const require = createRequire(repo + '/package.json');
const { build } = require('esbuild');
const modules = ['clanWarBibleV6', 'clanWarOperationsV115', 'clanWarAssaultMapsV238', 'clanWarAssaultNavigationV238', 'clanWarAssaultMissionsV238', 'clanWarAssaultCareV237', 'clanWarAssaultTerrainV236', 'clanWarParallelModesV137'];
const bundle = await build({ stdin: { contents: modules.map(name => `export * from './app/game/systems/${name}';`).join('\n'), resolveDir: repo }, bundle: true, write: false, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const rules = api.DEFAULT_WAR_RULES_V6;
const patch = (s, changes) => ({ ...s, active: { ...s.active, assault: { ...s.active.assault, ...changes } } });
const save = s => { const loaded = api.readWarOperationsV115(JSON.stringify(s), rules); assert(loaded, 'real reader rejected committed state'); return loaded; };
const actor = (s, id) => s.active.assault.actors.find(a => a.teamId === (id ?? s.active.teamIds[0]));
const apply = (s, update) => { assert(update.accepted, update.message); return save(update.state); };
function begin(scenario, units, count = units.length) {
  const initial = api.createWarOperationsV115(rules);
  initial.teams = units.map((unit, i) => api.createWarTeamV6(unit, `review239-${i}`, rules));
  const ids = initial.teams.slice(0, count).map(t => t.id);
  const site = rules.territories.find(t => t.id !== initial.baseId && !api.warMissionEligibleV115(initial, rules, t.id, ids));
  const result = api.beginWarOperationV115(initial, 'assault', site.id, ids, rules, 0, 'recon', null, undefined, scenario);
  assert(result.accepted, result.message); return save(result.state);
}
function deployed(scenario, units, count = units.length) {
  let s = patch(begin(scenario, units, count), { ap: 100 });
  for (const id of s.active.teamIds) {
    if (s.active.assault.actors.length) {
      const entering = s.active.assault.actors.find(a => a.side === 'ally' && a.x <= 6.5);
      if (entering) s = apply(s, api.commandWarAssaultNavigateV238(s, entering.teamId, 'approach', rules));
      s = save(api.stepAssaultV115(s, rules).state);
    }
    s = apply(s, api.deployAssaultUnitV115(s, id, rules));
  }
  return s;
}
function place(s, id, edgeId, offset) {
  const map = api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId), position = { edgeId, offset }, p = api.warAssaultPointV238(map, position);
  return patch(s, { actors: s.active.assault.actors.map(a => a.teamId === id ? { ...a, x: p.x, assaultPositionV238: position } : a) });
}
function atNode(s, id, nodeId) {
  const p = api.warAssaultNodePositionV238(api.warAssaultLayoutV238(s.active.assault.mapV238.layoutId), nodeId);
  return place(s, id, p.edgeId, p.offset);
}
function atTick(s, tick) {
  return save({ ...s, clock: s.clock + tick - s.active.tick,
    active: { ...s.active, tick, assault: { ...s.active.assault, mapV238: { ...s.active.assault.mapV238, elapsedV239: tick } } } });
}
function close(s) {
  return save(api.recordWarOperationOutcomeV116(s, s.active.id, 'assault', null, s.active.targetId, s.active.teamIds, 'defeat', s.active.assault.fallen, rules, 'Independent V239 boundary review fixture.'));
}
function recovery(s, territoryId, rescuer, layout, lot) {
  return apply(s, api.beginWarOperationV115(s, 'assault', territoryId, [rescuer], rules, 100, 'recon', null, undefined, 'CW120-A-OR-019', layout, lot));
}
const results = [];
async function probe(name, run) {
  try { const evidence = await run(); results.push({ name, passed: true, evidence }); }
  catch (error) { results.push({ name, passed: false, error: error.stack }); }
}

await probe('partial works and field clock survive two successive aborted rescues; outside-lot formation stays exact', () => {
  let s = deployed('CW120-A-OR-006', ['W3-U07', 'W3-U14', 'W3-U03'], 1);
  const first = s.teams[0].id, second = s.teams[1].id, third = s.teams[2].id, site = s.active.targetId;
  s = atNode(s, first, 'lower-west');
  s = apply(s, api.commandWarAssaultOrderV236(s, first, 'hold', rules));
  s = apply(s, api.commandWarAssaultPostV238(s, first, 'shore-gallery', rules));
  for (let i = 0; i < 2; i++) s = save(api.stepAssaultV115(s, rules).state);
  assert.equal(s.active.assault.mapV238.posts.find(p => p.id === 'shore-gallery').progress, 2);
  s = close(s); assert.equal(s.strandedAssaultSitesV238[0].elapsedV239, 2);
  s = recovery(s, site, second, 'CW120-A-OR-006', [first]);
  s = patch(s, { ap: 100 }); s = apply(s, api.deployAssaultUnitV115(s, second, rules));
  s = atNode(s, second, 'lower-west');
  s = apply(s, api.commandWarAssaultRendezvousV238(s, second, first, rules));
  s = apply(s, api.commandWarAssaultOrderV236(s, second, 'hold', rules));
  s = apply(s, api.commandWarAssaultPostV238(s, first, 'shore-gallery', rules));
  for (let i = 0; i < 3; i++) s = save(api.stepAssaultV115(s, rules).state);
  assert.equal(s.active.assault.mapV238.elapsedV239, 5);
  assert.equal(s.active.assault.mapV238.posts.find(p => p.id === 'shore-gallery').progress, 5);
  s = close(s);
  const outside = structuredClone(s.strandedFormationsV238.find(f => f.actor.teamId === second));
  s = recovery(s, site, third, 'CW120-A-OR-006', [first]);
  assert.equal(s.active.assault.mapV238.elapsedV239, 5);
  assert(s.active.assault.mapV238.posts.find(p => p.id === 'shore-gallery').done);
  assert.deepEqual(s.strandedFormationsV238.find(f => f.actor.teamId === second), outside);
  assert(!s.active.teamIds.includes(second));
  return { firstSavedClock: 2, resumedFinishedClock: 5, secondRecoveryClock: s.active.assault.mapV238.elapsedV239, progress: 5, outsideId: second };
});

function carriedFixture(layout = 'CW120-A-OR-006') {
  let s = deployed(layout, ['W3-U01', 'W3-U17', 'W3-U07'], 2);
  const victim = s.teams[0].id, carrier = s.teams[1].id, rescuer = s.teams[2].id;
  if (layout === 'CW120-A-OR-001') {
    s = place(s, victim, 'upper-battery', 2); s = atNode(s, carrier, 'upper-east');
    s = apply(s, api.commandWarAssaultOrderV236(s, victim, 'hold', rules));
    s = apply(s, api.commandWarAssaultOrderV236(s, carrier, 'hold', rules));
    s = patch(s, { actors: s.active.assault.actors.map(a => a.teamId === victim ? { ...a, hp: 1 } : a) });
    s = atTick(s, 2); s = save(api.stepAssaultV115(s, rules).state);
  } else {
    s = atNode(s, victim, 'lower-west'); s = place(s, carrier, 'secondary-gallery', 1.3);
    const map = api.warAssaultLayoutV238(layout), position = api.warAssaultNodePositionV238(map, 'lower-west'), p = api.warAssaultPointV238(map, position);
    const rival = { id: 'review239-rival', teamId: null, unitId: 'W3-U08', side: 'rival', hp: 1, assaultSpawnHpV236: 1, x: p.x, assaultPositionV238: position };
    s = patch(s, { actors: [{ ...actor(s, victim), hp: 1 }, actor(s, carrier), rival] });
    s = save(api.stepAssaultV115(s, rules).state);
  }
  const patient = s.active.assault.supportV237.patients.find(p => p.teamId === victim); assert(patient);
  s = apply(s, api.commandWarAssaultRescueV237(s, carrier, patient.id, rules));
  s = save(api.stepAssaultV115(s, rules).state);
  assert.equal(s.active.assault.supportV237.patients.find(p => p.id === patient.id).phase, 'carried');
  return { state: s, victim, carrier, rescuer, patientId: patient.id, memberId: patient.memberId, site: s.active.targetId };
}

await probe('collapsed passage keeps a loaded isolated U17 and its named patient across repeated abort and reload', () => {
  const fixture = carriedFixture(); let s = fixture.state;
  s = place(s, fixture.carrier, 'secondary-gallery', 18); s = atTick(s, 41);
  s = save(api.stepAssaultV115(s, rules).state);
  assert(api.warAssaultGalleryCollapsedV239(s.active.assault.mapV238));
  const exact = structuredClone(actor(s, fixture.carrier)); s = close(s);
  for (let cycle = 0; cycle < 2; cycle++) {
    s = recovery(s, fixture.site, fixture.rescuer, 'CW120-A-OR-006', [fixture.carrier]);
    for (let tick = 0; tick < 2; tick++) s = save(api.stepAssaultV115(s, rules).state);
    assert.deepEqual(actor(s, fixture.carrier).assaultPositionV238, exact.assaultPositionV238);
    const patient = s.active.assault.supportV237.patients.find(p => p.id === fixture.patientId);
    assert.equal(patient.memberId, fixture.memberId); assert.equal(patient.carrierTeamId, fixture.carrier); assert.equal(patient.phase, 'carried');
    assert.equal(s.active.assault.supportV237.rescueOrders[fixture.carrier], fixture.patientId);
    s = close(s);
    assert.equal(s.strandedPatientsV237.find(p => p.id === fixture.patientId).strandedCarrierTeamIdV238, fixture.carrier);
  }
  assert.equal(s.strandedAssaultSitesV238[0].elapsedV239, 46);
  return { initialCollapseClock: 42, finalClock: 46, patientId: fixture.patientId, carrierId: fixture.carrier, position: exact.assaultPositionV238 };
});

await probe('a battery killing an isolated loaded carrier drops the original patient and persists both casualties', () => {
  const fixture = carriedFixture('CW120-A-OR-001'); let s = fixture.state;
  s = patch(s, { actors: s.active.assault.actors.map(a => a.teamId === fixture.carrier ? { ...a, hp: 1 } : a) });
  s = atTick(s, 5); const position = actor(s, fixture.carrier).assaultPositionV238; s = close(s);
  s = recovery(s, fixture.site, fixture.rescuer, 'CW120-A-OR-001', [fixture.carrier]);
  const update = api.stepAssaultV115(s, rules); s = save(update.state);
  assert(update.assaultStep.shots.some(hit => hit.attackerId === 'defense-battery' && hit.targetId === fixture.carrier));
  assert(!actor(s, fixture.carrier)); assert(s.active.assault.fallen.includes(fixture.carrier));
  const oldPatient = s.active.assault.supportV237.patients.find(p => p.id === fixture.patientId);
  assert.equal(oldPatient.phase, 'waiting'); assert.equal(oldPatient.carrierTeamId, null); assert.deepEqual(oldPatient.positionV238, position);
  assert.equal(s.active.assault.supportV237.patients.length, 2);
  s = close(s); assert.equal(s.strandedFormationsV238.length, 0); assert.equal(s.strandedPatientsV237.length, 2);
  assert(s.strandedPatientsV237.every(p => p.strandedCarrierTeamIdV238 === undefined));
  assert.equal(s.strandedAssaultSitesV238[0].elapsedV239, 6);
  return { finalClock: 6, originalPatientId: fixture.patientId, patients: s.strandedPatientsV237.map(p => ({ id: p.id, memberId: p.memberId, position: p.positionV238 })) };
});

const files = ['app/game/systems/clanWarAssaultMapsV238.ts', 'app/game/systems/clanWarAssaultMissionsV238.ts', 'app/game/systems/clanWarAssaultRegistryV238.ts', 'app/game/systems/clanWarAssaultNavigationV238.ts', 'app/game/systems/clanWarAssaultCareV237.ts', 'app/game/systems/clanWarOperationsV115.ts'];
const sourceHashes = await Promise.all(files.map(async file => ({ file, sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex') })));
const proof = { schema: 'yautja.assault-independent-review.v239', date: '2026-12-04',
  limitations: 'Boundary fixtures place actors and set a field tick explicitly; commands, damage, closure, settlement and the real save reader are then exercised. This is not a full native campaign replay or browser QA.',
  passed: results.filter(r => r.passed).length, failed: results.filter(r => !r.passed).length, sourceHashes, results };
await fs.writeFile(repo + '/art-source/clan-war-v239/assault-independent-review-proof.json', JSON.stringify(proof, null, 2) + '\n');
console.log(JSON.stringify(proof, null, 2));
if (proof.failed) process.exitCode = 1;
