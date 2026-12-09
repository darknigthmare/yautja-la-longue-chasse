import assert from "node:assert/strict";
import test from "node:test";
import { fordStart, moveAtFord } from "../app/game/systems/lastLooksPreyHunts.ts";

test("le courant garde le joueur sur son appui tant que la dalle suivante reste noyée", () => {
  const splash = moveAtFord(fordStart, "cross");
  assert.equal(splash.stone, 0);
  assert.equal(splash.tide, 3);
  const high = moveAtFord(splash, "cross");
  assert.equal(high.stone, 1);
  assert.equal(high.tide, 0);
  const rising = moveAtFord(high, "wait");
  assert.equal(moveAtFord(rising, "cross").stone, 1);
  assert.equal(moveAtFord(high, "cross").stone, 2);
});

test("le remous ne valide aucune prise et manquer la charge rend sa trajectoire au mâle", () => {
  const low = ["wait", "cross", "cross"].reduce(moveAtFord, fordStart);
  assert.equal(low.stone, 2);
  const turn = moveAtFord(low, "call");
  assert.equal(turn.beast, "turning");
  const miss = moveAtFord(turn, "answer");
  assert.equal(miss.beast, "circling");
  const charge = moveAtFord(turn, "wait");
  assert.equal(charge.beast, "charging");
  const displaced = moveAtFord(charge, "wait");
  assert.equal(displaced.stone, 1);
  assert.equal(displaced.beast, "circling");
  const victory = moveAtFord(charge, "answer");
  assert.equal(victory.beast, "down");
  assert.equal(moveAtFord(victory, "answer"), victory);
});

test("depuis la rive, ni l’appel ni une riposte anticipée ne peuvent conclure la chasse", () => {
  let state = fordStart;
  for (const action of ["call", "answer", "wait", "answer"]) state = moveAtFord(state, action);
  assert.equal(state.stone, 0);
  assert.equal(state.beast, "circling");
});
