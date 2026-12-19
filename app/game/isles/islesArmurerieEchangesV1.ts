/**
 * The Isles · équipement et économie du mode (Story ISLES-LOT-L ; décisions GD3 et GD5 ; données
 * app/game/data/islesArmurerieEchangesV1.json).
 *
 * GD3 — une pièce d'équipement des Îles s'obtient par une seule des trois voies :
 * - `rang` : l'armurerie du clan la remet au rang de réputation des Îles indiqué (`islesReputationV1`) ; elle reste acquise si
 *   une faute fait perdre un niveau (`garderSiRangPerdu`) ;
 * - `trophee` : elle est faite d'un trophée rapporté au repaire (`profile.trophies`) — une proie phare comptée (`especes`,
 *   `min`) ou un légendaire, reconnu par le nom gravé sur le trophée ; le trophée reste dans la salle (sa provenance aussi) ;
 * - `fabrication` : elle se forge avec les prélèvements faits sur les proies (os, cuir, composants de la suite de la Bible,
 *   islesBibleSuiteRewardsV1), le second puits que ISLES_SUITE_REWARDS_20261213.md demandait.
 * Une pièce par emplacement. Une parure n'apporte aucun avantage ; les autres pièces règlent un facteur des Îles seulement
 * (durée de prise d'un trophée, usure du vaisseau, faveurs par échange). Rien n'est versé à l'équipement de la campagne.
 *
 * GD5 — l'économie complète : les ressources viennent de la chasse (matériaux existants, jamais d'un enfant ni d'une prise
 * fautive : islesSuiteKillDropV1), les clans voisins échangent matériaux contre matériaux et doivent des faveurs (une dette,
 * jamais une monnaie : propre à chaque clan, plafonnée), et le vaisseau s'use par vol et par jour, jusqu'à refuser de voler
 * sans entretien. Aucune monnaie humaine.
 *
 * Pur et déterministe : aucun hasard, aucune horloge ; le jour de jeu et le rang sont donnés par l'appelant.
 */
import rulesJson from "../data/islesArmurerieEchangesV1.json";
import type {IslesSuiteMaterialsV1} from "./islesBibleSuiteRewardsV1";
import type {IslesTrophyV1} from "./islesSaveV1";
import type {IslesInfestationParureVueV1} from "./islesInfestationRiteV1";

/** Les matériaux d'un coût ou d'un gain (os, cuir, composants). */
export interface IslesArmurerieCoutV1 { bone?: number; leather?: number; components?: number }

/** Ce qu'une pièce change. `parure` : rien, c'est un apparat. */
export type IslesArmurerieEffetV1 =
  | {type: "priseTrophee"; facteur: number}
  | {type: "usureVaisseau"; facteur: number}
  | {type: "faveurs"; bonus: number}
  | {type: "parure"};

/** Une pièce du catalogue. */
export interface IslesArmureriePieceV1 {
  id: string; label: string; emplacement: string; voie: "rang" | "trophee" | "fabrication"; texte?: string;
  rang?: number;
  trophee?: {legendaire?: string; especes?: string[]; min?: number; phare?: string};
  cout?: IslesArmurerieCoutV1;
  effet: IslesArmurerieEffetV1;
}

/** Une offre d'un clan : ce que le chasseur donne, ce qu'il reçoit, la faveur qu'elle crée, combien de fois par jour. */
export interface IslesArmurerieOffreV1 { id: string; donne: IslesArmurerieCoutV1; recoit: IslesArmurerieCoutV1; faveur: number; parJour: number }
/** Un service qu'un clan rend contre des faveurs : des matériaux, ou une révision du vaisseau (points d'usure retirés). */
export interface IslesArmurerieServiceV1 { id: string; label: string; faveurs: number; recoit?: IslesArmurerieCoutV1; revision?: number }
/** Un clan voisin. */
export interface IslesArmurerieClanV1 { id: string; nom: string; emissaire: string; rang: number; coutume: string; offres: IslesArmurerieOffreV1[]; services: IslesArmurerieServiceV1[] }

