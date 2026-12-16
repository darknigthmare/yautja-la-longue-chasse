// Story: ISLES-LOT-N (décisions GD1, GD7, GD9) — fil de chasse : trois boucles, durée par cible, chapitres et arcs émergents.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {build} from "esbuild";

const code = await build({stdin: {contents: `export * from "./app/game/isles/islesFilDeChasseV1";`, resolveDir: process.cwd()},
  platform: "node", bundle: true, format: "esm", write: false});
const k = await import("data:text/javascript;base64," + Buffer.from(code.outputFiles[0].text).toString("base64"));
const rules = JSON.parse(await readFile("app/game/data/islesFilDeChasseV1.json", "utf8"));
const missions = JSON.parse(await readFile("app/game/data/islesMissionsV1.json", "utf8"));
const grayhaven = JSON.parse(await readFile("app/game/data/islesGrayhavenCampaignV1.json", "utf8"));
const siege = JSON.parse(await readFile("app/game/data/islesSiegeIronhookV1.json", "utf8"));
const living = JSON.parse(await readFile("app/game/data/islesLivingWorldV1.json", "utf8"));

const step = (state, events = [], extra = {}) => k.stepIslesFilV1(rules, state, {dt: 0, day: 0, events, ...extra});
const kill = (extra = {}) => ({type: "kill", island: "verdant", kind: "jaguar", human: false, armed: false, seen: false, fault: false, ...extra});
const sorties = (out, type) => out.sorties.filter(s => s.type === type);

test("données : trois boucles, deux paliers de durée, chapitres et arcs sur le fil rouge", () => {
  assert.deepEqual(rules.boucles.map(b => b.id), ["traque", "contrats", "bac-a-sable"]);
  assert.deepEqual(rules.boucles[0].cycle, ["proie", "trophée", "honneur"]);
  assert.ok(rules.boucles.some(b => b.id === rules.boucleParDefaut));
  const {ordinaire, grande} = rules.duree.paliers;
  assert.equal(ordinaire.minMinutes, 20); assert.equal(ordinaire.maxMinutes, 40);
  assert.ok(grande.minMinutes >= 60 && grande.maxMinutes > grande.minMinutes);
  assert.deepEqual(Object.keys(rules.fils).sort(), ["argos", "bad-blood", "hale"]);
  for (const c of rules.chapitres) assert.ok(rules.fils[c.fil], c.id);
  for (const a of rules.arcs.modeles) assert.ok(rules.fils[a.fil], a.id);
  for (const fil of Object.keys(rules.fils)) {
    assert.ok(rules.chapitres.some(c => c.fil === fil), "chapitre " + fil);
    assert.ok(rules.arcs.modeles.some(a => a.fil === fil), "arc " + fil);
  }
  assert.deepEqual(new Set(rules.arcs.modeles.map(a => a.type)), new Set(["rumeur", "vengeance", "legende"]));
});

test("les chapitres pointent sur des missions qui existent déjà (rien n'est dupliqué)", () => {
  const known = new Set([...missions.list.map(m => m.id), ...grayhaven.missions.list.map(m => m.id), siege.mission.id]);
  for (const c of rules.chapitres) for (const cond of c.fini) for (const id of cond.missions ?? []) assert.ok(known.has(id), c.id + " → " + id);
  for (const id of rules.grandesMissions) assert.ok(known.has(id), id);
});

test("les enfants ne sont jamais des cibles : aucun arc ne naît ni ne se résout par eux", () => {
  const types = living.people.types;
  const children = Object.entries(types).filter(([, t]) => t.child).map(([id]) => id);
  assert.ok(children.length > 0);
  for (const id of children) assert.ok(rules.jamaisCibles.includes(id), id);
  for (const a of rules.arcs.modeles) for (const f of [a.declencheur.filtre, a.resolution.filtre, a.echec?.filtre].filter(Boolean)) {
    for (const kind of f.kinds ?? []) { assert.ok(!types[kind]?.child, a.id + " " + kind); assert.equal(types[kind]?.armed, true, a.id + " " + kind); }
  }
  let state = k.createIslesFilV1();
  for (let i = 0; i < 6; i++) state = step(state, [kill({kind: "enfant", human: true, seen: true, fault: true}), kill({child: true, human: true, seen: true, fault: true})]).state;
  assert.equal(state.arcs.length, 0);
  assert.deepEqual(state.compteurs, {});
});

