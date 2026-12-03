import assert from "node:assert/strict";
import { test } from "node:test";
import { CONGO_VOICES, CONGO_VOICE_CHOICES, congoVoiceRecorded } from "../app/game/systems/earthCongoVoice.ts";
import { ADJUTANT_FIELD_CONTRACTS } from "../app/game/systems/earthFieldAdjutant.ts";
import { createEarthFieldView, advanceEarthField, readEarthFieldCommand } from "../app/game/systems/earthFieldContracts.ts";

const contract = ADJUTANT_FIELD_CONTRACTS.find(row => row.id === "T-CT-07A");
const move = direction => ({ kind: "move", direction });
const interact = { kind: "interact" };
const rehearse = mode => {
  let view = createEarthFieldView(contract);
  const step = command => {
    const restored = readEarthFieldCommand(JSON.parse(JSON.stringify(command)));
    const next = advanceEarthField(contract, view, restored);
    assert.ok(next, JSON.stringify(command));
    view = next;
  };
  const memory = () => CONGO_VOICES.filter(voice => congoVoiceRecorded(voice, view.completed)).map(voice => voice.id);
  assert.deepEqual(memory(), []);
  for (const command of [move("right"), move("right"), move("down"), { kind: "mode", mode }, { kind: "crouch" }, interact]) step(command);
  assert.deepEqual(memory(), ["releve"]);
  assert.equal(advanceEarthField(contract, view, { kind: "interact", choice: "guetteur-radio" }), null);
  for (const command of [move("right"), move("right"), move("right"), interact]) step(command);
  assert.deepEqual(memory(), CONGO_VOICES.map(voice => voice.id));
  for (const command of [move("right"), move("up"), move("up")]) step(command);
  return view;
};

test("Les trois phrases des deux fréquences s’ouvrent sur le terrain et chaque diffusion renseigne le journal", () => {
  const camp = rehearse("em");
  assert.equal(CONGO_VOICE_CHOICES.length, 6);
  for (const choice of CONGO_VOICE_CHOICES) {
    const order = readEarthFieldCommand({ kind: "interact", choice: choice.id });
    const next = advanceEarthField(contract, camp, order);
    assert.equal(next.choices.imitation, choice.id);
    assert.equal(next.lastEvent, choice.report);
    assert.equal(next.completed.at(-1), "imitation");
  }
  assert.equal(advanceEarthField(contract, camp, { kind: "interact", choice: "faux" }), null);
});

test("Un ancien journal en vision mouvement rejoue son imitation sans choix et conserve son état", () => {
  const camp = rehearse("movement");
  const next = advanceEarthField(contract, camp, interact);
  assert.equal(next.completed.at(-1), "imitation");
  assert.equal(next.choices.imitation, undefined);
  assert.equal(next.lastEvent, contract.goals[2].report);
  const leopard = ADJUTANT_FIELD_CONTRACTS.find(row => row.id === "T-CT-07B");
  assert.equal(advanceEarthField(leopard, createEarthFieldView(leopard), { kind: "mode", mode: "em" }), null);
});
