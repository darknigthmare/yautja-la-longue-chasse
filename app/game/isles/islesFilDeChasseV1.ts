/**
 * The Isles · fil de chasse (Story ISLES-LOT-N ; décisions GD1, GD7 et GD9 de ISLES_DECISIONS_DESIGN_20261215).
 *
 * Ce module coordonne des systèmes qui existent déjà ; il ne les remplace pas :
 * - GD1, trois boucles en parallèle : la traque (proie → trophée → honneur), les contrats du clan (autel, missions) et
 *   le bac à sable (événements de l'archipel). Chaque événement du mode nourrit une boucle ; la boucle active est la
 *   dernière nourrie dans la fenêtre `focusSecondes`, sinon celle de la chasse engagée, sinon `boucleParDefaut`.
 * - GD7, durée selon la cible : un contrat ou une mission ordinaire vise 20 à 40 minutes, une grande cible (légendaire,
 *   prime nommée, mission majeure) plus d'une heure. La chasse engagée se mesure en secondes de jeu de la séance.
 * - GD9, récit : les chapitres de la campagne se lisent dans les missions accomplies, les drapeaux des scènes et
 *   l'étape du cordon d'ARGOS ; des arcs naissent des chasses (rumeur, vengeance, légende), chacun sur le fil rouge
 *   de la Bible (ARGOS, Hale, Bad Blood).
 *
 * Code d'honneur : un enfant n'est jamais une cible ; tout événement qui en concerne un (type de `jamaisCibles` ou
 * `child`) est ignoré : aucun arc ne naît, ne progresse ni ne se résout par lui.
 *
 * Pur et déterministe : aucun hasard, aucune horloge ; le temps vient de `dt` (secondes) et `day` (jour de jeu).
 * Données : app/game/data/islesFilDeChasseV1.json. Sauvegarde : champ facultatif `filV1` du profil (arcs ouverts,
 * compteurs, arcs clos) ; la chasse engagée et la boucle active sont des données de séance.
 */
import filJson from "../data/islesFilDeChasseV1.json";

export type IslesFilBoucleIdV1 = "traque" | "contrats" | "bac-a-sable";
export type IslesFilPalierV1 = "ordinaire" | "grande";
export type IslesFilPhaseV1 = "approche" | "traque" | "denouement" | "prolongee";
export type IslesFilVerdictV1 = "court" | "juste" | "long";
export type IslesFilCibleTypeV1 = "contrat" | "mission" | "legendaire" | "prime";
export type IslesFilIssueV1 = "resolu" | "echec" | "expire";

/** Ce que le mode signale au fil (un événement par fait de jeu). */
export type IslesFilEvenementV1 =
  | {type: "kill"; island: string; kind: string; human: boolean; armed: boolean; seen: boolean; fault: boolean; child?: boolean}
  | {type: "trophyTaken"; island: string}
  | {type: "trophyDelivered"; island: string; count: number}
  | {type: "contractRead"; island: string; count: number}
  | {type: "contractDone"; id: string; label: string}
  | {type: "missionStarted"; id: string; label: string}
  | {type: "missionDone"; id: string}
  | {type: "legendarySeen"; id: string; label: string}
  | {type: "legendaryTaken"; id: string}
  | {type: "bountySeen"; id: string; label: string}
  | {type: "bountyClaimed"; id: string}
  | {type: "worldEvent"; id: string; label: string; island: string};

