import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

const bundle = await build({ stdin: { resolveDir: process.cwd(), contents: [
  'export * from "./app/game/systems/pitCampaignCareer";',
  'export * from "./app/game/systems/pitCampaignCareerSave";',
  'export { createPitCombatState, stepPitCombat, PIT_FIGHTERS, PIT_ARENAS } from "./app/game/systems/pitCombat";',
  'export { defaultSave, parseSaveImport } from "./app/game/save";',
].join("\n") }, bundle: true, write: false, platform: "node", format: "esm" });
const pit = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const events = pit.PIT_CAREER_EVENTS;
const owner = "2026-11-20T06:34:12.993Z";
const other = "2026-11-21T06:34:12.993Z";
const read = data => pit.parseSaveImport(JSON.stringify(data));
function careerState(tier, champion = false, remainingHealth) {
  const rival = events[(tier - 1) * 3 + (champion ? 2 : 0)].rivals[0];
  return pit.preparePitCareerDuel(pit.createPitCombatState("jungle-hunter", rival.id, { arenaId: rival.stageId }),
    { tier, champion, remainingHealth });
}
test("six ranks use thirty registered rivals, five relays, one simultaneous melee and six champions", () => {
  assert.equal(events.length, 18);
  assert.equal(events.filter(e => e.kind === "relay").length, 5);
  assert.equal(events[10].kind, "melee");
  const ids = new Set();
  for (const [i, e] of events.entries()) {
    assert.equal(e.index, i);
    assert.equal(e.tier, 1 + Math.floor(i / 3));
    assert.equal(e.kind, ["duel", i === 10 ? "melee" : "relay", "champion"][i % 3]);
    assert.equal(e.rivals.length, i % 3 === 1 ? 3 : 1);
    for (const rival of e.rivals) {
      assert.match(rival.id, /^campaign-/);
      assert(pit.PIT_FIGHTERS[rival.id], rival.id);
      assert(pit.PIT_ARENAS[rival.stageId], rival.stageId);
      assert(!ids.has(rival.id)); ids.add(rival.id);
    }
  }
  assert.equal(ids.size, 30);
});
test("native single-round bouts carry player health and escalate rival strength and initiative by rank", () => {
  const first = careerState(1, false, 133);
  const last = careerState(6);
  const champion = careerState(1, true);
  assert.equal(first.fighters[0].health, 133);
  assert.deepEqual(first.fighters.map(f => f.roundsWon), [1, 1]);
  const fraction = state => state.fighters[1].health / pit.PIT_FIGHTERS[state.fighters[1].definitionId].maxHealth;
  assert(fraction(first) < fraction(last)); assert.equal(fraction(champion), 1);
  first.frame = last.frame = 44;
  assert.deepEqual(pit.pitCareerCpuInput(first, { attack: "light" }, {tier: 1, champion: false}), {});
  assert.deepEqual(pit.pitCareerCpuInput(last, { attack: "light" }, {tier: 6, champion: false}), {attack: "light"});
  first.fighters[1].health = 0;
  const outcome = pit.stepPitCombat(first);
  assert.equal(outcome.phase, "match-over"); assert.equal(outcome.matchWinnerId, "jungle-hunter");
  assert.equal(outcome.fighters[0].health, 133);
  const following = careerState(1, false, outcome.fighters[0].health);
  assert.equal(following.fighters[0].health, 133);
});
test("a telegraphed hazard pulses on the ground, spares jumps and exits, moves after recharge and can decide a match", () => {
  const tier = 2;
  const state = careerState(tier), warning = pit.pitCareerHazard(0, tier);
  state.fighters.forEach(f => { f.x = warning.center; f.y = 0; });
  assert.equal(warning.phase, "warning");
  assert.equal(pit.applyPitCareerHazard(state, tier), state);
  let pulse = 1;
  while (!pit.pitCareerHazard(pulse, tier).pulse) pulse++;
  state.frame = pulse;
  const both = pit.applyPitCareerHazard(state, tier);
  assert(both.fighters.every((f, n) => f.health < state.fighters[n].health));
  state.fighters[0].y = 60; state.fighters[1].x = warning.right + 1;
  const missed = pit.applyPitCareerHazard(state, tier);
  assert.deepEqual(missed.fighters, state.fighters);
  state.fighters[1].x = warning.center; state.fighters[1].health = 1;
  const finish = pit.stepPitCombat(pit.applyPitCareerHazard(state, tier));
  assert.equal(finish.matchWinnerId, "jungle-hunter");
  state.frame = pulse + 1;
  assert.equal(pit.applyPitCareerHazard(state, tier), state);
  assert.equal(pit.pitCareerHazard(pulse + 42, tier).phase, "recovery");
  const next = pit.pitCareerHazard(390 - 24 * tier, tier);
  assert.equal(next.phase, "warning"); assert.notEqual(next.center, warning.center);
});
test("a campaign records only its next event, saves through reload and awards each champion once", () => {
  const initial = pit.defaultSave(owner), originalHonor = initial.profile.honor;
  assert.equal(read(initial).save.pitCareer, undefined);
  assert.equal(pit.settlePitCareerWin(initial, other, 0), null);
  assert.equal(pit.settlePitCareerWin(initial, owner, 2), null);
  let save = initial;
  for (let i = 0; i < 18; i++) {
    const previous = save;
    save = pit.settlePitCareerWin(previous, owner, i);
    assert.equal(save.profile.honor - previous.profile.honor, i % 3 === 2 ? pit.pitCareerHonor((i + 1) / 3) : 0);
    assert.equal(pit.settlePitCareerWin(save, owner, i), save);
    save = read(save).save;
    assert.equal(save.pitCareer.completedEvents, i + 1);
  }
  assert.equal(save.profile.honor, originalHonor + 210);
  assert.equal(pit.settlePitCareerWin(save, owner, 18), null);
  for (const bad of [{owner: other}, {completedEvents: 19}, {completedEvents: 1.5}])
    assert.equal(read({...save, pitCareer: {...save.pitCareer, ...bad}}).failure, "invalid-save");
  assert.equal(read({...save, pitCareer: {...save.pitCareer, version:2}}).failure, "future-version");
});
