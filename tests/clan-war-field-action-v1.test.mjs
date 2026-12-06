import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: {
  contents: `export * from './app/game/systems/clanWarFieldActionV1';
export { validateHuntCustomLevelV1, huntCustomLevelFingerprintV1 } from './app/game/systems/huntCustomLevelV1';
export { MISSION_BY_ID } from './app/game/data';`,
  resolveDir: root,
}, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", loader: { ".png": "empty", ".webp": "empty" } });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const conquest = JSON.parse(readFileSync(new URL("../app/game/data/clanWarConquestV1.json", import.meta.url), "utf8"));

const KINDS = ["assault", "front", "stealth"];
/** One conquest biome hint per host template. */
const HOST_BIOMES = { jungle: "jungle", ice: "tundra", volcano: "volcanic" };
const SEEDS = [0, 1, 2, 7, 19, 42, 137, 1024, 65535, 20261205, 4294967295];
const make = (kind, seed = 7, biome = "volcanic", extra = {}) =>
  m.createClanWarFieldActionV1({ kind, seed, enemyClanName: "Korthas", regionName: "Crête des Cendres", biome, ...extra });
const host = (action) => ({
  missionId: action.mission.id,
  recoverCount: action.mission.objectives.find((objective) => objective.kind === "recover")?.targetCount ?? 0,
  checkpointCount: 4,
});
const mean = (values) => values.reduce((total, value) => total + value, 0) / Math.max(1, values.length);
/** Structural profile of a level, measured on geometry only. */
const profile = (world) => ({
  width: world.width,
  meanPlatformY: mean(world.platforms.map((platform) => platform.y)),
  highPlatforms: world.platforms.filter((platform) => platform.y <= 440).length,
  topY: Math.min(...world.platforms.map((platform) => platform.y)),
  climbables: world.climbables.length,
  coversPer1000: world.covers.length / (world.width / 1000),
  hazards: world.hazards.length,
});

test("the tuning table is valid and a broken table is reported, never thrown", () => {
  assert.deepEqual(m.validateClanWarFieldActionDataV1(m.CLAN_WAR_FIELD_ACTION_DATA_V1), []);
  for (const bad of [null, 7, "x", {}, { version: 1 }]) assert.ok(m.validateClanWarFieldActionDataV1(bad).length > 0);
  const broken = structuredClone(m.CLAN_WAR_FIELD_ACTION_DATA_V1);
  broken.kinds.front.slots[0] = ["f-missing"];
  broken.kinds.assault.objectives.find((objective) => objective.kind === "hunt").count = 99;
  broken.kinds.stealth.waves[0].trigger = "alarm";
  broken.hosts.ice.roles.heavy.health = 0;
  const errors = m.validateClanWarFieldActionDataV1(broken).join("\n");
  assert.match(errors, /front references missing segment f-missing/);
  assert.match(errors, /assault hunt objective exceeds/);
  assert.match(errors, /stealth wave sentries has a trigger the hunt runtime cannot fire/);
  assert.match(errors, /host ice role heavy is invalid/);
});

test("every kind, host biome and seed yields a level the hunt runtime accepts", () => {
  let checked = 0;
  for (const kind of KINDS) for (const [hostKey, biome] of Object.entries(HOST_BIOMES)) for (const seed of SEEDS) {
    const action = make(kind, seed, biome);
    assert.equal(action.hostKey, hostKey);
    assert.deepEqual(m.validateHuntCustomLevelV1(action.level, host(action)), [], `${kind}/${biome}/${seed}`);
    assert.equal(action.level.world.missionId, action.mission.id);
    assert.equal(action.level.world.biome, action.mission.biome);
    assert.equal(action.level.backdrop, undefined, "planet-surface levels keep the host biome scenery");
    const prefix = action.level.id + "-";
    const world = action.level.world;
    for (const feature of [...world.platforms, ...world.climbables, ...world.hazards, ...world.covers, ...world.surfaces, ...world.trapSockets]) {
      assert.ok(feature.id.startsWith(prefix), feature.id);
      if ("routeId" in feature) assert.equal(feature.routeId, "ground");
    }
    assert.deepEqual(world.routes.map((route) => route.id), ["ground"]);
    assert.ok(world.surfaces.some((surface) => surface.x === 0 && surface.width === world.width &&
      surface.y + surface.height === world.floorY), "one track surface spans the whole floor");
    checked += 1;
  }
  assert.equal(checked, KINDS.length * 3 * SEEDS.length);
});