/** Le fichier de données. */
export interface IslesArmurerieRulesV1 {
  emplacements: {id: string; label: string}[];
  garderSiRangPerdu: boolean;
  pieces: IslesArmureriePieceV1[];
  clans: IslesArmurerieClanV1[];
  faveurs: {max: number};
  vaisseau: {max: number; parVol: number; parJour: number; alerte: number; immobilise: number; entretien: {palier: number; cout: IslesArmurerieCoutV1}};
  plafondStock: number;
  jamaisCibles: string[];
}

/** Les règles livrées avec le jeu. */
export const ISLES_ARMURERIE_RULES_V1 = rulesJson as unknown as IslesArmurerieRulesV1;

/** Ce que garde le profil (`armurerieV1`). */
export interface IslesArmurerieSaveV1 {
  /** Pièces acquises (par l'une des trois voies). */
  obtenues: string[];
  /** Emplacement → pièce portée. */
  portees: Record<string, string>;
  /** Clan → faveurs qu'il doit au chasseur. */
  faveurs: Record<string, number>;
  /** Offre → jour de jeu du dernier échange et nombre d'échanges ce jour-là. */
  echanges: Record<string, {jour: number; n: number}>;
  /** Usure du vaisseau, et dernier jour de jeu compté (null : jamais compté). */
  vaisseau: {usure: number; jour: number | null};
}

/** Ce que l'appelant sait du chasseur : son rang (1 à 10), ses trophées rapportés, les légendaires du monde. */
export interface IslesArmurerieContexteV1 {
  rang: number;
  trophees: readonly Pick<IslesTrophyV1, "kind" | "label" | "named" | "honor">[];
  legendaires: readonly {id: string; name: string}[];
}

/** Les facteurs que le mode applique. */
export interface IslesArmurerieEffetsV1 { priseTrophee: number; usureVaisseau: number; faveursEnPlus: number }

type Materials = IslesSuiteMaterialsV1;
type Resultat = {state: IslesArmurerieSaveV1; materials: Materials; ok: boolean; message: string};

const KEYS = ["bone", "leather", "components"] as const;
const NOMS: Record<(typeof KEYS)[number], string> = {bone: "os", leather: "cuir", components: "composants"};
const entier = (value: unknown, max: number) => typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(max, Math.floor(value))) : 0;
const rec = (raw: unknown): Record<string, unknown> | null => raw && typeof raw === "object" && !Array.isArray(raw) ? raw as Record<string, unknown> : null;

/** Un chasseur sans pièce, sans faveur, vaisseau neuf. */
export function createIslesArmurerieV1(): IslesArmurerieSaveV1 {
  return {obtenues: [], portees: {}, faveurs: {}, echanges: {}, vaisseau: {usure: 0, jour: null}};
}

/** Relit n'importe quelle valeur gardée : ids inconnus écartés, pièce portée seulement si acquise et à son emplacement,
 * nombres bornés. Ne lève jamais. */
export function normalizeIslesArmurerieV1(raw: unknown, rules: IslesArmurerieRulesV1 = ISLES_ARMURERIE_RULES_V1): IslesArmurerieSaveV1 {
  const value = rec(raw);
  if (!value) return createIslesArmurerieV1();
  const known = new Set(rules.pieces.map(item => item.id));
  const obtenues = Array.isArray(value.obtenues) ? [...new Set(value.obtenues.filter((id): id is string => typeof id === "string" && known.has(id)))] : [];
  const portees: Record<string, string> = {};
  for (const [slot, id] of Object.entries(rec(value.portees) ?? {})) {
    const piece = rules.pieces.find(item => item.id === id);
    if (piece && piece.emplacement === slot && obtenues.includes(piece.id)) portees[slot] = piece.id;
  }
  const faveurs: Record<string, number> = {};
  for (const [clan, n] of Object.entries(rec(value.faveurs) ?? {})) {
    const count = entier(n, rules.faveurs.max);
    if (count && rules.clans.some(item => item.id === clan)) faveurs[clan] = count;
  }
  const offres = new Set(rules.clans.flatMap(clan => clan.offres.map(offre => offre.id)));
  const echanges: Record<string, {jour: number; n: number}> = {};
  for (const [id, entry] of Object.entries(rec(value.echanges) ?? {})) {
    const e = rec(entry);
    if (e && offres.has(id) && Number.isSafeInteger(e.jour)) echanges[id] = {jour: e.jour as number, n: entier(e.n, 99)};
  }
  const v = rec(value.vaisseau) ?? {};
  return {obtenues, portees, faveurs, echanges,
    vaisseau: {usure: entier(v.usure, rules.vaisseau.max), jour: Number.isSafeInteger(v.jour) ? v.jour as number : null}};
}

