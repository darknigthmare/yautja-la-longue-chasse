import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { biomaskGroundRectContactV5 } from "../app/game/biomaskGroundAttacksV5.ts";
import ts from "typescript";
import { calculateLineOfSightOcclusion, hunterMeleeWeaponFor } from "../app/game/systems/huntSystems.ts";

async function importTypeScriptModule(relativePath) {
  const source = await readFile(new URL(relativePath, import.meta.url), "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2020,
    },
    fileName: relativePath,
    reportDiagnostics: true,
  });
  const errors = (transpiled.diagnostics ?? []).filter(
    (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
  );
  assert.deepEqual(errors, []);
  return import(
    `data:text/javascript;base64,${Buffer.from(transpiled.outputText).toString("base64")}`
  );
}

const meleePromise = importTypeScriptModule(
  "../app/game/systems/huntMeleeCombat.ts",
);

const profile = {
  weaponId: "wristblades",
  damage: 30,
  cooldownSeconds: 0.26,
  reachPx: 112,
  maxTargetHits: 2,
  noiseLoudness: 0.5,
  noiseRadius: 280,
};

function startAttack(melee, facing = 1) {
  const request = melee.requestHuntMeleeAttack(
    melee.createHuntMeleeState(),
    profile,
    facing,
  );
  assert.equal(request.accepted, true);
  assert.equal(request.started, true);
  return request.state;
}

function advanceToActive(melee, state) {
  const attack = melee.currentHuntMeleeAttack(state);
  const step = melee.stepHuntMeleeCombat(
    state,
    state.phase === "startup" ? state.phaseRemainingSeconds : attack.startupSeconds,
  );
  assert.equal(step.state.phase, "active");
  return step.state;
}

test("a campaign strike has deterministic startup, active and recovery", async () => {
  const melee = await meleePromise;
  let state = startAttack(melee);
  const attack = melee.currentHuntMeleeAttack(state);
  assert.equal(state.phase, "startup");
  assert.equal(attack.damage, profile.damage);

  state = melee.stepHuntMeleeCombat(
    state,
    attack.startupSeconds - 0.001,
  ).state;
  assert.equal(state.phase, "startup");
  const active = melee.stepHuntMeleeCombat(state, 0.001);
  state = active.state;
  assert.equal(state.phase, "active");
  assert.deepEqual(active.enteredActiveActionIds, [state.actionSequence]);

  state = melee.stepHuntMeleeCombat(state, attack.activeSeconds).state;
  assert.equal(state.phase, "recovery");
  state = melee.stepHuntMeleeCombat(state, attack.recoverySeconds).state;
  assert.equal(state.phase, "idle");
});

test("hitboxes and target registration exist only during active frames", async () => {
  const melee = await meleePromise;
  const actor = { x: 200, y: 300, width: 72, height: 116, facing: 1 };
  let rightState = startAttack(melee, 1);
  assert.equal(melee.resolveHuntMeleeHitbox(rightState, actor), null);
  assert.equal(melee.canHuntMeleeHitTarget(rightState, "prey-a"), false);
  assert.deepEqual(
    melee.registerHuntMeleeTargetHit(rightState, "prey-a").hitTargetIds,
    [],
  );

  rightState = advanceToActive(melee, rightState);
  const leftState = advanceToActive(melee, startAttack(melee, -1));
  const right = melee.resolveHuntMeleeHitbox(rightState, actor);
  const left = melee.resolveHuntMeleeHitbox(leftState, actor);
  assert.ok(right.x >= actor.x + actor.width / 2);
  assert.ok(left.x + left.width <= actor.x + actor.width / 2);
  assert.equal(
    melee.huntMeleeHitboxOverlaps(right, {
      x: actor.x + actor.width,
      y: actor.y + 20,
      width: 50,
      height: 80,
    }),
    true,
  );
  assert.equal(
    melee.huntMeleeHitboxOverlaps(right, {
      x: actor.x - 70,
      y: actor.y + 20,
      width: 50,
      height: 80,
    }),
    false,
  );

  const attack = melee.currentHuntMeleeAttack(rightState);
  const recovery = melee.stepHuntMeleeCombat(
    rightState,
    rightState.phaseRemainingSeconds,
  ).state;
  assert.equal(recovery.phase, "recovery");
  assert.equal(melee.resolveHuntMeleeHitbox(recovery, actor), null);
  assert.equal(melee.canHuntMeleeHitTarget(recovery, "prey-a"), false);
  assert.equal(attack.activeSeconds > 0, true);
});