test("every platform is reachable: a jump step from the floor or a platform, or a climbable dismount", () => {
  // Campaign precedent: j-slab-01 sits 119 px above the floor and j-crown-02 123 px above j-slab-01.
  const STEP = 124, REACH = 150;
  for (const kind of KINDS) for (const biome of Object.values(HOST_BIOMES)) for (const seed of SEEDS) {
    const world = make(kind, seed, biome).level.world;
    const reached = new Set();
    let grew = true;
    while (grew) {
      grew = false;
      for (const platform of world.platforms) {
        if (reached.has(platform.id)) continue;
        const fromFloor = world.floorY - platform.y <= STEP;
        const fromPlatform = world.platforms.some((other) => reached.has(other.id) && other.y - platform.y <= STEP &&
          other.x < platform.x + platform.width + REACH && other.x + other.width > platform.x - REACH);
        const fromClimb = world.climbables.some((climbable) => climbable.dismounts.some((point) =>
          point.y === platform.y && point.x >= platform.x && point.x <= platform.x + platform.width));
        if (fromFloor || fromPlatform || fromClimb) { reached.add(platform.id); grew = true; }
      }
    }
    assert.deepEqual(world.platforms.filter((platform) => !reached.has(platform.id)).map((platform) => platform.id), [],
      `${kind}/${biome}/${seed}`);
    for (const climbable of world.climbables) {
      assert.equal(climbable.y + climbable.height, world.floorY, "climbables are rooted in the floor");
    }
  }
});

test("every airborne scan signature of the runtime has a platform under it", () => {
  for (const kind of KINDS) for (const seed of SEEDS) {
    const action = make(kind, seed, "jungle");
    const world = action.level.world;
    const count = action.mission.objectives.find((objective) => objective.kind === "scan").targetCount;
    for (let index = 1; index < count; index += 2) {
      const x = world.width * 0.11 + world.width * 0.26 * (index / (count - 1));
      assert.ok(world.platforms.some((platform) => platform.x - 80 <= x && platform.x + platform.width + 80 >= x &&
        platform.y >= 300 && platform.y <= 560), `${kind}/${seed} signature ${index + 1} at ${Math.round(x)}`);
    }
  }
});

test("generation is deterministic and the level keeps one identity per kind, host and seed", () => {
  for (const kind of KINDS) {
    const a = make(kind, 42), b = make(kind, 42);
    assert.equal(a.level, b.level, "same object: the hunt runtime caches by identity");
    assert.deepEqual(a.mission, b.mission);
    assert.equal(make(kind, 42, "volcanic", { enemyClanName: "Vaelk" }).level, a.level, "names do not change the terrain");
    assert.equal(make(kind, 42, "desert").level, a.level, "two hints of the same host share the terrain");
    assert.notEqual(make(kind, 42, "tundra").level.id, a.level.id);
    assert.equal(make(kind, 42.9).level, a.level, "seed is folded to an integer");
    assert.equal(make(kind, NaN).level, make(kind, 0).level);
    assert.match(a.level.id, /^cwfa-[a-z]+-[a-z]+-[0-9a-f]{8}$/);
  }
});

test("two seeds do not look the same", () => {
  for (const kind of KINDS) {
    const fingerprints = new Set(), layouts = new Set();
    for (const seed of SEEDS) {
      const action = make(kind, seed);
      fingerprints.add(m.huntCustomLevelFingerprintV1(action.level));
      layouts.add(action.segmentIds.join(">"));
    }
    assert.equal(fingerprints.size, SEEDS.length, `${kind}: every seed has its own geometry`);
    assert.ok(layouts.size >= 4, `${kind}: only ${layouts.size} segment orders over ${SEEDS.length} seeds`);
  }
});

test("the three kinds differ structurally in geometry", () => {
  for (const biome of Object.values(HOST_BIOMES)) {
    const stats = Object.fromEntries(KINDS.map((kind) => {
      const profiles = SEEDS.map((seed) => profile(make(kind, seed, biome).level.world));
      return [kind, Object.fromEntries(Object.keys(profiles[0]).map((key) => [key, {
        min: Math.min(...profiles.map((entry) => entry[key])), max: Math.max(...profiles.map((entry) => entry[key])),
        mean: mean(profiles.map((entry) => entry[key])) }]))];
    }));
    // Front: the longest and flattest field; nothing to climb, platforms are low firing steps.
    assert.ok(stats.front.width.min > stats.assault.width.max && stats.front.width.min > stats.stealth.width.max, "front is the longest");
    assert.equal(stats.front.climbables.max, 0, "front has no climbable");
    assert.ok(stats.front.meanPlatformY.min > stats.assault.meanPlatformY.max, "front platforms are lower than assault");
    assert.ok(stats.front.topY.min >= 420, "front never rises above a firing step and a scan perch");
    // Stealth: the most vertical, with the highest route and the most high platforms per level.
    assert.ok(stats.stealth.meanPlatformY.max < stats.assault.meanPlatformY.min, "stealth platforms are the highest on average");
    assert.ok(stats.stealth.highPlatforms.mean > stats.assault.highPlatforms.mean, "stealth has more high platforms");
    assert.ok(stats.stealth.highPlatforms.min >= 5 && stats.stealth.climbables.min >= 1, "stealth always offers a high route");
    // Assault: the densest cover (palisades) and always something to climb.
    assert.ok(stats.assault.coversPer1000.mean > stats.stealth.coversPer1000.mean, "assault has denser cover than stealth");
    assert.ok(stats.assault.climbables.min >= 1 && stats.assault.topY.max <= 440, "assault always climbs");
  }
});

