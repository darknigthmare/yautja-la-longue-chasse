// Story: ISLES-LOT-K (décision IA10) — compagnons convocables selon la fonction.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {build} from "esbuild";

const code = await build({stdin: {contents: `export * from "./app/game/isles/islesCompagnonsV1";`, resolveDir: process.cwd()},
  platform: "node", bundle: true, format: "esm", write: false});
const k = await import("data:text/javascript;base64," + Buffer.from(code.outputFiles[0].text).toString("base64"));
const rules = JSON.parse(await readFile("app/game/data/islesCompagnonsV1.json", "utf8"));

const at = {x: 0, y: 0, z: 0, facing: 0};
const calme = {alerte: 0, legendaireProche: false};
const traque = {alerte: rules.clan.alerteMin, legendaireProche: false};
const legende = {alerte: 0, legendaireProche: true};
const flat = () => 0;
const step = (state, extra = {}) => k.stepIslesCompagnonsV1(state, rules, {dt: 0.1, actor: at, cibles: [], vent: null,
  contexte: calme, groundAt: flat, ...extra});
const run = (state, seconds, extra = {}) => { const outs = []; for (let t = 0; t < seconds - 1e-9; t += 0.1) outs.push(step(state, extra)); return outs; };

test("les données couvrent les quatre fonctions et leurs compagnons", () => {
  assert.deepEqual(Object.keys(rules.fonctions).sort(), ["attaquer", "couvrir", "marquer", "pister"]);
  for (const f of Object.values(rules.fonctions)) assert.ok(["chien", "clan"].includes(f.compagnon));
  assert.ok(rules.chien.recharge > 0 && rules.clan.recharge > 0 && rules.limites.simultanes >= 2);
});

test("légitimité : jamais d’enfant, de non-armé ni de désarmé", () => {
  const ok = k.islesCompagnonCibleLegitimeV1;
  assert.equal(ok({id: "a", x: 0, y: 0, z: 0, kind: "human", armed: true}), true);
  assert.equal(ok({id: "b", x: 0, y: 0, z: 0, kind: "human", armed: false}), false);
  assert.equal(ok({id: "c", x: 0, y: 0, z: 0, kind: "human", armed: true, disarmed: true}), false);
  assert.equal(ok({id: "d", x: 0, y: 0, z: 0, kind: "human", armed: true, child: true}), false);
  assert.equal(ok({id: "e", x: 0, y: 0, z: 0, kind: "beast", minor: true}), false);
  assert.equal(ok({id: "f", x: 0, y: 0, z: 0, kind: "beast"}), true);
  assert.equal(ok({id: "g", x: 0, y: 0, z: 0, kind: "beast", dead: true}), false);
  assert.equal(ok({id: "h", x: 0, y: 0, z: 0, kind: "human", armed: true, protectedPrey: true}), false);
});

test("le chien se convoque par fonction, puis la recharge et la limite par sortie s’appliquent", () => {
  const s = k.createIslesCompagnonsV1();
  const r = k.convoquerIslesCompagnonV1(s, rules, "pister", calme, at);
  assert.equal(r.accepte, true); assert.equal(s.chien.fonction, "pister"); assert.equal(s.chien.nom, rules.chien.nom);
  // Changer de fonction un chien déjà présent ne consomme rien.
  assert.equal(k.convoquerIslesCompagnonV1(s, rules, "marquer", calme, at).accepte, true);
  assert.equal(s.chien.fonction, "marquer"); assert.equal(s.convocations.chien, 1);
  k.renvoyerIslesCompagnonV1(s, rules, "chien"); assert.equal(s.chien, null);
  const again = k.convoquerIslesCompagnonV1(s, rules, "pister", calme, at);
  assert.deepEqual([again.accepte, again.raison], [false, "recharge"]);
  run(s, rules.chien.recharge + 0.2);
  assert.equal(k.convoquerIslesCompagnonV1(s, rules, "pister", calme, at).accepte, true);
  s.convocations.chien = rules.chien.parSortie; k.renvoyerIslesCompagnonV1(s, rules, "chien"); s.recharges.chien = 0;
  assert.equal(k.convoquerIslesCompagnonV1(s, rules, "pister", calme, at).raison, "parSortie");
});

