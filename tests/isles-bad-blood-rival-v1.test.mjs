// Story: ISLES-LOT-G (décision IA6) — Thar-Kesh, Bad Blood sous trois formes : rival persistant, rencontres ponctuelles, duel final.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {build} from "esbuild";

const code = await build({stdin: {contents: `export * from "./app/game/isles/islesBadBloodRivalV1";
export {ISLES_SUITE_HUNTERS_RULES_V1} from "./app/game/isles/islesBibleSuiteHuntersV1";
export {createIslesBossV1, stepIslesBossV1} from "./app/game/isles/islesBossV1";
export {migrateIslesProfileV1} from "./app/game/isles/islesSaveV1";`, resolveDir: process.cwd()},
platform: "node", bundle: true, format: "esm", write: false, loader: {".json": "json"}});
const g = await import("data:text/javascript;base64," + Buffer.from(code.outputFiles[0].text).toString("base64"));
const rules = JSON.parse(await readFile("app/game/data/islesBadBloodRivalV1.json", "utf8"));
const thar = g.ISLES_SUITE_HUNTERS_RULES_V1.thar;
const bosses = {bosses: {}, heat: {}};

const zones = [
  {id: "11.1", island: "solana", x: 0, z: 0, radius: 120}, {id: "11.3", island: "solana", x: 400, z: 0, radius: 120},
  {id: "11.4", island: "solana", x: 800, z: 0, radius: 120},
  {id: "2.1", island: "hollowpine", x: 5000, z: 0, radius: 120}, {id: "2.2", island: "hollowpine", x: 5400, z: 0, radius: 120},
  {id: "2.5", island: "hollowpine", x: 5800, z: 0, radius: 120},
];
const trophies = [{kind: "jaguar", label: "le crâne du jaguar"}, {kind: "braconnier", label: "le crâne du braconnier"}];
const active = (seed = 7) => g.beginIslesBadBloodSortieV1(g.createIslesBadBloodRivalV1(seed), rules, {island: "solana", worldHours: 10, unlocked: true, tharIsland: "solana", trophies, zones});
const input = (over = {}) => ({worldHours: 12, island: "solana", zone: "11.1", player: {x: 0, z: 0}, honor: 400, badBlood: false, alert: 0,
  busy: false, unlocked: true, tharStatus: "roaming", contractsDone: 0, kills: [], zones, ...over});
/** Steps every game hour from `from` to `to` and gathers the events. */
const walk = (state, from, to, over = {}) => {
  const events = [];
  for (let h = from; h <= to; h += 1) { const out = g.stepIslesBadBloodRivalV1(state, rules, input({worldHours: h, ...over})); state = out.state; events.push(...out.events); }
  return {state, events};
};

test("les données nomment Thar-Kesh, le banni déjà présent dans l’archipel, et ses trois formes", () => {
  assert.equal(rules.rival.id, thar.id);
  assert.equal(rules.rival.name, thar.name);
  assert.deepEqual(rules.duel.trophy, thar.defeat.trophy);
  assert.ok(rules.encounters && rules.duel && rules.progression && rules.signs);
  assert.equal(rules.encounters.alert.length, 6);
  for (const tier of rules.progression.tiers) for (const gear of tier.gear) assert.ok(rules.progression.gear[gear], gear);
  // Les lieux du duel sont des lieux sauvages, jamais une zone d’école ni un lieu évité.
  for (const zone of Object.values(rules.duel.sites)) assert.ok(!rules.code.avoidZones.includes(zone));
});

test("dormant tant que Thar-Kesh n’est pas apparu ; une sortie l’active sur l’île du joueur", () => {
  const s0 = g.createIslesBadBloodRivalV1(3);
  assert.equal(s0.status, "dormant");
  const still = g.beginIslesBadBloodSortieV1(s0, rules, {island: "solana", worldHours: 1, unlocked: false, trophies, zones});
  assert.equal(still.state.status, "dormant");
  const on = g.beginIslesBadBloodSortieV1(s0, rules, {island: "solana", worldHours: 1, unlocked: true, tharIsland: "solana", trophies, zones});
  assert.equal(on.state.status, "active");
  assert.equal(on.state.island, "solana");
  assert.equal(on.state.memory.sorties, 1);
});