test("the three kinds differ in objectives and waves, within what the runtime supports", () => {
  const kindsOf = (kind) => make(kind).mission.objectives.map((objective) => objective.kind);
  assert.deepEqual(kindsOf("assault"), ["scan", "hunt", "boss", "extract"]);
  assert.deepEqual(kindsOf("front"), ["scan", "hunt", "boss", "extract"]);
  assert.deepEqual(kindsOf("stealth"), ["scan", "recover", "boss", "extract"]);
  const total = (kind) => make(kind).mission.enemyWaves.reduce((sum, wave) => sum + wave.count, 0);
  assert.ok(total("front") > total("assault") && total("assault") > total("stealth"), "front fields the most enemies, stealth the fewest");
  const hunt = (kind) => make(kind).mission.objectives.find((objective) => objective.kind === "hunt").targetCount;
  assert.ok(hunt("front") > hunt("assault"));
  for (const kind of KINDS) for (const biome of Object.values(HOST_BIOMES)) {
    const { mission, briefing } = make(kind, 7, biome);
    const template = m.MISSION_BY_ID[mission.id];
    const ids = new Set(mission.objectives.map((objective) => objective.id));
    assert.equal(ids.size, mission.objectives.length);
    assert.equal(new Set(mission.enemyWaves.map((wave) => wave.id)).size, mission.enemyWaves.length);
    const archetypes = new Set(template.enemyWaves.map((wave) => wave.archetype));
    for (const wave of mission.enemyWaves) {
      assert.ok(["start", "objective"].includes(wave.trigger), "only triggers the runtime fires");
      assert.equal(wave.trigger === "start" ? wave.triggerId : ids.has(wave.triggerId), wave.trigger === "start" ? null : true);
      assert.ok(archetypes.has(wave.archetype), `${wave.archetype} is native to ${mission.id}`);
    }
    for (const objective of mission.objectives) {
      const native = template.objectives.find((entry) => entry.kind === objective.kind);
      if (native) assert.equal(objective.id, native.id, "host objective ids are kept");
      assert.equal(objective.honorBonus, 0);
    }
    assert.deepEqual(mission.baseRewards, { honor: 0, clanMarks: 0 });
    assert.deepEqual(mission.codexUnlockIds, []);
    assert.equal(mission.boss.attacks, template.boss.attacks, "boss mechanics stay the host's");
    assert.equal(briefing.enemyCount, mission.enemyWaves.reduce((sum, wave) => sum + wave.count, 0));
  }
});

test("mission text names the enemy clan, the region and the boss, with no placeholder left", () => {
  for (const kind of KINDS) {
    const { mission, briefing } = make(kind, 7, "tundra", { enemyClanName: "  Vaelk  ", regionName: "Plaine de Sel" });
    const strings = [mission.title, mission.subtitle, mission.briefing, mission.debrief.success, mission.debrief.failureHint,
      mission.boss.name, mission.boss.title, mission.targetName, mission.trophy.name,
      ...mission.objectives.flatMap((objective) => [objective.label, objective.description]),
      briefing.summary, briefing.routeHint, briefing.terrainLabel, briefing.kicker];
    for (const value of strings) assert.doesNotMatch(value, /[{}]|undefined/);
    assert.match(mission.briefing, /clan Vaelk/);
    assert.match(mission.briefing, /Plaine de Sel/);
    assert.ok(mission.briefing.includes(mission.boss.name.split(" ").at(-1)), "the briefing names the boss");
    assert.match(mission.briefing, / le (capitaine de guerre|champion|maître-veilleur) /, "rank carries its article in running text");
    assert.match(mission.boss.title, /clan Vaelk/);
    assert.equal(mission.targetName, mission.boss.name);
  }
  const fallback = m.createClanWarFieldActionV1({ kind: "front", seed: 1, enemyClanName: "", regionName: "   " });
  assert.doesNotMatch(fallback.mission.briefing, /clan\s{2}|\s{2}/);
  assert.notEqual(make("assault", 1).mission.boss.name.split(" ")[0], make("front", 1).mission.boss.name.split(" ")[0]);
});

