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
  export {makeGameState, executeBossAttack, captureCheckpoint, serializeActiveHuntCheckpoint,
    deserializeActiveHuntCheckpoint, restoreCheckpoint, isValidSerializedHuntProjectile};
  export {defaultSave} from './save';
  export {MISSION_BY_ID} from './data';
  export {huntProjectileVisionV276} from './systems/huntWeaponEffectsV276';
  export function decodeNativeWeaponEffectV276(text) { return deserializeActiveHuntCheckpoint(JSON.parse(text)); }
`, resolveDir: root + "app/game", loader: "tsx" }, bundle: true, write: false, format: "cjs", platform: "node",
  jsx: "automatic", loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime", "react-dom"], logLevel: "silent" });
const loaded = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: loaded, exports: loaded.exports, require: createRequire(import.meta.url),
  TextEncoder, TextDecoder, document: { hidden: false, hasFocus: () => true }, navigator: { getGamepads: () => [] } });
const m = loaded.exports;
const plain = value => JSON.parse(JSON.stringify(value));
function nativePlasmaShot() {
  const save = m.defaultSave("2026-12-09T12:00:00.000Z");
  const mission = Object.values(m.MISSION_BY_ID).find(value => value.boss.attacks.some(attack => attack.behavior === "plasma"));
  assert.ok(mission, "the production campaign contains the Bad Blood's authored plasma attack");
  const attack = mission.boss.attacks.find(value => value.behavior === "plasma");
  const state = m.makeGameState(mission, save.loadout, save.inventory, "hunter", save.appearance, false, false, 1, save.exploration);
  state.phase = "target"; state.boss.active = true;
  m.executeBossAttack(state, mission, "hunter", attack.id, 1);
  return { state, mission, shot: state.projectiles.at(-1) };
}

test("the real authored boss attack tags its plasma without inventing a player weapon", () => {
  const { state, mission, shot } = nativePlasmaShot();
  assert.equal(shot.hostile, true); assert.equal(shot.source, "boss"); assert.equal(shot.weaponId, null);
  assert.equal(shot.payloadV276, "plasma"); assert.equal(m.huntProjectileVisionV276(shot).material, "plasma");
  assert.equal(m.huntProjectileVisionV276({ ...shot, color: "#001199" }).material, "plasma");
  const disc = mission.boss.attacks.find(attack => attack.behavior === "disc");
  assert.ok(disc); m.executeBossAttack(state, mission, "hunter", disc.id, 1);
  assert.equal(state.projectiles.at(-1).payloadV276, undefined);
  assert.equal(m.huntProjectileVisionV276(state.projectiles.at(-1)).material, "metal");
});

test("native save/resume preserves hostile plasma while legacy and malformed fields stay bounded", () => {
  const { state, shot } = nativePlasmaShot();
  const checkpoint = m.captureCheckpoint(state, "resume");
  const encoded = m.serializeActiveHuntCheckpoint(checkpoint, 0);
  assert.ok(encoded, "the real checkpoint codec accepts the authored payload");
  const decoded = m.decodeNativeWeaponEffectV276(JSON.stringify(encoded)); assert.ok(decoded);
  const resumed = m.restoreCheckpoint(state, decoded.checkpoint, "resume");
  const restored = resumed.projectiles.find(projectile => projectile.id === shot.id);
  assert.deepEqual(plain(restored), plain(shot));
  assert.equal(m.huntProjectileVisionV276(restored).material, "plasma");
  const legacy = { ...shot }; delete legacy.payloadV276;
  assert.equal(m.isValidSerializedHuntProjectile(legacy), true);
  assert.equal(m.isValidSerializedHuntProjectile({ ...shot, payloadV276: "invented" }), false);
  assert.equal(m.isValidSerializedHuntProjectile({ ...shot, hostile: false }), false);
  assert.equal(m.isValidSerializedHuntProjectile({ ...shot, source: "enemy" }), false);
  assert.equal(m.isValidSerializedHuntProjectile({ ...shot, weaponId: "sword" }), false);
});
