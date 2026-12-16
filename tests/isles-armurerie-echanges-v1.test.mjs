// Story: ISLES-LOT-L (décisions GD3 équipement et GD5 économie) — armurerie, trophées, fabrication, échanges entre clans,
// entretien du vaisseau. Logique pure : tout passe par les données de islesArmurerieEchangesV1.json.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {build} from "esbuild";

const bundle = async entry => {
  const code = await build({stdin: {contents: entry, resolveDir: process.cwd()}, platform: "node", bundle: true, format: "esm", write: false, logLevel: "silent"});
  return import("data:text/javascript;base64," + Buffer.from(code.outputFiles[0].text).toString("base64"));
};
const a = await bundle(`export * from "./app/game/isles/islesArmurerieEchangesV1";`);
const save = await bundle(`export * from "./app/game/isles/islesSaveV1";`);
const rules = JSON.parse(await readFile("app/game/data/islesArmurerieEchangesV1.json", "utf8"));
const living = JSON.parse(await readFile("app/game/data/islesLivingWorldV1.json", "utf8"));

const mats = (bone = 0, leather = 0, components = 0) => ({bone, leather, components, fragments: 0});
const legendaires = living.legendaries.map(item => ({id: item.id, name: item.name}));
const trophy = (kind, label, extra = {}) => ({id: kind + "-" + label, kind, label, honor: 20, takenAtSeconds: 0, place: "Verdant", ...extra});
const ctx = (extra = {}) => ({rang: 1, trophees: [], legendaires, ...extra});
const piece = id => rules.pieces.find(item => item.id === id);

test("données : trois voies d'obtention, un emplacement connu par pièce, aucune monnaie humaine", () => {
  const voies = new Set(rules.pieces.map(item => item.voie));
  assert.deepEqual([...voies].sort(), ["fabrication", "rang", "trophee"]);
  const slots = rules.emplacements.map(item => item.id);
  for (const item of rules.pieces) {
    assert.ok(slots.includes(item.emplacement), item.id);
    assert.ok(["priseTrophee", "usureVaisseau", "faveurs", "parure"].includes(item.effet.type), item.id);
    if (item.voie === "rang") assert.ok(item.rang >= 1 && item.rang <= 10);
    if (item.voie === "trophee") assert.ok(item.trophee.legendaire || item.trophee.especes?.length);
    if (item.voie === "fabrication") assert.ok(item.cout.bone + item.cout.leather + item.cout.components > 0);
  }
  // Les légendaires visés existent dans le monde de l'archipel.
  for (const item of rules.pieces.filter(p => p.trophee?.legendaire)) assert.ok(legendaires.some(l => l.id === item.trophee.legendaire), item.id);
  const text = JSON.stringify(rules).toLowerCase();
  for (const word of ["dollar", "argent", "crédit", "credit", "monnaie\":", "prix\"", "€", "$"]) assert.ok(!text.includes(word), word);
  for (const clan of rules.clans) for (const offre of clan.offres) {
    for (const key of [...Object.keys(offre.donne), ...Object.keys(offre.recoit)]) assert.ok(["bone", "leather", "components"].includes(key), offre.id);
  }
});

test("enfants : jamais une condition de trophée, jamais comptés", () => {
  for (const item of rules.pieces) for (const kind of item.trophee?.especes ?? []) assert.ok(!rules.jamaisCibles.includes(kind));
  const fake = {...rules, pieces: [...rules.pieces, {id: "x", label: "x", emplacement: "cape", voie: "trophee", trophee: {especes: ["enfant"], min: 1}, effet: {type: "parure"}}]};
  const r = a.islesArmurerieConditionV1(fake, fake.pieces.at(-1), a.createIslesArmurerieV1(), ctx({trophees: [trophy("enfant", "x")]}));
  assert.equal(r.ok, false);
});

test("rang : l'armurerie remet la pièce au rang, et la garde si le rang baisse", () => {
  let s = a.createIslesArmurerieV1();
  let r = a.synchroniserIslesArmurerieV1(s, rules, ctx({rang: 1}));
  assert.deepEqual(r.state.obtenues, []);
  r = a.synchroniserIslesArmurerieV1(s, rules, ctx({rang: 2}));
  assert.deepEqual(r.state.obtenues, ["brassard-de-prise"]);
  assert.match(r.notes[0], /Brassard de prise/);
  s = r.state;
  r = a.synchroniserIslesArmurerieV1(s, rules, ctx({rang: 1}));
  assert.deepEqual(r.state.obtenues, ["brassard-de-prise"]);
  assert.equal(r.notes.length, 0);
  r = a.synchroniserIslesArmurerieV1(s, rules, ctx({rang: 6}));
  assert.deepEqual(r.state.obtenues.sort(), ["brassard-de-prise", "ceinture-de-coque", "epauliere-d-emissaire"]);
  const cond = a.islesArmurerieConditionV1(rules, piece("ceinture-de-coque"), a.createIslesArmurerieV1(), ctx({rang: 3}));
  assert.equal(cond.ok, false); assert.match(cond.raison, /rang 4/);
});