test("le chien du chenil déjà déployé n’est pas dédoublé, et son nom est repris", () => {
  const s = k.createIslesCompagnonsV1();
  assert.equal(k.convoquerIslesCompagnonV1(s, rules, "pister", {...calme, chienDuChenilPresent: true}, at).raison, "chienDuChenil");
  assert.equal(k.convoquerIslesCompagnonV1(s, rules, "pister", calme, at, {nomChien: "Vash"}).accepte, true);
  assert.equal(s.chien.nom, "Vash");
});

test("le membre du clan ne vient que pour une chasse précise : légendaire ou alerte haute", () => {
  const s = k.createIslesCompagnonsV1();
  assert.equal(k.convoquerIslesCompagnonV1(s, rules, "couvrir", calme, at).raison, "contexte");
  assert.equal(k.convoquerIslesCompagnonV1(s, rules, "couvrir", {alerte: rules.clan.alerteMin - 1, legendaireProche: false}, at).raison, "contexte");
  assert.equal(k.convoquerIslesCompagnonV1(s, rules, "couvrir", legende, at).accepte, true);
  assert.equal(s.clan.rang, rules.clan.membres.aine.rang, "un aîné pour une proie légendaire");
  assert.equal(s.clan.camoufle, true);
  const t = k.createIslesCompagnonsV1();
  k.convoquerIslesCompagnonV1(t, rules, "couvrir", traque, at);
  assert.equal(t.clan.rang, rules.clan.membres.eleve.rang, "un élève pour une alerte haute");
});

test("limite de compagnons simultanés", () => {
  const strict = {...rules, limites: {...rules.limites, simultanes: 1}};
  const s = k.createIslesCompagnonsV1();
  assert.equal(k.convoquerIslesCompagnonV1(s, strict, "pister", calme, at).accepte, true);
  assert.equal(k.convoquerIslesCompagnonV1(s, strict, "couvrir", legende, at).raison, "limite");
});

test("le membre du clan repart une fois la chasse finie (après la grâce) ou au bout de sa durée", () => {
  const s = k.createIslesCompagnonsV1();
  k.convoquerIslesCompagnonV1(s, rules, "couvrir", legende, at);
  run(s, rules.clan.grace - 1, {contexte: legende});
  assert.ok(s.clan, "la chasse continue : il reste");
  const outs = run(s, rules.clan.grace + 0.5, {contexte: calme});
  assert.equal(s.clan, null);
  assert.ok(outs.some(o => o.departs.includes("compagnon-clan")));
  assert.match(s.message, /repart/);
  const t = k.createIslesCompagnonsV1();
  k.convoquerIslesCompagnonV1(t, rules, "couvrir", legende, at);
  run(t, rules.clan.dureeMax + 0.5, {contexte: legende});
  assert.equal(t.clan, null, "durée maximale atteinte");
});

test("la couverture vise une menace armée, jamais un désarmé ; le tir lève le camouflage", () => {
  const s = k.createIslesCompagnonsV1();
  k.convoquerIslesCompagnonV1(s, rules, "couvrir", traque, at);
  const desarme = {id: "p1", x: 6, y: 0, z: 6, kind: "human", armed: true, disarmed: true, threatening: true};
  const civil = {id: "p2", x: 5, y: 0, z: 5, kind: "human", armed: false, threatening: true};
  const enfant = {id: "p3", x: 4, y: 0, z: 4, kind: "human", armed: true, child: true, threatening: true};
  let hits = run(s, 3, {contexte: traque, cibles: [desarme, civil, enfant]}).flatMap(o => o.hits);
  assert.equal(hits.length, 0); assert.equal(s.clan.camoufle, true);
  const tireur = {id: "p4", x: 8, y: 0, z: 8, kind: "human", armed: true, threatening: true};
  hits = run(s, 2, {contexte: traque, cibles: [desarme, civil, enfant, tireur]}).flatMap(o => o.hits);
  assert.ok(hits.length >= 1); assert.ok(hits.every(h => h.cibleId === "p4" && h.source === "companion"));
  assert.equal(s.clan.camoufle, false);
  run(s, rules.clan.couverture.decamoufle + 0.5, {contexte: traque});
  assert.equal(s.clan.camoufle, true, "il se recamoufle une fois la menace passée");
});

