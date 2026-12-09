import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {loadWarAssaultReplayRulesV115, recordAssaultReplayV115,
  sampleAssaultReplayV115, verifyAssaultReplayV115} from '../scripts/replay-clan-war-assault-v115.mjs';

const war = await loadWarAssaultReplayRulesV115();
const sample = sampleAssaultReplayV115(war);

test('the real assault completes twice with the same source inputs, tactical frames and report', () => {
  const run = recordAssaultReplayV115(war, sample);
  assert.deepEqual(recordAssaultReplayV115(war, structuredClone(sample)), run);
  assert.match(run.seedInputs.sourceSha, /^[a-f0-9]{64}$/);
  assert.match(run.sha256, /^[a-f0-9]{64}$/);
  assert.ok(Number.isSafeInteger(run.seedInputs.regionalSeed));
  assert.equal(run.seedInputs.waveTerritory.id, sample.targetId);
  assert.notEqual(run.seedInputs.initialDigest, run.finalStateDigest);
  assert.ok(run.report);
  assert.equal(run.report.mode, 'assault');
  assert.equal(run.report.id, run.seedInputs.missionId);

  const deployed = run.frames.find(frame => frame.command[0] === 'deploy');
  assert.equal(deployed.accepted, true);
  assert.equal(deployed.actors.some(actor => actor.side === 'ally' && actor.x === 5), true);
  assert.equal(deployed.pc.alliedAssigned, deployed.pc.alliedDeployed);
  assert.ok(deployed.pc.alliedDeployed > 0);
  const last = run.frames.at(-1);
  assert.equal(last.command[0], 'tick');
  assert.equal(last.clock, run.report.clock);
  assert.ok(last.tick > deployed.tick);
  assert.ok(Array.isArray(last.exchange.shots));
  assert.ok(run.frames.some(frame => frame.exchange?.shots.length > 0));
  assert.ok(last.pc.rivalWaveCommitted > 0);
  assert.ok(last.ap >= 0 && last.rav >= 0);
  assert.deepEqual(verifyAssaultReplayV115(war, JSON.parse(JSON.stringify(run))), {
    verified: true, sha256: run.sha256, frames: run.frames.length, report: run.report,
  });
});

test('an imported V115 start records rejected, accepted and terminal orders separately', () => {
  const initial = war.createWarOperationsV115(war.DEFAULT_WAR_RULES_V6);
  const draft = {...sample, initial, finish: false,
    commands: [['deploy', 'not-a-real-team'], ...sample.commands, ['cloak', sample.teamIds[0]], ['retreat']]};
  const returning = recordAssaultReplayV115(war, draft);
  assert.equal(returning.report, null, 'a retreat request is not an instantaneous mission result');
  assert.notEqual(returning.frames.at(-1).support.retreatRequestedAtTick, null);
  const finished = {...draft, commands: [...draft.commands, ['tick']]};
  const run = recordAssaultReplayV115(war, finished);
  assert.equal(run.frames[1].accepted, false);
  assert.equal(run.frames[1].ap, run.frames[0].ap);
  assert.equal(run.frames[1].rav, run.frames[0].rav);
  assert.deepEqual(run.frames[1].actors, run.frames[0].actors);
  assert.equal(run.frames.at(-2).accepted, true);
  assert.ok(run.frames.at(-2).actors.some(actor => actor.cloak?.active));
  assert.equal(run.report.outcome, 'retreat');
  assert.throws(() => recordAssaultReplayV115(war, {
    ...finished, commands: [...finished.commands, ['tick']],
  }), /après le rapport/);
  assert.throws(() => recordAssaultReplayV115(war, {
    ...draft, initial: {...initial, sourceSha: 'invented-source'},
  }), /Archive initiale/);
});

