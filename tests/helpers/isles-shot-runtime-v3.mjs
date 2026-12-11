import { build } from "esbuild";
import { readFile } from "node:fs/promises";

const bundle = await build({ stdin: { contents: `
  export * from './app/game/isles/islesShotContactV3';
  export * from './app/game/isles/islesPeopleV1';
  export * from './app/game/isles/islesFreeHuntV1';
  export * from './app/game/isles/islesReverseHuntV1';
  export * from './app/game/isles/islesMapV1';
  export * from './app/game/isles/islesMovementV1';
  export * from './app/game/isles/islesWorldGenV1';
  export * from './app/game/isles/islesSaveV1';
  export * from './app/game/isles/islesBiomaskV1';
  export * from './app/game/isles/islesEquipmentV268';
  export * from './app/game/isles/islesGroundMaskGeometryV5';
  export * from './app/game/isles/islesBiomaskSfxV4';
  export * from './app/game/isles/islesBiomaskSfxProtocolV4';
  export * from './app/game/isles/islesLocalGroundMaskAudioV5';
  export * from './app/game/systems/biomaskLifecycleV1';
`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
export const R = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const json = async name => JSON.parse(await readFile(`app/game/data/${name}.json`, "utf8"));
export const [tuning, freeRules, freeSource, reverseRules, reverseSource, living] = await Promise.all([
  json("islesTuningV1"), json("islesFreeHuntV1"), json("islesVerdantWorldV1"),
  json("islesReverseHuntV1"), json("islesMapVerdantV1"), json("islesLivingWorldV1"),
]);
export const T = { movement: tuning.movement, cloak: tuning.cloak };
export const idleFree = { ...R.NO_MOVE_INPUT_V1, strike: false, plasma: false, trophyHeld: false, interact: false };
export const idleReverse = { ...R.NO_MOVE_INPUT_V1, strike: false, plasma: false, trophyHeld: false, selfDestruct: false, acceptDuel: false };
export const flatMap = () => R.parseIslesMapV1({ id: "shot-test", name: "Contact geometry test", seed: 1,
  legend: { ".": { kind: "grass", height: 0 } }, rows: Array.from({ length: 32 }, () => ".".repeat(32)), markers: {} }, 2);
let cachedWorld;
export const freeWorld = () => cachedWorld ??= R.generateIslesWorldV1(freeSource, 2);

/** Use a real human already created by the authored free-hunt population.
 * Tests only isolate/position it; the production combat loop performs the shot. */
export function freeShotFixture(seed = 1, points) {
  const world = freeWorld(), state = R.createFreeHuntV1(world, freeRules, T, R.defaultIslesProfileV1(), 7);
  const shooter = state.npcs.find(npc => npc.role === "human" && npc.armed && npc.unique === "bounty");
  if (!shooter) throw new Error("The authored free-hunt bounty must be present");
  const hunter = points?.hunter ?? { x: state.player.actor.x, y: 0, z: state.player.actor.z };
  const origin = points?.shooter ?? { x: hunter.x, z: hunter.z + 8 };
  Object.assign(state.player.actor, hunter, { facing: 0, cloaked: false, grounded: true, climbing: false, swimming: false, vx: 0, vy: 0, vz: 0 });
  Object.assign(shooter, origin, { facing: Math.atan2(hunter.x - origin.x, hunter.z - origin.z), state: "combat", fireTimer: 0,
    seeing: 9, lastSawAt: state.time, lastSeen: { x: hunter.x, z: hunter.z }, reported: state.time,
    timer: 99, path: [], pathKey: "contact-test", moving: false, running: false });
  state.npcs = [shooter]; state.popTimer = 999; state.rng = seed;
  const contacts = [];
  state.mitigateDamageV268 = (amount, id, contact) => { contacts.push({ amount, id, contact }); return amount; };
  return { state, shooter, contacts, world,
    step(dt = 1 / 60) { return R.stepFreeHuntV1(state, idleFree, world, freeRules, T, dt); } };
}