test("GD1 · boucle active : le dernier événement dans la fenêtre, sinon la chasse, sinon le bac à sable", () => {
  let state = k.createIslesFilV1();
  assert.equal(k.islesFilBoucleActiveV1(rules, state), "bac-a-sable");
  state = step(state, [{type: "trophyTaken", island: "verdant"}], {dt: 1}).state;
  assert.equal(k.islesFilBoucleActiveV1(rules, state), "traque");
  state = step(state, [{type: "contractRead", island: "verdant", count: 2}], {dt: 1}).state;
  assert.equal(k.islesFilBoucleActiveV1(rules, state), "contrats");
  state = step(state, [{type: "worldEvent", id: "festival", label: "Fête", island: "verdant"}], {dt: 1}).state;
  assert.equal(k.islesFilBoucleActiveV1(rules, state), "bac-a-sable");
  // Hors de la fenêtre, c'est la chasse engagée (le contrat lu) qui donne la boucle.
  state = step(state, [], {dt: rules.focusSecondes + 1}).state;
  assert.equal(state.chasse?.cible.type, "contrat");
  assert.equal(k.islesFilBoucleActiveV1(rules, state), "contrats");
});

test("GD7 · durée : 20 à 40 min pour une chasse ordinaire, plus d'une heure pour une grande cible", () => {
  assert.deepEqual(k.islesFilDureeV1(rules, {type: "contrat", id: "c"}), {palier: "ordinaire", minMinutes: 20, maxMinutes: 40});
  assert.equal(k.islesFilDureeV1(rules, {type: "legendaire", id: "roi-de-verdant"}).palier, "grande");
  assert.equal(k.islesFilDureeV1(rules, {type: "prime", id: "le-banni"}).palier, "grande");
  assert.equal(k.islesFilDureeV1(rules, {type: "mission", id: "I-MP-02"}).palier, "ordinaire");
  assert.equal(k.islesFilDureeV1(rules, {type: "mission", id: "I-MP-08"}).palier, "grande");
  assert.ok(k.islesFilDureeV1(rules, {type: "mission", id: "I-MP-08"}).minMinutes > 60 - 1);
  const min = 60;
  assert.equal(k.islesFilPhaseV1(rules, "ordinaire", 5 * min), "approche");
  assert.equal(k.islesFilPhaseV1(rules, "ordinaire", 15 * min), "traque");
  assert.equal(k.islesFilPhaseV1(rules, "ordinaire", 30 * min), "denouement");
  assert.equal(k.islesFilPhaseV1(rules, "ordinaire", 41 * min), "prolongee");
  assert.equal(k.islesFilPhaseV1(rules, "grande", 41 * min), "traque");
});

test("GD7 · une chasse s'engage sur sa cible, une grande cible remplace une ordinaire, et se ferme avec un verdict", () => {
  let state = step(k.createIslesFilV1(), [{type: "contractRead", island: "verdant", count: 1}]).state;
  assert.equal(state.chasse.cible.palier, "ordinaire");
  state = step(state, [{type: "legendarySeen", id: "roi-de-verdant", label: "Roi-de-Verdant"}], {dt: 10}).state;
  assert.equal(state.chasse.cible.type, "legendaire");
  assert.equal(state.chasse.debut, 10);
  // Une prime vue ne remplace pas une grande cible déjà engagée.
  state = step(state, [{type: "bountySeen", id: "predicateur", label: "Le Prédicateur"}]).state;
  assert.equal(state.chasse.cible.id, "roi-de-verdant");
  let out = step(state, [{type: "legendaryTaken", id: "autre"}], {dt: 60}); state = out.state;
  assert.ok(state.chasse, "une autre cible ne ferme pas la chasse");
  out = step(state, [{type: "legendaryTaken", id: "roi-de-verdant"}], {dt: 70 * 60});
  assert.equal(out.state.chasse, null);
  const closed = sorties(out, "chasseClose")[0];
  assert.equal(closed.palier, "grande");
  assert.equal(closed.verdict, "juste");
  assert.ok(closed.minutes > 60);
  // Un contrat rempli en cinq minutes : plus court que prévu.
  state = step(k.createIslesFilV1(), [{type: "contractRead", island: "verdant", count: 1}]).state;
  out = step(state, [{type: "contractDone", id: "apex-lame", label: "Jaguar"}], {dt: 300});
  assert.equal(sorties(out, "chasseClose")[0].verdict, "court");
  // Une mission suit sa propre fourchette et se ferme sur son identifiant.
  state = step(k.createIslesFilV1(), [{type: "missionStarted", id: "I-MP-08", label: "La chasse de Hale"}]).state;
  assert.equal(state.chasse.cible.palier, "grande");
  out = step(state, [{type: "missionDone", id: "I-MP-08"}], {dt: 50 * 60});
  assert.equal(sorties(out, "chasseClose")[0].verdict, "court");
});

