import test from "node:test";
import assert from "node:assert/strict";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";
const qa = homeworldSceneSsrV78(), E = qa.load("app/game/systems/endgameV213.ts");
const owner = "2026-12-05T00:00:00.000Z";
const context = { owner, clanLeader: true, reserveCeded: true, longMemory: false, successor: false, huntedOrigins: ["Terre"] };
const act = (state, command) => { const result = E.actEndgameV213(state, command, context); assert.equal(result.ok, true, result.message); return result.state; };
const warlord = () => ({ ...E.emptyEndgameV213(owner), reserve: ["civilian", "mercenary"], warlord: true,
  held: { "roche-voilee": 3, dorsale: 3, moraine: 3 }, arenaHunts: 4 });

test("Un civil sans arme peut repartir dès la rencontre ; sa capture n’est pas jouée comme un duel", () => {
  let state = act(null, { type: "capture-start", captive: "civilian" });
  assert.equal(state.capture.view.phase, "decision");
  assert.equal(state.capture.view.playerHealth, 3);
  assert.equal(E.actEndgameV213(state, { type: "capture", action: "strike" }, context).ok, false);
  state = act(state, { type: "capture-release" });
  assert.equal(state.capture, null);
  assert.deepEqual(state.hold, []);
  assert.equal(state.dishonor, 0);
  assert.equal(state.arenaHunts, 0);
});

test("Dans l’arène, tuer un captif sans défense n’ajoute aucune victoire reconnue", () => {
  let state = act(warlord(), { type: "arena-start", captive: "civilian" });
  assert.equal(state.arena.view.phase, "decision");
  assert.equal(E.actEndgameV213(state, { type: "arena", action: "parry" }, context).ok, false);
  const result = E.actEndgameV213(state, { type: "arena", action: "finish" }, context);
  assert.equal(result.ok, true);
  state = result.state;
  assert.equal(state.arena, null);
  assert.equal(state.arenaHunts, 4, "aucune réécriture des archives, aucune nouvelle victoire");
  assert.equal(state.dishonor, 1);
  assert.deepEqual(state.reserve, ["mercenary"]);
  assert.match(result.message, /aucune arme.*aucune victoire/i);
  assert.ok(E.normalizeEndgameV213(JSON.parse(JSON.stringify(state)), owner));
});

test("Laisser repartir le civil retire ce captif de l’arène sans faute ni mérite fabriqués", () => {
  let state = act(warlord(), { type: "arena-start", captive: "civilian" });
  state = act(state, { type: "arena", action: "spare" });
  assert.equal(state.arena, null);
  assert.equal(state.arenaHunts, 4);
  assert.equal(state.dishonor, 0);
  assert.deepEqual(state.reserve, ["mercenary"]);
});

test("La scène rend le filet vivant, les choix applicables et le civil sans arme", () => {
  let state = act(null, { type: "capture-start", captive: "mercenary" });
  state.capture.view = { ...state.capture.view, phase: "decision", targetHealth: 0, lastEvent: "Le mercenaire est immobilisé vivant." };
  let html = qa.render("app/game/EndgamePanelV213.tsx", { state, ctx: context, disabled: false, onCommand: () => ({ ok: false, message: "fixture" }) });
  assert.match(html, /data-earth-duel-net/);
  assert.match(html, /<button[^>]*>Assurer le filet et embarquer vivant/);
  assert.match(html, /<button[^>]*>Laisser repartir vivant/);
  assert.doesNotMatch(html, />Conclure l’affrontement<|E conclure/);
  state = act(warlord(), { type: "arena-start", captive: "civilian" });
  html = qa.render("app/game/EndgamePanelV213.tsx", { state, ctx: context, disabled: false, onCommand: () => ({ ok: false, message: "fixture" }) });
  assert.match(html, /ne porte aucune arme ; aucun combat n’a eu lieu/);
  assert.match(html, /Tuer une personne sans défense/);
  assert.doesNotMatch(html, /droppedWeapon|a abandonné son arme/);
});


test("Une ancienne confrontation active du civil reprend sans combat inventé ni effacement des blessures", () => {
  const oldView = { phase: "duel", playerHealth: 1, targetHealth: 2, exchange: 2, opening: true, lastEvent: "Ancienne reprise" };
  const old = { ...warlord(), arena: { captive: "civilian", view: oldView } };
  assert.deepEqual(E.normalizeEndgameV213(JSON.parse(JSON.stringify(old)), owner).arena.view, oldView, "aucune réécriture de l’archive à la lecture");
  const view = E.endgameEncounterViewV213("civilian", oldView);
  assert.equal(view.phase, "decision");
  assert.equal(view.playerHealth, 1);
  assert.equal(view.opening, false);
  assert.equal(E.actEndgameV213(old, { type: "arena", action: "strike" }, context).ok, false);
  const freed = act(old, { type: "arena", action: "spare" });
  assert.equal(freed.arenaHunts, 4);
  assert.equal(freed.dishonor, 0);
  const capture = { ...E.emptyEndgameV213(owner), capture: { captive: "civilian", view: oldView } };
  assert.deepEqual(act(capture, { type: "capture-release" }).hold, []);
});
