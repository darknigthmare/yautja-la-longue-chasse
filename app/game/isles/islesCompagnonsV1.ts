/**
 * The Isles · compagnons convocables selon la fonction (Story ISLES-LOT-K, décision IA10).
 *
 * Deux compagnons répondent à un appel du chasseur, chacun pour ce qu'il sait faire :
 * - le chien de chasse du chenil du clan (une bête de meute originale, massive et rapide, reconnaissable à sa corne
 *   fendue) : il suit son maître en laisse, piste une odeur que le vent lui porte, marque les proies et peut être lancé
 *   sur une cible armée ;
 * - un membre du clan, élève ou aîné, qui ne rejoint qu'une chasse précise (une proie légendaire proche, une alerte
 *   haute) : il couvre le chasseur, reste camouflé hors de ses tirs et repart quand la chasse est finie.
 *
 * Le code d'honneur est commun aux deux : aucun compagnon ne piste, ne marque ni ne frappe un enfant, une personne non
 * armée ou désarmée, ou une proie protégée. L'odorat réutilise la dérive d'odeur de l'écosystème
 * (`islesEcosystemScentDriftV1`). Les nombres, recharges et limites sont dans `app/game/data/islesCompagnonsV1.json`.
 *
 * Pur et déterministe : aucun hasard, aucune horloge ; l'état est une donnée de session (rien n'est sauvegardé).
 * Unités : mètres et secondes ; un acteur de cap `a` regarde vers (sin a, cos a).
 */
import {islesEcosystemScentDriftV1} from "./islesEcosystemSensesV1";

/** Ce que le chasseur demande. */
export type IslesCompagnonFonctionV1 = "pister" | "marquer" | "attaquer" | "couvrir";
/** Qui répond. */
export type IslesCompagnonTypeV1 = "chien" | "clan";
/** Pourquoi une convocation est refusée (clé de `messages` dans les données). */
export type IslesCompagnonRefusV1 = "recharge" | "limite" | "parSortie" | "contexte" | "fonction" | "chienDuChenil" | "cibleInterdite" | "aucuneCible" | "absent";

export const ISLES_COMPAGNON_FONCTIONS_V1: readonly IslesCompagnonFonctionV1[] = Object.freeze(["pister", "marquer", "attaquer", "couvrir"]);
export const ISLES_COMPAGNON_CHIEN_ID_V1 = "compagnon-chien";
export const ISLES_COMPAGNON_CLAN_ID_V1 = "compagnon-clan";

/** Rang d'un membre du clan convoqué. */
export interface IslesCompagnonMembreDefV1 { memberId: string; nom: string; rang: string; pointsDeVie: number; degats: number }
/** Données `islesCompagnonsV1.json`. */
export interface IslesCompagnonsRulesV1 {
  version: number;
  limites: {simultanes: number; parType: number};
  fonctions: Record<IslesCompagnonFonctionV1, {compagnon: IslesCompagnonTypeV1; label: string}>;
  chien: {
    nom: string; marque: string; recharge: number; parSortie: number; pointsDeVie: number; vitesse: number; laisse: number; suivre: number;
    odorat: {portee: number; sousLeVent: number; contreLeVent: number; ventCalme: number; calme: number; sang: number};
    marquage: {portee: number; secondes: number; intervalle: number};
    attaque: {portee: number; degats: number; intervalle: number; abandon: number};
    bruitMorsure: number;
  };
  clan: {
    recharge: number; parSortie: number; alerteMin: number; legendaireDistance: number; dureeMax: number; grace: number; vitesse: number; suivre: number;
    couverture: {portee: number; degats: number; intervalle: number; decamoufle: number};
    bruitTir: number;
    membres: {eleve: IslesCompagnonMembreDefV1; aine: IslesCompagnonMembreDefV1};
  };
  messages: Record<IslesCompagnonRefusV1, string>;
}

