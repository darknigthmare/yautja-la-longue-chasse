// Hunt code (campaign): defenceless humans and cloak flicker on attack.
// Source: BIBLE_DE_CAMPAGNE.md, « Honneur, Bad Blood et Enforcer » › « Les infractions », « Économie chiffrée ».
import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const bundled = await build({
  stdin: {
    contents: `export * from "./app/game/systems/huntCodeV1";
export { HUNT_HONOR_CODE, CODEX_ENTRY_BY_ID, MISSIONS } from "./app/game/data";
export { evaluateMissionHonorRules } from "./app/game/honorRules";
export { ECOLOGY_V8_ENEMIES } from "./app/game/ecologyV8";
export { INFRACTION_KINDS_V147 } from "./app/game/systems/honorTribunalV147";`,
    resolveDir: process.cwd(), loader: "ts",
  },
  bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent",
});
const H = await import("data:text/javascript;base64," + Buffer.from(bundled.outputFiles[0].text).toString("base64"));
const CODE = H.HUNT_HONOR_CODE;
const human = (more = {}) => ({ kind: "human", archetype: "nivalis-k--ice-salvager", boss: false, ...more });

test("hunt code data: penalty, tribunal kind and flicker come from data", () => {
  assert.ok(CODE.defenselessKill.violationPenalty > 0);
  assert.equal(CODE.defenselessKill.condition, "no-defenseless-kill");
  assert.ok(H.INFRACTION_KINDS_V147.includes(CODE.infractionKind));
  assert.ok(CODE.cloakDisturbance.seconds > 0 && CODE.cloakDisturbance.seconds < 1);
  assert.ok(CODE.cloakDisturbance.visibility > 0 && CODE.cloakDisturbance.visibility < 1);
  assert.deepEqual([...CODE.cloakDisturbance.rangedWeaponIds], ["plasma-caster"]);
});

test("an armed human is prey; an unarmed, disarmed or surrendered one is not", () => {
  assert.equal(H.isDefenselessHumanV1(human(), CODE), false);
  assert.equal(H.isDefenselessHumanV1(human({ disarmed: true }), CODE), true);
  assert.equal(H.isDefenselessHumanV1(human({ surrendered: true }), CODE), true);
  assert.equal(H.isDefenselessHumanV1(human(), { unarmedHumanEnemyIds: ["nivalis-k--ice-salvager"] }), true);
  assert.equal(H.isDefenselessHumanV1(human({ boss: true, surrendered: true }), CODE), false, "a boss is never defenceless");
  assert.equal(H.isDefenselessHumanV1({ kind: "beast", archetype: "x", boss: false, disarmed: true }, CODE), false);
});

test("a defenceless kill is a violation named for the tribunal and costs the data penalty", () => {
  const violation = H.defenselessKillViolationV1("enemy-7", CODE);
  assert.deepEqual(violation, {
    id: `infraction:${CODE.infractionKind}:enemy-7`,
    label: `Code rompu : ${CODE.defenselessKill.label}`,
    value: -CODE.defenselessKill.violationPenalty,
    kind: "violation",
  });
  const mission = { ...H.MISSIONS[0], honorRules: [CODE.defenselessKill] };
  const facts = { completedObjectiveIds: new Set(), targetScannedBeforeStrike: false, plasmaUsedOnRegularPrey: false,
    environmentalArmorBreaks: 0, duelViolated: false, purgeStopped: false, secondWindUsed: false };
  assert.equal(H.evaluateMissionHonorRules(mission, { ...facts, defenselessKills: 0 })[0].honored, true);
  assert.equal(H.evaluateMissionHonorRules(mission, { ...facts, defenselessKills: 1 })[0].value, -CODE.defenselessKill.violationPenalty);
});

test("ecology V8: the three former tool-only humans now carry a weapon", () => {
  const byName = Object.fromEntries(H.ECOLOGY_V8_ENEMIES.map((enemy) => [enemy.name, enemy]));
  assert.match(byName["Exobiologiste de terrain"].behavior, /pistolet/);
  assert.match(byName["Prospectrice cryogénique"].behavior, /pistolet/);
  assert.match(byName["Mineur de silice"].behavior, /fusil/);
  for (const id of CODE.unarmedHumanEnemyIds) assert.ok(H.ECOLOGY_V8_ENEMIES.some((enemy) => enemy.id === id), id);
});

test("cloak on attack: blades and the shoulder cannon flicker it briefly, other shots leave it intact", () => {
  assert.equal(H.cloakDisturbanceSecondsV1("melee", CODE), CODE.cloakDisturbance.seconds);
  assert.equal(H.cloakDisturbanceSecondsV1("plasma-caster", CODE), CODE.cloakDisturbance.seconds);
  assert.equal(H.cloakDisturbanceSecondsV1("smart-disc", CODE), 0);
  assert.equal(H.cloakDisturbanceSecondsV1("yautja-bow", CODE), 0);
  const half = CODE.cloakDisturbance.seconds / 2;
  assert.equal(H.stepCloakDisturbanceV1(CODE.cloakDisturbance.seconds, half), half);
  assert.equal(H.stepCloakDisturbanceV1(half, 1), 0);
  assert.equal(H.cloakDisturbanceVisibilityV1(half, CODE), CODE.cloakDisturbance.visibility);
  assert.equal(H.cloakDisturbanceVisibilityV1(0, CODE), 0);
  const codex = H.CODEX_ENTRY_BY_ID["cloaking-device"].text;
  assert.doesNotMatch(codex, /cède au moment d'attaquer/);
  assert.match(codex, /canon d'épaule/);
  assert.match(codex, /eau/);
});

test("armour-break pillars: campaign ice ids always count; a breakable cover counts only in a hosted custom level", () => {
  const cover = (id, destructible) => ({ id, x: 0, y: 0, width: 80, height: 200, routeId: "ground", protection: 0.9, approach: "either", destructible });
  assert.equal(H.isArmorBreakPillarV1(cover("i-pillar-left", true), false), true);
  assert.equal(H.isArmorBreakPillarV1(cover("feature-i-nest-pillar", true), false), true);
  assert.equal(H.isArmorBreakPillarV1(cover("i-pillar-left", true), true), true);
  assert.equal(H.isArmorBreakPillarV1(cover("homeworld-hunt-ash-marches-1-s4-pillar-0", true), true), true);
  // Campaign ice behaviour is unchanged: another breakable cover there is not a pillar.
  assert.equal(H.isArmorBreakPillarV1(cover("i-ice-crate", true), false), false);
  assert.equal(H.isArmorBreakPillarV1(cover("homeworld-hunt-ash-marches-1-s0-block-0", false), true), false);
});