test("biome hints map to the nearest host and unknown hints fall back", () => {
  for (const [biome, missionId] of Object.entries(conquest.huntByBiome)) {
    const hostKey = m.clanWarFieldActionHostForBiomeV1(biome);
    assert.ok(["jungle", "ice", "volcano"].includes(hostKey), biome);
    assert.ok(Object.hasOwn(m.CLAN_WAR_FIELD_ACTION_DATA_V1.biomeHosts, biome), `conquest biome ${biome} (${missionId}) has an authored host`);
  }
  assert.equal(m.clanWarFieldActionHostForBiomeV1("volcanic"), "volcano");
  assert.equal(m.clanWarFieldActionHostForBiomeV1(" Tundra "), "ice");
  assert.equal(m.clanWarFieldActionHostForBiomeV1("temperate"), "jungle");
  for (const hint of [undefined, null, "", "nebula", "__proto__", "constructor"]) {
    assert.equal(m.clanWarFieldActionHostForBiomeV1(hint), "jungle");
  }
  for (const key of ["jungle", "ice", "volcano"]) {
    assert.ok(!["ruins-ancient-guardian"].includes(m.CLAN_WAR_FIELD_ACTION_DATA_V1.hosts[key].missionId));
  }
});

test("the hunt result maps to victory, defeat or retreat", () => {
  assert.equal(m.clanWarFieldActionOutcomeV1({ outcome: "success" }), "victory");
  assert.equal(m.clanWarFieldActionOutcomeV1({ outcome: "failed" }), "defeat");
  assert.equal(m.clanWarFieldActionOutcomeV1({ outcome: "abandoned" }), "retreat");
  assert.equal(m.clanWarFieldActionOutcomeV1({ outcome: "success" }, true), "retreat", "an aborted run is never a victory");
  assert.equal(m.clanWarFieldActionOutcomeV1({ outcome: "failed" }, true), "retreat");
  assert.equal(m.clanWarFieldActionOutcomeV1(null), "retreat");
  assert.equal(m.clanWarFieldActionOutcomeV1(undefined), "retreat");
});

test("every line, assault and stealth conquest mode maps to a kind; other modes map to none", () => {
  const expected = { line: "front", assault: "assault", stealth: "stealth" };
  let mapped = 0;
  for (const mode of conquest.modes) {
    const relevant = ["v114", "v115"].includes(mode.launcher) && Object.hasOwn(expected, mode.engine);
    assert.equal(m.clanWarFieldActionKindForModeV1(mode.id), relevant ? expected[mode.engine] : null, mode.id);
    if (relevant) mapped += 1;
  }
  assert.equal(mapped, 4, "v114-line, v114-stealth, v115-assault, v115-stealth");
  for (const modeId of Object.keys(m.CLAN_WAR_FIELD_ACTION_DATA_V1.modeKinds)) {
    assert.ok(conquest.modes.some((mode) => mode.id === modeId), `${modeId} is a real conquest mode`);
  }
  for (const other of ["", "hunt", "siege", "toString", "__proto__", 7, null]) {
    assert.equal(m.clanWarFieldActionKindForModeV1(other), null);
  }
});

// --- detection alarm (stealth) ------------------------------------------------

const ALARM = () => m.clanWarFieldActionAlarmConfigV1("stealth");
/** Step the alarm with a constant detection reading for `seconds`, in `dt` slices; returns the state and every event. */
const runAlarm = (state, detected, seconds, dt = 0.1) => {
  const events = [];
  let current = state;
  for (let index = 0, steps = Math.round(seconds / dt); index < steps; index += 1) {
    const stepped = m.stepClanWarFieldActionAlarmV1(current, ALARM(), detected, dt);
    current = stepped.state;
    if (stepped.event) events.push(stepped.event);
  }
  return { state: current, events };
};