test("déterministe : même graine et mêmes entrées donnent la même traque", () => {
  const a = walk(active(11).state, 10, 80), b = walk(active(11).state, 10, 80);
  assert.deepEqual(a.state, b.state);
  assert.deepEqual(a.events, b.events);
});

test("il suit le joueur entre les sorties et laisse des signes : trophées profanés, proies volées", () => {
  let s = active(5).state;
  // Sortie sur Hollowpine : il reste un pas derrière (il suit la piste vers l’île précédente).
  s = g.beginIslesBadBloodSortieV1(s, rules, {island: "hollowpine", worldHours: 30, unlocked: true, trophies, zones}).state;
  assert.equal(s.island, "solana");
  // Retour sur Solana : il y est, il y laisse ses signes.
  const back = g.beginIslesBadBloodSortieV1(s, rules, {island: "solana", worldHours: 60, unlocked: true, trophies, zones});
  const laid = back.events.filter(e => e.type === "sign");
  assert.equal(laid.length, rules.signs.perSortie);
  assert.ok(laid.some(e => e.sign.kind === "desecrated-trophy" && /crâne du (jaguar|braconnier)/.test(e.sign.text)));
  for (const e of laid) { assert.equal(e.sign.island, "solana"); assert.ok(!rules.code.avoidZones.includes(e.sign.zone)); }
  // Trouver un signe le compte dans la mémoire.
  const sign = laid[0].sign;
  const found = g.stepIslesBadBloodRivalV1(back.state, rules, input({worldHours: 60.5, player: {x: sign.x, z: sign.z}}));
  assert.ok(found.events.some(e => e.type === "signFound" && e.sign === sign.id));
  assert.equal(found.state.memory.signsFound, 1);
});

test("il rattrape le joueur après plusieurs sorties loin de lui", () => {
  let s = active(9).state, arrived = null;
  const far = ["hollowpine", "redmesa", "tallgrass", "highland", "saltmarsh"];
  for (let i = 0; i < rules.stalk.catchUpAfterSorties + 1 && !arrived; i++) {
    const out = g.beginIslesBadBloodSortieV1(s, rules, {island: far[i], worldHours: 30 + i * 20, unlocked: true, trophies, zones});
    s = out.state; arrived = out.events.find(e => e.type === "rivalArrives") ?? null;
  }
  assert.ok(arrived, "il finit par arriver sur l’île du joueur");
  assert.equal(s.island, arrived.island);
});

test("vol de proie : seulement une bête tuée par le joueur, jamais un humain ni un enfant, et jamais sous ses yeux", () => {
  const kills = [{id: "p1", label: "un braconnier", x: 300, z: 0, human: true}, {id: "c1", label: "un faon", x: 300, z: 10, child: true},
    {id: "a1", label: "un sanglier", x: 300, z: 20}];
  const r = {...rules, encounters: {...rules.encounters, base: 0}, signs: {...rules.signs, stealChance: 1}};
  const near = walk(active(4).state, 11, 14, {kills, player: {x: 300, z: 0}});
  assert.equal(near.events.filter(e => e.type === "preyStolen").length, 0);
  let s = active(4).state; const events = [];
  for (let h = 11; h <= 14; h++) { const out = g.stepIslesBadBloodRivalV1(s, r, input({worldHours: h, kills})); s = out.state; events.push(...out.events); }
  const stolen = events.filter(e => e.type === "preyStolen");
  assert.ok(stolen.length >= 1);
  for (const e of stolen) assert.equal(e.kill, "a1");
  assert.ok(s.trophies.some(t => t.label === "un sanglier"));
});

