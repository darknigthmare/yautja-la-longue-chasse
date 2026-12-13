import assert from "node:assert/strict";
import test from "node:test";
import { build, stop } from "esbuild";

const bundle = await build({ stdin: { contents: `
  export * from './app/game/isles/islesRemoteHunterV269';
  export * from './app/game/huntFacePerformance';`, resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text + "\n//# sourceURL=isles-face-continuity-native-bundle.mjs").toString("base64"));
stop();
const frame = { pose: "idle", phase: 0, speed: 0, verticalVelocity: 0, maskWorn: false, weaponSlot: 0,
  aiming: false, aimAngle: 0, bladeExtension: 0, cloakProfile: "classic-1987", cloakAmount: 0 };
const view = { session: "remote-hunter-session", revision: 1, profile: { appearance: { biomaskId: null } }, frame,
  receivedAt: 1000, ageMs: 0, fresh: true, maskFlashAt: null, faceCue: { seq: 1, cue: "roar", at: 1 } };
const input = { id: "peer", state: { x: 1, y: 0, z: 0, facing: 1, cloaked: false, health: 100 },
  presentation: view, nowMs: 1000, seconds: 10, yaw: 0 };
const sample = (owner, now) => m.sampleHuntFace(owner, { morph: "classic", now, reduceMotion: true });

for (const state of ["paused", "dead", "stale"]) {
  test(`a legacy facial cue observed while ${state} is consumed and cannot reopen the mouth on return`, () => {
    const peers = m.createIslesRemoteHuntersV269();
    const inactive = state === "paused" ? { paused: true } : state === "dead" ? { state: { ...input.state, health: 0 } }
      : { presentation: { ...view, fresh: false, ageMs: 900 } };
    assert.equal(peers.entity({ ...input, ...inactive }).hunterFrame.faceCue, undefined);
    const resumed = peers.entity({ ...input, nowMs: 1050, seconds: 10.01 }).hunterFrame;
    assert.equal(resumed.faceCue, undefined, "the already observed event cannot become a fresh native facial action");
    assert.equal(resumed.vocalReceipt, undefined, "legacy presentation does not invent an audible receipt");
    const next = peers.entity({ ...input, nowMs: 1100, seconds: 10.1,
      presentation: { ...view, faceCue: { seq: 2, cue: "growl", at: 1.1 } } }).hunterFrame;
    assert.equal(next.faceCue.cue, "growl", "only a genuinely new event may animate again");
    const owner = {}; sample(owner, 10.01);
    m.triggerHuntFaceCue(owner, next.faceCue.cue, next.faceCue.at, null);
    sample(owner, 10.1);
    assert.ok(sample(owner, 10.5).jawOpen > .05, "the next accepted event reaches the actual facial mixer");
  });
}

test("pause interrupts an already visible legacy face permanently while fresh receipt-driven voices remain independent", () => {
  const peers = m.createIslesRemoteHuntersV269();
  const first = peers.entity(input).hunterFrame;
  assert.equal(first.faceCue.cue, "roar");
  peers.entity({ ...input, paused: true, nowMs: 1050, seconds: 10.05 });
  const resumed = peers.entity({ ...input, nowMs: 1100, seconds: 10.06 }).hunterFrame;
  assert.equal(resumed.faceCue, undefined);
  const receipt = { cue: "pain", source: "synth", startedAt: 1.2, duration: .75, time: () => .2 };
  const received = peers.entity({ ...input, vocalManaged: true, vocalReceipt: receipt, nowMs: 1200, seconds: 10.1 }).hunterFrame;
  assert.strictEqual(received.vocalReceipt, receipt);
  assert.equal(received.faceCue, undefined, "a consumed fallback never competes with the current audible voice");
  const owner = {}; m.attachHuntVocalReceipt(owner, received.vocalReceipt);
  assert.equal(sample(owner, 10.1).cue, "pain");
});

test("an absent presentation or expired event cannot later restore its old facial anchor", () => {
  for (const gap of [null, { ...view, faceCue: null }]) {
    const peers = m.createIslesRemoteHuntersV269(); peers.entity(input);
    peers.entity({ ...input, presentation: gap, nowMs: 1050, seconds: 10.05 });
    assert.equal(peers.entity({ ...input, nowMs: 1100, seconds: 10.06 }).hunterFrame.faceCue, undefined);
    const fresh = peers.entity({ ...input, nowMs: 1200, seconds: 10.1,
      presentation: { ...view, faceCue: { seq: 2, cue: "click", at: 1.2 } } }).hunterFrame;
    assert.equal(fresh.faceCue.cue, "click");
  }
});

test("normal frames retain one facial anchor across jitter, and a new session owns independent events", () => {
  const peers = m.createIslesRemoteHuntersV269(), first = peers.entity(input).hunterFrame;
  const same = peers.entity({ ...input, seconds: 10.02, nowMs: 1029 }).hunterFrame;
  assert.deepEqual(same.faceCue, first.faceCue);
  peers.entity({ ...input, paused: true });
  const replacement = peers.entity({ ...input, presentation: { ...view, session: "replacement-session" }, seconds: 10.1, nowMs: 1100 }).hunterFrame;
  assert.equal(replacement.faceCue.cue, "roar");
  peers.retain([]); assert.equal(peers.size(), 0);
});