test("only the infiltration mandate carries a detection alarm, and a broken alarm table is reported", () => {
  // Arrange
  const config = ALARM();
  const broken = structuredClone(m.CLAN_WAR_FIELD_ACTION_DATA_V1);
  broken.kinds.stealth.alarm.lockdownSeconds = 0;
  broken.kinds.stealth.alarm.consequence = "reinforcements";
  broken.kinds.stealth.alarm.texts.alarmDetail = "";

  // Act
  const errors = m.validateClanWarFieldActionDataV1(broken).join("\n");

  // Assert
  assert.ok(config, "stealth has an alarm");
  assert.equal(m.clanWarFieldActionAlarmConfigV1("assault"), null);
  assert.equal(m.clanWarFieldActionAlarmConfigV1("front"), null);
  assert.equal(m.clanWarFieldActionAlarmConfigV1("toString"), null);
  assert.ok(config.graceSeconds >= 0 && config.lockdownSeconds > config.standDownSeconds && config.standDownSeconds > 0);
  assert.ok(config.minLockdownSeconds > 0 && config.minLockdownSeconds <= config.lockdownSeconds);
  assert.ok(config.repeatScale > 0 && config.repeatScale <= 1);
  assert.equal(config.consequence, "retreat");
  assert.ok(Number.isInteger(config.dishonour) && config.dishonour >= 0);
  assert.match(errors, /stealth alarm timing is invalid/);
  assert.match(errors, /stealth alarm consequence/);
  assert.match(errors, /stealth alarm lacks alarmDetail/);
});

test("the alarm stays quiet while undetected and forgives a glimpse shorter than the grace time", () => {
  // Arrange
  const config = ALARM();
  const fresh = m.createClanWarFieldActionAlarmV1();

  // Act
  const calm = runAlarm(fresh, false, 30);
  const glimpse = runAlarm(fresh, true, config.graceSeconds / 2, config.graceSeconds / 2);
  const forgiven = runAlarm(glimpse.state, false, 0.1);

  // Assert
  assert.deepEqual(calm.state, fresh);
  assert.deepEqual(calm.events, []);
  assert.equal(glimpse.state.phase, "spotted");
  assert.deepEqual(glimpse.events, []);
  assert.equal(forgiven.state.phase, "quiet");
  assert.equal(forgiven.state.raised, 0, "a glimpse is not an alarm");
  assert.equal(m.clanWarFieldActionAlarmHudV1(fresh, config), null, "nothing to show while quiet");
});

test("sustained detection raises the alarm once and starts the lockdown countdown from the data file", () => {
  // Arrange
  const config = ALARM();

  // Act
  const raised = runAlarm(m.createClanWarFieldActionAlarmV1(), true, config.graceSeconds + 0.1, 0.05);

  // Assert
  assert.deepEqual(raised.events, ["raised"]);
  assert.equal(raised.state.phase, "alarm");
  assert.equal(raised.state.raised, 1);
  assert.ok(raised.state.remainingSeconds > config.lockdownSeconds - 0.2 && raised.state.remainingSeconds <= config.lockdownSeconds);
});

test("keeping contact until the countdown ends locks the relay down, and the lockdown is terminal", () => {
  // Arrange
  const config = ALARM();
  const raised = runAlarm(m.createClanWarFieldActionAlarmV1(), true, config.graceSeconds + 0.1).state;

  // Act
  const almost = runAlarm(raised, true, config.lockdownSeconds - 1);
  const locked = runAlarm(almost.state, true, 2);
  const after = runAlarm(locked.state, false, 60);

  // Assert
  assert.equal(almost.state.phase, "alarm");
  assert.deepEqual(almost.events, []);
  assert.deepEqual(locked.events, ["lockdown"]);
  assert.equal(locked.state.phase, "lockdown");
  assert.equal(locked.state.remainingSeconds, 0);
  assert.deepEqual(after.state, locked.state, "nothing leaves a lockdown");
  assert.deepEqual(after.events, []);
});

test("breaking contact for the stand-down time lifts the alarm; being seen again restarts that wait", () => {
  // Arrange
  const config = ALARM();
  const raised = runAlarm(m.createClanWarFieldActionAlarmV1(), true, config.graceSeconds + 0.1).state;

  // Act
  const hiding = runAlarm(raised, false, config.standDownSeconds - 1);
  const seenAgain = runAlarm(hiding.state, true, 0.5);
  const stillHunted = runAlarm(seenAgain.state, false, config.standDownSeconds - 1);
  const lifted = runAlarm(stillHunted.state, false, 1.2);

  // Assert
  assert.equal(hiding.state.phase, "alarm");
  assert.ok(hiding.state.calmSeconds > 0);
  assert.equal(seenAgain.state.calmSeconds, 0);
  assert.equal(stillHunted.state.phase, "alarm", "the wait restarted");
  assert.deepEqual(lifted.events, ["stood-down"]);
  assert.equal(lifted.state.phase, "quiet");
  assert.equal(lifted.state.raised, 1, "the relay remembers the alarm");
  assert.ok(raised.remainingSeconds > stillHunted.state.remainingSeconds, "the countdown runs while hiding too");
});