/** Dix primes prises (dont une nouvelle tête) : fixture du dénouement CH-15 (Story ISLES-LOT-S). */
const DIX_PRIMES = ["predicateur", "freres-kade", "la-veuve", "le-banni", "lourd", "torres", "nadia-brandt", "le-banquier", "le-dentiste", "le-dentiste~2"];

test("GD9 · chapitre courant : premier non fini ; un chapitre plus loin fini vaut pour les précédents (anciennes sauvegardes)", () => {
  const p = (extra = {}) => ({missions: {}, flags: [], cordonStage: 1, ...extra});
  assert.equal(k.islesFilChapitreV1(rules, p()).chapitre.id, "CH-01");
  assert.equal(k.islesFilChapitreV1(rules, p({flags: ["islesWelcomed"]})).chapitre.id, "CH-02");
  const c = k.islesFilChapitreV1(rules, p({flags: ["islesWelcomed"], missions: {"I-MP-02": "done"}, cordonStage: 2, }));
  assert.equal(c.chapitre.id, "CH-04");
  assert.deepEqual(c.progression, {faits: 0, total: 2});
  assert.deepEqual(k.islesFilChapitreV1(rules, p({missions: {"I-MP-02": "done", "I-MP-03": "done"}, cordonStage: 2, flags: ["islesWelcomed"]})).progression, {faits: 1, total: 2});
  // Une sauvegarde qui a fini Hale sans drapeaux de scène : tout ce qui précède est tenu pour fait.
  const late = k.islesFilChapitreV1(rules, p({flags: ["haleArcEnded"]}));
  assert.equal(late.chapitre.id, "CH-08");
  assert.equal(late.index, 7);
  // Lot S : le siège clôt CH-09, la campagne se poursuit jusqu'au dénouement de CH-15.
  const siege = k.islesFilChapitreV1(rules, p({flags: ["siegeDone"]}));
  assert.equal(siege.chapitre.id, "CH-10");
  assert.equal(siege.index, 9);
  const all = k.islesFilChapitreV1(rules, p({flags: ["siegeDone", "haleArcEnded", "vashtarJudged"], primes: DIX_PRIMES}));
  assert.equal(all.chapitre, null);
  assert.equal(all.index, rules.chapitres.length);
});

test("GD9 · arc de rumeur (ARGOS) : naît de deux mises à mort vues, s'éteint après deux jours de calme", () => {
  let out = step(k.createIslesFilV1(), [kill({seen: true})]);
  assert.equal(out.state.arcs.length, 0);
  out = step(out.state, [kill({seen: true})]);
  assert.equal(out.state.arcs.length, 1);
  const opened = sorties(out, "arcOuvert")[0];
  assert.equal(opened.arc.modele, "rumeur");
  assert.equal(opened.arc.ile, "verdant");
  assert.match(opened.texte, /verdant/);
  // Une autre île n'est pas concernée.
  out = step(out.state, [kill({seen: true, island: "calder"})], {day: 1});
  assert.equal(out.state.arcs.length, 1);
  out = step(out.state, [], {day: 1});
  assert.equal(out.state.arcs.length, 1);
  out = step(out.state, [], {day: 2});
  const closed = sorties(out, "arcClos")[0];
  assert.equal(closed.issue, "resolu");
  assert.equal(closed.honneur, rules.arcs.modeles.find(m => m.id === "rumeur").issues.resolu.honneur);
  assert.equal(out.state.arcs.length, 0);
  assert.equal(out.state.clos[0].modele, "rumeur");
});

test("GD9 · rumeur confirmée par d'autres témoins (échec) ; pas de réouverture pendant le délai", () => {
  let state = step(k.createIslesFilV1(), [kill({seen: true}), kill({seen: true})]).state;
  let out = step(state, [kill({seen: true})]);
  assert.equal(out.state.arcs.length, 1);
  out = step(out.state, [kill({seen: true})]);
  assert.equal(sorties(out, "arcClos")[0].issue, "echec");
  assert.ok(sorties(out, "arcClos")[0].codex);
  state = step(out.state, [kill({seen: true}), kill({seen: true})], {day: 1}).state;
  assert.equal(state.arcs.length, 0, "délai de réouverture");
  state = step(state, [kill({seen: true}), kill({seen: true})], {day: 1 + rules.arcs.cooldownJours}).state;
  assert.equal(state.arcs.length, 1);
});

