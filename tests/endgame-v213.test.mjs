import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const qa = homeworldSceneSsrV78();
const eg = qa.load("app/game/systems/endgameV213.ts");
const qd = qa.load("app/game/systems/queenDescent.ts");
const saves = qa.load("app/game/save.ts");
const owner = "2026-12-01T00:00:00.000Z";
const ctx = { owner, clanLeader: true, reserveCeded: true, honor: 25_000, longMemory: true, successor: true };
const act = (s, c, x = ctx) => { const r = eg.actEndgameV213(s, c, x); assert.ok(r.ok, r.message + " " + JSON.stringify(c)); return r.state; };
const counter = { charge: "parry", guard: "feint", danger: "dodge", escape: "pursue" };
function duel(s, type, hunt, viewOf, final = "spare") {
  for (let g = 0; g < 80; g++) {
    const v = viewOf(s); if (!v) return s;
    const action = v.phase === "decision" ? final : v.phase === "down" ? "identify" : v.phase === "identified" ? "harvest" : v.opening ? "strike"
      : counter[hunt(s).cues[(hunt(s).duel ? hunt(s).vitality - v.targetHealth : v.exchange) % hunt(s).cues.length].kind];
    s = act(s, { type, action });
  }
  throw Error("duel non conclu");
}
function descent(s, type, get, target, extra = {}) {
  const rev = () => get(s)?.revision ?? 0;
  if (!get(s)?.run) s = act(s, { type, ...extra, action: "enter", revision: rev() });
  for (let g = 0; g < 600; g++) {
    const run = get(s).run;
    if (!run) { s = act(s, { type, ...extra, action: "enter", revision: rev() }); continue; }
    if (run.enemyHealth === 0) { s = act(s, { type, ...extra, action: run.floor >= target ? "extract" : "advance", revision: rev() }); if (run.floor >= target) return s; continue; }
    const p = qd.queenDescentDanger(run.floor, run.turn);
    s = act(s, { type, ...extra, action: run.lane === p.opening ? "strike" : "guard", revision: rev() });
  }
  throw Error("descente non conclue");
}

test("V213 : capture vivante, relâche, intrusions repoussées, Warlord et arène", () => {
  assert.equal(eg.actEndgameV213(null, { type: "capture-start", captive: "mercenary" }, { ...ctx, clanLeader: false }).ok, false);
  let s = eg.emptyEndgameV213(owner);
  s = act(s, { type: "capture-start", captive: "mercenary" });
  assert.equal(eg.actEndgameV213(s, { type: "capture", action: "finish" }, ctx).ok, false, "le filet seulement");
  s = duel(s, "capture", x => eg.RESERVE_CAPTIVES_V213[x.capture.captive].hunt, x => x.capture?.view);
  assert.deepEqual(s.hold, ["mercenary"]);
  s = act(s, { type: "release", captive: "mercenary" });
  s = act(s, { type: "capture-start", captive: "civilian" });
  assert.equal(s.capture.view.phase, "decision", "un civil sans arme ne simule pas un combattant");
  s = duel(s, "capture", x => eg.RESERVE_CAPTIVES_V213[x.capture.captive].hunt, x => x.capture?.view);
  s = act(s, { type: "release", captive: "civilian" });
  assert.equal(s.dishonor, 1, "acte envers une proie sans défense consigné sans nouveau verdict");
  for (const t of eg.RESERVE_TERRITORIES_V213) for (let i = 0; i < eg.TERRITORY_HOLD_V213; i++) {
    s = act(s, { type: "defend-start", territory: t.id });
    s = duel(s, "defend", x => eg.INTRUDERS_V213[x.intrusion.index], x => x.intrusion?.view);
  }
  assert.ok(s.warlord);
  s = act(s, { type: "arena-start", captive: "mercenary" });
  s = duel(s, "arena", x => ({ ...eg.RESERVE_CAPTIVES_V213[x.arena.captive].hunt, duel: undefined }), x => x.arena?.view);
  assert.equal(s.arenaHunts, 1);
  return s;
});

test("V213 : cinq ruches, Reine Mère en trois phases (Adjudicator), puis Philosopher", () => {
  let s = { ...eg.emptyEndgameV213(owner), warlord: true, held: { "roche-voilee": 3, dorsale: 3, moraine: 3 } };
  assert.equal(eg.actEndgameV213(s, { type: "qm-landing", allocation: [2, 2, 2] }, ctx).ok, false);
  for (const h of eg.ADJUDICATOR_HIVES_V213) s = descent(s, "hive", x => x.hives[h.id]?.descent, 5, { hiveId: h.id });
  assert.equal(eg.actEndgameV213(s, { type: "qm-landing", allocation: [4, 1, 0] }, ctx).ok, false);
  s = act(s, { type: "qm-landing", allocation: [2, 2, 2] });
  s = duel(s, "qm-front", x => eg.QUEEN_MOTHER_FRONTS_V213[x.queenMother.front], x => x.queenMother.phase === "fronts" ? x.queenMother.view : null);
  assert.equal(s.queenMother.phase, "descent");
  assert.equal(eg.actEndgameV213(s, { type: "philosopher-vision" }, ctx).ok, false);
  s = descent(s, "qm-descent", x => x.queenMother.descent, eg.QUEEN_MOTHER_FLOOR_V213);
  assert.ok(s.adjudicator);
  assert.equal(eg.actEndgameV213(s, { type: "philosopher-vision" }, { ...ctx, successor: false }).ok, false);
  s = act(s, { type: "philosopher-vision" });
  assert.deepEqual(eg.endgameTitlesV213(s), ["Warlord", "Adjudicator", "Philosopher"]);
  assert.ok(eg.normalizeEndgameV213(JSON.parse(JSON.stringify(s)), owner));
  const forged = { ...eg.emptyEndgameV213(owner), adjudicator: true, warlord: true };
  assert.equal(eg.normalizeEndgameV213(forged, owner), undefined);
  const parsed = saves.parseSaveImport(JSON.stringify({ ...saves.defaultSave(owner), endgameV213: forged }));
  assert.equal(parsed.failure, null); assert.equal(parsed.save.endgameV213, undefined);
});
