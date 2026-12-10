import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
import { boardingSourceContractV14 } from "./helpers/ship-boarding-contract-v14.mjs";

const qa = homeworldSceneSsrV78();
const escape = qa.load("app/game/systems/shipBoardingEscapeV9.ts");
const boarding = qa.load("app/game/systems/shipBoardingInteriorsV5.ts");

const sample = {
  version: 1, classId: "test-ship", direction: "attack", width: 4200,
  rooms: [
    { id: "s0", startX: 0, width: 700, kind: "airlock", atmosphere: "stable" },
    { id: "s1", startX: 700, width: 700, kind: "corridor", atmosphere: "stable" },
    { id: "s2", startX: 1400, width: 700, kind: "maintenance", atmosphere: "stable" },
    { id: "s3", startX: 2100, width: 700, kind: "reactor", atmosphere: "stable" },
    { id: "s4", startX: 2800, width: 700, kind: "bridge", atmosphere: "stable" },
    { id: "s5", startX: 3500, width: 700, kind: "extraction", atmosphere: "stable" },
  ],
  fixtures: [],
  doorways: [
    { x: 700, locked: false, plateId: null },
    { x: 1400, locked: true, plateId: "qa-plate" },
    { x: 2100, locked: false, plateId: null },
    { x: 2800, locked: false, plateId: null },
    { x: 3500, locked: false, plateId: null },
  ],
};
const tick = (s, keys = {}, dt = 1 / 60) => escape.stepShipEscapeV9(
  s, { move: keys.move ?? -1, sprint: keys.sprint ?? false, interact: keys.interact ?? false },
  dt, sample,
);
const arm = initial => {
  let s = initial;
  for (let i = 0; i < 180 && s.status === "arming"; i++)
    s = tick(s, { move: 0, interact: true }).state;
  assert.equal(s.status, "running", "reactor arming must be an actual held interaction");
  assert(s.armingSeconds >= (s.approach === "furtif" ? 2.8 : 1.9));
  assert.equal(s.secondsLeft, s.totalSeconds, "countdown begins only after arming");
  return s;
};

test("real sabotage evacuation begins at secured reactor and requires return to own shuttle", () => {
  const initial = escape.createShipEscapeV9(sample, "furtif");
  assert.equal(initial.status, "arming");
  assert.equal(tick(initial).state.status, "arming", "walking cannot arm the reactor for free");
  assert.equal(initial.shuttleX, 180);
  assert(initial.startingX > 2200 && initial.startingX < sample.width - 130);
  assert(initial.secondsLeft >= 38 && initial.secondsLeft <= 115);
  assert(initial.x > initial.shuttleX + 500);
  assert.equal(escape.shipEscapeGatesV9(sample).length, 1);
  assert.equal(initial.openedGateIds.length, 0);
});

test("emergency bulkhead really blocks retreat until a sustained local override is completed", () => {
  let s = arm(escape.createShipEscapeV9(sample, "furtif"));
  const gate = escape.shipEscapeGatesV9(sample)[0];
  for (let i = 0; i < 250 && s.x > gate.x + 25; i++) s = tick(s).state;
  assert(s.x >= gate.x + 19, "door does not permit crossing from the far side");
  const blocked = tick(s);
  assert(blocked.state.x >= gate.x + 19);
  assert(!blocked.state.openedGateIds.includes(gate.id));
  const held = s;
  for (let i = 0; i < 750 && !s.openedGateIds.includes(gate.id); i++) {
    s = tick(s, { move: -1, interact: true }).state;
  }
  assert(s.openedGateIds.includes(gate.id), "deliberately holding override should open the bulkhead");
  assert.equal(s.activeGateId, null);
  const passed = tick(s);
  assert(passed.state.x < held.x, "open bulkhead permits retreat");
});

test("real reverse-travel reaches shuttle under the clock, with no free ship capture", () => {
  let s = arm(escape.createShipEscapeV9(sample, "furtif"));
  for (let i = 0; i < 3500 && s.status === "running"; i++) {
    const gate = escape.shipEscapeGatesV9(sample)[0];
    const interact = !s.openedGateIds.includes(gate.id) && Math.abs(gate.x - s.x) < 70;
    s = tick(s, { move: -1, sprint: false, interact }).state;
  }
  assert.equal(s.status, "escaped", JSON.stringify({ x: s.x, t: s.secondsLeft, health: s.health }));
  assert(s.secondsLeft > 0);
  assert(s.health > 0);
  assert(s.x <= s.shuttleX + 1);
  assert(escape.validateShipEscapeResultV9({
    approach: s.approach, fate: "destroyed", secondsLeft: Math.round(s.secondsLeft * 10) / 10,
    alarmCount: s.alarmCount,
  }));
  assert.deepEqual(tick(s).state, s, "finished escape cannot be replayed for another claim");
});

test("guard death and timer expiry are different valid failures, never successful escape", () => {
  let s = arm(escape.createShipEscapeV9(sample, "assaut"));
  for (let i = 0; i < 9000 && s.status === "running"; i++)
    s = tick(s, { move: 0 }).state;
  // A hunter idling in a hostile engine room can die from real guard damage
  // before the overload clock reaches zero. That is not a timer bug.
  assert.equal(s.status, "killed");
  assert.equal(s.health, 0);
  assert(s.secondsLeft > 0);
  assert.deepEqual(tick(s).state, s, "death cannot be replayed");

  // Test the independent clock boundary without disabling real guard AI or
  // inventing a captured ship: a valid running fixture just before the blast.
  const imminent = { ...arm(escape.createShipEscapeV9(sample, "furtif")),
    secondsLeft: 1 / 120, health: 100 };
  const expired = tick(imminent, { move: 0 }, 1 / 60).state;
  assert.equal(expired.status, "expired");
  assert.equal(expired.secondsLeft, 0);
  assert.equal(escape.validateShipEscapeResultV9({
    approach: "furtif", fate: "lost-in-blast", secondsLeft: 0, alarmCount: expired.alarmCount,
  }), true);
  assert.equal(escape.validateShipEscapeResultV9({
    approach: "furtif", fate: "destroyed", secondsLeft: 0, alarmCount: expired.alarmCount,
  }), false);
  assert.deepEqual(tick(expired).state, expired, "expired escape cannot be replayed");
});