/** Filtre d'événement d'un arc : chaque champ présent doit correspondre. */
export interface IslesFilFiltreV1 { type: IslesFilEvenementV1["type"]; human?: boolean; armed?: boolean; seen?: boolean; fault?: boolean; kinds?: string[] }
export interface IslesFilIssueDefV1 { texte: string; honneur: number; codex: string | null }
export interface IslesFilModeleArcV1 {
  id: string; fil: string; type: "rumeur" | "vengeance" | "legende"; parIle: boolean; titre: string; ouverture: string;
  declencheur: {filtre: IslesFilFiltreV1; compte: number; fenetreJours: number};
  resolution: {filtre?: IslesFilFiltreV1; compte?: number; calmeJours?: number};
  echec: {filtre: IslesFilFiltreV1; compte: number} | null;
  expireJours: number | null;
  issues: Record<IslesFilIssueV1, IslesFilIssueDefV1>;
}
/** Une condition de fin de chapitre : toutes ses parties présentes doivent tenir. `flagsAll` : tous ces drapeaux ;
 * `primes` : ces primes prises (une nouvelle tête `id~n` compte pour la sienne) ; `primesMin` : au moins ce nombre de primes
 * prises, têtes revenues comprises (Story ISLES-LOT-S). */
export interface IslesFilConditionV1 { missions?: string[]; flagsAny?: string[]; flagsAll?: string[]; cordonMin?: number; primes?: string[]; primesMin?: number }
export interface IslesFilChapitreDefV1 { id: string; titre: string; fil: string; objectif: string; fini: IslesFilConditionV1[] }
/** Données `islesFilDeChasseV1.json`. */
export interface IslesFilRulesV1 {
  version: number;
  fils: Record<string, {label: string; texte: string}>;
  boucleParDefaut: IslesFilBoucleIdV1;
  focusSecondes: number;
  boucles: {id: IslesFilBoucleIdV1; label: string; cycle: string[]; texte: string; evenements: IslesFilEvenementV1["type"][]}[];
  duree: {approcheRatio: number; paliers: Record<IslesFilPalierV1, {label: string; minMinutes: number; maxMinutes: number}>;
    phases: Record<IslesFilPhaseV1, string>; verdicts: Record<IslesFilVerdictV1, string>};
  cibles: Record<IslesFilCibleTypeV1, {palier: IslesFilPalierV1; boucle: IslesFilBoucleIdV1}>;
  grandesMissions: string[];
  jamaisCibles: string[];
  chapitres: IslesFilChapitreDefV1[];
  /** Story ISLES-LOT-S : drapeau levé une fois quand le dernier chapitre est clos ; la scène finale le prend pour déclencheur. */
  denouement?: {flag: string; scene: string};
  arcs: {maxOuverts: number; maxClos: number; cooldownJours: number; modeles: IslesFilModeleArcV1[]};
}

export const ISLES_FIL_RULES_V1 = filJson as unknown as IslesFilRulesV1;

/** Un arc ouvert. `ile` vaut « * » pour un arc de tout l'archipel. */
export interface IslesFilArcV1 { modele: string; ile: string; ouvertJour: number; dernierJour: number; compte: number; echecs: number }
export interface IslesFilArcClosV1 { modele: string; ile: string; issue: IslesFilIssueV1; jour: number }
export interface IslesFilCibleV1 { type: IslesFilCibleTypeV1; id: string; label: string; palier: IslesFilPalierV1 }
/** État du fil : `arcs`, `compteurs` et `clos` sont sauvegardés ; le reste vaut pour la séance. */
export interface IslesFilStateV1 {
  secondes: number;
  focus: {boucle: IslesFilBoucleIdV1; a: number} | null;
  chasse: {cible: IslesFilCibleV1; debut: number} | null;
  arcs: IslesFilArcV1[];
  compteurs: Record<string, {n: number; jour: number}>;
  clos: IslesFilArcClosV1[];
}
/** Champ facultatif `filV1` du profil des Îles. */
export interface IslesFilSaveV1 { version: 1; arcs: IslesFilArcV1[]; compteurs: Record<string, {n: number; jour: number}>; clos: IslesFilArcClosV1[] }

export type IslesFilSortieV1 =
  | {type: "arcOuvert"; arc: IslesFilArcV1; titre: string; texte: string; fil: string}
  | {type: "arcClos"; modele: string; ile: string; issue: IslesFilIssueV1; texte: string; honneur: number; codex: string | null; fil: string}
  | {type: "chasseEngagee"; cible: IslesFilCibleV1; minMinutes: number; maxMinutes: number}
  | {type: "chasseClose"; cible: IslesFilCibleV1; palier: IslesFilPalierV1; minutes: number; verdict: IslesFilVerdictV1; texte: string};