test("one active action hits each target once and respects its authored cap", async () => {
  const melee = await meleePromise;
  let state = advanceToActive(melee, startAttack(melee));
  assert.equal(melee.canHuntMeleeHitTarget(state, "prey-a"), true);
  state = melee.registerHuntMeleeTargetHit(state, "prey-a");
  assert.equal(melee.canHuntMeleeHitTarget(state, "prey-a"), false);
  assert.deepEqual(
    melee.registerHuntMeleeTargetHit(state, "prey-a").hitTargetIds,
    ["prey-a"],
  );
  state = melee.registerHuntMeleeTargetHit(state, "prey-b");
  assert.equal(melee.canHuntMeleeHitTarget(state, "prey-c"), false);
  assert.deepEqual(state.hitTargetIds, ["prey-a", "prey-b"]);
});

test("buffer rejects early presses and accepts only the late active or recovery window", async () => {
  const melee = await meleePromise;
  let state = startAttack(melee);
  const startupSnapshot = structuredClone(state);
  let request = melee.requestHuntMeleeAttack(state, profile, 1);
  assert.equal(request.accepted, false, "startup mash must not spend a queued attack");
  assert.deepEqual(request.state, startupSnapshot);

  state = advanceToActive(melee, state);
  request = melee.requestHuntMeleeAttack(state, profile, 1);
  assert.equal(request.accepted, false, "early active press remains outside the buffer");

  state = melee.stepHuntMeleeCombat(state, 0.031).state;
  assert.equal(melee.isHuntMeleeBufferWindowOpen(state), true);
  request = melee.requestHuntMeleeAttack(state, profile, 1);
  assert.equal(request.accepted, true);
  assert.equal(request.started, false);
  state = request.state;

  let attack = melee.currentHuntMeleeAttack(state);
  let step = melee.stepHuntMeleeCombat(
    state,
    state.phaseRemainingSeconds + attack.recoverySeconds,
  );
  state = step.state;
  assert.equal(state.phase, "startup");
  assert.equal(state.comboIndex, 1);
  assert.deepEqual(step.startedComboIndexes, [1]);
  assert.ok(melee.currentHuntMeleeAttack(state).damage > attack.damage);

  state = advanceToActive(melee, state);
  attack = melee.currentHuntMeleeAttack(state);
  state = melee.stepHuntMeleeCombat(state, state.phaseRemainingSeconds).state;
  assert.equal(state.phase, "recovery");
  request = melee.requestHuntMeleeAttack(state, profile, 1);
  assert.equal(request.accepted, false, "early recovery remains outside the buffer");

  state = melee.stepHuntMeleeCombat(state, 0.02).state;
  assert.equal(melee.isHuntMeleeBufferWindowOpen(state), true);
  request = melee.requestHuntMeleeAttack(state, profile, 1);
  assert.equal(request.accepted, true);
  state = request.state;
  step = melee.stepHuntMeleeCombat(state, state.phaseRemainingSeconds);
  state = step.state;
  assert.equal(state.phase, "startup");
  assert.equal(state.comboIndex, 2);
  assert.equal(melee.currentHuntMeleeAttack(state).damage, profile.damage * 1.38);
  assert.equal(melee.requestHuntMeleeAttack(state, profile, 1).accepted, false);
});


test("the same timed input stream always produces the same melee state", async () => {
  const melee = await meleePromise;
  const run = () => {
    let state = melee.createHuntMeleeState();
    for (let frame = 0; frame < 90; frame += 1) {
      if (frame === 0 || frame === 8 || frame === 24) {
        state = melee.requestHuntMeleeAttack(state, profile, 1).state;
      }
      state = melee.stepHuntMeleeCombat(state, 1 / 60).state;
    }
    return state;
  };
  assert.deepEqual(run(), run());
});

test("legacy or malformed saved melee state recovers safely to idle", async () => {
  const melee = await meleePromise;
  assert.deepEqual(
    melee.normalizeHuntMeleeState(undefined),
    melee.createHuntMeleeState(),
  );
  assert.equal(
    melee.normalizeHuntMeleeState({
      phase: "active",
      profile: { weaponId: "wristblades", damage: "fatal" },
    }).phase,
    "idle",
  );
});