test("rencontre ponctuelle seedée selon l’honneur, l’alerte et l’île ; jamais dans une zone évitée ni hors de son île", () => {
  const far = walk(active(2).state, 11, 200, {island: "hollowpine", zone: "2.1"});
  assert.equal(far.events.filter(e => e.type === "skirmish").length, 0);
  const school = walk(active(2).state, 11, 200, {zone: rules.code.avoidZones[0]});
  assert.equal(school.events.filter(e => e.type === "skirmish").length, 0);
  const busy = walk(active(2).state, 11, 200, {busy: true});
  assert.equal(busy.events.filter(e => e.type === "skirmish").length, 0);
  const sure = {...rules, encounters: {...rules.encounters, base: 1}};
  let s = active(2).state, start = null;
  for (let h = 11; h < 40 && !start; h++) { const out = g.stepIslesBadBloodRivalV1(s, sure, input({worldHours: h})); s = out.state; start = out.events.find(e => e.type === "skirmish") ?? null; }
  assert.ok(start);
  const d = Math.hypot(start.x, start.z);
  assert.ok(d >= rules.encounters.spawnMeters[0] - 1e-6 && d <= rules.encounters.spawnMeters[1] + 1e-6);
  assert.equal(s.encounter.kind, "skirmish");
  // La chance monte avec l’honneur et l’alerte.
  assert.ok(g.islesBadBloodEncounterChanceV1(rules, {honor: 900, alert: 4, island: "solana", badBlood: false})
    > g.islesBadBloodEncounterChanceV1(rules, {honor: 0, alert: 0, island: "solana", badBlood: false}));
});

test("escarmouche : il ne peut pas tomber, il rompt et se retire ; il progresse en survivant", () => {
  let s = active(2).state;
  s = {...s, encounter: {kind: "skirmish", startedHour: 12, hits: {blade: 0, plasma: 0}}};
  const br = g.islesBadBloodRivalBossRulesV1(bosses, rules, thar, s);
  const def = br.bosses[rules.encounters.bossId];
  assert.ok(def && def.phases.every(p => p.holdHealth > 0));
  let fight = g.createIslesBossV1(br, rules.encounters.bossId, {x: 0, y: 0, z: 0}, 1);
  for (let i = 0; i < 30; i++) fight = g.stepIslesBossV1(br, fight, {hunter: {x: 2, y: 0, z: 0}, cloaked: false, moving: false, hits: [{damage: 200, weapon: "plasma"}]}, 0.5).state;
  assert.equal(fight.status, "fighting");
  assert.equal(g.islesBadBloodEncounterEndV1(s, rules, br, fight, {distance: 2, hunterDown: false}), "retreated");
  let out = s;
  for (let i = 0; i < 6; i++) {
    out = {...out, encounter: {kind: "skirmish", startedHour: 12, hits: {blade: 0, plasma: 0}}};
    const r = g.endIslesBadBloodEncounterV1(out, rules, {outcome: "retreated", worldHours: 13 + i, hits: {blade: 0, plasma: 3}});
    out = r.state;
    if (i === 0) assert.ok(r.events.some(e => e.type === "retreat"));
  }
  assert.ok(out.tier >= 1);
  assert.ok(out.gear.length >= 1);
  assert.equal(out.memory.skirmishes, 6);
  // Il a appris le canon : il encaisse moins le plasma.
  const after = g.islesBadBloodRivalBossRulesV1(bosses, rules, thar, out).bosses[rules.encounters.bossId];
  assert.ok(after.phases[0].damageTaken.plasma < def.phases[0].damageTaken.plasma);
  assert.ok(after.health > def.health);
});

test("mort du chasseur : rien ne reste (GD4), sinon une fuite est consignée", () => {
  const s = {...active(2).state, encounter: {kind: "skirmish", startedHour: 12, hits: {blade: 0, plasma: 0}}};
  const fell = g.endIslesBadBloodEncounterV1(s, rules, {outcome: "hunterFell", worldHours: 13, hits: {blade: 5, plasma: 5}}).state;
  assert.equal(fell.encounter, null);
  assert.deepEqual(fell.memory, s.memory);
  assert.equal(fell.points, s.points);
});