test("le chien n’est envoyé que sur une cible armée et lâche une cible désarmée", () => {
  const s = k.createIslesCompagnonsV1();
  const civil = {id: "c", x: 3, y: 0, z: 3, kind: "human", armed: false, threatening: false};
  assert.equal(k.convoquerIslesCompagnonV1(s, rules, "attaquer", calme, at, {cibles: [civil]}).raison, "aucuneCible");
  assert.equal(s.chien, null, "un refus ne consomme pas la convocation");
  assert.equal(k.convoquerIslesCompagnonV1(s, rules, "attaquer", calme, at, {cibles: [civil], cibleId: "c"}).raison, "cibleInterdite");
  const arme = {id: "a", x: 4, y: 0, z: 0, kind: "human", armed: true, threatening: true};
  assert.equal(k.convoquerIslesCompagnonV1(s, rules, "attaquer", calme, at, {cibles: [civil, arme]}).accepte, true);
  assert.equal(s.chien.cibleId, "a");
  const hits = run(s, 3, {cibles: [civil, arme]}).flatMap(o => o.hits);
  assert.ok(hits.length >= 1 && hits.every(h => h.cibleId === "a" && h.source === "hound"));
  run(s, 0.2, {cibles: [civil, {...arme, disarmed: true}]});
  assert.equal(s.chien.cibleId, null); assert.equal(s.chien.fonction, "pister");
  const after = run(s, 3, {cibles: [civil, {...arme, disarmed: true}]}).flatMap(o => o.hits);
  assert.equal(after.length, 0);
});

test("le chien piste l’odeur portée par le vent (système d’odeur de l’écosystème)", () => {
  const proie = {id: "cerf", x: 0, y: 0, z: 40, kind: "beast"};
  // Vent soufflant de la proie vers le chien (vers −z) : l’odeur porte.
  const sousLeVent = k.createIslesCompagnonsV1();
  k.convoquerIslesCompagnonV1(sousLeVent, rules, "pister", calme, at);
  const a = step(sousLeVent, {cibles: [proie], vent: {x: 0, z: -1, speed: 4}});
  assert.equal(a.piste?.cibleId, "cerf"); assert.ok(a.piste.force > 0);
  // Vent contraire : rien.
  const contre = k.createIslesCompagnonsV1();
  k.convoquerIslesCompagnonV1(contre, rules, "pister", calme, at);
  assert.equal(step(contre, {cibles: [proie], vent: {x: 0, z: 1, speed: 4}}).piste, null);
  // Un enfant ou un civil ne sont jamais pistés.
  const p = k.createIslesCompagnonsV1();
  k.convoquerIslesCompagnonV1(p, rules, "pister", calme, at);
  assert.equal(step(p, {cibles: [{id: "x", x: 0, y: 0, z: 3, kind: "human", armed: false}], vent: {x: 0, z: -1, speed: 4}}).piste, null);
});

test("le chien marque les proies légitimes proches, une à la fois, et suit son maître en laisse", () => {
  const s = k.createIslesCompagnonsV1();
  k.convoquerIslesCompagnonV1(s, rules, "marquer", calme, at);
  const cibles = [{id: "b1", x: 3, y: 0, z: 3, kind: "beast"}, {id: "b2", x: 5, y: 0, z: 2, kind: "beast"},
    {id: "civ", x: 2, y: 0, z: 2, kind: "human", armed: false}];
  const marks = run(s, rules.chien.marquage.intervalle * 2 + 0.3, {cibles}).flatMap(o => o.marques);
  assert.deepEqual([...new Set(marks.map(m => m.cibleId))].sort(), ["b1", "b2"]);
  assert.ok(marks.every(m => m.seconds === rules.chien.marquage.secondes));
  const far = {x: 100, y: 0, z: 0, facing: 0};
  run(s, 30, {actor: far});
  assert.ok(Math.hypot(s.chien.x - far.x, s.chien.z - far.z) < rules.chien.suivre + 1, "il rejoint son maître");
});