test("trophée par trophée : proie phare comptée, légendaire reconnu par son nom", () => {
  const s = a.createIslesArmurerieV1();
  let r = a.synchroniserIslesArmurerieV1(s, rules, ctx({trophees: [trophy("requin", "Requin de récif")]}));
  assert.ok(!r.state.obtenues.includes("brassard-dents-de-recif"));
  r = a.synchroniserIslesArmurerieV1(s, rules, ctx({trophees: [trophy("requin", "a"), trophy("requin", "b", {id: "r2"})]}));
  assert.ok(r.state.obtenues.includes("brassard-dents-de-recif"));
  const name = legendaires.find(l => l.id === "vieille-griffe").name;
  r = a.synchroniserIslesArmurerieV1(s, rules, ctx({trophees: [trophy("ours-brun", "Ours brun")]}));
  assert.ok(!r.state.obtenues.includes("ceinture-de-vieille-griffe"));
  r = a.synchroniserIslesArmurerieV1(s, rules, ctx({trophees: [trophy("ours-brun", name)]}));
  assert.ok(r.state.obtenues.includes("ceinture-de-vieille-griffe"));
  r = a.synchroniserIslesArmurerieV1(s, rules, ctx({trophees: [trophy("ours-brun", "Trophée", {named: name})]}));
  assert.ok(r.state.obtenues.includes("ceinture-de-vieille-griffe"));
  // Les pièces de fabrication ne s'obtiennent jamais seules.
  assert.ok(!r.state.obtenues.includes("cape-de-cuir-tanne"));
});

test("fabrication : paie les prélèvements, refuse sans matériaux, ne fabrique qu'une fois", () => {
  const s = a.createIslesArmurerieV1();
  let r = a.fabriquerIslesPieceV1(s, rules, mats(1, 1, 0), "cape-de-cuir-tanne");
  assert.equal(r.ok, false); assert.match(r.message, /manque/); assert.deepEqual(r.materials, mats(1, 1, 0));
  r = a.fabriquerIslesPieceV1(s, rules, mats(5, 20, 3), "cape-de-cuir-tanne");
  assert.equal(r.ok, true); assert.deepEqual(r.materials, mats(3, 8, 3)); assert.ok(r.state.obtenues.includes("cape-de-cuir-tanne"));
  const again = a.fabriquerIslesPieceV1(r.state, rules, r.materials, "cape-de-cuir-tanne");
  assert.equal(again.ok, false); assert.deepEqual(again.materials, r.materials);
  assert.equal(a.fabriquerIslesPieceV1(s, rules, mats(99, 99, 99), "brassard-de-prise").ok, false);
  assert.equal(a.fabriquerIslesPieceV1(s, rules, mats(99, 99, 99), "inconnue").ok, false);
});

test("équiper : une pièce par emplacement, seulement si obtenue ; effets combinés", () => {
  let s = a.createIslesArmurerieV1();
  assert.equal(a.equiperIslesPieceV1(s, rules, "brassard-de-prise").ok, false);
  s = a.synchroniserIslesArmurerieV1(s, rules, ctx({rang: 4})).state;
  let r = a.equiperIslesPieceV1(s, rules, "brassard-de-prise"); assert.equal(r.ok, true); s = r.state;
  r = a.equiperIslesPieceV1(s, rules, "ceinture-de-coque"); s = r.state;
  assert.deepEqual(s.portees, {brassard: "brassard-de-prise", ceinture: "ceinture-de-coque"});
  let e = a.islesArmurerieEffetsV1(s, rules);
  assert.equal(e.priseTrophee, 0.8); assert.equal(e.usureVaisseau, 0.8); assert.equal(e.faveursEnPlus, 0);
  s = a.retirerIslesPieceV1(s, rules, "brassard").state;
  e = a.islesArmurerieEffetsV1(s, rules);
  assert.equal(e.priseTrophee, 1);
  assert.deepEqual(a.islesArmurerieEffetsV1(a.createIslesArmurerieV1(), rules), {priseTrophee: 1, usureVaisseau: 1, faveursEnPlus: 0});
});