test("stealth vs open assault changes real enemy waves, alerts and escape conditions", () => {
  const base = boarding.createDeepShipBoardingV5({
    direction: "attack", shipClassId: "escorte-coloniale", seed: 42, enemyName: "Frégate test",
  });
  const spy = escape.tuneShipBoardingApproachV9(base.mission, "furtif");
  const frontal = escape.tuneShipBoardingApproachV9(base.mission, "assaut");
  assert.equal(spy.id, base.mission.id);
  assert.deepEqual(spy.baseRewards, base.mission.baseRewards);
  assert.equal(spy.enemyWaves.length, frontal.enemyWaves.length);
  const startWaves = base.mission.enemyWaves.map((wave, i) => ({ wave, i }))
    .filter(({ wave }) => wave.trigger === "start");
  assert(startWaves.length > 0);
  for (const { wave, i } of startWaves) {
    assert(spy.enemyWaves[i].count <= wave.count);
    assert(spy.enemyWaves[i].spawnDelaySeconds > wave.spawnDelaySeconds);
    assert(frontal.enemyWaves[i].count > wave.count);
  }
  let stealth = arm(escape.createShipEscapeV9(sample, "furtif"));
  let assault = arm(escape.createShipEscapeV9(sample, "assaut"));
  for (let i = 0; i < 80; i++) {
    stealth = tick(stealth, { move: -1, sprint: false }).state;
    assault = tick(assault, { move: -1, sprint: true }).state;
  }
  assert(assault.alarm > stealth.alarm);
  assert.notDeepEqual(assault.x, stealth.x);
});

test("closure receipts reject invented reward fields, noncanonical approaches and impossible escape durations", () => {
  for (const invalid of [
    { approach: "furtif", fate: "destroyed", secondsLeft: 0, alarmCount: 0 },
    { approach: "furtif", fate: "intact", secondsLeft: 2, alarmCount: 0 },
    { approach: "assaut", fate: "lost-in-blast", secondsLeft: 3, alarmCount: 0 },
    { approach: "assaut", fate: "destroyed", secondsLeft: 999, alarmCount: 1 },
    { approach: "furtif", fate: "destroyed", secondsLeft: 20, alarmCount: 0, reward: "ship" },
    { approach: "teleport", fate: "destroyed", secondsLeft: 20, alarmCount: 0 },
  ]) assert.equal(escape.validateShipEscapeResultV9(invalid), false, JSON.stringify(invalid));
  assert.equal(escape.validateShipEscapeResultV9({
    approach: "assaut", fate: "intact", secondsLeft: null, alarmCount: 0,
  }), true);
});

test("UI really mounts a navigable escape and post-evacuation detonation before the saved report", () => {
  const ui = fs.readFileSync("app/game/ShipBoardingEscapeV9.tsx", "utf8");
  const shell = boardingSourceContractV14();
  const travel = fs.readFileSync("app/game/systems/spaceTravelBoardingV1.ts", "utf8");
  assert.match(ui, /stepShipEscapeV9/);
  assert.match(ui, /data-reactor-overload-v9/);
  assert.match(ui, /shipBoardingFixtureArtV5/);
  assert.match(ui, /data-escape-ship-fixture=/);
  assert.match(ui, /data-ship-escape-v9=/);
  assert.match(ui, /onPointerDown/);
  assert.match(ui, /navigator\.getGamepads/);
  assert.match(ui, /data-boarding-explosion-v9/);
  assert.match(ui, /data-ship-escape-v9-failed/);
  const choices=shell.elements("button").filter(node=>node.props.has("data-boarding-departure"));
  assert.equal(choices.find(node=>node.props.get("data-boarding-departure")==='"sabotage"').props.get("onClick"),"sabotage");
  assert.equal(choices.find(node=>node.props.get("data-boarding-departure")==='"leave"').props.get("onClick"),'() => selectDeparture("leave")');
  const native=shell.elements("HuntCanvas")[0],hud=shell.elements("ShipBoardingNativeHudV13")[0];
  assert.equal(native.props.get("boardingReturnRequestV13"),"nativeRequest");
  assert.equal(native.props.get("onBoardingFinishV13"),"finishNative");
  assert.equal(hud.props.get("state"),"nativeSession.escape");
  assert.equal(hud.props.get("onInput"),"setNativeInput");
  for(const [direction,legacyResume,expected] of [["attack",null,true],["attack",{version:1},false],["defence",null,false]])
    assert.equal(shell.evaluate(shell.initializer("nativeEnabled"),{direction,legacyResume}),expected);
  const departure=shell.elements("section").find(node=>node.props.get("data-ship-boarding-v1")==='"departure"');
  assert.ok(departure,"the native physical return still precedes a departure vignette");
  assert.equal(departure.props.get("data-ship-fate"),'result.shipFate ?? "unknown"');
  assert.ok(shell.elements("div").some(node=>node.props.get("className")==="styles.cinematicBlast"));
  assert.ok(shell.elements("button").some(node=>node.props.has("data-boarding-cinematic-continue")&&
    node.props.get("onClick")==='() => setPhase("debrief")'));
  assert.match(travel, /boardingClosuresV9/);
});