test("dégâts, mort et vue du tiroir", () => {
  const s = k.createIslesCompagnonsV1();
  k.convoquerIslesCompagnonV1(s, rules, "pister", calme, at);
  assert.equal(k.damageIslesCompagnonV1(s, "compagnon-chien", 5), true);
  assert.equal(s.chien.pv, rules.chien.pointsDeVie - 5);
  k.damageIslesCompagnonV1(s, "compagnon-chien", 999);
  const out = step(s);
  assert.equal(s.chien, null); assert.ok(out.departs.includes("compagnon-chien"));
  const vue = k.islesCompagnonsVueV1(s, rules, calme);
  assert.equal(vue.fonctions.length, 4);
  assert.equal(vue.fonctions.find(f => f.id === "couvrir").raison, "contexte");
  assert.equal(vue.fonctions.find(f => f.id === "pister").raison, "recharge");
  assert.ok(vue.fonctions.find(f => f.id === "pister").message.includes("s"));
});

test("le raccourci contextuel choisit la fonction utile", () => {
  const f = k.islesCompagnonFonctionContextuelleV1;
  const s = k.createIslesCompagnonsV1();
  assert.equal(f(s, rules, legende, [], at), "couvrir");
  const arme = {id: "a", x: 4, y: 0, z: 0, kind: "human", armed: true, threatening: true};
  assert.equal(f(s, rules, calme, [arme], at), "attaquer");
  assert.equal(f(s, rules, calme, [], at), "pister");
  k.convoquerIslesCompagnonV1(s, rules, "pister", calme, at);
  assert.equal(f(s, rules, calme, [], at), "marquer");
});

test("déterminisme : deux séances identiques donnent le même état", () => {
  const play = () => { const s = k.createIslesCompagnonsV1();
    k.convoquerIslesCompagnonV1(s, rules, "pister", calme, at);
    k.convoquerIslesCompagnonV1(s, rules, "couvrir", legende, at);
    run(s, 5, {cibles: [{id: "b", x: 6, y: 0, z: 9, kind: "beast", threatening: true}], vent: {x: 0.6, z: -0.8, speed: 3}, contexte: legende});
    return JSON.stringify(s); };
  assert.equal(play(), play());
});

test("traduction des sujets de la séance et proie légendaire proche", () => {
  const c = k.islesCompagnonCibleDepuisSujetV1({id: "h1", x: 1, y: 0, z: 1, kind: "human", armed: true, disarmedFor: 3});
  assert.equal(c.disarmed, true); assert.equal(k.islesCompagnonCibleLegitimeV1(c), false);
  assert.equal(k.islesCompagnonCibleLegitimeV1(k.islesCompagnonCibleDepuisSujetV1({id: "h2", x: 0, y: 0, z: 0, kind: "human", armed: true, surrendered: true})), false);
  assert.equal(k.islesCompagnonCibleDepuisSujetV1({id: "a", x: 0, y: 0, z: 0, kind: "beast", hurt: true}).bleeding, true);
  const leg = {id: "animal:leg:roi-des-marais", x: 0, y: 0, z: rules.clan.legendaireDistance - 1, kind: "beast"};
  assert.equal(k.islesCompagnonLegendaireProcheV1(rules, [leg], at), true);
  assert.equal(k.islesCompagnonLegendaireProcheV1(rules, [{...leg, dead: true}], at), false);
  assert.equal(k.islesCompagnonLegendaireProcheV1(rules, [{...leg, z: rules.clan.legendaireDistance + 1}], at), false);
  assert.equal(k.islesCompagnonLegendaireProcheV1(rules, [{...leg, id: "animal:cerf-1"}], at), false);
});