test("each further alarm leaves less time, never less than the data file's floor", () => {
  // Arrange
  const config = ALARM();
  const durations = [];
  let state = m.createClanWarFieldActionAlarmV1();

  // Act
  for (let alarm = 0; alarm < 8; alarm += 1) {
    state = runAlarm(state, true, config.graceSeconds + 0.1, 0.05).state;
    durations.push(state.remainingSeconds);
    state = runAlarm(state, false, config.standDownSeconds + 0.2).state;
    assert.equal(state.phase, "quiet");
  }

  // Assert
  assert.ok(durations[1] < durations[0], "the second alarm is shorter");
  for (let index = 1; index < durations.length; index += 1) assert.ok(durations[index] <= durations[index - 1] + 1e-9);
  assert.ok(Math.min(...durations) >= config.minLockdownSeconds - 0.2);
  assert.ok(Math.abs(durations.at(-1) - config.minLockdownSeconds) < 0.2, "the floor is reached and held");
});

test("the alarm is frame-rate independent and ignores unusable time steps", () => {
  // Arrange
  const config = ALARM();
  const total = config.graceSeconds + config.lockdownSeconds / 2;
  const fresh = m.createClanWarFieldActionAlarmV1();

  // Act
  const fine = runAlarm(fresh, true, total, 1 / 60).state;
  const coarse = runAlarm(fresh, true, total, 0.25).state;
  const ignored = [NaN, -1, Infinity, 0].map((dt) => m.stepClanWarFieldActionAlarmV1(coarse, config, true, dt));

  // Assert
  assert.equal(fine.phase, "alarm");
  assert.equal(coarse.phase, "alarm");
  assert.ok(Math.abs(fine.remainingSeconds - coarse.remainingSeconds) <= 0.25 + 1e-6,
    `${fine.remainingSeconds} vs ${coarse.remainingSeconds}`);
  for (const step of ignored) { assert.deepEqual(step.state, coarse); assert.equal(step.event, null); }
});

test("the alarm warning is French, counts whole seconds down and leaves no placeholder", () => {
  // Arrange: the action's alarm carries the clan and region; the raw table still has its slots.
  const config = make("stealth").alarm;
  assert.equal(make("assault").alarm, null);
  assert.equal(make("front").alarm, null);
  assert.ok(config.texts.lockdownDetail.includes("Korthas") && config.texts.lockdownDebrief.includes("Crête des Cendres"));
  assert.equal(config.lockdownSeconds, ALARM().lockdownSeconds);
  const spotted = runAlarm(m.createClanWarFieldActionAlarmV1(), true, config.graceSeconds / 2, config.graceSeconds / 2).state;
  const raised = runAlarm(m.createClanWarFieldActionAlarmV1(), true, config.graceSeconds + 0.1).state;
  const hiding = runAlarm(raised, false, 1).state;
  const locked = runAlarm(raised, true, config.lockdownSeconds + 1).state;

  // Act
  const huds = [spotted, raised, hiding, locked].map((state) => m.clanWarFieldActionAlarmHudV1(state, config));

  // Assert
  assert.deepEqual(huds.map((hud) => hud.phase), ["spotted", "alarm", "alarm", "lockdown"]);
  for (const hud of huds) {
    assert.ok(hud.title.length > 0 && hud.detail.length > 0);
    assert.doesNotMatch(`${hud.title} ${hud.detail}`, /[{}]|undefined|NaN/);
  }
  assert.equal(huds[1].seconds, Math.ceil(raised.remainingSeconds));
  assert.ok(huds[1].detail.includes(`${Math.ceil(raised.remainingSeconds)} s`));
  assert.equal(huds[1].contact, true);
  assert.equal(huds[2].contact, false);
  assert.notEqual(huds[1].detail, huds[2].detail, "hiding reads differently from being seen");
  assert.equal(huds[3].seconds, 0);
  assert.match(huds[1].title, /alerte/i);
});