/** Ce que le compagnon voit d'un sujet de la séance (humain, bête). */
export interface IslesCompagnonCibleV1 {
  id: string; x: number; y: number; z: number;
  kind?: string;
  armed?: boolean;
  /** Désarmé ou rendu : hors du code. */
  disarmed?: boolean;
  child?: boolean; minor?: boolean;
  dead?: boolean;
  threatening?: boolean;
  bleeding?: boolean;
  protectedPrey?: boolean;
  boss?: boolean;
}
/** Ce qui justifie la venue du clan. */
export interface IslesCompagnonsContexteV1 {
  /** Niveau d'alerte de l'île (0 = calme). */
  alerte: number;
  /** Une proie légendaire est proche. */
  legendaireProche: boolean;
  /** Le chien du chenil de la sauvegarde est déjà déployé par l'escouade : pas de second chien. */
  chienDuChenilPresent?: boolean;
}
interface Point { x: number; y: number; z: number }
export interface IslesCompagnonActeurV1 extends Point { facing?: number }

export interface IslesChienV1 extends Point {
  type: "chien"; id: string; nom: string; marque: string; facing: number;
  pv: number; pvMax: number;
  fonction: "pister" | "marquer" | "attaquer";
  cibleId: string | null;
  /** Secondes avant la prochaine morsure, le prochain marquage. */
  morsure: number; marquage: number;
  /** Vitesse au dernier pas (m/s), pour la pose. */
  vitesse: number;
}
export interface IslesMembreClanV1 extends Point {
  type: "clan"; id: string; memberId: string; nom: string; rang: string; facing: number;
  pv: number; pvMax: number; degats: number;
  camoufle: boolean;
  /** Secondes restantes à découvert après un tir. */
  decamoufle: number;
  tir: number;
  /** Secondes depuis l'arrivée, et depuis que la chasse ne le justifie plus. */
  depuis: number; horsContexte: number;
  vitesse: number;
}
export interface IslesCompagnonsStateV1 {
  elapsed: number;
  chien: IslesChienV1 | null;
  clan: IslesMembreClanV1 | null;
  /** Instant (elapsed) où chaque type peut de nouveau répondre. */
  recharges: Record<IslesCompagnonTypeV1, number>;
  /** Convocations accordées pendant cette sortie. */
  convocations: Record<IslesCompagnonTypeV1, number>;
  /** Cible → instant de fin du marquage. */
  marques: Record<string, number>;
  message: string;
}
export interface IslesCompagnonResultV1 { accepte: boolean; raison: IslesCompagnonRefusV1 | null; type: IslesCompagnonTypeV1 | null }

export interface IslesCompagnonsInputV1 {
  dt: number;
  actor: IslesCompagnonActeurV1;
  cibles: readonly IslesCompagnonCibleV1[];
  /** Direction où souffle le vent (vecteur unitaire) et sa force ; null à l'intérieur. */
  vent: {x: number; z: number; speed?: number} | null;
  contexte: IslesCompagnonsContexteV1;
  /** Hauteur du sol marchable, null pour l'eau ou hors carte (le compagnon s'arrête). */
  groundAt?: (x: number, z: number) => number | null;
  /** Ligne de tir dégagée ; absente = toujours dégagée. */
  clear?: (a: Point, b: Point) => boolean;
  paused?: boolean;
}
export interface IslesCompagnonHitV1 { cibleId: string; amount: number; source: "hound" | "companion"; compagnonId: string }
export interface IslesCompagnonPisteV1 { cibleId: string; force: number; cap: number }
export interface IslesCompagnonsStepV1 {
  hits: IslesCompagnonHitV1[];
  marques: {cibleId: string; seconds: number}[];
  piste: IslesCompagnonPisteV1 | null;
  bruit: number;
  departs: string[];
}

const ground = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const fill = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/g, (all, key: string) => key in values ? String(values[key]) : all);
const nomType = (type: IslesCompagnonTypeV1) => type === "chien" ? "chien" : "clan";

export function createIslesCompagnonsV1(): IslesCompagnonsStateV1 {
  return {elapsed: 0, chien: null, clan: null, recharges: {chien: 0, clan: 0}, convocations: {chien: 0, clan: 0}, marques: {}, message: ""};
}