/** Rien de différent d'un état neuf (le profil n'écrit alors rien). Un jour déjà compté s'écrit : l'usure par jour en part. */
export function islesArmurerieVideV1(state: IslesArmurerieSaveV1): boolean {
  return !state.obtenues.length && !Object.keys(state.portees).length && !Object.keys(state.faveurs).length && !Object.keys(state.echanges).length
    && !state.vaisseau.usure && state.vaisseau.jour === null;
}

/** Combien de trophées tenus répondent à la condition (les enfants ne sont jamais comptés). */
function tropheesTenus(rules: IslesArmurerieRulesV1, piece: IslesArmureriePieceV1, ctx: IslesArmurerieContexteV1): number {
  const t = piece.trophee;
  if (!t) return 0;
  const dignes = ctx.trophees.filter(item => !rules.jamaisCibles.includes(item.kind));
  if (t.legendaire) {
    const name = ctx.legendaires.find(item => item.id === t.legendaire)?.name;
    return name ? dignes.filter(item => item.named === name || item.label === name).length : 0;
  }
  const especes = (t.especes ?? []).filter(kind => !rules.jamaisCibles.includes(kind));
  return dignes.filter(item => especes.includes(item.kind)).length;
}

/** Si la voie de la pièce est ouverte maintenant (hors fabrication : c'est le coût qui décide), et pourquoi pas. */
export function islesArmurerieConditionV1(rules: IslesArmurerieRulesV1, piece: IslesArmureriePieceV1, state: IslesArmurerieSaveV1, ctx: IslesArmurerieContexteV1): {ok: boolean; raison: string} {
  if (state.obtenues.includes(piece.id)) return {ok: true, raison: ""};
  if (piece.voie === "rang") {
    const need = piece.rang ?? 1;
    return ctx.rang >= need ? {ok: true, raison: ""} : {ok: false, raison: "L'armurerie la remet au rang " + need + " (rang actuel " + ctx.rang + ")."};
  }
  if (piece.voie === "trophee") {
    const t = piece.trophee ?? {}, min = Math.max(1, t.min ?? 1), held = tropheesTenus(rules, piece, ctx);
    if (held >= min) return {ok: true, raison: ""};
    const what = t.legendaire ? "le trophée de " + (ctx.legendaires.find(item => item.id === t.legendaire)?.name ?? t.legendaire)
      : min + " trophée(s) de " + (t.phare ?? (t.especes ?? []).join(", "));
    return {ok: false, raison: "Rapportez au repaire " + what + " (" + held + " / " + min + ")."};
  }
  return {ok: false, raison: "Se fabrique à la forge du repaire."};
}

/** L'armurerie et la forge remettent les pièces de rang et de trophée dont la condition est remplie. */
export function synchroniserIslesArmurerieV1(state: IslesArmurerieSaveV1, rules: IslesArmurerieRulesV1, ctx: IslesArmurerieContexteV1): {state: IslesArmurerieSaveV1; notes: string[]} {
  const notes: string[] = [], obtenues = [...state.obtenues];
  for (const piece of rules.pieces) {
    if (piece.voie === "fabrication" || obtenues.includes(piece.id)) continue;
    if (!islesArmurerieConditionV1(rules, piece, state, ctx).ok) continue;
    obtenues.push(piece.id);
    notes.push((piece.voie === "rang" ? "L'armurerie du clan vous remet : " : "Pièce faite de votre trophée : ") + piece.label + ".");
  }
  return {state: notes.length ? {...state, obtenues} : state, notes};
}

