import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(root + "app/game/HuntCanvas.tsx", "utf8");
const bundle = await build({ stdin: { contents: source.replace("export default function HuntCanvas", "function HuntCanvas") + `
  export {makeGameState, playerMeleeTechnique, updatePlayerMeleeCombat, updateRegularEnemy, updateBoss,
    stepGame, captureCheckpoint, serializeActiveHuntCheckpoint, deserializeActiveHuntCheckpoint, restoreCheckpoint};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export {ECOLOGY_V8_ENEMIES} from './ecologyV8';
  export {ecologyV8RuntimeProfile} from './ecologyEncounterV8';
  export function decodeReactionCheckpointJson(serialized) { return deserializeActiveHuntCheckpoint(JSON.parse(serialized)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const groundEnemy = m.ECOLOGY_V8_ENEMIES.find(enemy => m.ecologyV8RuntimeProfile(enemy).mobility === "ground");
const flyingEnemy = m.ECOLOGY_V8_ENEMIES.find(enemy => m.ecologyV8RuntimeProfile(enemy).mobility === "flying");
assert.ok(groundEnemy); assert.ok(flyingEnemy);

function fixture({ direction = 1, boss = false, elevation = 0, flying = false } = {}) {
  const save = m.defaultSave("2026-12-08T12:00:00.000Z"), mission = m.MISSION_BY_ID["jungle-vey"];
  save.loadout.weaponIds = ["wristblades", "plasma-caster"];
  save.appearance.producedArsenalSelections = { wristblades: "jungle-wrist-blades" };
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  state.world = { ...state.world, platforms: [], covers: [], hazards: [], climbables: [] };
  Object.assign(state.player, { x: 1000, y: state.world.floorY - state.player.height - elevation,
    activeWeaponSlot: 0, facing: direction, grounded: true, stamina: state.player.maxStamina });
  const target = boss ? state.boss : state.enemies[0];
  Object.assign(target, { active: true, alive: true, health: 500, maxHealth: 500, scanned: true,
    archetype: (flying ? flyingEnemy : groundEnemy).id,
    x: direction > 0 ? state.player.x + state.player.width + 2 : state.player.x - target.width - 2,
    y: state.world.floorY - target.height - elevation, moveSpeed: 0, damage: 0, attackCooldown: 1000,
    patrolLeft: 0, patrolRight: state.world.width - target.width, restrainedUntil: 0,
    hitStunSeconds: 0, knockbackVelocityX: 0, knockbackVelocityY: 0, waveActivationAt: null });
  target.knockbackRestY = target.y;
  state.enemies = boss ? [] : [target];
  if (!boss) state.boss.active = false;
  state.insertion.patrolIds = []; state.insertion.alertedIds = [];
  return { save, mission, state, target, boss, direction };
}

function launch(f) {
  // Bosses cannot be thrown: their real heavy-hit reaction uses the authored reduced impulse.
  m.playerMeleeTechnique(f.state, f.save.loadout, f.save.inventory, f.boss ? "heavy" : "throw", f.target, f.save.appearance);
  assert.equal(f.state.player.melee.phase, "startup", "the real contextual technique is accepted");
  m.updatePlayerMeleeCombat(f.state, f.mission, f.state.player.melee.phaseRemainingSeconds + 0.001, false);
  assert.ok(f.target.health < 500, "damage comes from a real blade contact");
  assert.ok(f.target.knockbackVelocityY < 0, "the contact, not the fixture, produces the vertical impulse");
  f.healthAfterContact = f.target.health;
}

function react(f, delta = 1 / 60) {
  if (f.boss) m.updateBoss(f.state, f.mission, "hunter", delta);
  else m.updateRegularEnemy(f.state, f.target, f.mission, delta);
  assert.equal(f.target.health, f.healthAfterContact, "reaction movement never repeats impact damage");
}

test("real blade projections and boss heavy hits stop under a solid ceiling, while a one-way underside remains passable", () => {
  for (const boss of [false, true]) for (const direction of [1, -1]) for (const collision of ["solid", "one-way"])
    for (const delta of [1 / 60, 0.05]) {
    const f = fixture({ boss, direction });
    const initialY = f.target.y;
    const ceiling = { id: "reaction-ceiling", x: f.target.x - 250, y: initialY - 1.2,
      width: 600, height: 1, collision };
    f.state.world.platforms = [ceiling];
    launch(f);
    const beforeZeroTick = plain(f.target);
    react(f, 0);
    assert.deepEqual(plain(f.target), beforeZeroTick, "zero time preserves the complete reaction state");
    react(f, delta);
    const label = `${boss ? "boss-heavy" : "prey-throw"}:${direction}:${collision}:${delta}`;
    if (collision === "solid") {
      assert.ok(Math.abs(f.target.y - (ceiling.y + ceiling.height)) < 1e-6,
        `${label}: stop at the underside; observed y=${f.target.y}, underside=${ceiling.y + ceiling.height}`);
      assert.equal(f.target.knockbackVelocityY, 0, `${label}: upward velocity stops on contact`);
      react(f);
      assert.ok(f.target.y > ceiling.y + ceiling.height, `${label}: gravity resumes after the ceiling contact`);
    } else assert.ok(f.target.y < ceiling.y + ceiling.height - 0.1, `${label}: one-way geometry has no blocking underside`);
    assert.ok(f.target.knockbackVelocityX * direction > 0, `${label}: a ceiling does not erase the free lateral impulse`);
  }
});

test("a throw passes upward through a thin one-way ledge and lands on its top, without snapping back to its old floor", () => {
  for (const direction of [1, -1]) {
    const f = fixture({ direction });
    const ledge = { id: "one-way-catch", x: f.target.x - 250, y: f.target.y + f.target.height - 12,
      width: 600, height: 1, collision: "one-way" };
    f.state.world.platforms = [ledge]; launch(f);
    let roseAboveTop = false, landed = false;
    for (let frame = 0; frame < 90; frame++) {
      react(f);
      roseAboveTop ||= f.target.y + f.target.height < ledge.y - 0.1;
      if (roseAboveTop && f.target.knockbackVelocityY === 0) {
        assert.ok(Math.abs(f.target.y + f.target.height - ledge.y) < 1e-6,
          `the first descending contact lands on the ledge; feet=${f.target.y + f.target.height}, top=${ledge.y}`);
        landed = true; break;
      }
    }
    assert.equal(roseAboveTop, true); assert.equal(landed, true);
    assert.equal(f.target.knockbackRestY, ledge.y - f.target.height);
    for (let frame = 0; frame < 6; frame++) react(f);
    assert.equal(f.target.y, ledge.y - f.target.height, "subsequent reaction frames retain the new support");
    f.state.world.platforms = [];
    react(f);
    assert.ok(f.target.y > ledge.y - f.target.height, "removing the support during the reaction resumes the fall");
    for (let frame = 0; frame < 90 && f.target.knockbackVelocityY !== 0; frame++) react(f);
    assert.equal(f.target.y + f.target.height, f.state.world.floorY, "the global floor becomes the last actual support");
  }
});

test("grounded prey and bosses pushed off an elevated support descend onto the first lower solid or one-way platform", () => {
  for (const boss of [false, true]) for (const direction of [1, -1]) for (const collision of ["solid", "one-way"]) {
    const f = fixture({ boss, direction, elevation: 180 });
    const initialY = f.target.y;
    const oldSupport = { id: "departure-edge", x: direction > 0 ? f.target.x : f.target.x + f.target.width - 2,
      y: initialY + f.target.height, width: 2, height: 4, collision: "solid" };
    const nextSupport = { id: "lower-first", x: f.target.x - 180, y: oldSupport.y + 55,
      width: 500, height: 1, collision };
    f.state.world.platforms = [{ ...nextSupport, id: "farther-listed-first", y: nextSupport.y + 40 }, oldSupport, nextSupport];
    launch(f);
    let landed = false;
    for (let frame = 0; frame < 150; frame++) {
      react(f, frame % 2 ? 1 / 60 : 0.05);
      if (f.target.knockbackVelocityY === 0 && f.target.y > initialY + 1) { landed = true; break; }
    }
    assert.equal(landed, true, `${boss ? "boss" : "prey"}:${direction}:${collision}: the old altitude must not become an invisible floor`);
    assert.ok(Math.abs(f.target.y + f.target.height - nextSupport.y) < 1e-6, "the nearest lower support wins, independent of list order");
    assert.equal(f.target.knockbackRestY, nextSupport.y - f.target.height);
    assert.ok(f.target.y + f.target.height < f.state.world.floorY, "the global floor cannot steal an elevated landing");
  }
});

test("a flying species returns to its captured flight altitude after the real projection, including a ceiling contact", () => {
  for (const ceilingPresent of [false, true]) {
    const f = fixture({ elevation: 180, flying: true }), restY = f.target.y;
    if (ceilingPresent) f.state.world.platforms = [{ id: "flight-ceiling", x: f.target.x - 250,
      y: restY - 2, width: 600, height: 1, collision: "solid" }];
    launch(f);
    let returned = false;
    for (let frame = 0; frame < 90; frame++) {
      react(f);
      if (ceilingPresent) assert.ok(f.target.y >= restY - 1 - 1e-6, "a flying target also respects the ceiling");
      if (f.target.knockbackVelocityY === 0 && Math.abs(f.target.y - restY) < 1e-6) { returned = true; break; }
    }
    assert.equal(returned, true); assert.equal(f.target.knockbackRestY, restY);
    assert.ok(f.target.y + f.target.height < f.state.world.floorY, "the flight contract is not converted into ground gravity");
  }
});

test("a real diagonal projection can meet both a wall and a ceiling in the same frame without crossing either face", () => {
  for (const boss of [false, true]) for (const direction of [1, -1]) {
    const f = fixture({ boss, direction });
    const wall = { id: "reaction-wall", x: direction > 0 ? f.target.x + f.target.width + 0.2 : f.target.x - 1.2,
      y: 0, width: 1, height: f.state.world.floorY, collision: "solid" };
    const ceiling = { id: "reaction-ceiling", x: f.target.x - 250, y: f.target.y - 1.2,
      width: 600, height: 1, collision: "solid" };
    f.state.world.platforms = [wall, ceiling];
    launch(f); react(f, 0.05);
    assert.ok(Math.abs(f.target.x - (direction > 0 ? wall.x - f.target.width : wall.x + wall.width)) < 1e-6,
      "the combined sweep stops the lateral body at the near wall face");
    assert.ok(Math.abs(f.target.y - (ceiling.y + ceiling.height)) < 1e-6, "the remaining rise stops under the ceiling");
    assert.equal(f.target.knockbackVelocityX, 0); assert.equal(f.target.knockbackVelocityY, 0);
    react(f);
    assert.ok(f.target.y > ceiling.y + ceiling.height, "the corner does not suspend gravity after the collision");
  }
});

test("the actual mid-projection checkpoint retains its vertical impulse, pauses it and resumes with independent state", () => {
  const f = fixture(); launch(f);
  for (let frame = 0; frame < 3; frame++) react(f);
  assert.ok(f.target.knockbackVelocityY < 0);
  const expected = plain(f.target);
  const checkpoint = m.captureCheckpoint(f.state, "resume");
  const decoded = m.decodeReactionCheckpointJson(JSON.stringify(m.serializeActiveHuntCheckpoint(checkpoint, 0)));
  assert.ok(decoded, "the real checksum and semantic decoder accept the ongoing reaction");
  const resumed = m.restoreCheckpoint(f.state, decoded.checkpoint, "resume");
  assert.deepEqual(plain(resumed.enemies[0]), expected);
  assert.equal(resumed.paused, true);
  const input = { pressed: new Set(), keyboardHeld: new Set(), touchHeld: new Set(), gamepadHeld: new Set(),
    previousGamepadButtons: [], activeGamepadIndex: null, gamepadNeedsNeutral: true,
    gamepadDialogActions: [], pointerScreen: null };
  m.stepGame(resumed, f.mission, f.save.loadout, f.save.inventory, f.save.appearance, "hunter", input, 1, () => {});
  assert.deepEqual(plain(resumed.enemies[0]), expected, "paused simulation cannot advance a reaction");
  resumed.paused = false;
  const resumedFixture = { ...f, state: resumed, target: resumed.enemies[0] };
  react(resumedFixture);
  assert.ok(resumedFixture.target.y < expected.y, "the restored upward impulse continues");
  assert.deepEqual(plain(checkpoint.enemies[0]), expected, "resuming cannot mutate the captured target");
  assert.deepEqual(plain(decoded.checkpoint.enemies[0]), expected, "the decoder also owns independent state");
});