test("GD9 · vengeance des hommes de Hale : trois chasseurs tombés, le vengeur adulte et armé tombe à son tour, ou le serment s'oublie", () => {
  const hunter = kill({human: true, armed: true, kind: "chasseur", island: "tallgrass"});
  let state = k.createIslesFilV1();
  // Les mises à mort de non-armés (fautes) ou d'un autre camp ne comptent pas.
  state = step(state, [kill({human: true, armed: true, kind: "policier", island: "tallgrass"}), kill({human: true, kind: "citadin", island: "tallgrass", fault: true})]).state;
  assert.ok(!state.arcs.some(a => a.modele === "serment-hale"));
  state = step(state, [hunter, hunter, hunter]).state;
  const arc = state.arcs.find(a => a.modele === "serment-hale");
  assert.ok(arc);
  // L'événement qui ouvre l'arc ne le résout pas.
  assert.equal(arc.compte, 0);
  let out = step(state, [hunter], {day: 1});
  assert.equal(sorties(out, "arcClos").find(s => s.modele === "serment-hale").issue, "resolu");
  out = step(step(k.createIslesFilV1(), [hunter, hunter, hunter]).state, [], {day: 3});
  assert.equal(sorties(out, "arcClos").find(s => s.modele === "serment-hale").issue, "expire");
});

test("GD9 · légende du Fantôme et légende noire (Bad Blood)", () => {
  const unseen = kill();
  let state = step(k.createIslesFilV1(), [unseen, unseen, unseen, unseen]).state;
  assert.ok(state.arcs.some(a => a.modele === "fantome"));
  let out = step(state, [{type: "trophyDelivered", island: "calder", count: 1}]);
  assert.ok(out.state.arcs.some(a => a.modele === "fantome"), "un autre repaire ne compte pas");
  out = step(out.state, [{type: "trophyDelivered", island: "verdant", count: 1}]);
  const fixed = sorties(out, "arcClos").find(s => s.modele === "fantome");
  assert.equal(fixed.issue, "resolu");
  assert.match(fixed.codex, /Fantôme de verdant/);
  // Une faute ouvre la légende noire sur tout l'archipel ; deux trophées rapportés, n'importe où, la lavent.
  out = step(k.createIslesFilV1(), [kill({human: true, kind: "citadin", fault: true, seen: true})]);
  const noire = out.state.arcs.find(a => a.modele === "legende-noire");
  assert.ok(noire);
  assert.equal(noire.ile, "*");
  out = step(out.state, [{type: "trophyDelivered", island: "calder", count: 1}, {type: "trophyDelivered", island: "verdant", count: 1}]);
  assert.equal(sorties(out, "arcClos").find(s => s.modele === "legende-noire").issue, "resolu");
});

test("GD9 · au plus `maxOuverts` arcs ouverts", () => {
  let state = k.createIslesFilV1();
  for (const island of ["a", "b", "c", "d", "e"]) state = step(state, [kill({seen: true, island}), kill({seen: true, island})]).state;
  assert.equal(state.arcs.length, rules.arcs.maxOuverts);
});

test("déterministe : mêmes entrées, même sortie", () => {
  const run = () => {
    let state = k.createIslesFilV1(); const all = [];
    for (let d = 0; d < 6; d++) {
      const out = step(state, [kill({seen: true}), kill({human: true, armed: true, kind: "argos", island: "ember"}), kill(), {type: "trophyDelivered", island: "verdant", count: 1}], {day: d, dt: 30});
      state = out.state; all.push(out.sorties);
    }
    return JSON.stringify({state, all});
  };
  assert.equal(run(), run());
});