/** Ce qui manque pour payer `cout`, en texte (vide s'il ne manque rien). */
function manque(materials: Materials, cout: IslesArmurerieCoutV1): string {
  return KEYS.flatMap(key => { const lack = Math.max(0, (cout[key] ?? 0) - materials[key]); return lack ? [lack + " " + NOMS[key]] : []; }).join(", ");
}
const payer = (materials: Materials, cout: IslesArmurerieCoutV1): Materials =>
  ({...materials, bone: materials.bone - (cout.bone ?? 0), leather: materials.leather - (cout.leather ?? 0), components: materials.components - (cout.components ?? 0)});
const recevoir = (materials: Materials, gain: IslesArmurerieCoutV1, cap: number): Materials =>
  ({...materials, bone: Math.min(cap, materials.bone + (gain.bone ?? 0)), leather: Math.min(cap, materials.leather + (gain.leather ?? 0)),
    components: Math.min(cap, materials.components + (gain.components ?? 0))});
const texteCout = (cout: IslesArmurerieCoutV1) => KEYS.flatMap(key => cout[key] ? [cout[key] + " " + NOMS[key]] : []).join(", ");

/** Forge une pièce de fabrication en payant ses prélèvements. État et matériaux inchangés si elle ne peut pas. */
export function fabriquerIslesPieceV1(state: IslesArmurerieSaveV1, rules: IslesArmurerieRulesV1, materials: Materials, pieceId: string): Resultat {
  const piece = rules.pieces.find(item => item.id === pieceId), no = (message: string): Resultat => ({state, materials, ok: false, message});
  if (!piece) return no("Pièce inconnue.");
  if (piece.voie !== "fabrication") return no(piece.label + " ne se fabrique pas.");
  if (state.obtenues.includes(piece.id)) return no(piece.label + " est déjà à vous.");
  const cout = piece.cout ?? {}, lack = manque(materials, cout);
  if (lack) return no("Il manque " + lack + ".");
  return {state: {...state, obtenues: [...state.obtenues, piece.id]}, materials: payer(materials, cout), ok: true, message: "Forgé au repaire : " + piece.label + "."};
}

/** Porte une pièce acquise à son emplacement (elle remplace la précédente). */
export function equiperIslesPieceV1(state: IslesArmurerieSaveV1, rules: IslesArmurerieRulesV1, pieceId: string): {state: IslesArmurerieSaveV1; ok: boolean; message: string} {
  const piece = rules.pieces.find(item => item.id === pieceId);
  if (!piece || !state.obtenues.includes(piece.id)) return {state, ok: false, message: "Pièce non acquise."};
  return {state: {...state, portees: {...state.portees, [piece.emplacement]: piece.id}}, ok: true, message: "Porté : " + piece.label + "."};
}

/** Retire la pièce d'un emplacement. */
export function retirerIslesPieceV1(state: IslesArmurerieSaveV1, rules: IslesArmurerieRulesV1, emplacement: string): {state: IslesArmurerieSaveV1; ok: boolean; message: string} {
  if (!(emplacement in state.portees)) return {state, ok: false, message: "Rien à retirer."};
  const portees = {...state.portees}; delete portees[emplacement];
  const label = rules.emplacements.find(item => item.id === emplacement)?.label ?? emplacement;
  return {state: {...state, portees}, ok: true, message: label + " retiré(e)."};
}

