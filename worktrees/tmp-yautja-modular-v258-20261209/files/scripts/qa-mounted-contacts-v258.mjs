/** Fresh, bounded Node evidence for the recovered mounted-contact implementation. No browser/FPS claim. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { CONTACT_BASELINE_V258, mountedContactModuleV258, mountedContactActorsV258, traversalContactCaseV258 } from './lib/mounted-contacts-v258.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const mode = process.argv[2] ?? '--matrix';
assert.ok(['--matrix', '--cycles', '--mechanical', '--unchanged', '--benchmark'].includes(mode));
const out = resolve(root, 'production/freeroam-recovery-v258/contacts');
mkdirSync(out, { recursive: true });
const read = path => JSON.parse(readFileSync(resolve(root, path), 'utf8'));
const sources = read('app/game/data/homeworldTraversalProfilesV252.json').profiles;
const bilateralIds = [...read('app/game/data/homeworldTraversalProfilesV254.json').profiles.map(profile => profile.id),
  'escape_orb', 'arbiter_command_chariot'];
assert.equal(sources.length, 13); assert.equal(bilateralIds.length, 7);
const groups = { forward: sources.map(profile => profile.id), bilateral: bilateralIds };
const ids = [...groups.forward, ...groups.bilateral];
const { module: current, inputs } = await mountedContactModuleV258(root);
const actors = mountedContactActorsV258(current);
const sha = value => createHash('sha256').update(value).digest('hex');
const report = { schemaVersion: 1, createdAt: new Date().toISOString(), mode, baseline: CONTACT_BASELINE_V258,
  artStatus: 'generated-unvalidated', scope: 'Actual Node pose functions; not browser, FPS, visual fidelity or gameplay validation',
  appearances: actors.length, userVariants: current.USER_HUNTER_VARIANTS.length, status: 'running',
  sourceSha256: Object.fromEntries([...new Set([...inputs, 'scripts/qa-mounted-contacts-v258.mjs', 'scripts/lib/mounted-contacts-v258.mjs'])]
    .map(path => [path, sha(readFileSync(resolve(root, path)))])) };
const firstFilename = resolve(out, mode.slice(2) + '.json');
// Every failed attempt remains evidence. Later runs use a fresh filename.
const filename = existsSync(firstFilename) ? resolve(out, `${mode.slice(2)}-${Date.now()}.json`) : firstFilename;
const lengthBones = ['armBackLower', 'handBack', 'armFrontLower', 'handFront', 'legBackLower', 'footBack', 'legFrontLower', 'footFront'];
const contactError = pose => Math.max(pose.contactError.handFront, pose.contactError.handBack);
const angularDifference = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const pointDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const maximum = () => ({ poses: 0, handError: 0, footError: 0, seatError: 0, fits: null, reachEvaluations: null, worst: null });
function collect(stats, pose, context) {
  stats.poses++;
  const hand = contactError(pose);
  if (hand > stats.handError) { stats.handError = hand; stats.worst = { ...context, handError: hand, armSolve: pose.armSolve }; }
  stats.footError = Math.max(stats.footError, pose.contactError.footFront, pose.contactError.footBack);
  stats.seatError = Math.max(stats.seatError, pose.contactError.saddle);
  if (pose.armSolve) {
    stats.fits = Math.max(stats.fits ?? 0, pose.armSolve.fits);
    stats.reachEvaluations = Math.max(stats.reachEvaluations ?? 0, pose.armSolve.reachEvaluations);
  }
}
function assertContacts(pose, context) {
  assert.ok(contactError(pose) < 1e-5, `${context}: both hands; ${JSON.stringify(pose.contactError)}`);
  assert.ok(Math.max(pose.contactError.footFront, pose.contactError.footBack, pose.contactError.saddle) < 1e-8, `${context}: feet/seat`);
  assert.ok(pose.armSolve.fits <= 2 && pose.armSolve.reachEvaluations <= 61, `${context}: bounded arm solving`);
  if (pose.armSolve.forwardVehicleControls) assert.ok(pose.armSolve.lean >= pose.armSolve.initialLean && pose.armSolve.lean <= .9,
    `${context}: smallest feasible forward correction stays inside its anatomical limit`);
  if (pose.armSolve.bilateralVehicleControls) assert.ok(Math.abs(pose.armSolve.lean - pose.armSolve.initialLean) <= .400000001,
    `${context}: bilateral correction stays within its two-sided limit`);
}
function assertLengths(pose, bind, context) {
  for (const bone of lengthBones) assert.ok(Math.abs(Math.hypot(pose.frame.localMatrices[bone].e, pose.frame.localMatrices[bone].f)
    - Math.hypot(bind.localMatrices[bone].e, bind.localMatrices[bone].f)) < 1e-10, `${context}/${bone}: authored segment length`);
}
try {
  if (mode === '--matrix') {
    const { module: baseline } = await mountedContactModuleV258(root, CONTACT_BASELINE_V258);
    const baselineData = JSON.parse(execFileSync('git', ['show', `${CONTACT_BASELINE_V258}:app/game/data/homeworldTraversalProfilesV252.json`],
      { cwd: root, encoding: 'utf8' }));
    for (const profile of sources) {
      const previous = baselineData.profiles.find(item => item.id === profile.id);
      assert.deepEqual({ ...profile, hands: previous.hands }, previous, `${profile.id}: only hand assignment can change`);
      assert.deepEqual(profile.hands, ['ice_skimmer', 'cliff_crawler'].includes(profile.id) ? [...previous.hands].reverse() : previous.hands);
    }
    report.groups = {};
    for (const [group, modelIds] of Object.entries(groups)) {
      const before = maximum(), after = maximum();
      for (const modelId of modelIds) for (const { id, appearance } of actors) {
        const saved = JSON.stringify(appearance), bind = current.retargetUserHunterRigFrame(appearance, current.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 }));
        for (const heading of [0, Math.PI]) for (const speed of [0, 100, 200]) {
          const context = { modelId, appearance: id, heading, speed, distance: 137 };
          const old = traversalContactCaseV258(baseline, appearance, modelId, heading, speed);
          const { art, geometry, pose } = traversalContactCaseV258(current, appearance, modelId, heading, speed);
          assert.equal(art.vehicleStation, true);
          assert.deepEqual([...art.hands].sort((a, b) => a.x - b.x), [...old.art.hands].sort((a, b) => a.x - b.x), 'Source handles never move');
          assert.deepEqual(art.feet, old.art.feet); assert.deepEqual(art.saddle, old.art.saddle);
          assert.ok(pointDistance(pose.contacts.saddle, geometry.point(art.saddle)) < 1e-8);
          assertLengths(pose, bind, JSON.stringify(context));
          collect(before, old.pose, context); collect(after, pose, context); assertContacts(pose, JSON.stringify(context));
        }
        assert.equal(JSON.stringify(appearance), saved, 'Fitting never changes the saved actor');
      }
      assert.equal(after.poses, modelIds.length * actors.length * 6);
      report.groups[group] = { models: modelIds.length, before, after };
      console.log(group, JSON.stringify(report.groups[group]));
    }
  } else if (mode === '--cycles') {
    const sampleIds = ['classic-balanced', 'huntress-balanced', 'young-balanced', 'super-colossal', 'series02-rhino-rider',
      'series02-biomech-rider', 'ref07-blue-dreads-polearm', 'ref14-blue-black-ornate', 'series03-knapp-heavy-armor'];
    const samples = sampleIds.map(id => { const actor = actors.find(item => item.id === id); assert.ok(actor, id); return actor; });
    const stats = maximum(), movingBones = ['torso', 'head', 'armBackUpper', 'armBackLower', 'handBack', 'armFrontUpper', 'armFrontLower', 'handFront'];
    let maximumAngularStep = 0, worstStep = null;
    for (const modelId of ids) for (const { id, appearance } of samples) for (const heading of [0, Math.PI]) for (const speed of [100, 200]) {
      let previous;
      for (let frame = 0; frame <= 30; frame++) {
        const { pose } = traversalContactCaseV258(current, appearance, modelId, heading, speed, frame / 30 * 95);
        const context = { modelId, appearance: id, heading, speed, phase: frame / 30 };
        collect(stats, pose, context); assertContacts(pose, JSON.stringify(context));
        const angles = Object.fromEntries(movingBones.map(bone => [bone, Math.atan2(pose.frame.localMatrices[bone].b, pose.frame.localMatrices[bone].a)]));
        if (previous) for (const bone of movingBones) {
          const step = angularDifference(angles[bone], previous[bone]);
          if (step > maximumAngularStep) { maximumAngularStep = step; worstStep = { ...context, bone, step }; }
          assert.ok(step < .25, `${JSON.stringify(context)}/${bone}: discontinuous joint step ${step}`);
        }
        previous = angles;
      }
    }
    assert.equal(stats.poses, ids.length * samples.length * 2 * 2 * 31);
    const edgeActor = actors.find(actor => actor.id === 'super-colossal'); assert.ok(edgeActor);
    const boardingStats = maximum(); let maximumBoardingStep = 0, maximumBoundaryStep = 0;
    const amounts = [.949999, .95, .950001, ...Array.from({ length: 20 }, (_, index) => .95 + (index + 1) / 400)];
    for (const heading of [0, Math.PI]) for (const speed of [0, 200]) {
      const { art, geometry, pose: seated } = traversalContactCaseV258(current, edgeActor.appearance, 'hunt_deployment_skiff', heading, speed);
      const size = current.hunterWorldMorphologyV1(edgeActor.appearance), ratio = size.widthScale / size.heightScale;
      const scale = 68 / 346 * size.heightScale, saddle = geometry.point(art.saddle);
      const world = { ...seated.targets, ground: { x: saddle.x, y: saddle.y + 152 * scale } };
      const anchors = Object.fromEntries(Object.entries(world).map(([key, point]) => [key,
        { x: (saddle.x + (point.x - saddle.x) / ratio) * geometry.facing, y: point.y }]));
      let previous;
      for (const [index, seatAmount] of amounts.entries()) {
        const pose = current.solveMountedHunterPose({ appearance: edgeActor.appearance, anchors, riderScale: scale, canvasWidth: 0,
          facing: geometry.facing, action: speed ? 'run' : 'idle', phase: 137 / 95 % 1, seatAmount, bodyProfile: false,
          vehicleStation: true, stance: 'seated' });
        const context = { modelId: 'hunt_deployment_skiff', appearance: edgeActor.id, heading, speed, seatAmount };
        collect(boardingStats, pose, context); assertContacts(pose, JSON.stringify(context));
        const angles = Object.fromEntries(movingBones.map(bone => [bone, Math.atan2(pose.frame.localMatrices[bone].b, pose.frame.localMatrices[bone].a)]));
        if (previous) for (const bone of movingBones) {
          const step = angularDifference(angles[bone], previous[bone]);
          maximumBoardingStep = Math.max(maximumBoardingStep, step);
          if (index <= 2) { maximumBoundaryStep = Math.max(maximumBoundaryStep, step);
            assert.ok(step < .001, `${JSON.stringify(context)}/${bone}: no discontinuity at 95% seated`); }
          assert.ok(step < .25, `${JSON.stringify(context)}/${bone}: bounded final boarding step`);
        }
        previous = angles;
      }
    }
    report.cycles = { models: ids.length, sampleIds, speeds: [100, 200], phases: 31, stats, maximumAngularStep, worstStep,
      finalBoarding: { appearance: edgeActor.id, modelId: 'hunt_deployment_skiff', amounts, stats: boardingStats,
        maximumBoardingStep, maximumBoundaryStep },
      interpretation: '31 equally spaced phases per cycle; this is a continuity bound, not a frame-time or browser animation measurement' };
  } else if (mode === '--mechanical') {
    const stats = maximum(); let maximumRenderedContactError = 0;
    for (const modelId of ids) for (const { id, appearance: original } of actors) {
      const appearance = current.selectLasershotClawV254(original, current.LASERSHOT_CLAW_V254.referenceId);
      const saved = JSON.stringify(appearance), bind = current.retargetUserHunterRigFrame(appearance, current.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 }));
      for (const heading of [0, Math.PI]) for (const speed of [0, 100, 200]) {
        const { pose } = traversalContactCaseV258(current, appearance, modelId, heading, speed);
        const context = { modelId, appearance: id, heading, speed };
        const claw = current.lasershotClawV254(appearance, pose.frame, { mountedGrip: true });
        assert.ok(claw && claw.state === 'grip');
        const error = pointDistance(claw.contact, pose.contacts.handFront);
        maximumRenderedContactError = Math.max(maximumRenderedContactError, error);
        assert.ok(error < 1e-8, JSON.stringify(context) + ': actual painted opening matches the solved contact');
        assertContacts(pose, JSON.stringify(context)); assertLengths(pose, bind, JSON.stringify(context)); collect(stats, pose, context);
      }
      assert.equal(JSON.stringify(appearance), saved);
    }
    report.mechanical = { models: ids.length, stats, maximumRenderedContactError };
  } else if (mode === '--unchanged') {
    const { module: baseline } = await mountedContactModuleV258(root, CONTACT_BASELINE_V258);
    const sampleIds = ['classic-balanced', 'young-balanced', 'super-balanced', 'series02-rhino-rider', 'series02-biomech-rider'];
    const samples = sampleIds.map(id => actors.find(item => item.id === id));
    assert.ok(samples.every(Boolean));
    const withoutDiagnostics = ({ armSolve, ...pose }) => pose;
    let animatedMounts = 0, iceFang = 0;
    for (const { appearance } of samples) for (const mount of current.USER_HUNTER_MOUNT_ANIMATIONS)
      for (const action of ['idle', 'run', 'attack']) for (const phase of [0, .2, .4, .6, .8]) for (const facing of [-1, 1]) {
        const clip = current.mountedActionClipId(mount, action), sample = current.sampleUserMountAnimation(mount, clip, phase * 1000);
        const input = { appearance, anchors: sample.anchors, riderScale: mount.riderScale, canvasWidth: mount.frameWidth,
          action, phase: sample.phase, facing, seatAmount: 1 };
        assert.deepEqual(withoutDiagnostics(current.solveMountedHunterPose(input)), baseline.solveMountedHunterPose(input));
        animatedMounts++;
      }
    for (const { appearance } of samples) for (const heading of [0, Math.PI]) for (const speed of [0, 100, 200]) {
      const actual = traversalContactCaseV258(current, appearance, 'ice_fang', heading, speed, 137, 'mount');
      const old = traversalContactCaseV258(baseline, appearance, 'ice_fang', heading, speed, 137, 'mount');
      assert.equal(actual.art.vehicleStation, false); assert.equal(actual.pose.armSolve.forwardVehicleControls, false);
      assert.equal(actual.pose.armSolve.bilateralVehicleControls, false);
      assert.deepEqual(withoutDiagnostics(actual.pose), old.pose); iceFang++;
    }
    report.unchanged = { sampleIds, animatedMounts, iceFang, comparison: 'deep equality of every existing pose field; new work counters excluded' };
  } else {
    const { module: baseline } = await mountedContactModuleV258(root, CONTACT_BASELINE_V258);
    const scenarios = [
      { name: 'forward-short-arms', modelId: 'hunter_hoverbike', actor: 'ref14-blue-black-ornate', speed: 100 },
      { name: 'forward-rigid-mech', modelId: 'burrower_tunnel_rig', actor: 'ref07-blue-dreads-polearm', speed: 200 },
      { name: 'bilateral-running', modelId: 'trophy_thief_sled', actor: 'huntress-balanced', speed: 200 },
      { name: 'already-reachable', modelId: 'escape_orb', actor: 'classic-balanced', speed: 0 },
    ];
    const rounds = 7, iterations = 120, warmup = 30;
    let checksum = 0;
    const rows = [];
    for (const scenario of scenarios) {
      const actor = actors.find(item => item.id === scenario.actor); assert.ok(actor);
      const run = (module, count) => {
        const start = performance.now();
        for (let index = 0; index < count; index++) {
          const { pose } = traversalContactCaseV258(module, actor.appearance, scenario.modelId, index % 2 ? Math.PI : 0,
            scenario.speed, index / count * 95);
          checksum += pose.frame.bones.handBack.e;
        }
        return (performance.now() - start) / count;
      };
      run(baseline, warmup); run(current, warmup);
      const before = [], after = [];
      for (let round = 0; round < rounds; round++) {
        if (round % 2) { after.push(run(current, iterations)); before.push(run(baseline, iterations)); }
        else { before.push(run(baseline, iterations)); after.push(run(current, iterations)); }
      }
      const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
      rows.push({ ...scenario, beforeMsPerPose: before, afterMsPerPose: after,
        beforeMedianMs: median(before), afterMedianMs: median(after), ratio: median(after) / median(before) });
    }
    report.benchmark = { runtime: process.version, rounds, iterations, warmup, checksum, rows,
      interpretation: 'Alternating Node batches include profile lookup and pose evaluation. CPU observations in this environment, not browser FPS or a timing gate.' };
  }
  report.status = 'passed';
} catch (error) {
  report.status = 'failed'; report.failure = { message: error.message, stack: error.stack };
  throw error;
} finally {
  report.finishedAt = new Date().toISOString();
  writeFileSync(filename, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ mode, status: report.status, output: filename, appearances: actors.length,
    result: report.cycles ?? report.mechanical ?? report.unchanged ?? report.benchmark?.rows ?? report.failure }));
}