test("HuntCanvas consumes the pure melee phases and applies real hit reactions", async () => {
  const source = await readFile(
    new URL("../app/game/HuntCanvas.tsx", import.meta.url),
    "utf8",
  );
  for (const marker of [
    'from "./systems/huntMeleeCombat"',
    "stepHuntMeleeCombat(player.melee, delta)",
    "resolveHuntMeleeHitbox(player.melee, player)",
    "huntMeleeHitboxOverlaps(hitbox, body)",
    "registerHuntMeleeTargetHit(player.melee, enemy.id)",
    "enemy.hitStunSeconds",
    "enemy.knockbackVelocityX",
    "stepEnemyMeleeHitReaction(",
  ]) {
    assert.ok(source.includes(marker), `missing live melee integration: ${marker}`);
  }
  assert.doesNotMatch(
    source,
    /\.filter\(\(entry\) => entry\.separation <= meleeAttack\.meleeReachPx\)/,
  );

  const lightMeleeSource = source.slice(
    source.indexOf("function playerMelee("),
    source.indexOf("function nearestHuntMeleeTarget("),
  );
  const meleeRequestGate = lightMeleeSource.indexOf("if (!request.accepted) return;");
  const staminaPayment = lightMeleeSource.indexOf(
    "player.stamina = Math.max(0, player.stamina - staminaCost);",
    meleeRequestGate,
  );
  assert.ok(
    meleeRequestGate >= 0 && staminaPayment > meleeRequestGate,
    "a rejected early buffer press must return before stamina is spent",
  );

  const bossUpdate = source.indexOf("function updateBoss(");
  const bossReaction = source.indexOf("const bossReacting =", bossUpdate);
  const bossMechanics = source.indexOf(
    "stepBossMechanics(state.bossMechanics",
    bossUpdate,
  );
  assert.ok(
    bossReaction > bossUpdate && bossReaction < bossMechanics,
    "boss melee reaction must resolve before any boss mechanic decision",
  );
  for (const persistentEffect of [
    "purge-detonated",
    "guardian-adaptive-warning",
    "guardian-adaptive-field",
  ]) {
    assert.ok(
      source.includes(`  "${persistentEffect}",`),
      `missing explicit hitstun-safe passive: ${persistentEffect}`,
    );
  }
});


test("advanced hunt techniques expose authored risk, target locks and contextual gates", async () => {
  const melee = await meleePromise;

  const heavy = melee.requestHuntMeleeTechniqueAttack(
    melee.createHuntMeleeState(),
    profile,
    1,
    "heavy",
    { grounded: true },
  );
  assert.equal(heavy.accepted, true);
  assert.equal(heavy.state.actionKind, "heavy");
  assert.equal(melee.currentHuntMeleeAttack(heavy.state).damage, profile.damage * 1.82);
  assert.equal(melee.isHuntMeleeBufferWindowOpen(heavy.state), false);
  assert.equal(
    melee.requestHuntMeleeTechniqueAttack(
      melee.createHuntMeleeState(),
      profile,
      1,
      "heavy",
      { grounded: false },
    ).accepted,
    false,
  );

  const aerial = melee.requestHuntMeleeTechniqueAttack(
    melee.createHuntMeleeState(),
    profile,
    -1,
    "aerial",
    { grounded: false },
  );
  assert.equal(aerial.accepted, true);
  assert.equal(melee.currentHuntMeleeAttack(aerial.state).kind, "aerial");
  assert.equal(
    melee.requestHuntMeleeTechniqueAttack(
      melee.createHuntMeleeState(),
      profile,
      1,
      "aerial",
      { grounded: true },
    ).accepted,
    false,
  );

  const guardContext = {
    grounded: true,
    targetId: "guard-a",
    targetHealthRatio: 0.7,
    targetInRange: true,
    targetTelegraphing: true,
    targetIsBoss: false,
  };
  const guardBreak = melee.requestHuntMeleeTechniqueAttack(
    melee.createHuntMeleeState(),
    profile,
    1,
    "guard-break",
    guardContext,
  );
  assert.equal(guardBreak.accepted, true);
  assert.equal(guardBreak.state.lockedTargetId, "guard-a");
  assert.equal(melee.currentHuntMeleeAttack(guardBreak.state).breaksGuard, true);
  let guardActive = advanceToActive(melee, guardBreak.state);
  assert.equal(melee.canHuntMeleeHitTarget(guardActive, "guard-a"), true);
  assert.equal(melee.canHuntMeleeHitTarget(guardActive, "guard-b"), false);
  assert.equal(
    melee.requestHuntMeleeTechniqueAttack(
      melee.createHuntMeleeState(),
      profile,
      1,
      "guard-break",
      { ...guardContext, targetTelegraphing: false },
    ).accepted,
    false,
  );
});