export function createIslesFilV1(saved?: IslesFilSaveV1 | null): IslesFilStateV1 {
  return {secondes: 0, focus: null, chasse: null,
    arcs: saved ? saved.arcs.map(a => ({...a})) : [], compteurs: saved ? {...saved.compteurs} : {}, clos: saved ? saved.clos.map(c => ({...c})) : []};
}

export function exportIslesFilV1(state: IslesFilStateV1): IslesFilSaveV1 {
  return {version: 1, arcs: state.arcs.map(a => ({...a})), compteurs: {...state.compteurs}, clos: state.clos.map(c => ({...c}))};
}

const isDay = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && Math.abs(value) < 1e7;
const isCount = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value < 1e6;
const isIle = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 40;

/** Lit un `filV1` stocké ; ce qui n'en est pas un donne null, ce qui est abîmé à l'intérieur est écarté. Ne lève jamais. */
export function normalizeIslesFilSaveV1(raw: unknown, rules: IslesFilRulesV1 = ISLES_FIL_RULES_V1): IslesFilSaveV1 | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (value.version !== 1) return null;
  const known = new Set(rules.arcs.modeles.map(m => m.id));
  const arcs: IslesFilArcV1[] = [];
  for (const item of Array.isArray(value.arcs) ? value.arcs : []) {
    if (!item || typeof item !== "object") continue;
    const a = item as Record<string, unknown>;
    if (typeof a.modele !== "string" || !known.has(a.modele) || !isIle(a.ile) || !isDay(a.ouvertJour) || !isDay(a.dernierJour) || !isCount(a.compte) || !isCount(a.echecs)) continue;
    if (arcs.some(other => other.modele === a.modele && other.ile === a.ile) || arcs.length >= rules.arcs.maxOuverts) continue;
    arcs.push({modele: a.modele, ile: a.ile, ouvertJour: a.ouvertJour, dernierJour: a.dernierJour, compte: a.compte, echecs: a.echecs});
  }
  const compteurs: Record<string, {n: number; jour: number}> = {};
  if (value.compteurs && typeof value.compteurs === "object" && !Array.isArray(value.compteurs)) {
    for (const [key, item] of Object.entries(value.compteurs as Record<string, unknown>).slice(0, 200)) {
      const [modele, ile] = key.split("|");
      if (!known.has(modele) || !isIle(ile) || !item || typeof item !== "object") continue;
      const c = item as Record<string, unknown>;
      if (isCount(c.n) && isDay(c.jour)) compteurs[key] = {n: c.n, jour: c.jour};
    }
  }
  const clos: IslesFilArcClosV1[] = [];
  for (const item of Array.isArray(value.clos) ? value.clos : []) {
    if (!item || typeof item !== "object") continue;
    const c = item as Record<string, unknown>;
    if (typeof c.modele === "string" && known.has(c.modele) && isIle(c.ile) && isDay(c.jour) && (c.issue === "resolu" || c.issue === "echec" || c.issue === "expire"))
      clos.push({modele: c.modele, ile: c.ile, issue: c.issue, jour: c.jour});
  }
  return {version: 1, arcs, compteurs, clos: clos.slice(0, rules.arcs.maxClos)};
}

/** GD7 : palier et fourchette en minutes d'une cible. */
export function islesFilDureeV1(rules: IslesFilRulesV1, cible: {type: IslesFilCibleTypeV1; id: string}): {palier: IslesFilPalierV1; minMinutes: number; maxMinutes: number} {
  const palier: IslesFilPalierV1 = cible.type === "mission" && rules.grandesMissions.includes(cible.id) ? "grande" : rules.cibles[cible.type].palier;
  const p = rules.duree.paliers[palier];
  return {palier, minMinutes: p.minMinutes, maxMinutes: p.maxMinutes};
}