/** Les facteurs des pièces portées (produit des facteurs, somme des bonus). */
export function islesArmurerieEffetsV1(state: IslesArmurerieSaveV1, rules: IslesArmurerieRulesV1 = ISLES_ARMURERIE_RULES_V1): IslesArmurerieEffetsV1 {
  const out = {priseTrophee: 1, usureVaisseau: 1, faveursEnPlus: 0};
  for (const id of Object.values(state.portees)) {
    const effet = rules.pieces.find(item => item.id === id)?.effet;
    if (effet?.type === "priseTrophee") out.priseTrophee *= effet.facteur;
    else if (effet?.type === "usureVaisseau") out.usureVaisseau *= effet.facteur;
    else if (effet?.type === "faveurs") out.faveursEnPlus += effet.bonus;
  }
  return out;
}

/** Un clan ouvert au rang donné, ou la raison du refus. */
function clanOuvert(rules: IslesArmurerieRulesV1, clanId: string, rang: number): {clan: IslesArmurerieClanV1 | null; raison: string} {
  const clan = rules.clans.find(item => item.id === clanId) ?? null;
  if (!clan) return {clan: null, raison: "Clan inconnu."};
  return rang >= clan.rang ? {clan, raison: ""} : {clan: null, raison: clan.nom + " ne traite qu'avec un chasseur de rang " + clan.rang + "."};
}

/** Combien de fois une offre a servi ce jour-là. */
const servi = (state: IslesArmurerieSaveV1, offreId: string, jour: number) => state.echanges[offreId]?.jour === jour ? state.echanges[offreId].n : 0;

/** Échange avec un clan : matériaux contre matériaux, une faveur due en plus (et le bonus de l'épaulière). */
export function echangerIslesClanV1(state: IslesArmurerieSaveV1, rules: IslesArmurerieRulesV1, materials: Materials,
  input: {clan: string; offre: string; jour: number; rang: number}): Resultat {
  const no = (message: string): Resultat => ({state, materials, ok: false, message});
  const {clan, raison} = clanOuvert(rules, input.clan, input.rang);
  if (!clan) return no(raison);
  const offre = clan.offres.find(item => item.id === input.offre);
  if (!offre) return no("Offre inconnue de " + clan.nom + ".");
  const done = servi(state, offre.id, input.jour);
  if (done >= offre.parJour) return no(clan.emissaire + " a déjà conclu cet échange aujourd'hui : revenez demain.");
  const lack = manque(materials, offre.donne);
  if (lack) return no("Il manque " + lack + ".");
  const gained = Math.max(0, offre.faveur) + islesArmurerieEffetsV1(state, rules).faveursEnPlus;
  const faveurs = {...state.faveurs, [clan.id]: Math.min(rules.faveurs.max, (state.faveurs[clan.id] ?? 0) + gained)};
  return {state: {...state, faveurs, echanges: {...state.echanges, [offre.id]: {jour: input.jour, n: done + 1}}},
    materials: recevoir(payer(materials, offre.donne), offre.recoit, rules.plafondStock), ok: true,
    message: clan.emissaire + " (" + clan.nom + ") · " + texteCout(offre.donne) + " contre " + texteCout(offre.recoit) + (gained ? " · le clan vous doit " + faveurs[clan.id] + " faveur(s)." : ".")};
}

/** Un clan rend un service contre les faveurs qu'il doit : des matériaux, ou une révision du vaisseau. */
export function servirIslesClanV1(state: IslesArmurerieSaveV1, rules: IslesArmurerieRulesV1, materials: Materials,
  input: {clan: string; service: string; rang: number}): Resultat {
  const no = (message: string): Resultat => ({state, materials, ok: false, message});
  const {clan, raison} = clanOuvert(rules, input.clan, input.rang);
  if (!clan) return no(raison);
  const service = clan.services.find(item => item.id === input.service);
  if (!service) return no("Service inconnu de " + clan.nom + ".");
  const owed = state.faveurs[clan.id] ?? 0;
  if (owed < service.faveurs) return no(clan.nom + " ne vous doit que " + owed + " faveur(s) sur " + service.faveurs + ".");
  const faveurs = {...state.faveurs};
  if (owed - service.faveurs > 0) faveurs[clan.id] = owed - service.faveurs; else delete faveurs[clan.id];
  const usure = Math.max(0, state.vaisseau.usure - Math.max(0, service.revision ?? 0));
  return {state: {...state, faveurs, vaisseau: {...state.vaisseau, usure}}, materials: recevoir(materials, service.recoit ?? {}, rules.plafondStock), ok: true,
    message: clan.emissaire + " · " + service.label + " : la dette est réglée."};
}