test("an accepted locked technique leaves its target untouched until the active hit", async () => {
  const melee = await meleePromise;
  const source = await readFile(
    new URL("../app/game/HuntCanvas.tsx", import.meta.url),
    "utf8",
  );
  const sourceFile = ts.createSourceFile(
    "HuntCanvas.tsx",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const declaration = sourceFile.statements.find(
    (statement) =>
      ts.isFunctionDeclaration(statement) &&
      statement.name?.text === "playerMeleeTechnique",
  );
  assert.ok(declaration, "playerMeleeTechnique must remain independently testable");
  const transpiled = ts.transpileModule(
    `${declaration.getText(sourceFile)}\nexport { playerMeleeTechnique };`,
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
      },
      fileName: "HuntCanvas-technique.ts",
      reportDiagnostics: true,
    },
  );
  const errors = (transpiled.diagnostics ?? []).filter(
    (diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error,
  );
  assert.deepEqual(errors, []);

  const compiled = { exports: {} };
  runInNewContext(transpiled.outputText, {
    module: compiled,
    exports: compiled.exports,
    equippedWeapon: () => ({ id: "wristblades" }),
    // This isolated legacy-blade harness selects no produced model; full model integration has native V275 coverage.
    weaponModelMeleeWeaponFor: hunterMeleeWeaponFor,
    selectedProducedArsenal: () => null,
    effectiveWeaponStats: () => ({}),
    resolveHunterWeaponAttack: () => ({
      staminaCost: 8,
      damage: profile.damage,
      cooldownSeconds: profile.cooldownSeconds,
      meleeReachPx: profile.reachPx,
      maxTargetHits: profile.maxTargetHits,
      noiseLoudness: profile.noiseLoudness,
      noiseRadius: profile.noiseRadius,
    }),
    effectiveArmorStats: () => ({ meleeDamageMultiplier: 1 }),
    huntMeleeStaminaMultiplier: melee.huntMeleeStaminaMultiplier,
    requestHuntMeleeTechniqueAttack: melee.requestHuntMeleeTechniqueAttack,
    forceDecloak: (state) => {
      state.player.cloaked = false;
    },
    // The cloak holds through an attack; a strike only makes it flicker.
    disturbCloak: (state, source) => {
      state.cloakDisturbances = [...(state.cloakDisturbances ?? []), source];
    },
    announce: () => undefined,
  });

  const target = {
    id: "prey-a",
    health: 10,
    maxHealth: 100,
    boss: false,
    telegraph: 0.19,
    pendingAttackId: "regular-melee",
    hitStunSeconds: 0,
    knockbackVelocityX: 75,
    velocityX: -110,
  };
  const targetBeforeRequest = structuredClone(target);
  const state = {
    phase: "active",
    player: {
      activeWeaponSlot: 0,
      weaponAmmo: [-1, -1],
      stamina: 100,
      melee: melee.createHuntMeleeState(),
      facing: 1,
      grounded: true,
      climbing: false,
      climbZoneId: null,
      cloaked: true,
    },
  };
  const loadout = {
    weaponIds: ["wristblades", "combistick"],
    armorId: "test",
  };
  const inventory = {
    weaponUpgrades: { wristblades: 0 },
    armorUpgrades: { test: 0 },
  };

  compiled.exports.playerMeleeTechnique(
    state,
    loadout,
    inventory,
    "execution",
    target,
  );

  assert.equal(
    state.player.melee.phase,
    "startup",
    "the technique request was accepted",
  );
  assert.ok(
    state.player.stamina < 100,
    "an accepted request pays its stamina cost",
  );
  assert.deepEqual(
    target,
    targetBeforeRequest,
    "startup must not cancel a telegraph, stop movement or grant hit stun",
  );
});