/** GD7 : phase d'une chasse d'un palier après `seconds` secondes de jeu. */
export function islesFilPhaseV1(rules: IslesFilRulesV1, palier: IslesFilPalierV1, seconds: number): IslesFilPhaseV1 {
  const p = rules.duree.paliers[palier], minutes = seconds / 60;
  if (minutes < p.minMinutes * rules.duree.approcheRatio) return "approche";
  if (minutes < p.minMinutes) return "traque";
  if (minutes <= p.maxMinutes) return "denouement";
  return "prolongee";
}

function verdictOf(rules: IslesFilRulesV1, palier: IslesFilPalierV1, minutes: number): IslesFilVerdictV1 {
  const p = rules.duree.paliers[palier];
  return minutes < p.minMinutes ? "court" : minutes > p.maxMinutes ? "long" : "juste";
}

/** GD1 : la boucle active. */
export function islesFilBoucleActiveV1(rules: IslesFilRulesV1, state: IslesFilStateV1): IslesFilBoucleIdV1 {
  if (state.focus && state.secondes - state.focus.a <= rules.focusSecondes) return state.focus.boucle;
  if (state.chasse) return rules.cibles[state.chasse.cible.type].boucle;
  return rules.boucleParDefaut;
}

/** Ce que le fil sait de la campagne : missions accomplies, drapeaux du monde, étape du cordon. */
export interface IslesFilProgressionV1 { missions: Record<string, string>; flags: readonly string[]; cordonStage: number;
  /** Primes prises (`bountiesClaimed` du profil), sous l'id de leur tête ; absent : aucune. */
  primes?: readonly string[] }

/** La prime de base d'un id de prise (`le-banni~2` → `le-banni`). */
const primeBase = (id: string): string => id.split("~")[0];
const primesPrises = (p: IslesFilProgressionV1, ids: readonly string[]): number => {
  const prises = new Set((p.primes ?? []).map(primeBase));
  return ids.filter(id => prises.has(id)).length;
};

function conditionMet(cond: IslesFilConditionV1, p: IslesFilProgressionV1): boolean {
  if (cond.missions && !cond.missions.every(id => p.missions[id] === "done")) return false;
  if (cond.flagsAny && !cond.flagsAny.some(flag => p.flags.includes(flag))) return false;
  if (cond.cordonMin !== undefined && p.cordonStage < cond.cordonMin) return false;
  if (cond.flagsAll && !cond.flagsAll.every(flag => p.flags.includes(flag))) return false;
  if (cond.primes && primesPrises(p, cond.primes) < cond.primes.length) return false;
  if (cond.primesMin !== undefined && (p.primes ?? []).length < cond.primesMin) return false;
  return true;
}

/** Story ISLES-LOT-S : le drapeau du dénouement à lever maintenant (la campagne est achevée et il n'est pas encore levé), ou null. */
export function islesFilDenouementDuV1(rules: IslesFilRulesV1, p: IslesFilProgressionV1): string | null {
  const flag = rules.denouement?.flag;
  if (!flag || p.flags.includes(flag)) return null;
  return islesFilChapitreV1(rules, p).chapitre === null ? flag : null;
}

/** GD9 : le chapitre en cours, celui qui suit le dernier chapitre fini (null quand la campagne est achevée). */
export function islesFilChapitreV1(rules: IslesFilRulesV1, p: IslesFilProgressionV1):
  {index: number; chapitre: IslesFilChapitreDefV1 | null; progression: {faits: number; total: number}} {
  let last = -1;
  rules.chapitres.forEach((c, i) => { if (c.fini.some(cond => conditionMet(cond, p))) last = i; });
  const index = last + 1, chapitre = rules.chapitres[index] ?? null;
  if (!chapitre) return {index, chapitre: null, progression: {faits: 0, total: 0}};
  const first = chapitre.fini[0];
  // Les primes d'abord : au dénouement (CH-15), c'est le compte qui avance le plus longtemps.
  const progression = first.primes ? {faits: primesPrises(p, first.primes), total: first.primes.length}
    : first.primesMin !== undefined ? {faits: Math.min((p.primes ?? []).length, first.primesMin), total: first.primesMin}
    : first.missions ? {faits: first.missions.filter(id => p.missions[id] === "done").length, total: first.missions.length}
    : first.cordonMin !== undefined ? {faits: Math.min(Math.max(0, p.cordonStage - 1), first.cordonMin - 1), total: first.cordonMin - 1} : {faits: 0, total: 1};
  return {index, chapitre, progression};
}

