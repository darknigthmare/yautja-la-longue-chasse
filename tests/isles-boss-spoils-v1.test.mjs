import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {build} from "esbuild";

// Match the production bundler's extensionless TypeScript/JSON imports, as the other Isles suites do.
const bundle=await build({stdin:{contents:`export * from './app/game/isles/islesTrophyV1';
export * from './app/game/isles/islesSaveV1'; export * from './app/game/isles/islesBossSpoilsV1';`,resolveDir:process.cwd()},
  bundle:true,write:false,platform:"node",format:"esm",logLevel:"silent"});
const {createIslesTrophyStateV1,deliverIslesTrophiesV1,dropIslesTrophiesV1,islesTrophyTargetV1,stepIslesTrophyV1,
  defaultIslesProfileV1,migrateIslesProfileV1,loadIslesProfileV1,saveIslesProfileV1,
  clearDeliveredIslesBossSpoilsV1,openExpiredIslesBossSpoilsV1,registerIslesBossSpoilKillsV1,rememberIslesBossSpoilV1,restoreIslesBossSpoilsV1,visibleIslesBossSpoilsV1}
  =await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));

const read = name => readFile("app/game/data/" + name + ".json", "utf8").then(JSON.parse);
const [bossRules, free] = await Promise.all([read("islesBossesV1"), read("islesFreeHuntV1")]);
const rules = {...free.trophy, deliveredBonus: free.honor.deliveredBonus};
const kost = {x: 8939.2, y: -4, z: 49325.5};
const glacier = {x: 4911, y: 412, z: 9250};
const receipt = {kind: "kost", ...kost, inside: "halcyon-manor"};
const act = (state, bodies, point, more = {}) => stepIslesTrophyV1(state, rules,
  {held: true, x: point.x, z: point.z, time: 20, atLair: false, worldSeconds: 30, ...more}, bodies, rules.seconds);

test("la prise de Kost reste sur la dalle du combat après rechargement, puis quitte le terrain une seule fois au repaire", () => {
  const profile = defaultIslesProfileV1();
  profile.missions["I-MP-07"] = "done";
  assert(rememberIslesBossSpoilV1(profile, "kost", kost));
  assert.equal(rememberIslesBossSpoilV1(profile, "kost", glacier), false);
  assert.deepEqual(profile.bossSpoils, [receipt]);
  assert.deepEqual(profile.trophies, []);
  const disk = new Map();
  const storage = {getItem: key => disk.get(key) ?? null, setItem: (key, value) => disk.set(key, value)};
  assert(saveIslesProfileV1(storage, profile));
  const loaded = loadIslesProfileV1(storage).profile;
  assert.equal(restoreIslesBossSpoilsV1(loaded, () => glacier), false);
  assert.deepEqual(loaded.bossSpoils, [receipt]);
  const state = registerIslesBossSpoilKillsV1(loaded, createIslesTrophyStateV1(), bossRules);
  assert.equal(visibleIslesBossSpoilsV1(loaded, kost, null).length, 0);
  assert.equal(visibleIslesBossSpoilsV1(loaded, {...kost, y: 0}, "halcyon-manor").length, 0);
  const bodies = visibleIslesBossSpoilsV1(loaded, kost, "halcyon-manor");
  assert.equal(islesTrophyTargetV1(state, rules, bodies, kost), "boss:kost");
  const take = act(state, bodies, kost);
  assert.equal(take.events[0].type, "taken");
  assert.equal(take.state.carried[0].place, "Salle des trophées · Halcyon Cay");
  assert.equal(act(take.state, bodies, kost).state.carried.length, 1);
  const lair = act(take.state, [], glacier, {held: false, atLair: true});
  assert.deepEqual(lair.events, [{type: "delivered", count: 1, bonus: Math.round(bossRules.bosses.kost.defeat.trophy.honor * rules.deliveredBonus)}]);
  const delivered = deliverIslesTrophiesV1(lair.state);
  loaded.trophies.push(...delivered.trophies);
  clearDeliveredIslesBossSpoilsV1(loaded, delivered.trophies);
  assert(saveIslesProfileV1(storage, loaded));
  const final = loadIslesProfileV1(storage).profile;
  assert.equal(final.bossSpoils, undefined);
  assert.equal(restoreIslesBossSpoilsV1(final, () => glacier), false);
  assert.equal(final.trophies.length, 1);
});

test("le masque exige un vrai relevé de fin de Hale, sans transformer sa dépouille en trophée", () => {
  const old = defaultIslesProfileV1();
  let calls = 0;
  const locate = (mission, boss) => {
    calls += 1;
    assert.deepEqual([mission, boss], ["I-MP-08", "hale"]);
    return glacier;
  };
  assert.equal(restoreIslesBossSpoilsV1(old, locate), false);
  old.missions["I-MP-08"] = "done";
  assert.equal(restoreIslesBossSpoilsV1(old, locate), false);
  assert.equal(calls, 0);
  old.codex.push("L’arme rendue", "La fin de Hale : ARGOS");
  assert(restoreIslesBossSpoilsV1(old, locate));
  assert.equal(calls, 1);
  const hydrated = registerIslesBossSpoilKillsV1(old, createIslesTrophyStateV1(), bossRules);
  assert.deepEqual(Object.keys(hydrated.kills), ["boss:hale-mask"]);
  assert.equal(hydrated.kills["boss:hale-mask"].place, "Glacier de Frost Isle");
  assert.equal(hydrated.kills["boss:hale-mask"].honor, 0);
  assert.equal(old.honor, 0);
  assert.equal(old.faults, 0);
});

test("un dépôt perdu redevient récupérable sur le lieu d'origine sans dupliquer la prise", () => {
  const profile = defaultIslesProfileV1();
  rememberIslesBossSpoilV1(profile, "kost", kost);
  const state = registerIslesBossSpoilKillsV1(profile, createIslesTrophyStateV1(), bossRules);
  const bodies = visibleIslesBossSpoilsV1(profile, kost, "halcyon-manor");
  const take = act(state, bodies, kost).state;
  const dropped = dropIslesTrophiesV1(take, rules, 5, 5, 25);
  assert.equal(islesTrophyTargetV1(dropped, rules, bodies, kost), null);
  const end = 25 + rules.dropSeconds;
  const after = act(dropped, [], glacier, {held: false, time: end}).state;
  const retriable = openExpiredIslesBossSpoilsV1(profile, dropped, after, end);
  assert.equal(islesTrophyTargetV1(retriable, rules, bodies, kost), "boss:kost");
  assert.equal(act(retriable, bodies, kost).state.carried.length, 1);
  const migrated = migrateIslesProfileV1({...profile, bossSpoils: [null, {...receipt, y: "0"}, {...receipt, inside: null}, receipt, receipt]});
  assert.deepEqual(migrated.bossSpoils, [receipt]);
});