test("projection and execution reject bosses or invalid ranges and lock one vulnerable prey", async () => {
  const melee = await meleePromise;
  const base = {
    grounded: true,
    targetId: "prey-a",
    targetHealthRatio: 0.2,
    targetInRange: true,
    targetTelegraphing: false,
    targetIsBoss: false,
  };
  const thrown = melee.requestHuntMeleeTechniqueAttack(
    melee.createHuntMeleeState(),
    profile,
    1,
    "throw",
    base,
  );
  assert.equal(thrown.accepted, true);
  assert.equal(melee.currentHuntMeleeAttack(thrown.state).isThrow, true);
  assert.equal(melee.currentHuntMeleeAttack(thrown.state).maxTargetHits, 1);
  assert.equal(
    melee.requestHuntMeleeTechniqueAttack(
      melee.createHuntMeleeState(),
      profile,
      1,
      "throw",
      { ...base, targetIsBoss: true },
    ).accepted,
    false,
  );
  assert.equal(
    melee.requestHuntMeleeTechniqueAttack(
      melee.createHuntMeleeState(),
      profile,
      1,
      "throw",
      { ...base, targetInRange: false },
    ).accepted,
    false,
  );

  const execution = melee.requestHuntMeleeTechniqueAttack(
    melee.createHuntMeleeState(),
    profile,
    -1,
    "execution",
    base,
  );
  assert.equal(execution.accepted, true);
  assert.equal(melee.currentHuntMeleeAttack(execution.state).isExecution, true);
  assert.equal(execution.state.lockedTargetId, "prey-a");
  assert.equal(
    melee.requestHuntMeleeTechniqueAttack(
      melee.createHuntMeleeState(),
      profile,
      1,
      "execution",
      { ...base, targetHealthRatio: melee.HUNT_MELEE_EXECUTION_HEALTH_RATIO + 0.001 },
    ).accepted,
    false,
  );
  assert.equal(
    melee.requestHuntMeleeTechniqueAttack(
      melee.createHuntMeleeState(),
      profile,
      1,
      "execution",
      { ...base, targetHealthRatio: 0 },
    ).accepted,
    false,
  );
});

test("vertical projection launches once and lands exactly on its captured floor", async () => {
  const melee = await meleePromise;
  let reaction = melee.stepHuntMeleeVerticalReaction(
    { y: 500, velocityY: -250, restY: 500 },
    1 / 60,
  );
  assert.equal(reaction.active, true);
  assert.ok(reaction.state.y < 500);
  assert.ok(reaction.state.velocityY < 0);

  for (let frame = 0; frame < 120 && reaction.active; frame += 1) {
    reaction = melee.stepHuntMeleeVerticalReaction(reaction.state, 1 / 60);
  }
  assert.deepEqual(reaction, {
    state: { y: 500, velocityY: 0, restY: 500 },
    active: false,
  });

  const floorClamp = melee.stepHuntMeleeVerticalReaction(
    { y: 500, velocityY: 260, restY: 500 },
    1 / 60,
  );
  assert.deepEqual(floorClamp, {
    state: { y: 500, velocityY: 0, restY: 500 },
    active: false,
  });
});

test("parry has one early active window and a deterministic cooldown", async () => {
  const melee = await meleePromise;
  const requested = melee.requestHuntMeleeParry(melee.createHuntMeleeState());
  assert.equal(requested.accepted, true);
  assert.equal(requested.state.defensePhase, "parry");
  assert.equal(melee.canHuntMeleeParry(requested.state), true);
  assert.equal(melee.requestHuntMeleeParry(requested.state).accepted, false);
  const late = melee.stepHuntMeleeCombat(
    requested.state,
    melee.HUNT_MELEE_PARRY_ACTIVE_SECONDS + 0.01,
  ).state;
  assert.equal(melee.canHuntMeleeParry(late), false);

  const consumed = melee.consumeHuntMeleeParry(requested.state);
  assert.equal(consumed.defensePhase, "neutral");
  assert.equal(melee.canHuntMeleeParry(consumed), false);
  assert.equal(melee.requestHuntMeleeParry(consumed).accepted, false);
  const cooled = melee.stepHuntMeleeCombat(consumed, 0.6).state;
  assert.equal(melee.requestHuntMeleeParry(cooled).accepted, true);
});