/** Le vaisseau vieillit d'un jour de jeu à l'autre (le premier jour vu ne compte rien ; un jour antérieur, rien). */
export function vieillirIslesVaisseauV1(state: IslesArmurerieSaveV1, rules: IslesArmurerieRulesV1, jour: number): IslesArmurerieSaveV1 {
  if (!Number.isFinite(jour)) return state;
  const day = Math.floor(jour), last = state.vaisseau.jour;
  if (last === null) return {...state, vaisseau: {...state.vaisseau, jour: day}};
  if (day <= last) return state;
  const usure = Math.min(rules.vaisseau.max, state.vaisseau.usure + (day - last) * rules.vaisseau.parJour);
  return {...state, vaisseau: {usure, jour: day}};
}

/** Où en est le vaisseau. */
export function islesVaisseauEtatV1(state: IslesArmurerieSaveV1, rules: IslesArmurerieRulesV1 = ISLES_ARMURERIE_RULES_V1): {usure: number; max: number; alerte: boolean; immobilise: boolean} {
  const u = state.vaisseau.usure;
  return {usure: u, max: rules.vaisseau.max, alerte: u >= rules.vaisseau.alerte, immobilise: u >= rules.vaisseau.immobilise};
}

/** Un vol du vaisseau : refusé s'il est immobilisé ; sinon l'usure du vol, réduite par les pièces d'entretien portées. */
export function volIslesVaisseauV1(state: IslesArmurerieSaveV1, rules: IslesArmurerieRulesV1 = ISLES_ARMURERIE_RULES_V1): {state: IslesArmurerieSaveV1; ok: boolean; message: string} {
  if (islesVaisseauEtatV1(state, rules).immobilise) return {state, ok: false, message: "Le vaisseau est immobilisé : faites son entretien au repaire avant de voler."};
  const gain = Math.round(rules.vaisseau.parVol * islesArmurerieEffetsV1(state, rules).usureVaisseau);
  const next = {...state, vaisseau: {...state.vaisseau, usure: Math.min(rules.vaisseau.max, state.vaisseau.usure + gain)}};
  return {state: next, ok: true, message: islesVaisseauEtatV1(next, rules).alerte ? "Le vaisseau grince : entretien à prévoir (" + next.vaisseau.usure + " %)." : ""};
}

/** Entretien au repaire : un palier d'usure retiré contre son coût. */
export function entretenirIslesVaisseauV1(state: IslesArmurerieSaveV1, rules: IslesArmurerieRulesV1, materials: Materials): Resultat {
  const no = (message: string): Resultat => ({state, materials, ok: false, message});
  if (!state.vaisseau.usure) return no("Le vaisseau n'a besoin d'aucun entretien.");
  const e = rules.vaisseau.entretien, lack = manque(materials, e.cout);
  if (lack) return no("Il manque " + lack + ".");
  const usure = Math.max(0, state.vaisseau.usure - e.palier);
  return {state: {...state, vaisseau: {...state.vaisseau, usure}}, materials: payer(materials, e.cout), ok: true, message: "Entretien du vaisseau : usure " + usure + " %."};
}