test("a lockdown turns the mandate into the data file's consequence with its dishonour; other results carry none", () => {
  // Arrange
  const config = ALARM();
  const raised = runAlarm(m.createClanWarFieldActionAlarmV1(), true, config.graceSeconds + 0.1).state;
  const locked = runAlarm(raised, true, config.lockdownSeconds + 1).state;

  // Act
  const forced = m.clanWarFieldActionResultV1({ outcome: "abandoned" }, true, locked, config);
  const won = m.clanWarFieldActionResultV1({ outcome: "success" }, false, raised, config);
  const wonAnyway = m.clanWarFieldActionResultV1({ outcome: "success" }, false, locked, config);
  const died = m.clanWarFieldActionResultV1({ outcome: "failed" }, false, raised, config);
  const noAlarm = m.clanWarFieldActionResultV1({ outcome: "abandoned" }, true, null, null);

  // Assert
  assert.deepEqual(forced, { outcome: config.consequence, dishonour: config.dishonour, lockdown: true });
  assert.deepEqual(won, { outcome: "victory", dishonour: 0, lockdown: false });
  assert.deepEqual(wonAnyway, { outcome: "victory", dishonour: 0, lockdown: false }, "an extracted success stands");
  assert.deepEqual(died, { outcome: "defeat", dishonour: 0, lockdown: false });
  assert.deepEqual(noAlarm, { outcome: "retreat", dishonour: 0, lockdown: false });
});

// --- raid (detached operation led in person) ---------------------------------

const RAID = (threat) => make("raid", 7, "volcanic", threat === undefined ? {} : { threat }).deadline;
/** Step a raid deadline for `seconds` in `dt` slices; returns the state and every event. */
const runDeadline = (state, config, seconds, dt = 0.1) => {
  const events = [];
  let current = state;
  for (let index = 0, steps = Math.round(seconds / dt); index < steps; index += 1) {
    const stepped = m.stepClanWarFieldActionDeadlineV1(current, config, dt);
    current = stepped.state;
    if (stepped.event) events.push(stepped.event);
  }
  return { state: current, events };
};

test("the detached operation maps to the raid kind without joining the generic field choice", () => {
  // Arrange
  const dispatchModes = conquest.modes.filter((mode) => mode.launcher === "dispatch").map((mode) => mode.id);

  // Act
  const raidKinds = dispatchModes.map((id) => m.clanWarFieldActionRaidKindForModeV1(id));

  // Assert
  assert.deepEqual(dispatchModes, ["v114-dispatch"]);
  assert.deepEqual(raidKinds, ["raid"]);
  assert.equal(m.clanWarFieldActionKindForModeV1("v114-dispatch"), null, "the generic « Mener soi-même » choice is unchanged");
  for (const other of ["v114-line", "v115-assault", "hunt", "", "toString", "__proto__", 7, null]) {
    assert.equal(m.clanWarFieldActionRaidKindForModeV1(other), null, String(other));
  }
  assert.ok(m.CLAN_WAR_FIELD_ACTION_KINDS_V1.includes("raid"));
});

test("a raid is a hostable strike-and-extract level on every host and seed", () => {
  for (const [hostKey, biome] of Object.entries(HOST_BIOMES)) for (const seed of SEEDS) {
    // Arrange / Act
    const action = make("raid", seed, biome);

    // Assert
    assert.equal(action.hostKey, hostKey);
    assert.deepEqual(m.validateHuntCustomLevelV1(action.level, host(action)), [], `raid ${hostKey} ${seed}`);
    assert.deepEqual(action.mission.objectives.map((objective) => objective.kind), ["scan", "recover", "boss", "extract"]);
    assert.ok(action.level.world.width < make("front", seed, biome).level.world.width, "a raid is shorter than a front");
    assert.equal(action.alarm, null, "a raid has a deadline, not a detection alarm");
    assert.ok(action.deadline && action.deadline.seconds > 0);
    assert.doesNotMatch(JSON.stringify([action.briefing, action.deadline.texts]).replace(/\{seconds\}/g, ""), /\{\w+\}/);
  }
  for (const kind of KINDS) assert.equal(make(kind).deadline, null, `${kind} has no deadline`);
});

test("the raid deadline comes from the data file by threat and is clamped to the table", () => {
  // Arrange
  const table = m.CLAN_WAR_FIELD_ACTION_DATA_V1.kinds.raid.deadline.secondsByThreat;

  // Act
  const seconds = [1, 2, 3].map((threat) => RAID(threat).seconds);

  // Assert
  assert.deepEqual(seconds, table);
  assert.ok(seconds[0] >= seconds[1] && seconds[1] >= seconds[2], "a higher threat never leaves more time");
  assert.equal(RAID().seconds, table[0], "threat defaults to 1");
  assert.equal(RAID(0).seconds, table[0]);
  assert.equal(RAID(99).seconds, table[table.length - 1]);
  assert.equal(RAID(Number.NaN).seconds, table[0]);
});