const fill = (text: string, ile: string) => text.split("{ile}").join(ile);

function matches(f: IslesFilFiltreV1, e: IslesFilEvenementV1): boolean {
  if (f.type !== e.type) return false;
  if (e.type !== "kill") return f.human === undefined && f.armed === undefined && f.seen === undefined && f.fault === undefined && !f.kinds;
  if (f.human !== undefined && f.human !== e.human) return false;
  if (f.armed !== undefined && f.armed !== e.armed) return false;
  if (f.seen !== undefined && f.seen !== e.seen) return false;
  if (f.fault !== undefined && f.fault !== e.fault) return false;
  return !f.kinds || f.kinds.includes(e.kind);
}

const islandOf = (e: IslesFilEvenementV1): string | null => "island" in e ? e.island : null;
const amountOf = (e: IslesFilEvenementV1): number => e.type === "trophyDelivered" ? Math.max(1, Math.floor(e.count)) : 1;
const PALIER_RANG: Record<IslesFilPalierV1, number> = {ordinaire: 0, grande: 1};

/** Entrée d'un pas du fil. `ile` donne le nom d'une île pour les textes (l'identifiant par défaut). */
export interface IslesFilInputV1 { dt: number; day: number; events: readonly IslesFilEvenementV1[]; ile?: (id: string) => string }

