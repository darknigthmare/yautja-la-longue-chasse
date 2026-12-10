import assert from "node:assert/strict";
import { test } from "node:test";
import { admitEliteCampaign, qa } from "./helpers/elite-recognition-played-v175.mjs";

// Real modules (rites, drill, register); nothing is mocked.
const A = qa.load("app/game/systems/eliteRitesActionV1.ts");
const R = qa.load("app/game/systems/eliteClanRitesV175.ts");
const ceremony = qa.load("app/game/systems/eliteRecognitionV174.ts");
const drill = qa.load("app/game/systems/trainingDrill.ts");
const FRAME = 1 / 60;

/** Shortest tile path (breadth-first over the board's walkable tiles), then walk centre to centre, frame by frame. */
function walkTo(hunter, point, maxFrames = 2000) {
  const from = A.eliteRitesPointAtV1(hunter), key = (p) => `${p.column},${p.row}`;
  const previous = new Map([[key(from), null]]), queue = [from];
  while (queue.length) {
    const p = queue.shift();
    if (key(p) === key(point)) break;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { column: p.column + dc, row: p.row + dr };
      if (!previous.has(key(n)) && R.canWalkEliteClanRites(n)) { previous.set(key(n), p); queue.push(n); }
    }
  }
  const path = [];
  for (let p = point; p; p = previous.get(key(p))) path.unshift(p);
  for (const tile of path) {
    const goal = A.eliteRitesCentreOfV1(tile);
    for (let frame = 0; frame < maxFrames && Math.hypot(goal.x - hunter.x, goal.y - hunter.y) > 3; frame++) {
      const dx = goal.x - hunter.x, dy = goal.y - hunter.y;
      hunter = A.stepEliteRitesWalkV1(hunter, { x: Math.abs(dx) > 3 ? Math.sign(dx) : 0, y: Math.abs(dy) > 3 ? Math.sign(dy) : 0 }, FRAME);
    }
  }
  return hunter;
}
/** Play a trial live: answer each cue after `delay` seconds with `pick(expected, index)` (null = let it run out). */
function play(id, pick = (expected) => expected, delay = 0.3) {
  let session = A.startEliteRiteTrialV1(id);
  for (let frame = 0; frame < 20000 && session.status !== "complete"; frame++) {
    const cueTime = session.drill.cueElapsedSeconds;
    if (session.status === "playing" && cueTime >= delay) {
      const action = pick(session.drill.sequence[session.drill.cueIndex], session.drill.cueIndex);
      if (action) { session = A.actEliteRiteTrialV1(session, action); continue; }
    }
    session = A.stepEliteRiteTrialV1(session, FRAME);
  }
  return session;
}

test("tuning data is valid and the arena is the board's plan", () => {
  assert.deepEqual(A.validateEliteRitesActionDataV1(), []);
  assert.equal(A.ELITE_RITES_ARENA_V1.columns, 9);
  assert.equal(A.ELITE_RITES_ARENA_V1.rows, 7);
  const reachable = A.eliteRitesReachableV1();
  for (const post of Object.values(R.ELITE_CLAN_RITES_POSTS)) assert.ok(reachable.has(`${post.column},${post.row}`), JSON.stringify(post));
});