test('modern queue, terrain orders and a named patient transport replay through their real reducers', () => {
  const rules = war.DEFAULT_WAR_RULES_V6;
  let initial = war.createWarOperationsV115(rules);
  const paid = war.queueWarRecruitmentV115(initial, 'W3-U17', 0, rules);
  assert(paid.accepted, paid.message);
  initial = war.settleWarRecruitmentsV115(paid.state, paid.state.pendingRecruits[0].dueAt, rules).state;
  const porter = initial.teams.find(team => team.unitId === 'W3-U17');
  const owner = initial.teams[0], member = owner.members[0];
  // A validated pre-existing wounded archive is the input, never a new unit
  // created by a replay order. The carrier was recruited through its paid API.
  initial.teams = initial.teams.map(team => team.id === owner.id ? {...team,
    members: team.members.map(item => item.id === member.id ? {...item, status: 'wounded'} : item)} : team);
  const patientId = 'replay-casualty:' + member.id;
  initial.strandedPatientsV237 = [{id: patientId, memberId: member.id, teamId: owner.id, unitId: owner.unitId,
    territoryId: sample.targetId, originMissionId: 'replay-casualty', x: 12}];
  assert(war.readWarOperationsV115(JSON.stringify(initial), rules));
  const recipe = {...sample, initial, teamIds: [porter.id], finish: false,
    commands: [...Array.from({length: 6}, () => ['tick']), ['queue', porter.id], ['cancel-queue', porter.id], ['queue', porter.id],
      ['tick'], ['position', porter.id, 'approach'], ['rescue', porter.id, patientId], ['tick'],
      ['cancel-support', porter.id], ['rescue', porter.id, patientId], ['tick'], ['retreat'], ['tick']]};
  const replay = recordAssaultReplayV115(war, recipe);
  assert(replay.frames.every(frame => frame.accepted));
  const queued = replay.frames.findIndex(frame => frame.command[0] === 'queue');
  assert.equal(replay.frames[queued].ap, replay.frames[queued - 1].ap);
  assert.deepEqual(replay.frames[queued].deploymentQueue, [porter.id]);
  const admitted = replay.frames.find(frame => frame.exchange?.deployedTeamIds.includes(porter.id));
  assert(admitted.actors.find(actor => actor.teamId === porter.id).readiness.memberIds.length >= 2);
  assert.equal(replay.frames.find(frame => frame.command[0] === 'position').terrain.orders[porter.id].positionId, 'approach');
  assert(replay.frames.some(frame => frame.exchange?.careEvents.some(event => event.kind === 'pickup' && event.patientId === patientId)));
  assert(replay.frames.some(frame => frame.exchange?.careEvents.some(event => event.kind === 'drop' && event.patientId === patientId)));
  assert.equal(replay.frames.at(-1).support.patients[0].evacuatedByTeamId, porter.id);
  assert.equal(replay.frames.at(-1).strandedPatients.length, 0);
  assert.equal(replay.report.outcome, 'retreat');
  assert.equal(verifyAssaultReplayV115(war, JSON.parse(JSON.stringify(replay))).verified, true);
});

test('the headless reader rejects modified positions and engine divergence', () => {
  const run = recordAssaultReplayV115(war, sample);
  const altered = structuredClone(run);
  altered.frames.find(frame => frame.actors.length).actors[0].x += 1;
  assert.throws(() => verifyAssaultReplayV115(war, altered), /Empreinte du replay/);
  const incompatibleEngine = {...war, stepAssaultV115(...args) {
    const next = war.stepAssaultV115(...args);
    return {...next, message: 'Different update'};
  }};
  assert.throws(() => verifyAssaultReplayV115(incompatibleEngine, run), /ne reproduit pas/);
});

test('the shipped CLI records and verifies an assault JSON file headlessly', async t => {
  const path = fileURLToPath(new URL('../scripts/replay-clan-war-assault-v115.mjs', import.meta.url));
  const work = await mkdtemp(join(tmpdir(), 'yautja-assault-replay-'));
  t.after(() => rm(work, {recursive: true, force: true}));
  const exec = promisify(execFile);
  const recipe = join(work, 'recipe.json');
  const replay = join(work, 'replay.json');
  const call = (...args) => exec(process.execPath, [path, ...args], {timeout: 15000, maxBuffer: 4 * 1024 * 1024});
  const example = await call('example');
  await writeFile(recipe, example.stdout);
  const recording = await call('record', recipe);
  await writeFile(replay, recording.stdout);
  const checked = JSON.parse((await call('verify', replay)).stdout);
  assert.equal(checked.verified, true);
  assert.equal(checked.sha256, JSON.parse(recording.stdout).sha256);
  assert.equal(checked.report.id, JSON.parse(recording.stdout).report.id);
});