/** Le code d'honneur des compagnons : ni enfant, ni non-armé, ni désarmé, ni proie protégée, ni mort. */
export function islesCompagnonCibleLegitimeV1(cible: IslesCompagnonCibleV1): boolean {
  if (cible.dead || cible.child || cible.minor || cible.protectedPrey) return false;
  if (cible.kind === "human") return cible.armed === true && cible.disarmed !== true;
  return true;
}
/** Une cible sur laquelle le chien peut être lancé : légitime, armée (humain) ou menaçante (bête), jamais un boss. */
export function islesCompagnonCibleAttaquableV1(cible: IslesCompagnonCibleV1): boolean {
  return islesCompagnonCibleLegitimeV1(cible) && !cible.boss && (cible.kind === "human" || cible.threatening === true);
}

/** Le contexte appelle-t-il le clan ? */
export const islesCompagnonClanJustifieV1 = (rules: IslesCompagnonsRulesV1, contexte: IslesCompagnonsContexteV1) =>
  contexte.legendaireProche || contexte.alerte >= rules.clan.alerteMin;

/** Le refus qu'opposerait une convocation, sans le choix de cible du chien (null = elle serait accordée). */
export function islesCompagnonRefusV1(state: IslesCompagnonsStateV1, rules: IslesCompagnonsRulesV1, fonction: IslesCompagnonFonctionV1,
  contexte: IslesCompagnonsContexteV1): IslesCompagnonRefusV1 | null {
  const def = rules.fonctions[fonction];
  if (!def) return "fonction";
  const type = def.compagnon;
  if (type === "clan" && !islesCompagnonClanJustifieV1(rules, contexte)) return "contexte";
  if (state[type]) return null; // déjà en chasse : la fonction change, rien n'est consommé.
  if (type === "chien" && contexte.chienDuChenilPresent) return "chienDuChenil";
  const actifs = Number(!!state.chien) + Number(!!state.clan);
  if (actifs >= rules.limites.simultanes) return "limite";
  if (state.convocations[type] >= rules[type].parSortie) return "parSortie";
  if (state.elapsed < state.recharges[type]) return "recharge";
  return null;
}

function refusMessage(state: IslesCompagnonsStateV1, rules: IslesCompagnonsRulesV1, raison: IslesCompagnonRefusV1, type: IslesCompagnonTypeV1 | null): string {
  return fill(rules.messages[raison] ?? raison, {compagnon: nomType(type ?? "chien"), alerte: rules.clan.alerteMin,
    secondes: type ? Math.max(0, Math.ceil(state.recharges[type] - state.elapsed)) : 0});
}

const front = (actor: IslesCompagnonActeurV1, p: Point) => (p.x - actor.x) * Math.sin(actor.facing ?? 0) + (p.z - actor.z) * Math.cos(actor.facing ?? 0) >= 0;
/** La cible armée la plus proche devant le chasseur, à portée d'envoi. */
function cibleAttaquable(rules: IslesCompagnonsRulesV1, actor: IslesCompagnonActeurV1, cibles: readonly IslesCompagnonCibleV1[]) {
  return cibles.filter(c => islesCompagnonCibleAttaquableV1(c) && ground(actor, c) <= rules.chien.attaque.abandon)
    .sort((a, b) => Number(front(actor, b)) - Number(front(actor, a)) || ground(actor, a) - ground(actor, b) || (a.id < b.id ? -1 : 1))[0] ?? null;
}
const behind = (actor: IslesCompagnonActeurV1, distance: number, side = 0) => {
  const f = actor.facing ?? 0;
  return {x: actor.x - Math.sin(f) * distance + Math.cos(f) * side, y: actor.y, z: actor.z - Math.cos(f) * distance - Math.sin(f) * side};
};

/**
 * Convoque le compagnon de cette fonction, ou change la fonction de celui qui est déjà là.
 * `attaquer` exige une cible attaquable parmi `options.cibles` (ou `options.cibleId` si elle l'est).
 * Un refus ne consomme ni recharge ni convocation.
 */