test("sauvegarde : seuls les arcs, compteurs et arcs clos sont gardés ; une valeur abîmée est ignorée", () => {
  let state = step(k.createIslesFilV1(), [kill({seen: true}), kill({seen: true})], {dt: 99}).state;
  state = step(state, [{type: "contractRead", island: "verdant", count: 1}]).state;
  const saved = k.exportIslesFilV1(state);
  assert.equal(saved.version, 1);
  assert.equal(saved.chasse, undefined, "la chasse est une donnée de séance");
  const back = k.normalizeIslesFilSaveV1(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(back.arcs, state.arcs);
  assert.deepEqual(k.createIslesFilV1(back).arcs, state.arcs);
  assert.equal(k.createIslesFilV1(back).chasse, null);
  for (const bad of [null, 3, "x", [], {version: 2}, {version: 1, arcs: "no"}]) {
    const n = k.normalizeIslesFilSaveV1(bad);
    assert.ok(n === null || (Array.isArray(n.arcs) && n.arcs.length === 0));
  }
  const dirty = k.normalizeIslesFilSaveV1({version: 1, arcs: [{modele: "inconnu", ile: "x", ouvertJour: 0, dernierJour: 0, compte: 0, echecs: 0},
    {modele: "rumeur", ile: "verdant", ouvertJour: 0, dernierJour: 0, compte: 0, echecs: 0}, {modele: "rumeur", ile: 4}], compteurs: {"rumeur|verdant": {n: 1, jour: 0}, bad: "x"}, clos: []});
  assert.equal(dirty.arcs.length, 1);
  assert.deepEqual(Object.keys(dirty.compteurs), ["rumeur|verdant"]);
});

test("profil : le champ filV1 est facultatif et traverse la migration", async () => {
  const save = await build({stdin: {contents: `export * from "./app/game/isles/islesSaveV1";`, resolveDir: process.cwd()},
    platform: "node", bundle: true, format: "esm", write: false, loader: {".json": "json"}});
  const s = await import("data:text/javascript;base64," + Buffer.from(save.outputFiles[0].text).toString("base64"));
  assert.equal(s.migrateIslesProfileV1({}).filV1, undefined);
  const fil = {version: 1, arcs: [{modele: "rumeur", ile: "verdant", ouvertJour: 1, dernierJour: 1, compte: 0, echecs: 0}], compteurs: {}, clos: []};
  assert.deepEqual(s.migrateIslesProfileV1({filV1: fil}).filV1.arcs, fil.arcs);
  assert.equal(s.migrateIslesProfileV1({filV1: "abîmé"}).filV1, undefined);
});

test("vue du tiroir : boucle active, chapitre, arcs ouverts et chasse en cours", () => {
  let state = step(k.createIslesFilV1(), [kill({seen: true}), kill({seen: true}), {type: "legendarySeen", id: "roi-de-verdant", label: "Roi-de-Verdant"}], {dt: 1}).state;
  state = step(state, [], {dt: 25 * 60}).state;
  const vue = k.islesFilVueV1(rules, state, {
    progression: {missions: {}, flags: ["islesWelcomed"], cordonStage: 1}, day: 0,
    ile: id => id === "verdant" ? "Verdant" : id,
    contexte: {portes: 1, honneur: 420, contratsOuverts: 2, mission: null, evenements: ["Fête du port"]}});
  assert.equal(vue.boucleActive, "traque");
  assert.equal(vue.boucles.length, 3);
  assert.ok(vue.boucles.find(b => b.id === "traque").actif);
  assert.match(vue.boucles.find(b => b.id === "traque").ligne, /420/);
  assert.match(vue.boucles.find(b => b.id === "bac-a-sable").ligne, /Fête du port/);
  assert.equal(vue.chapitre.id, "CH-02");
  assert.equal(vue.chapitre.numero, 2);
  assert.equal(vue.chapitre.fil, "Hale");
  assert.equal(vue.arcs.length, 1);
  assert.match(vue.arcs[0].texte, /Verdant/);
  assert.equal(vue.arcs[0].fil, "ARGOS");
  assert.equal(vue.chasse.palier, "grande cible");
  assert.equal(vue.chasse.minutes, 25);
  assert.equal(vue.chasse.fourchette, "60–120 min");
  assert.equal(vue.chasse.phase, "approche");
  const fin = k.islesFilVueV1(rules, k.createIslesFilV1(), {progression: {missions: {}, flags: ["siegeDone", "haleArcEnded", "vashtarKept"], cordonStage: 6, primes: DIX_PRIMES}, day: 0, ile: id => id,
    contexte: {portes: 0, honneur: 0, contratsOuverts: 0, mission: null, evenements: []}});
  assert.equal(fin.chapitre, null);
  assert.equal(fin.campagneAchevee, true);
  assert.equal(fin.chasse, null);
});

test("tiroir du biomask : « Fil de chasse » sur F5, une touche libre des liaisons des Îles", async () => {
  const hud = await build({stdin: {contents: `export * from "./app/game/isles/hud/islesHudLayoutV2";`, resolveDir: process.cwd(), loader: "ts"},
    platform: "node", bundle: true, format: "esm", write: false});
  const h = await import("data:text/javascript;base64," + Buffer.from(hud.outputFiles[0].text).toString("base64"));
  assert.equal(h.islesHudDrawerForCodeV2("F5"), "fil");
  assert.ok(h.ISLES_HUD_DRAWERS_V2.some(d => d.id === "fil" && d.label === "Fil de chasse"));
  assert.equal(h.islesHudTierV2("fil"), "demand");
  const settings = await readFile("app/game/isles/islesBibleSuiteSettingsV1.ts", "utf8");
  const input = await readFile("app/game/isles/islesInputV268.ts", "utf8");
  assert.ok(!settings.includes('"F5"') && !input.includes('"F5"'));
});