test("duel rituel : seuils, lieu choisi, rite sans canon, issue enregistrée", () => {
  let s = active(8).state;
  s = {...s, memory: {...s.memory, signsFound: rules.duel.signsFound, skirmishes: rules.duel.skirmishes}};
  const early = g.stepIslesBadBloodRivalV1(s, rules, input({contractsDone: 0}));
  assert.ok(!early.events.some(e => e.type === "duelSummoned"));
  // Occupé ailleurs (aucune escarmouche ne s’ouvre) : le défi est lancé quand même.
  const called = g.stepIslesBadBloodRivalV1(s, rules, input({contractsDone: rules.duel.contractsDone, busy: true}));
  const summon = called.events.find(e => e.type === "duelSummoned");
  assert.ok(summon);
  assert.equal(summon.zone, rules.duel.sites.solana);
  s = called.state;
  assert.equal(s.duel.status, "summoned");
  const site = zones.find(z => z.id === rules.duel.sites.solana);
  const start = g.stepIslesBadBloodRivalV1(s, rules, input({worldHours: 13, zone: site.id, player: {x: site.x + 5, z: site.z}, contractsDone: 9}));
  const opened = start.events.find(e => e.type === "duelStart");
  assert.ok(opened && opened.text.length > 0);
  s = start.state;
  assert.equal(s.encounter.kind, "duel");
  const def = g.islesBadBloodRivalBossRulesV1(bosses, rules, thar, s).bosses[rules.duel.bossId];
  // Le rite : il a posé son canon d’épaule ; lames, disque et équipement de contact seulement.
  for (const phase of def.phases) for (const attack of phase.attacks) assert.ok(!/plasma|canon/.test(attack.id), attack.id);
  assert.equal(def.defeat.trophy.kind, thar.defeat.trophy.kind);
  // Fuite : consignée, le défi tient toujours.
  const fled = g.endIslesBadBloodEncounterV1(s, rules, {outcome: "fled", worldHours: 14, hits: {blade: 1, plasma: 0}});
  assert.equal(fled.state.duel.status, "summoned");
  assert.equal(fled.state.duel.history.at(-1).result, "fled");
  // Victoire : le rival est mort, l’issue gardée.
  const won = g.endIslesBadBloodEncounterV1(s, rules, {outcome: "defeated", worldHours: 15, hits: {blade: 4, plasma: 0}});
  assert.equal(won.state.status, "dead");
  assert.equal(won.state.duel.status, "done");
  assert.equal(won.state.duel.history.at(-1).result, "won");
  assert.ok(won.events.some(e => e.type === "rivalDefeated"));
  const after = walk(won.state, 16, 60, {contractsDone: 9});
  assert.equal(after.events.length, 0);
});

test("Thar-Kesh tué sur sa piste par la suite de la Bible : le rival s’éteint, l’issue est consignée", () => {
  const out = g.stepIslesBadBloodRivalV1(active(3).state, rules, input({tharStatus: "defeated"}));
  assert.equal(out.state.status, "dead");
  assert.equal(out.state.duel.history.at(-1).result, "fallen-on-trail");
});

test("sauvegarde : champ additif et facultatif, relu sans perte, sans la rencontre en cours", () => {
  let s = active(6).state;
  s = {...s, encounter: {kind: "skirmish", startedHour: 12, hits: {blade: 0, plasma: 0}}, tier: 1, gear: ["filet"], points: 3};
  const saved = g.islesBadBloodRivalSaveV1(s);
  assert.equal(saved.encounter, undefined);
  const back = g.normalizeIslesBadBloodRivalV1(JSON.parse(JSON.stringify(saved)), rules, 6);
  assert.deepEqual({...back, encounter: null}, {...s, encounter: null});
  assert.equal(g.normalizeIslesBadBloodRivalV1(null, rules, 6).status, "dormant");
  assert.equal(g.normalizeIslesBadBloodRivalV1({status: "active", island: 4, tier: "x"}, rules, 6).status, "dormant");
  assert.equal(g.normalizeIslesBadBloodRivalV1({...saved, gear: ["inconnu", "filet"]}, rules, 6).gear.join(), "filet");
  const profile = g.migrateIslesProfileV1({honor: 10, badBloodRivalV1: saved});
  assert.deepEqual(profile.badBloodRivalV1, saved);
  assert.equal("badBloodRivalV1" in g.migrateIslesProfileV1({honor: 10}), false);
});
