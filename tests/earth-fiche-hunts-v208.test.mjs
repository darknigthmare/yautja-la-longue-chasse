import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { solveEarthField } from "./helpers/earth-field-route.mjs";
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

test("Carver's surrender allows only mercy; crates enter the register after extraction", () => {
  const { earthHuntActions, earthFieldHuntTrophies } = qa.load("app/game/systems/earthFieldHunts.ts");
  const { createEarthFieldView, advanceEarthField } = qa.load("app/game/systems/earthFieldContracts.ts");
  const contract = earthFieldContract("T-CT-04A-chasse");
  const duel = contract.hunt;
  let state = createEarthHunt(duel);
  for (const action of ["dodge", "strike", "feint", "strike", "parry", "strike"]) state = advanceEarthHunt(duel, state, action);
  assert.equal(state.phase, "decision");
  const ready = { ...createEarthFieldView(contract), ...contract.exits[0], stage: "ready", completed: ["trail", "engage"], hunt: state };
  assert.deepEqual(earthHuntActions(state, duel), ["spare"]);
  assert.equal(advanceEarthField(contract, ready, { kind: "hunt-act", action: "finish" }), null);
  const panel = qa.render("app/game/EarthFieldHuntPanel.tsx", { hunt: duel, state, hasBiomask: true, blocked: false });
  assert.match(panel, /href="\/game\/earth\/hunts\/T-CT-04A\/reddition\.webp"/);
  assert.match(panel, /aria-label="Carver désarmé, les mains levées"/);
  assert.match(panel, /Épargner Carver et emporter les caisses/);
  assert.match(panel, /L’arme de Carver tombe sur le flotteur. Il lève les mains et s’écarte des caisses/);
  assert.doesNotMatch(panel, /data-earth-hunt-action="finish"|E conclure|cheffe|gage/);
  const spared = advanceEarthField(contract, ready, { kind: "hunt-act", action: "spare" });
  assert.equal(spared.hunt.phase, "honored");
  const trophies = view => earthFieldHuntTrophies({ [contract.id]: view });
  assert.deepEqual(trophies(spared), []);
  const archived = advanceEarthField(contract, spared, { kind: "extract" });
  assert.deepEqual(trophies(archived).map(t => t.title), ["Caisses d’armes de Carver"]);
  const { EarthFieldArchive } = qa.load("app/game/EarthFieldPanel.tsx");
  const report = renderToStaticMarkup(createElement(EarthFieldArchive, { contract, view: archived }));
  assert.match(report, /Carver repart vivant et désarmé/);
  assert.doesNotMatch(report, /Honorée|Gage consigné/);
  const strand = earthFieldContract("T-CT-17A-chasse");
  assert.deepEqual(earthHuntActions(state, strand.hunt), ["spare", "finish"]);
  const strandPanel = qa.render("app/game/EarthFieldHuntPanel.tsx", { hunt: strand.hunt, state, hasBiomask: true, blocked: false });
  assert.match(strandPanel, /data-earth-duel-surrendered="T-CT-17A"/);
  assert.match(strandPanel, /Tuer après désarmement/);
  assert.match(strandPanel, /data-earth-hunt-recording="biomask"/);
  assert.match(strandPanel, /data-earth-duel-biomask="true"/);
  assert.doesNotMatch(strandPanel, /T-CT-17A\/idle\.webp|Conclure le duel loyal/);
  const unmaskedStrandPanel = qa.render("app/game/EarthFieldHuntPanel.tsx", { hunt: strand.hunt, state, hasBiomask: false, blocked: false });
  assert.match(unmaskedStrandPanel, /data-earth-hunt-recording="none"/);
  assert.match(unmaskedStrandPanel, /aucun enregistrement de la scène n’est produit/);
  assert.doesNotMatch(unmaskedStrandPanel, /Ton biomasque enregistre|masque conserve|masque consigne|data-earth-duel-biomask/);
  assert.deepEqual(earthFieldHuntTrophies({ [strand.id]: archived }), []);
  const slain = advanceEarthHunt(strand.hunt, state, "finish");
  const identified = advanceEarthHunt(strand.hunt, slain, "identify");
  const secured = advanceEarthHunt(strand.hunt, identified, "harvest");
  const strandTrophies = earthFieldHuntTrophies({ [strand.id]: { ...archived, hunt: secured } });
  assert.deepEqual(strandTrophies.map(t => t.title), ["Crâne de Strand"]);
  assert.equal(strandTrophies[0].contested, true);
});