test("a Wristblade riposte requires a live parry window and cannot strike another target", async () => {
  const melee = await meleePromise;
  const idle = melee.createHuntMeleeState();
  const parry = melee.requestHuntMeleeParry(idle).state;
  const start = (state, weapon = profile, targetId = "prey-a") =>
    melee.requestHuntMeleeRiposte(state, weapon, -1, targetId);
  assert.equal(start(idle).accepted, false);
  assert.equal(start(parry).accepted, false);
  assert.equal(melee.huntMeleePhaseLabel(parry), "PARADE");

  const missed = melee.stepHuntMeleeCombat(
    parry,
    melee.HUNT_MELEE_PARRY_ACTIVE_SECONDS + 0.01,
  ).state;
  assert.equal(start(melee.consumeHuntMeleeParry(missed, "prey-a")).accepted, false);

  const ready = melee.consumeHuntMeleeParry(parry, "prey-a");
  assert.equal(melee.huntMeleePhaseLabel(ready), "RIPOSTE PRÊTE");
  assert.equal(melee.consumeHuntMeleeParry(ready, "prey-b").riposte.targetId, "prey-a");
  assert.equal(start(ready, { ...profile, weaponId: "combistick" }).accepted, false);
  assert.equal(start(ready, profile, "prey-b").accepted, false);
  assert.equal(start(melee.cancelHuntMeleeAttack(ready)).accepted, false);
  assert.equal(
    start(melee.stepHuntMeleeCombat(ready, melee.HUNT_MELEE_RIPOSTE_WINDOW_SECONDS).state).accepted,
    false,
  );

  const restoredReady = melee.normalizeHuntMeleeState(JSON.parse(JSON.stringify(ready)));
  const request = start(restoredReady);
  assert.equal(request.started, true);
  assert.equal(request.state.riposte, null);
  assert.equal(request.state.facing, -1);
  assert.equal(request.state.lockedTargetId, "prey-a");
  assert.equal(melee.currentHuntMeleeAttack(request.state).damage, profile.damage * 1.5);
  assert.equal(melee.currentHuntMeleeAttack(request.state).isExecution, false);

  const active = advanceToActive(melee, request.state);
  assert.equal(melee.canHuntMeleeHitTarget(active, "prey-a"), true);
  assert.equal(melee.canHuntMeleeHitTarget(active, "prey-b"), false);
  assert.equal(melee.isHuntMeleeDodgeInvulnerable(active), false);
  const registered = melee.registerHuntMeleeTargetHit(active, "prey-a");
  const restoredHit = melee.normalizeHuntMeleeState(JSON.parse(JSON.stringify(registered)));
  assert.equal(melee.canHuntMeleeHitTarget(restoredHit, "prey-a"), false);
  assert.equal(melee.canHuntMeleeHitTarget(restoredHit, "prey-b"), false);
  assert.equal(start(restoredHit).accepted, false);

  const { riposte, ...legacyIdle } = ready;
  assert.equal(melee.normalizeHuntMeleeState(legacyIdle).riposte, null);
  assert.equal(melee.normalizeHuntMeleeState({ ...ready, riposte: { ...riposte, remainingSeconds: 0 } }).riposte, null);
});

