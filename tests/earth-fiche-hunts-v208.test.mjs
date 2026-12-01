import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const qa = homeworldSceneSsrV78();
const { EARTH_FICHE_HUNT_CONTRACTS_V208, EARTH_FICHE_HUNTS_V208 } = qa.load("app/game/systems/earthFieldHuntsFichesV208.ts");
const { earthFieldContract } = qa.load("app/game/systems/earthFieldJournal.ts");
const { createEarthHunt, advanceEarthHunt } = qa.load("app/game/systems/earthFieldHunts.ts");

const reach = (c, from, to) => {
  const key = p => p.x + ":" + p.lane, seen = new Set([key(from)]), queue = [from];
  while (queue.length) {
    const p = queue.shift();
    if (p.x === to.x && p.lane === to.lane) return true;
    for (const [dx, dl] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = { x: p.x + dx, lane: p.lane + dl };
      if (n.lane < 0 || n.lane > 2 || (c.tiles[n.lane]?.[n.x] ?? "#") === "#" || seen.has(key(n))) continue;
      seen.add(key(n)); queue.push(n);
    }
  }
  return false;
};

test("V208 : chaque fiche terrestre spécifiée a sa chasse jouable et enregistrée", () => {
  assert.ok(EARTH_FICHE_HUNT_CONTRACTS_V208.length >= 45, String(EARTH_FICHE_HUNT_CONTRACTS_V208.length));
  assert.equal(EARTH_FICHE_HUNT_CONTRACTS_V208.length, Object.keys(EARTH_FICHE_HUNTS_V208).length);
  for (const c of EARTH_FICHE_HUNT_CONTRACTS_V208) {
    assert.equal(earthFieldContract(c.id), c, c.id);
    assert.ok(reach(c, c.start, c.goals[0].at) && reach(c, c.goals[0].at, c.goals[1].at), c.id + " : objectifs atteignables");
    assert.ok(c.exits.some(e => reach(c, c.goals[1].at, e)), c.id + " : sortie atteignable");
    assert.ok(c.hunt.cues.length >= 3 && c.hunt.vitality >= 3 && c.hunt.trophy, c.id);
  }
});

test("V208 : la lecture des postures permet de gagner chaque chasse", () => {
  const counter = { charge: "parry", guard: "feint", danger: "dodge", escape: "pursue" };
  for (const c of EARTH_FICHE_HUNT_CONTRACTS_V208) {
    let s = createEarthHunt(c.hunt), guard = 0;
    while (s.phase === "duel" && guard++ < 40) {
      const cue = c.hunt.cues[(c.hunt.duel ? c.hunt.vitality - s.targetHealth : s.exchange) % c.hunt.cues.length].kind;
      s = advanceEarthHunt(c.hunt, s, s.opening ? "strike" : counter[cue]);
    }
    assert.ok(["decision", "down", "identified"].includes(s.phase), c.id + " → " + s.phase);
  }
});