/** Une pièce telle que le panneau la montre. */
export interface IslesArmureriePieceVueV1 {
  id: string; label: string; emplacement: string; voie: IslesArmureriePieceV1["voie"]; texte: string; effet: string;
  obtenue: boolean; portee: boolean; condition: string; cout: string; peutEquiper: boolean; peutFabriquer: boolean;
}
/** Ce que montre le panneau de l'armurerie et des échanges. */
export interface IslesArmurerieVueV1 {
  auRepaire: boolean; materiaux: {bone: number; leather: number; components: number};
  emplacements: {id: string; label: string; portee: string | null}[];
  pieces: IslesArmureriePieceVueV1[];
  clans: {id: string; nom: string; emissaire: string; coutume: string; ouvert: boolean; raison: string; faveurs: number;
    offres: {id: string; texte: string; reste: number; peut: boolean}[]; services: {id: string; label: string; faveurs: number; peut: boolean}[]}[];
  vaisseau: {usure: number; max: number; alerte: boolean; immobilise: boolean; entretien: string; peutEntretenir: boolean};
  /** Parures du rite d'Infestation (lots I1 + I2, islesInfestationRiteV1) : sans avantage, portables partout dans les Îles. */
  parures?: {note: string; items: IslesInfestationParureVueV1[]};
}

const texteEffet = (effet: IslesArmurerieEffetV1): string =>
  effet.type === "priseTrophee" ? "trophée pris en " + Math.round(effet.facteur * 100) + " % du temps"
    : effet.type === "usureVaisseau" ? "usure du vaisseau à " + Math.round(effet.facteur * 100) + " %"
      : effet.type === "faveurs" ? "+" + effet.bonus + " faveur par échange" : "parure, sans avantage";

/** La vue du panneau (rien n'y est possible hors d'un repaire). */
export function islesArmurerieVueV1(state: IslesArmurerieSaveV1, rules: IslesArmurerieRulesV1, materials: Materials,
  ctx: IslesArmurerieContexteV1 & {auRepaire: boolean; jour: number}): IslesArmurerieVueV1 {
  const here = ctx.auRepaire, etat = islesVaisseauEtatV1(state, rules), e = rules.vaisseau.entretien;
  return {
    auRepaire: here, materiaux: {bone: materials.bone, leather: materials.leather, components: materials.components},
    emplacements: rules.emplacements.map(slot => ({id: slot.id, label: slot.label, portee: rules.pieces.find(item => item.id === state.portees[slot.id])?.label ?? null})),
    pieces: rules.pieces.map(piece => {
      const obtenue = state.obtenues.includes(piece.id), cout = piece.voie === "fabrication" ? texteCout(piece.cout ?? {}) : "";
      return {id: piece.id, label: piece.label, emplacement: piece.emplacement, voie: piece.voie, texte: piece.texte ?? "", effet: texteEffet(piece.effet),
        obtenue, portee: state.portees[piece.emplacement] === piece.id, condition: obtenue ? "" : islesArmurerieConditionV1(rules, piece, state, ctx).raison, cout,
        peutEquiper: here && obtenue && state.portees[piece.emplacement] !== piece.id,
        peutFabriquer: here && !obtenue && piece.voie === "fabrication" && !manque(materials, piece.cout ?? {})};
    }),
    clans: rules.clans.map(clan => {
      const ouvert = ctx.rang >= clan.rang, faveurs = state.faveurs[clan.id] ?? 0;
      return {id: clan.id, nom: clan.nom, emissaire: clan.emissaire, coutume: clan.coutume, ouvert, raison: ouvert ? "" : "Rang " + clan.rang + " requis.", faveurs,
        offres: clan.offres.map(offre => { const reste = Math.max(0, offre.parJour - servi(state, offre.id, ctx.jour));
          return {id: offre.id, texte: texteCout(offre.donne) + " contre " + texteCout(offre.recoit), reste, peut: here && ouvert && reste > 0 && !manque(materials, offre.donne)}; }),
        services: clan.services.map(service => ({id: service.id, label: service.label, faveurs: service.faveurs, peut: here && ouvert && faveurs >= service.faveurs}))};
    }),
    vaisseau: {...etat, entretien: "−" + e.palier + " % d'usure pour " + texteCout(e.cout), peutEntretenir: here && etat.usure > 0 && !manque(materials, e.cout)},
  };
}