/** Avance le fil : temps de séance, boucle active, chasse engagée, arcs. Ne modifie pas `state`. */
export function stepIslesFilV1(rules: IslesFilRulesV1, state: IslesFilStateV1, input: IslesFilInputV1): {state: IslesFilStateV1; sorties: IslesFilSortieV1[]} {
  const sorties: IslesFilSortieV1[] = [];
  const name = input.ile ?? ((id: string) => id);
  const secondes = state.secondes + (Number.isFinite(input.dt) ? Math.max(0, input.dt) : 0);
  let focus = state.focus, chasse = state.chasse;
  let arcs = state.arcs.map(a => ({...a}));
  const compteurs = {...state.compteurs};
  let clos = state.clos.slice();
  const modele = (id: string) => rules.arcs.modeles.find(m => m.id === id);
  const close = (arc: IslesFilArcV1, issue: IslesFilIssueV1) => {
    const m = modele(arc.modele); if (!m) return;
    const def = m.issues[issue], ile = arc.ile === "*" ? "l'archipel" : name(arc.ile);
    arcs = arcs.filter(a => a !== arc);
    clos = [{modele: arc.modele, ile: arc.ile, issue, jour: input.day}, ...clos].slice(0, rules.arcs.maxClos);
    sorties.push({type: "arcClos", modele: arc.modele, ile: arc.ile, issue, texte: fill(def.texte, ile), honneur: def.honneur,
      codex: def.codex ? fill(def.codex, ile) : null, fil: rules.fils[m.fil]?.label ?? m.fil});
  };
  const engage = (cible: Omit<IslesFilCibleV1, "palier">) => {
    const d = islesFilDureeV1(rules, cible);
    if (chasse && PALIER_RANG[chasse.cible.palier] >= PALIER_RANG[d.palier]) return;
    chasse = {cible: {...cible, palier: d.palier}, debut: secondes};
    sorties.push({type: "chasseEngagee", cible: chasse.cible, minMinutes: d.minMinutes, maxMinutes: d.maxMinutes});
  };
  const finish = (type: IslesFilCibleTypeV1, id: string | null) => {
    if (!chasse || chasse.cible.type !== type || (id !== null && chasse.cible.id !== id)) return;
    const minutes = (secondes - chasse.debut) / 60, verdict = verdictOf(rules, chasse.cible.palier, minutes);
    sorties.push({type: "chasseClose", cible: chasse.cible, palier: chasse.cible.palier, minutes, verdict,
      texte: chasse.cible.label + " · " + Math.round(minutes) + " min, " + rules.duree.verdicts[verdict] + "."});
    chasse = null;
  };

  for (const e of input.events) {
    // Code d'honneur : rien de ce qui touche un enfant ne nourrit le fil.
    if (e.type === "kill" && (e.child || rules.jamaisCibles.includes(e.kind))) continue;
    const boucle = rules.boucles.find(b => b.evenements.includes(e.type));
    if (boucle) focus = {boucle: boucle.id, a: secondes};
    // GD7 : chasse engagée et close.
    if (e.type === "contractRead" && e.count > 0) engage({type: "contrat", id: "autel:" + e.island, label: "Contrats de l'autel"});
    if (e.type === "missionStarted") engage({type: "mission", id: e.id, label: e.label});
    if (e.type === "legendarySeen") engage({type: "legendaire", id: e.id, label: e.label});
    if (e.type === "bountySeen") engage({type: "prime", id: e.id, label: e.label});
    if (e.type === "contractDone") finish("contrat", null);
    if (e.type === "missionDone") finish("mission", e.id);
    if (e.type === "legendaryTaken") finish("legendaire", e.id);
    if (e.type === "bountyClaimed") finish("prime", e.id);
    // GD9 : les arcs ouverts avancent d'abord ; un événement qui ouvre un arc ne le fait pas avancer.
    const island = islandOf(e);
    for (const arc of arcs.slice()) {
      const m = modele(arc.modele); if (!m) continue;
      if (arc.ile !== "*" && arc.ile !== island) continue;
      if (matches(m.declencheur.filtre, e) || (m.echec && matches(m.echec.filtre, e))) arc.dernierJour = input.day;
      if (m.echec && matches(m.echec.filtre, e)) { arc.echecs += amountOf(e); if (arc.echecs >= m.echec.compte) { close(arc, "echec"); continue; } }
      if (m.resolution.filtre && matches(m.resolution.filtre, e)) { arc.compte += amountOf(e); if (arc.compte >= (m.resolution.compte ?? 1)) close(arc, "resolu"); }
    }
    for (const m of rules.arcs.modeles) {
      if (!matches(m.declencheur.filtre, e)) continue;
      const ile = m.parIle ? island : "*";
      if (!ile) continue;
      if (arcs.some(a => a.modele === m.id && a.ile === ile)) continue;
      if (clos.some(c => c.modele === m.id && c.ile === ile && input.day - c.jour < rules.arcs.cooldownJours)) continue;
      const key = m.id + "|" + ile, was = compteurs[key];
      const n = (was && input.day - was.jour <= m.declencheur.fenetreJours ? was.n : 0) + 1;
      compteurs[key] = {n, jour: was && n > 1 ? was.jour : input.day};
      if (n < m.declencheur.compte || arcs.length >= rules.arcs.maxOuverts) continue;
      delete compteurs[key];
      const arc: IslesFilArcV1 = {modele: m.id, ile, ouvertJour: input.day, dernierJour: input.day, compte: 0, echecs: 0};
      arcs.push(arc);
      const label = ile === "*" ? "l'archipel" : name(ile);
      sorties.push({type: "arcOuvert", arc: {...arc}, titre: fill(m.titre, label), texte: fill(m.ouverture, label), fil: rules.fils[m.fil]?.label ?? m.fil});
    }
  }
  // Le temps des arcs : calme qui éteint une rumeur, serment ou légende qui s'oublie.
  for (const arc of arcs.slice()) {
    const m = modele(arc.modele); if (!m) continue;
    if (m.resolution.calmeJours !== undefined && input.day - arc.dernierJour >= m.resolution.calmeJours) close(arc, "resolu");
    else if (m.expireJours !== null && input.day - arc.ouvertJour >= m.expireJours) close(arc, "expire");
  }
  // Les compteurs trop vieux s'effacent (la fenêtre du déclencheur est passée).
  for (const [key, c] of Object.entries(compteurs)) {
    const m = modele(key.split("|")[0]);
    if (!m || input.day - c.jour > m.declencheur.fenetreJours) delete compteurs[key];
  }
  return {state: {secondes, focus, chasse, arcs, compteurs, clos}, sorties};
}