export function convoquerIslesCompagnonV1(state: IslesCompagnonsStateV1, rules: IslesCompagnonsRulesV1, fonction: IslesCompagnonFonctionV1,
  contexte: IslesCompagnonsContexteV1, at: IslesCompagnonActeurV1,
  options: {nomChien?: string; cibles?: readonly IslesCompagnonCibleV1[]; cibleId?: string} = {}): IslesCompagnonResultV1 {
  const type = rules.fonctions[fonction]?.compagnon ?? null;
  const refuse = (raison: IslesCompagnonRefusV1): IslesCompagnonResultV1 => {
    state.message = refusMessage(state, rules, raison, type); return {accepte: false, raison, type};
  };
  const raison = islesCompagnonRefusV1(state, rules, fonction, contexte);
  if (raison) return refuse(raison);
  let cibleId: string | null = null;
  if (fonction === "attaquer") {
    const cibles = options.cibles ?? [];
    if (options.cibleId !== undefined) {
      const voulue = cibles.find(c => c.id === options.cibleId);
      if (!voulue || !islesCompagnonCibleAttaquableV1(voulue)) return refuse(voulue ? "cibleInterdite" : "aucuneCible");
      cibleId = voulue.id;
    } else {
      const choisie = cibleAttaquable(rules, at, cibles);
      if (!choisie) return refuse("aucuneCible");
      cibleId = choisie.id;
    }
  }
  if (type === "chien") {
    if (!state.chien) {
      const c = rules.chien, spawn = behind(at, c.suivre);
      state.chien = {type: "chien", id: ISLES_COMPAGNON_CHIEN_ID_V1, nom: options.nomChien ?? c.nom, marque: c.marque, ...spawn, facing: at.facing ?? 0,
        pv: c.pointsDeVie, pvMax: c.pointsDeVie, fonction: "pister", cibleId: null, morsure: 0, marquage: 0, vitesse: 0};
      state.convocations.chien += 1; state.recharges.chien = state.elapsed + c.recharge;
    }
    const chien = state.chien;
    chien.fonction = fonction as IslesChienV1["fonction"]; chien.cibleId = cibleId;
    state.message = `${chien.nom} : ${rules.fonctions[fonction].label.toLowerCase()}.`;
  } else {
    if (!state.clan) {
      const def = contexte.legendaireProche ? rules.clan.membres.aine : rules.clan.membres.eleve, spawn = behind(at, rules.clan.suivre, 1.5);
      state.clan = {type: "clan", id: ISLES_COMPAGNON_CLAN_ID_V1, memberId: def.memberId, nom: def.nom, rang: def.rang, ...spawn, facing: at.facing ?? 0,
        pv: def.pointsDeVie, pvMax: def.pointsDeVie, degats: def.degats, camoufle: true, decamoufle: 0, tir: 0, depuis: 0, horsContexte: 0, vitesse: 0};
      state.convocations.clan += 1; state.recharges.clan = state.elapsed + rules.clan.recharge;
      state.message = `${def.nom}, ${def.rang} du clan, rejoint cette chasse et se fond dans le décor.`;
    } else state.message = `${state.clan.nom} couvre déjà ta chasse.`;
  }
  return {accepte: true, raison: null, type};
}

/** Renvoie un compagnon (il quitte la chasse) ; sa recharge continue de courir. */
export function renvoyerIslesCompagnonV1(state: IslesCompagnonsStateV1, rules: IslesCompagnonsRulesV1, type: IslesCompagnonTypeV1): IslesCompagnonResultV1 {
  const present = state[type];
  if (!present) { state.message = refusMessage(state, rules, "absent", type); return {accepte: false, raison: "absent", type}; }
  state.message = `${present.nom} quitte la chasse.`;
  if (type === "chien") state.chien = null; else state.clan = null;
  return {accepte: true, raison: null, type};
}

/** Blesse un compagnon (tir ou coup d'un ennemi). Renvoie false si l'id n'est pas un compagnon présent. */
export function damageIslesCompagnonV1(state: IslesCompagnonsStateV1, id: string, amount: number): boolean {
  if (!Number.isFinite(amount) || amount <= 0) return false;
  const who = state.chien?.id === id ? state.chien : state.clan?.id === id ? state.clan : null;
  if (!who || who.pv <= 0) return false;
  who.pv = Math.max(0, who.pv - amount);
  return true;
}

