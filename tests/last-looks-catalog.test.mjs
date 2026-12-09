import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import catalog from "../app/game/data/lastLooks.json" with { type: "json" };
import { advanceLook, endingIndex, isLastLooksLedger, lastLooksSuccessor, lookDecision } from "../app/game/systems/lastLooks.ts";

test("chaque découverte a son texte, sa durée, ses deux issues et son inventaire de production", () => {
  assert.deepEqual(catalog.map(q => q.id), Array.from({ length: 40 }, (_, i) => "regard-" + String(i + 1).padStart(2, "0")));
  assert.equal(new Set(catalog.map(q => q.title)).size, 40);
  assert.equal(new Set(catalog.map(q => q.sector)).size, 8);
  for (const q of catalog) {
    for (const key of ["discovery", "owner", "site", "clue", "scenery", "sound"]) assert.ok(q[key]?.trim(), q.id + " " + key);
    for (const key of ["cast", "props", "animation", "dialogue"]) assert.ok(q[key]?.length && q[key].every(s => s.trim()), q.id + " " + key);
    assert.equal(new Set(q.memory).size, 3);
    assert.equal(q.steps.length, 3);
    assert.equal(q.endings.length, 2);
    assert.ok(q.minutes[0] > 0 && q.minutes[1] >= q.minutes[0]);
    for (const s of q.steps) {
      assert.ok(s.verb && s.goal && s.feedback);
      assert.equal(new Set(s.options).size, 3);
      assert.ok(Number.isInteger(s.correct) && s.correct >= 0 && s.correct < 3);
    }
    assert.notEqual(q.endings[0].result, q.endings[1].result);
    for (const e of q.endings) assert.ok(e.action && e.result && e.reward);
  }
});

test("chaque fausse piste jouable renvoie son propre constat et laisse la preuve ouverte", () => {
  const manipulations = new Set(["05/2", "09/3", "16/3", "31/3", "33/3", "38/3", "01/2", "06/2", "07/1", "08/3", "15/2", "22/3", "23/1", "26/2", "37/2", "39/2"]);
  const observations = new Set();
  for (const q of catalog) {
    q.steps.forEach((step, index) => {
      if (manipulations.has(q.id.slice(-2) + "/" + (index + 1))) {
        assert.equal(step.reactions, undefined, q.id);
        return;
      }
      assert.equal(step.reactions?.length, step.options.length, q.id);
      step.reactions.forEach((text, choice) => {
        if (choice === step.correct) return assert.equal(text, null, q.id);
        assert.ok(typeof text === "string" && text.trim(), q.id);
        assert.ok(!observations.has(text), q.id + " · " + text);
        observations.add(text);
      });
    });
  }
  assert.equal(observations.size, 2 * (catalog.length * 3 - manipulations.size));
});

for (const quest of catalog) {
  test(quest.title + " · trois fragments, fausses pistes et deux dénouements exclusifs", () => {
    let state;
    const move = change => {
      const next = advanceLook(state, change);
      assert.ok(isLastLooksLedger(next));
      assert.ok(lastLooksSuccessor(state, next));
      state = JSON.parse(JSON.stringify(next));
    };
    for (const to of ["held", "first-frame", "second-frame", "third-frame", "lead"]) {
      move({ id: quest.id, from: state?.records[quest.id], to });
    }
    quest.steps.forEach((s, index) => {
      const phase = ["lead", "trail", "proof"][index];
      for (let i = 0; i < 3; ++i) {
        if (i !== s.correct) assert.equal(lookDecision(quest, phase, i), null);
      }
      move(lookDecision(quest, phase, s.correct));
    });
    const verdict = state;
    for (const [index, to] of ["first-ending", "second-ending"].entries()) {
      state = verdict;
      move({ id: quest.id, from: "verdict", to });
      assert.equal(endingIndex(state.records[quest.id]), index);
      assert.equal(advanceLook(state, { id: quest.id, from: "verdict", to }), null);
      assert.equal(lastLooksSuccessor(state, verdict), false);
    }
  });
}

test("les dix-huit fragments de production sont des WebP distincts", () => {
  const fragments = ["01", "06", "15", "23", "26", "37"].flatMap(id => [1, 2, 3].map(frame =>
    readFileSync(`public/game/last-looks/regard-${id}-${frame}.webp`)));
  assert.equal(new Set(fragments.map(b => b.toString("base64"))).size, 18);
  for (const data of fragments) assert.equal(data.subarray(8, 12).toString(), "WEBP");
});

test("chaque fiche de production restitue les plans, actes et issues du même porteur", () => {
  const sectors = { homeworld: "monde-natal", earth: "terre", reserve: "reserve", ship: "vaisseau-de-clan",
    warp: "warp", pit: "the-pit", clan: "guerre-des-clans", temple: "temple" };
  for (const q of catalog) {
    const doc = readFileSync(`docs/campagne/derniers-regards/${sectors[q.sector]}.md`, "utf8");
    const number = q.id.slice(-2);
    const section = doc.split(/^## /m).find(text => text.startsWith(number + " · " + q.title + "\n"));
    assert.ok(section, q.id);
    const lines = [q.id, q.owner, q.discovery, ...q.memory, q.clue, ...q.dialogue,
      ...q.steps.flatMap(step => [step.goal, step.options.join(" | "), step.feedback, ...(step.reactions ?? []).filter(Boolean)]),
      ...q.endings.flatMap(ending => [ending.action, ending.result, ending.reward]), ...q.props, ...q.animation];
    for (const line of lines) assert.ok(section.includes(line), q.id + " · " + line);
  }
});

test("un porteur déjà découvert garde ses propres fragments et dénouements dans les deux lecteurs", async () => {
  const { encounterForSave } = await import("../app/game/systems/lastLooks.ts");
  const originals = JSON.parse(readFileSync("app/game/data/lastLooksOriginal.json", "utf8"));
  const originalById = new Map(originals.map(q => [q.id, q]));
  assert.deepEqual(originals.map(q => q.id), catalog.filter(q => q.edition === 2).map(q => q.id));
  for (const quest of catalog) {
    const legacy = originalById.get(quest.id) ?? quest;
    for (const phase of ["held", "second-frame", "trail", "verdict", "first-ending", "second-ending"]) {
      assert.equal(encounterForSave(quest, { version: 1, records: { [quest.id]: phase } }, originalById), legacy);
    }
    const started = advanceLook(undefined, { id: quest.id, to: "held" });
    assert.equal(started.editions?.[quest.id], quest.edition);
    assert.equal(encounterForSave(quest, started, originalById), quest);
  }
});