test("the raid deadline warns once, then expires terminally, and ignores unusable steps", () => {
  // Arrange
  const config = RAID(1);
  const start = m.createClanWarFieldActionDeadlineV1(config);

  // Act
  const beforeWarning = runDeadline(start, config, config.seconds - config.warningSeconds - 1);
  const warned = runDeadline(beforeWarning.state, config, 2);
  const expired = runDeadline(warned.state, config, config.warningSeconds + 1);
  const after = m.stepClanWarFieldActionDeadlineV1(expired.state, config, 5);

  // Assert
  assert.equal(start.phase, "running");
  assert.equal(start.remainingSeconds, config.seconds);
  assert.deepEqual(beforeWarning.events, []);
  assert.deepEqual(warned.events, ["warning"]);
  assert.equal(warned.state.phase, "warning");
  assert.deepEqual(expired.events, ["expired"]);
  assert.equal(expired.state.phase, "expired");
  assert.equal(expired.state.remainingSeconds, 0);
  assert.equal(after.state, expired.state, "expired is terminal");
  assert.equal(after.event, null);
  for (const bad of [0, -1, Number.NaN, Infinity]) {
    assert.equal(m.stepClanWarFieldActionDeadlineV1(start, config, bad).state, start, `delta ${bad} is ignored`);
  }
  const coarse = runDeadline(start, config, 100, 1).state.remainingSeconds;
  const fine = runDeadline(start, config, 100, 0.05).state.remainingSeconds;
  assert.ok(Math.abs(coarse - fine) < 1e-6, "frame-rate independent");
});

test("the raid clock reads in French whole seconds and leaves no placeholder", () => {
  // Arrange
  const config = RAID(2);
  const running = m.createClanWarFieldActionDeadlineV1(config);
  const warning = runDeadline(running, config, config.seconds - 30.5).state;
  const expired = runDeadline(warning, config, 31).state;

  // Act
  const huds = [running, warning, expired].map((state) => m.clanWarFieldActionDeadlineHudV1(state, config));

  // Assert
  assert.deepEqual(huds.map((hud) => hud.phase), ["running", "warning", "expired"]);
  assert.equal(huds[0].seconds, config.seconds);
  assert.equal(huds[1].seconds, 31);
  assert.equal(huds[2].seconds, 0);
  for (const hud of huds) assert.doesNotMatch(hud.title + hud.detail, /\{\w+\}/);
  assert.match(huds[1].detail, /31 s/);
});

test("an expired raid becomes the data file's consequence; an extracted raid stands; otherwise nothing changes", () => {
  // Arrange
  const config = RAID(1);
  const expired = runDeadline(m.createClanWarFieldActionDeadlineV1(config), config, config.seconds + 1).state;
  const running = m.createClanWarFieldActionDeadlineV1(config);
  const base = (outcome, aborted) => m.clanWarFieldActionResultV1({ outcome }, aborted, null, null);

  // Act
  const late = m.clanWarFieldActionDeadlineResultV1(base("abandoned", true), expired, config);
  const extracted = m.clanWarFieldActionDeadlineResultV1(base("success", false), expired, config);
  const inTime = m.clanWarFieldActionDeadlineResultV1(base("failed", false), running, config);
  const noDeadline = m.clanWarFieldActionDeadlineResultV1(base("abandoned", true), null, null);

  // Assert
  assert.equal(config.consequence, "defeat");
  assert.deepEqual(late, { outcome: "defeat", dishonour: config.dishonour, lockdown: false, expired: true });
  assert.deepEqual(extracted, { outcome: "victory", dishonour: 0, lockdown: false });
  assert.deepEqual(inTime, { outcome: "defeat", dishonour: 0, lockdown: false });
  assert.deepEqual(noDeadline, { outcome: "retreat", dishonour: 0, lockdown: false });
});

test("a broken raid deadline table is reported, never thrown", () => {
  // Arrange
  const broken = structuredClone(m.CLAN_WAR_FIELD_ACTION_DATA_V1);
  broken.kinds.raid.deadline.secondsByThreat = [];
  broken.kinds.raid.deadline.consequence = "victory";
  broken.kinds.raid.deadline.texts.expiredDebrief = "";
  broken.raidModes = { "v114-dispatch": "parade" };

  // Act
  const errors = m.validateClanWarFieldActionDataV1(broken).join("\n");

  // Assert
  assert.match(errors, /raid deadline timing is invalid/);
  assert.match(errors, /raid deadline consequence/);
  assert.match(errors, /raid deadline lacks expiredDebrief/);
  assert.match(errors, /raid mode v114-dispatch maps to an unknown kind/);
});