/** Avance vers `goal` sur le sol ; s'arrête devant l'eau ou un vide. */
function move(who: Point & {facing: number; vitesse: number}, goal: {x: number; z: number}, speed: number, dt: number, stop: number,
  groundAt: IslesCompagnonsInputV1["groundAt"]): void {
  const gap = Math.hypot(goal.x - who.x, goal.z - who.z);
  who.vitesse = 0;
  if (gap <= stop) return;
  const travel = Math.min(gap - stop, speed * dt), x = who.x + (goal.x - who.x) / gap * travel, z = who.z + (goal.z - who.z) / gap * travel;
  const y = groundAt ? groundAt(x, z) : who.y;
  if (y === null || !Number.isFinite(y)) return;
  who.facing = Math.atan2(x - who.x, z - who.z); who.vitesse = travel / dt;
  who.x = x; who.z = z; who.y = y;
}

/** Ce que le nez du chien saisit : la cible légitime la plus nettement portée par le vent. */
export function islesCompagnonFlairV1(rules: IslesCompagnonsRulesV1, nez: Point, cibles: readonly IslesCompagnonCibleV1[],
  vent: IslesCompagnonsInputV1["vent"]): IslesCompagnonPisteV1 | null {
  const o = rules.chien.odorat, calm = !vent || (vent.speed ?? 1) < o.calme;
  let best: IslesCompagnonPisteV1 | null = null;
  for (const c of cibles) {
    if (!islesCompagnonCibleLegitimeV1(c)) continue;
    const drift = calm ? 0 : islesEcosystemScentDriftV1(vent!, c, nez);
    const factor = calm ? o.ventCalme : drift >= 0 ? 1 + (o.sousLeVent - 1) * drift : 1 + (1 - o.contreLeVent) * drift;
    const range = o.portee * Math.max(0, factor) * (c.bleeding ? o.sang : 1), d = ground(nez, c);
    if (range <= 0 || d > range) continue;
    const force = 1 - d / range;
    if (!best || force > best.force || force === best.force && c.id < best.cibleId) best = {cibleId: c.id, force, cap: Math.atan2(c.x - nez.x, c.z - nez.z)};
  }
  return best;
}

function stepChien(state: IslesCompagnonsStateV1, rules: IslesCompagnonsRulesV1, input: IslesCompagnonsInputV1, dt: number, out: IslesCompagnonsStepV1) {
  const chien = state.chien!, c = rules.chien, actor = input.actor;
  chien.morsure = Math.max(0, chien.morsure - dt); chien.marquage = Math.max(0, chien.marquage - dt);
  const pied = behind(actor, c.suivre);
  if (chien.fonction === "attaquer") {
    const cible = input.cibles.find(t => t.id === chien.cibleId);
    if (!cible || !islesCompagnonCibleAttaquableV1(cible) || ground(actor, cible) > c.attaque.abandon) {
      chien.fonction = "pister"; chien.cibleId = null;
      state.message = `${chien.nom} lâche prise et revient au pied.`;
    } else {
      move(chien, cible, c.vitesse, dt, c.attaque.portee * .8, input.groundAt);
      if (ground(chien, cible) <= c.attaque.portee && chien.morsure === 0) {
        chien.morsure = c.attaque.intervalle; chien.facing = Math.atan2(cible.x - chien.x, cible.z - chien.z);
        out.hits.push({cibleId: cible.id, amount: c.attaque.degats, source: "hound", compagnonId: chien.id});
        out.bruit = Math.max(out.bruit, c.bruitMorsure);
      }
      return;
    }
  }
  let goal: {x: number; z: number} = pied, stop = .3;
  if (chien.fonction === "pister") {
    const piste = islesCompagnonFlairV1(rules, chien, input.cibles, input.vent);
    out.piste = piste;
    if (piste) {
      const cible = input.cibles.find(t => t.id === piste.cibleId)!, toward = ground(actor, cible) || 1;
      // Il tire sur la laisse dans la direction de l'odeur, sans dépasser la longueur de laisse.
      const reach = Math.min(c.laisse * .6, toward);
      goal = {x: actor.x + (cible.x - actor.x) / toward * reach, z: actor.z + (cible.z - actor.z) / toward * reach}; stop = 1;
    }
  }
  if (ground(chien, actor) > c.laisse) goal = pied;
  move(chien, goal, c.vitesse, dt, stop, input.groundAt);
  // Pister ou marquer : la proie légitime la plus proche, non encore marquée, est désignée au chasseur.
  if (chien.marquage === 0) {
    const proie = input.cibles.filter(t => islesCompagnonCibleLegitimeV1(t) && ground(chien, t) <= c.marquage.portee && (state.marques[t.id] ?? 0) <= state.elapsed)
      .sort((a, b) => ground(chien, a) - ground(chien, b) || (a.id < b.id ? -1 : 1))[0];
    if (proie) {
      state.marques[proie.id] = state.elapsed + c.marquage.secondes; chien.marquage = c.marquage.intervalle;
      out.marques.push({cibleId: proie.id, seconds: c.marquage.secondes});
    }
  }
}