test("An armed pupil's final exchange and a tigress's retreat retain their own meanings", () => {
  const { earthHuntActionLabel, earthFieldHuntTrophies } = qa.load("app/game/systems/earthFieldHunts.ts");
  const pupil = earthFieldContract("T-CT-17C-chasse");
  let state = createEarthHunt(pupil.hunt);
  for (const action of ["dodge", "strike", "feint", "strike", "parry", "strike"]) {
    state = advanceEarthHunt(pupil.hunt, state, action);
    assert.ok(state);
  }
  assert.equal(state.phase, "decision");
  assert.match(state.lastEvent, /fusil encore en garde/);
  const panel = qa.render("app/game/EarthFieldHuntPanel.tsx", { hunt: pupil.hunt, state, hasBiomask: true, blocked: false });
  assert.doesNotMatch(panel, /data-earth-duel-surrendered|Tuer après désarmement/);
  for (const action of ["finish", "identify", "harvest"]) state = advanceEarthHunt(pupil.hunt, state, action);
  const trophies = earthFieldHuntTrophies({ [pupil.id]: { stage: "archived", hunt: state } });
  assert.equal(trophies.length, 1);
  assert.equal(trophies[0].contested, undefined);
  const tigress = earthFieldContract("T-CT-02C-chasse").hunt;
  assert.equal(earthHuntActionLabel(tigress, "spare"), "Laisser la tigresse regagner les racines");
  assert.doesNotMatch(earthHuntActionLabel(tigress, "spare"), /cheffe|gage/);
});

test("An older Carver journal keeps its history while the next command must honor his surrender", () => {
  const earth = qa.load("app/game/systems/earthOkavangoV171.ts");
  const field = qa.load("app/game/systems/earthFieldContracts.ts");
  const survey = earthFieldContract("T-CT-04A");
  const hunt = earthFieldContract("T-CT-04A-chasse");
  const access = { allowed: true, owner: "2026-11-22T18:30:00.000Z", hullInstanceId: "carver-test" };
  const prepare = contractId => ({ kind: "field-prepare", contractId });
  const act = command => ({ kind: "field-act", command });
  const duel = action => act({ kind: "hunt-act", action });
  const shoreRoute = solveEarthField(field, { ...hunt, hunt: undefined }).orders;
  const engagement = shoreRoute.findLastIndex(order => order.kind === "interact") + 1;
  const orders = [prepare(survey.id), ...solveEarthField(field, survey).orders.map(act), prepare(hunt.id),
    ...shoreRoute.slice(0, engagement).map(act), ...["dodge", "strike", "feint", "strike", "parry", "strike"].map(duel)];
  const legacy = { version: 7, surveyVersion: 2, owner: access.owner, hullInstanceId: access.hullInstanceId, orders };
  assert.equal(earth.inspectEarthOkavangoV171(legacy, access.owner).view.field.active.view.hunt.phase, "decision");
  assert.equal(earth.commitEarthOkavangoV171(legacy, duel("finish"), access).accepted, false);
  const priorFinish = { ...legacy, orders: [...orders, duel("finish")] };
  assert.equal(earth.inspectEarthOkavangoV171(priorFinish, access.owner).view.field.active.view.hunt.phase, "down");
  assert.equal(earth.earthOkavangoSuccessorV171(legacy, priorFinish), false);
  const ending = [...["identify", "harvest"].map(duel), ...shoreRoute.slice(engagement).map(act)];
  const priorArchive = { ...legacy, orders: [...priorFinish.orders, ...ending] };
  assert.equal(earth.inspectEarthOkavangoV171(priorArchive, access.owner).view.field.archives[hunt.id].hunt.phase, "secured");
  const correctedStart = orders.map(order => order.kind === "field-prepare" && order.contractId === hunt.id ? { ...order, currentHuntRules: true } : order);
  assert.equal(earth.inspectEarthOkavangoV171({ ...legacy, orders: [...correctedStart, duel("finish")] }, access.owner).status, "invalid");
  let current = { ...legacy, orders: correctedStart };
  for (const order of [duel("spare"), ...shoreRoute.slice(engagement).map(act)]) {
    const result = earth.commitEarthOkavangoV171(current, order, access);
    assert(result.accepted, JSON.stringify(order));
    current = result.state;
  }
  assert.equal(earth.inspectEarthOkavangoV171(current, access.owner).view.field.archives[hunt.id].hunt.phase, "honored");
});