test("walking is frame-rate independent, collides with walls and actors, and finds each post", () => {
  const spawn = A.eliteRitesSpawnV1();
  assert.equal(A.eliteRitesPostAtV1(spawn), "entry");
  const slow = Array.from({ length: 60 }).reduce((h) => A.stepEliteRitesWalkV1(h, { x: 1, y: 0 }, 1 / 60), spawn);
  const fast = Array.from({ length: 30 }).reduce((h) => A.stepEliteRitesWalkV1(h, { x: 1, y: 0 }, 1 / 30), spawn);
  assert.ok(Math.abs(slow.x - fast.x) < 1e-6);
  let wall = spawn;
  for (let i = 0; i < 300; i++) wall = A.stepEliteRitesWalkV1(wall, { x: 0, y: 1 }, FRAME);
  assert.ok(wall.y + A.ELITE_RITES_ACTION_DATA_V1.bodyHalfSize <= 6 * A.ELITE_RITES_ARENA_V1.tile, "south wall holds");
  let veteran = A.eliteRitesCentreOfV1({ column: 4, row: 4 });
  veteran = { ...veteran, facing: 1 };
  for (let i = 0; i < 300; i++) veteran = A.stepEliteRitesWalkV1(veteran, { x: 0, y: -1 }, FRAME);
  assert.notEqual(A.eliteRitesPointAtV1(veteran).row, 3, "the veteran's tile blocks");
  assert.equal(A.stepEliteRitesWalkV1(spawn, { x: 1, y: 0 }, NaN), spawn);
  for (const id of ["blades", "plasma", "hunt"]) {
    const at = walkTo(spawn, R.ELITE_CLAN_RITES_POSTS[id]);
    assert.equal(A.eliteRitesPostAtV1(at), id);
    assert.ok(R.canWalkEliteClanRites(A.eliteRitesPointAtV1(at)));
  }
});

test("a live trial is deterministic and its trace is the one the board's drill would send", () => {
  for (const trial of R.ELITE_CLAN_TRIALS) {
    const a = play(trial.id), b = play(trial.id);
    assert.deepEqual(a, b, `${trial.id} deterministic`);
    const verdict = A.eliteRiteTrialVerdictV1(a);
    assert.ok(verdict.receipt, `${trial.id} accepted by verifyEliteClanTrial`);
    assert.deepEqual(verdict.receipt, R.verifyEliteClanTrial(trial.id, verdict.trace));
    assert.deepEqual(Object.keys(verdict.receipt).sort(), ["id", "trace"]);
    assert.equal(verdict.trace.length, a.drill.sequence.length);
    // Same entries the drill runtime records: the elapsed time of the cue when it was answered.
    assert.ok(verdict.trace.every((entry) => entry && Math.abs(entry.elapsedSeconds - 0.3) < FRAME + 1e-9));
    assert.equal(verdict.score, drill.trainingDrillScore(a.drill));
  }
});

test("missed and wrong cues fail with the board's own rule; a protected shot is refused", () => {
  const missed = play("blades", (expected, index) => (index < 3 ? null : expected));
  const verdict = A.eliteRiteTrialVerdictV1(missed);
  assert.equal(verdict.trace.filter((entry) => entry === null).length, 3);
  assert.equal(verdict.receipt, null, "seven of ten is not enough");
  const unsafe = play("plasma", (expected) => (expected === "secondary" ? "primary" : expected));
  assert.equal(A.eliteRiteTrialVerdictV1(unsafe).receipt, null);
  assert.equal(A.eliteRiteTrialVerdictV1(A.startEliteRiteTrialV1("hunt")), null, "no verdict before the end");
  const cue = A.eliteRiteCueV1(A.stepEliteRiteTrialV1(A.stepEliteRiteTrialV1(A.startEliteRiteTrialV1("hunt"), 0.1), 3));
  assert.equal(cue, null, "countdown still running after 0.2 s of clamped steps");
});

test("the arena's command writes the same register as the board, in order, at each post", () => {
  let save = admitEliteCampaign({ returnCrown: false });
  for (const trial of R.ELITE_CLAN_TRIALS) {
    const at = walkTo(A.eliteRitesSpawnV1(), R.ELITE_CLAN_RITES_POSTS[trial.id]);
    const { trace } = A.eliteRiteTrialVerdictV1(play(trial.id));
    const position = A.eliteRitesPointAtV1(at);
    const result = ceremony.commitEliteRecognition(save, { operation: { type: "trial", id: trial.id, trace }, position,
      expectedRevision: save.eliteRecognitionV174?.revision ?? 0 });
    assert.ok(result.ok, result.message);
    save = { ...save, eliteRecognitionV174: result.state };
  }
  assert.ok(R.completedEliteClanRites(save.eliteRecognitionV174.trials));
  assert.deepEqual(R.inspectEliteClanRites(save.eliteRecognitionV174.trials), save.eliteRecognitionV174.trials);
});