function stepClan(state: IslesCompagnonsStateV1, rules: IslesCompagnonsRulesV1, input: IslesCompagnonsInputV1, dt: number, out: IslesCompagnonsStepV1) {
  const m = state.clan!, c = rules.clan, actor = input.actor;
  m.depuis += dt; m.tir = Math.max(0, m.tir - dt); m.decamoufle = Math.max(0, m.decamoufle - dt);
  m.horsContexte = islesCompagnonClanJustifieV1(rules, input.contexte) ? 0 : m.horsContexte + dt;
  if (m.horsContexte >= c.grace || m.depuis >= c.dureeMax) {
    state.message = `${m.nom} repart : la chasse pour laquelle il est venu est finie.`;
    out.departs.push(m.id); state.clan = null; return;
  }
  move(m, behind(actor, c.suivre, 1.5), c.vitesse, dt, .4, input.groundAt);
  const eye = {x: m.x, y: m.y + 1.6, z: m.z};
  const menace = input.cibles.filter(t => islesCompagnonCibleLegitimeV1(t) && t.threatening === true && !t.boss &&
    ground(actor, t) <= c.couverture.portee && ground(m, t) <= c.couverture.portee && (!input.clear || input.clear(eye, {x: t.x, y: t.y + 1.1, z: t.z})))
    .sort((a, b) => ground(actor, a) - ground(actor, b) || (a.id < b.id ? -1 : 1))[0];
  if (menace && m.tir === 0) {
    m.tir = c.couverture.intervalle; m.decamoufle = c.couverture.decamoufle;
    m.facing = Math.atan2(menace.x - m.x, menace.z - m.z);
    out.hits.push({cibleId: menace.id, amount: c.couverture.degats * m.degats, source: "companion", compagnonId: m.id});
    out.bruit = Math.max(out.bruit, c.bruitTir);
  }
  m.camoufle = m.decamoufle === 0;
}

/** Un pas de simulation des compagnons présents. */
export function stepIslesCompagnonsV1(state: IslesCompagnonsStateV1, rules: IslesCompagnonsRulesV1, input: IslesCompagnonsInputV1): IslesCompagnonsStepV1 {
  const out: IslesCompagnonsStepV1 = {hits: [], marques: [], piste: null, bruit: 0, departs: []};
  if (input.paused) return out;
  const dt = Number.isFinite(input.dt) ? Math.max(0, Math.min(.1, input.dt)) : 0;
  if (dt === 0) return out;
  state.elapsed += dt;
  for (const id of Object.keys(state.marques)) if (state.marques[id] <= state.elapsed) delete state.marques[id];
  if (state.chien && state.chien.pv <= 0) { state.message = `${state.chien.nom} est tombé ; le chenil le soignera.`; out.departs.push(state.chien.id); state.chien = null; }
  if (state.clan && state.clan.pv <= 0) { state.message = `${state.clan.nom} se replie, blessé.`; out.departs.push(state.clan.id); state.clan = null; }
  if (state.chien) stepChien(state, rules, input, dt, out);
  if (state.clan) stepClan(state, rules, input, dt, out);
  return out;
}