test("the native hunt routes a successful parry through normal melee collision and hit registration", async () => {
  const melee = await meleePromise;
  const source = await readFile(new URL("../app/game/HuntCanvas.tsx", import.meta.url), "utf8");
  const sourceFile = ts.createSourceFile("HuntCanvas.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const names = ["resolvePlayerMeleeParry", "playerMelee", "updatePlayerMeleeCombat"];
  const declarations = names.map((name) => {
    const declaration = sourceFile.statements.find(
      (statement) => ts.isFunctionDeclaration(statement) && statement.name?.text === name,
    );
    assert.ok(declaration, name);
    return declaration.getText(sourceFile);
  });
  const transpiled = ts.transpileModule(
    `${declarations.join("\n")}\nexport { ${names.join(", ")} };`,
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } },
  );
  const compiled = { exports: {} };
  const messages = [];
  const hits = [];
  let barrier = false;
  runInNewContext(transpiled.outputText, {
    ...melee,
    module: compiled,
    exports: compiled.exports,
    ACHERON_VACUUM_MISSION: "special",
    equippedWeapon: () => ({ id: "wristblades" }),
    // This isolated legacy-blade harness selects no produced model; full model integration has native V275 coverage.
    weaponModelMeleeWeaponFor: hunterMeleeWeaponFor,
    selectedProducedArsenal: () => null,
    effectiveWeaponStats: () => ({}),
    effectiveArmorStats: () => ({ meleeDamageMultiplier: 1 }),
    resolveHunterWeaponAttack: () => ({ ...profile, meleeReachPx: profile.reachPx, staminaCost: 8 }),
    forceDecloak: (state) => { state.player.cloaked = false; },
    disturbCloak: (state, source) => { state.cloakDisturbances = [...(state.cloakDisturbances ?? []), source]; },
    huntStructuralBarrierV94: () => barrier,
    // No shell lies on the ground here; its own contacts are covered by biomask-ground-*.
    huntGroundBiomaskColliderV4: () => null,
    biomaskGroundRectContactV5,
    calculateLineOfSightOcclusion,
    damageEnemy: (_state, _mission, enemy, damage, sourceKind) => {
      hits.push({ id: enemy.id, damage, sourceKind });
    },
    queueSound: () => undefined,
    emitNoise: () => undefined,
    announce: (_state, message) => { messages.push(message); },
  });

  const loadout = { armorId: "test" };
  const inventory = { weaponUpgrades: { wristblades: 1 }, armorUpgrades: { test: 0 } };
  const mission = { id: "ordinary" };
  const attacker = {
    id: "attacker", x: 278, y: 300, width: 36, height: 68, alive: true,
    active: true, hitStunSeconds: 0, hitFlash: 0, attackCooldown: 0,
  };
  const state = {
    phase: "active",
    boss: { active: false, alive: false },
    enemies: [{ ...attacker, id: "bystander" }, attacker],
    world: { platforms: [], covers: [] },
    brokenPillarIds: new Set(),
    player: {
      x: 200, y: 280, width: 72, height: 116, stamina: 100, facing: -1,
      grounded: true, cloaked: true, activeWeaponSlot: 0, weaponAmmo: [-1, -1],
      melee: melee.requestHuntMeleeParry(melee.createHuntMeleeState()).state,
    },
  };

  assert.equal(compiled.exports.resolvePlayerMeleeParry(state, attacker), true);
  assert.equal(state.player.melee.riposte.targetId, attacker.id);
  assert.equal(compiled.exports.resolvePlayerMeleeParry(state, state.enemies[0]), false);
  assert.deepEqual(hits, []);
  compiled.exports.playerMelee(state, mission, loadout, inventory);
  assert.equal(state.player.melee.actionKind, "riposte");
  assert.equal(state.player.facing, 1);
  assert.equal(state.player.stamina, 100 - 8 * melee.huntMeleeStaminaMultiplier("riposte"));
  assert.equal(state.player.cloaked, true, "a riposte no longer drops the cloak");
  assert.deepEqual(state.cloakDisturbances, ["melee"], "the blade strike makes the cloak flicker");
  assert.deepEqual(hits, [], "starting a riposte must never damage immediately");
  const paidStamina = state.player.stamina;
  compiled.exports.playerMelee(state, mission, loadout, inventory);
  assert.equal(state.player.stamina, paidStamina, "a rejected follow-up spends no stamina");
  assert.equal(state.player.melee.actionKind, "riposte");

  barrier = true;
  compiled.exports.updatePlayerMeleeCombat(state, mission, state.player.melee.phaseRemainingSeconds, false);
  assert.deepEqual(hits, [], "an obstruction blocks the attack even after a successful parry");
  barrier = false;
  state.world.covers = [{ id: "riposte-cover", x: 274, y: 280, width: 2, height: 116, protection: 1 }];
  compiled.exports.updatePlayerMeleeCombat(state, mission, 0.005, false);
  assert.deepEqual(hits, [], "a protective cover also blocks a riposte through the actual occlusion helper");
  state.world.covers = [];
  compiled.exports.updatePlayerMeleeCombat(state, mission, 0.01, false);
  compiled.exports.updatePlayerMeleeCombat(state, mission, 0.01, false);
  assert.deepEqual(hits, [{ id: "attacker", damage: profile.damage * 1.5, sourceKind: "melee" }]);
  assert.ok(messages.includes("Riposte des lames réussie."));
});

test("dodge exposes only an opening invulnerability window and directional movement", async () => {
  const melee = await meleePromise;
  const requested = melee.requestHuntMeleeDodge(melee.createHuntMeleeState(), -1);
  assert.equal(requested.accepted, true);
  assert.equal(requested.state.defensePhase, "dodge");
  assert.equal(melee.isHuntMeleeDodgeInvulnerable(requested.state), true);
  assert.ok(melee.huntMeleeDodgeVelocity(requested.state) < 0);
  assert.equal(melee.requestHuntMeleeAttack(requested.state, profile, 1).accepted, false);

  const late = melee.stepHuntMeleeCombat(
    requested.state,
    melee.HUNT_MELEE_DODGE_INVULNERABILITY_SECONDS + 0.01,
  ).state;
  assert.equal(melee.isHuntMeleeDodgeInvulnerable(late), false);
  assert.ok(melee.huntMeleeDodgeVelocity(late) < 0);

  const recovered = melee.stepHuntMeleeCombat(late, 0.5).state;
  assert.equal(recovered.defensePhase, "neutral");
  assert.equal(melee.huntMeleeDodgeVelocity(recovered), 0);
  assert.equal(melee.requestHuntMeleeDodge(recovered, 1).accepted, true);
});