test("échange entre clans : rang requis, matériaux contre matériaux, faveurs, limite par jour", () => {
  const s = a.createIslesArmurerieV1();
  let r = a.echangerIslesClanV1(s, rules, mats(0, 10, 0), {clan: "recif-noir", offre: "recif-cuir-composants", jour: 3, rang: 1});
  assert.equal(r.ok, false); assert.match(r.message, /rang 2/);
  r = a.echangerIslesClanV1(s, rules, mats(0, 2, 0), {clan: "recif-noir", offre: "recif-cuir-composants", jour: 3, rang: 2});
  assert.equal(r.ok, false);
  r = a.echangerIslesClanV1(s, rules, mats(0, 10, 0), {clan: "recif-noir", offre: "recif-cuir-composants", jour: 3, rang: 2});
  assert.equal(r.ok, true); assert.deepEqual(r.materials, mats(0, 6, 2)); assert.equal(r.state.faveurs["recif-noir"], 1);
  r = a.echangerIslesClanV1(r.state, rules, r.materials, {clan: "recif-noir", offre: "recif-cuir-composants", jour: 3, rang: 2});
  assert.equal(r.ok, true);
  const third = a.echangerIslesClanV1(r.state, rules, mats(0, 10, 0), {clan: "recif-noir", offre: "recif-cuir-composants", jour: 3, rang: 2});
  assert.equal(third.ok, false); assert.match(third.message, /demain|jour/);
  const next = a.echangerIslesClanV1(r.state, rules, mats(0, 10, 0), {clan: "recif-noir", offre: "recif-cuir-composants", jour: 4, rang: 2});
  assert.equal(next.ok, true);
  // Une offre d'un autre clan n'est pas acceptée sous ce nom.
  assert.equal(a.echangerIslesClanV1(s, rules, mats(9, 9, 9), {clan: "recif-noir", offre: "serres-os-cuir", jour: 3, rang: 9}).ok, false);
});

test("faveurs : bonus de l'épaulière, plafond, propres à chaque clan, dépensées en services", () => {
  let s = a.synchroniserIslesArmurerieV1(a.createIslesArmurerieV1(), rules, ctx({rang: 6})).state;
  s = a.equiperIslesPieceV1(s, rules, "epauliere-d-emissaire").state;
  let m = mats(99, 99, 99);
  for (let day = 0; day < 10; day++) { const r = a.echangerIslesClanV1(s, rules, m, {clan: "recif-noir", offre: "recif-os-composants", jour: day, rang: 6}); s = r.state; m = r.materials; }
  assert.equal(s.faveurs["recif-noir"], rules.faveurs.max);
  assert.equal(s.faveurs["serres-hautes"] ?? 0, 0);
  const serv = a.servirIslesClanV1(s, rules, m, {clan: "recif-noir", service: "recif-epave", rang: 6});
  assert.equal(serv.ok, true); assert.equal(serv.state.faveurs["recif-noir"], rules.faveurs.max - 3); assert.equal(serv.materials.components, m.components + 5);
  const none = a.servirIslesClanV1(a.createIslesArmurerieV1(), rules, m, {clan: "recif-noir", service: "recif-epave", rang: 6});
  assert.equal(none.ok, false); assert.match(none.message, /faveur/);
});

test("vaisseau : usure par vol et par jour, immobilisé au seuil, entretien au repaire", () => {
  let s = a.createIslesArmurerieV1();
  s = a.vieillirIslesVaisseauV1(s, rules, 10);
  assert.equal(s.vaisseau.usure, 0); assert.equal(s.vaisseau.jour, 10);
  s = a.vieillirIslesVaisseauV1(s, rules, 13);
  assert.equal(s.vaisseau.usure, 3 * rules.vaisseau.parJour);
  s = a.vieillirIslesVaisseauV1(s, rules, 12);
  assert.equal(s.vaisseau.usure, 3 * rules.vaisseau.parJour);
  let v = a.volIslesVaisseauV1(s, rules);
  assert.equal(v.ok, true); assert.equal(v.state.vaisseau.usure, 3 + rules.vaisseau.parVol);
  s = {...s, vaisseau: {...s.vaisseau, usure: rules.vaisseau.immobilise}};
  assert.equal(a.islesVaisseauEtatV1(s, rules).immobilise, true);
  v = a.volIslesVaisseauV1(s, rules); assert.equal(v.ok, false); assert.match(v.message, /entretien/i);
  let e = a.entretenirIslesVaisseauV1(s, rules, mats(0, 0, 1));
  assert.equal(e.ok, false);
  e = a.entretenirIslesVaisseauV1(s, rules, mats(0, 5, 10));
  assert.equal(e.ok, true); assert.equal(e.state.vaisseau.usure, rules.vaisseau.immobilise - rules.vaisseau.entretien.palier);
  assert.deepEqual(e.materials, mats(0, 4, 7));
  assert.equal(a.entretenirIslesVaisseauV1(a.createIslesArmurerieV1(), rules, mats(9, 9, 9)).ok, false);
});