/** La fonction la plus utile maintenant, pour le raccourci contextuel. */
export function islesCompagnonFonctionContextuelleV1(state: IslesCompagnonsStateV1, rules: IslesCompagnonsRulesV1, contexte: IslesCompagnonsContexteV1,
  cibles: readonly IslesCompagnonCibleV1[], actor: IslesCompagnonActeurV1): IslesCompagnonFonctionV1 {
  if (!state.clan && islesCompagnonClanJustifieV1(rules, contexte)) return "couvrir";
  if (cibles.some(c => c.threatening && islesCompagnonCibleAttaquableV1(c) && ground(actor, c) <= rules.chien.attaque.abandon) && state.chien?.fonction !== "attaquer") return "attaquer";
  if (!state.chien) return "pister";
  return state.chien.fonction === "pister" ? "marquer" : "pister";
}

/** Lecture du tiroir d'escouade. */
export interface IslesCompagnonsVueV1 {
  chien: {nom: string; marque: string; pv: number; pvMax: number; fonction: string} | null;
  clan: {nom: string; rang: string; pv: number; pvMax: number; camoufle: boolean; reste: number} | null;
  fonctions: {id: IslesCompagnonFonctionV1; label: string; compagnon: IslesCompagnonTypeV1; disponible: boolean; raison: IslesCompagnonRefusV1 | null; message: string}[];
  message: string;
}
export function islesCompagnonsVueV1(state: IslesCompagnonsStateV1, rules: IslesCompagnonsRulesV1, contexte: IslesCompagnonsContexteV1): IslesCompagnonsVueV1 {
  return {
    chien: state.chien ? {nom: state.chien.nom, marque: state.chien.marque, pv: state.chien.pv, pvMax: state.chien.pvMax,
      fonction: rules.fonctions[state.chien.fonction].label} : null,
    clan: state.clan ? {nom: state.clan.nom, rang: state.clan.rang, pv: state.clan.pv, pvMax: state.clan.pvMax, camoufle: state.clan.camoufle,
      reste: Math.max(0, Math.ceil(rules.clan.dureeMax - state.clan.depuis))} : null,
    fonctions: ISLES_COMPAGNON_FONCTIONS_V1.map(id => {
      const def = rules.fonctions[id], raison = islesCompagnonRefusV1(state, rules, id, contexte);
      return {id, label: def.label, compagnon: def.compagnon, disponible: raison === null, raison,
        message: raison ? refusMessage(state, rules, raison, def.compagnon) : ""};
    }),
    message: state.message,
  };
}

/** Un sujet de la séance tel que le mode le collecte (`collectIslesSubjectsV268` et ajouts du mode). */
export interface IslesCompagnonSujetV1 {
  id: string; x: number; y: number; z: number; kind?: string; armed?: boolean; dead?: boolean; defeated?: boolean;
  threatening?: boolean; protectedPrey?: boolean; boss?: boolean; hurt?: boolean; child?: boolean; minor?: boolean;
  disarmedFor?: number; surrendered?: boolean;
}
/** Traduit un sujet de la séance en cible de compagnon : un rendu ou un désarmé de la chasse inversée sort du code. */
export function islesCompagnonCibleDepuisSujetV1(s: IslesCompagnonSujetV1): IslesCompagnonCibleV1 {
  return {id: s.id, x: s.x, y: s.y, z: s.z, kind: s.kind, armed: s.armed === true,
    disarmed: (s.disarmedFor ?? 0) > 0 || s.surrendered === true, dead: s.dead === true || s.defeated === true,
    threatening: s.threatening === true, protectedPrey: s.protectedPrey === true, boss: s.boss === true, bleeding: s.hurt === true,
    child: s.child === true, minor: s.minor === true};
}
/** Une proie légendaire vivante (id `leg:…` de la faune) est-elle à portée d'appel du clan ? */
export function islesCompagnonLegendaireProcheV1(rules: IslesCompagnonsRulesV1, sujets: readonly IslesCompagnonSujetV1[], actor: Point): boolean {
  return sujets.some(s => /(^|:)leg:/.test(s.id) && !s.dead && !s.defeated && ground(actor, s) <= rules.clan.legendaireDistance);
}