/** Ce que le mode sait des trois boucles pour leurs lignes du tiroir. */
export interface IslesFilContexteV1 { portes: number; honneur: number; contratsOuverts: number; mission: string | null; evenements: readonly string[] }

export interface IslesFilVueV1 {
  boucleActive: IslesFilBoucleIdV1;
  boucles: {id: IslesFilBoucleIdV1; label: string; cycle: string; actif: boolean; ligne: string}[];
  chapitre: {id: string; numero: number; total: number; titre: string; fil: string; objectif: string; progression: string} | null;
  campagneAchevee: boolean;
  arcs: {cle: string; titre: string; texte: string; fil: string; type: string; joursRestants: number | null}[];
  chasse: {label: string; palier: string; minutes: number; fourchette: string; phase: string; phaseId: IslesFilPhaseV1} | null;
}

/** Vue du tiroir « Fil de chasse » du biomask. */
export function islesFilVueV1(rules: IslesFilRulesV1, state: IslesFilStateV1,
  at: {progression: IslesFilProgressionV1; day: number; ile: (id: string) => string; contexte: IslesFilContexteV1}): IslesFilVueV1 {
  const active = islesFilBoucleActiveV1(rules, state), c = at.contexte;
  const lignes: Record<IslesFilBoucleIdV1, string> = {
    "traque": "Trophées portés " + c.portes + " · honneur " + Math.round(c.honneur),
    "contrats": (c.contratsOuverts ? "Contrats en cours " + c.contratsOuverts : "Aucun contrat en cours") + (c.mission ? " · mission : " + c.mission : ""),
    "bac-a-sable": (c.evenements.length ? "Événements : " + c.evenements.join(", ") : "Aucun événement sur l'île") + " · arcs ouverts " + state.arcs.length,
  };
  const ch = islesFilChapitreV1(rules, at.progression);
  const filLabel = (id: string) => rules.fils[id]?.label ?? id;
  const chasse = state.chasse;
  const palier = chasse ? rules.duree.paliers[chasse.cible.palier] : null;
  const elapsed = chasse ? state.secondes - chasse.debut : 0;
  const phaseId = chasse ? islesFilPhaseV1(rules, chasse.cible.palier, elapsed) : null;
  return {
    boucleActive: active,
    boucles: rules.boucles.map(b => ({id: b.id, label: b.label, cycle: b.cycle.join(" → "), actif: b.id === active, ligne: lignes[b.id]})),
    chapitre: ch.chapitre ? {id: ch.chapitre.id, numero: ch.index + 1, total: rules.chapitres.length, titre: ch.chapitre.titre, fil: filLabel(ch.chapitre.fil),
      objectif: ch.chapitre.objectif, progression: ch.progression.faits + "/" + ch.progression.total} : null,
    campagneAchevee: !ch.chapitre,
    arcs: state.arcs.flatMap(arc => {
      const m = rules.arcs.modeles.find(item => item.id === arc.modele);
      if (!m) return [];
      const ile = arc.ile === "*" ? "l'archipel" : at.ile(arc.ile);
      return [{cle: arc.modele + "|" + arc.ile, titre: fill(m.titre, ile), texte: fill(m.ouverture, ile), fil: filLabel(m.fil), type: m.type,
        joursRestants: m.expireJours === null ? null : Math.max(0, m.expireJours - (at.day - arc.ouvertJour))}];
    }),
    chasse: chasse && palier && phaseId ? {label: chasse.cible.label, palier: palier.label, minutes: Math.floor(elapsed / 60),
      fourchette: palier.minMinutes + "–" + palier.maxMinutes + " min", phase: rules.duree.phases[phaseId], phaseId} : null,
  };
}