test("vaisseau : les pièces d'entretien réduisent l'usure, la révision d'un clan la retire", () => {
  let s = a.synchroniserIslesArmurerieV1(a.createIslesArmurerieV1(), rules, ctx({rang: 6})).state;
  s = a.equiperIslesPieceV1(s, rules, "ceinture-de-coque").state;
  const v = a.volIslesVaisseauV1(s, rules);
  assert.equal(v.state.vaisseau.usure, Math.round(rules.vaisseau.parVol * 0.8));
  let worn = {...s, vaisseau: {usure: 90, jour: 1}, faveurs: {"houle-lente": 2}};
  const r = a.servirIslesClanV1(worn, rules, mats(), {clan: "houle-lente", service: "houle-revision", rang: 6});
  assert.equal(r.ok, true); assert.equal(r.state.vaisseau.usure, 50); assert.equal(r.state.faveurs["houle-lente"] ?? 0, 0);
});

test("déterminisme et sauvegarde : normalisation sûre, état vide non écrit", () => {
  assert.deepEqual(a.normalizeIslesArmurerieV1(null, rules), a.createIslesArmurerieV1());
  assert.deepEqual(a.normalizeIslesArmurerieV1("x", rules), a.createIslesArmurerieV1());
  const raw = {obtenues: ["brassard-de-prise", "inconnue", 3], portees: {brassard: "brassard-de-prise", cape: "cape-de-cuir-tanne", ceinture: "brassard-de-prise"},
    faveurs: {"recif-noir": 99, "clan-fantome": 2}, echanges: {"recif-cuir-composants": {jour: 3, n: 1}, bad: {jour: "x"}}, vaisseau: {usure: 500, jour: 4}};
  const n = a.normalizeIslesArmurerieV1(raw, rules);
  assert.deepEqual(n.obtenues, ["brassard-de-prise"]);
  assert.deepEqual(n.portees, {brassard: "brassard-de-prise"});
  assert.deepEqual(n.faveurs, {"recif-noir": rules.faveurs.max});
  assert.deepEqual(n.echanges, {"recif-cuir-composants": {jour: 3, n: 1}});
  assert.deepEqual(n.vaisseau, {usure: rules.vaisseau.max, jour: 4});
  assert.equal(a.islesArmurerieVideV1(a.createIslesArmurerieV1()), true);
  assert.equal(a.islesArmurerieVideV1(n), false);
  // Profil : champ facultatif, absent des anciens profils, relu tel quel.
  const old = save.migrateIslesProfileV1({version: 1, honor: 10});
  assert.equal("armurerieV1" in old, false);
  const kept = save.migrateIslesProfileV1({version: 1, honor: 10, armurerieV1: raw});
  assert.deepEqual(kept.armurerieV1, n);
  const empty = save.migrateIslesProfileV1({version: 1, armurerieV1: a.createIslesArmurerieV1()});
  assert.equal("armurerieV1" in empty, false);
});

test("vue du panneau : hors repaire, tout est refusé avec une raison lisible", () => {
  const s = a.synchroniserIslesArmurerieV1(a.createIslesArmurerieV1(), rules, ctx({rang: 2})).state;
  const loin = a.islesArmurerieVueV1(s, rules, mats(9, 9, 9), {...ctx({rang: 2}), auRepaire: false, jour: 1});
  assert.equal(loin.auRepaire, false);
  assert.ok(loin.pieces.every(item => !item.peutEquiper && !item.peutFabriquer));
  const ici = a.islesArmurerieVueV1(s, rules, mats(9, 30, 9), {...ctx({rang: 2}), auRepaire: true, jour: 1});
  assert.ok(ici.pieces.find(item => item.id === "brassard-de-prise").peutEquiper);
  assert.ok(ici.pieces.find(item => item.id === "cape-de-cuir-tanne").peutFabriquer);
  assert.equal(ici.clans.find(c => c.id === "recif-noir").ouvert, true);
  assert.equal(ici.clans.find(c => c.id === "houle-lente").ouvert, false);
  assert.equal(ici.vaisseau.usure, 0);
  assert.deepEqual(a.islesArmurerieVueV1(s, rules, mats(9, 30, 9), {...ctx({rang: 2}), auRepaire: true, jour: 1}), ici);
});

test("branchement : profil, mode et panneau du clan", async () => {
  const mode = await readFile("app/game/IslesModeV1.tsx", "utf8");
  const saveSrc = await readFile("app/game/isles/islesSaveV1.ts", "utf8");
  assert.match(saveSrc, /armurerieV1\?: IslesArmurerieSaveV1/);
  assert.match(mode, /from "\.\/isles\/islesArmurerieEchangesV1"/);
  assert.match(mode, /IslesArmureriePanelV1/);
  assert.match(mode, /volIslesVaisseauV1/);
  assert.match(mode, /priseTrophee/);
  assert.match(mode, /data-isles-armurerie-toggle/);
});