test("V1 saves migrate to light combat and malformed locked techniques fail closed", async () => {
  const melee = await meleePromise;
  const v1 = startAttack(melee);
  const { actionKind, lockedTargetId, defensePhase, defenseRemainingSeconds,
    defenseCooldownSeconds, dodgeDirection, parryConsumed, ...legacy } = v1;
  void actionKind;
  void lockedTargetId;
  void defensePhase;
  void defenseRemainingSeconds;
  void defenseCooldownSeconds;
  void dodgeDirection;
  void parryConsumed;
  const migrated = melee.normalizeHuntMeleeState(legacy);
  assert.equal(migrated.actionKind, "light");
  assert.equal(migrated.defensePhase, "neutral");

  const malformed = melee.normalizeHuntMeleeState({
    ...v1,
    actionKind: "execution",
    lockedTargetId: null,
  });
  assert.equal(malformed.phase, "idle");

  const run = () => {
    let state = melee.createHuntMeleeState();
    state = melee.requestHuntMeleeDodge(state, 1).state;
    for (let frame = 0; frame < 80; frame += 1) {
      state = melee.stepHuntMeleeCombat(state, 1 / 60).state;
      if (frame === 35) {
        state = melee.requestHuntMeleeTechniqueAttack(
          state,
          profile,
          1,
          "heavy",
          { grounded: true },
        ).state;
      }
    }
    return state;
  };
  assert.deepEqual(run(), run());
});

test("HuntCanvas wires every advanced technique to contextual controls and hit resolution", async () => {
  const source = await readFile(
    new URL("../app/game/HuntCanvas.tsx", import.meta.url),
    "utf8",
  );
  for (const marker of [
    "requestHuntMeleeTechniqueAttack(",
    "requestHuntMeleeParry(",
    "requestHuntMeleeDodge(",
    "resolvePlayerMeleeParry(state, enemy)",
    "resolvePlayerMeleeParry(state, boss)",
    "stepHuntMeleeVerticalReaction(",
    "enemy.knockbackVelocityY =",
    '"aerial",',
    '"guard-break",',
    '"throw",',
    '"execution",',
    "HUNT_MELEE_EXECUTION_HEALTH_RATIO",
    "lourde, brise-garde ou exécution contextuelle",
    "projection rapprochée",
  ]) {
    assert.ok(source.includes(marker), `missing advanced hunt integration: ${marker}`);
  }
});

test("a queued weapon switch starts its own chain, including after a checkpoint", async () => {
  const m = await meleePromise;
  function queue(state, next) {
    const spec = m.currentHuntMeleeAttack(state);
    const elapsed = state.phaseRemainingSeconds + spec.activeSeconds + spec.recoverySeconds - .02;
    state = m.stepHuntMeleeCombat(state, elapsed).state;
    const input = m.requestHuntMeleeAttack(state, next, -1);
    assert.ok(input.accepted && !input.started);
    const restored = m.normalizeHuntMeleeState(JSON.parse(JSON.stringify(input.state)));
    return m.stepHuntMeleeCombat(restored, restored.phaseRemainingSeconds);
  }
  const second = queue(startAttack(m), profile).state;
  assert.equal(second.comboIndex, 1);
  for (const [next, index, multiplier] of [
    [{ ...profile, weaponId: 'heavy-melee', modelId: 'viking-battle-axe-phg' }, 0, .84],
    [{ ...profile, weaponId: 'sword', modelId: 'exalted-dual-swords-phg' }, 0, 1],
    [profile, 2, 1.38],
  ]) {
    const { state, startedComboIndexes } = queue(second, next);
    assert.deepEqual(startedComboIndexes, [index]);
    assert.equal(state.comboIndex, index);
    assert.equal(state.profile.weaponId, next.weaponId);
    assert.equal(state.facing, -1);
    assert.equal(state.actionSequence, 3);
    assert.equal(m.currentHuntMeleeAttack(state).damage, profile.damage * multiplier);
  }
});
