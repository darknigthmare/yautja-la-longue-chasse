import data from './data/exoRites.json';
import tuning from './data/exoHuntTuning.json';
import {exoHuntBody, sameExoWorld, validHuntDate, type ExoWorld, type Niche} from './exoBestiary';
import {rangeTo, type ExoPoint} from './exoTerrain';
import type {ExoTake} from './exoTrophies';
import type {Support} from './exoAnchors';

/** What a hunter does with the body of a prey, what is taken from it, and what becomes of each piece.
 * Durations and fears are those of the first game. None of it is worth honour: only the skull is. */
export const ritesTuning = data;
export const RITES_KEY = 'spee.exo.rites';
export type Rite = keyof typeof data.rites;
export type Part = keyof typeof data.parts;
export type Quality = keyof typeof data.quality;
export const rites = Object.keys(data.rites) as Rite[];
export const parts = Object.keys(data.parts) as Part[];
export const qualities = Object.keys(data.quality) as Quality[];
/** Raw off the body, cleaned, then made ready to wear or to show. */
export type PieceState = 'raw' | 'clean' | 'ready';
const stages: PieceState[] = ['raw', 'clean', 'ready'];
export type Piece = ExoWorld & {id: string; part: Part; niche: Niche; jd: number; quality: Quality; state: PieceState; worn: boolean; studied: boolean};
export type Carcass = ExoWorld & ExoPoint & {id: string; niche: Niche; tick: number; done: Rite[]; /** Height of the rope over the ground, 0 when it lies. */ high: number};
export type RitesRegister = {version: 1; bodies: Carcass[]; pieces: Piece[]; /** Species whose weak side was learnt at the bench. */ known: string[]};
export const newRitesRegister = (): RitesRegister => ({version: 1, bodies: [], pieces: [], known: []});

const isPart = (r: Rite): r is Rite & Part => Object.hasOwn(data.parts, r);
/** The way of the kill sets the worth of what is taken. */
export const qualityOf = (t: Pick<ExoTake, 'style' | 'weapon'>): Quality => t.style === 'duel' ? t.weapon === 'blade' ? 'flawless' : 'elite' : t.style === 'stalk' ? 'blooded' : 'worthy';
/** A mother, a weak one or a slaughter: the body is left in peace, or its trace is erased. */
const worthy = (t: ExoTake) => t.value > 0;
/** The least height of a limb, for a body of this half length: the head stays clear of the ground. */
export const hangHeight = (half: number) => Math.max(2.75, 2 * half + .75);
export type Anatomy = {horns: boolean};
export const doneOn = (r: RitesRegister, id: string) => r.bodies.find(b => b.id === id)?.done ?? [];
export const erased = (r: RitesRegister, id: string) => doneOn(r, id).includes('erase');

/** Why a rite cannot be done here, in the words of the mask. Null: it can. */
export function riteBlock(r: RitesRegister, t: ExoTake, rite: Rite, a: Anatomy, hold?: Pick<Support, 'high'> | null): string | null {
  const done = doneOn(r, t.id), rule = data.rites[rite] as {after?: Rite};
  if (done.includes('erase') || done.includes(rite)) return 'Déjà fait';
  if (rite === 'erase') return null;
  if (rite === 'carry') return t.niche === 'alpha' ? 'Trop lourd à porter' : t.value > 0 && t.takenJd === null ? 'Prélevez d’abord le crâne' : done.includes('hang') ? 'Le corps est suspendu' : null;
  if (!worthy(t)) return 'Cette mort ne se montre pas';
  if (rite === 'horn' && !a.horns) return 'Cette bête n’a pas de cornes';
  if (rule.after && !done.includes(rule.after)) return 'Écorchez d’abord le corps';
  if (rite === 'hang' && t.niche === 'alpha') return 'Trop lourd pour être suspendu';
  if (rite === 'hang' && !hold) return 'Aucune prise pour la corde · Portez le corps sous une branche ou une voûte';
  if (done.includes('hang') && !['mark'].includes(rite)) return 'Le corps est suspendu';
  if (isPart(rite) && r.pieces.length >= data.pieces) return 'Sacoche pleine · Passez à l’atelier';
  return null;
}
export const ritesFor = (r: RitesRegister, t: ExoTake, a: Anatomy, hold?: Pick<Support, 'high'> | null) => rites.filter(rite => !riteBlock(r, t, rite, a, hold));

/** The body at the hunter's feet that still has something to give, once its skull is dealt with. */
export function carcassAt(r: RitesRegister, takes: readonly ExoTake[], at: ExoWorld & ExoPoint, id?: string) {
  const body = exoHuntBody(at); if (!body) return;
  let best: ExoTake | undefined, reach = data.reachM;
  for (const t of takes) {
    if (id && t.id !== id || !sameExoWorld(t, at) || erased(r, t.id)) continue;
    const {distance} = rangeTo(at, placeOf(r, t), body.radius);
    if (distance <= reach) { best = t; reach = distance; }
  }
  return best;
}

/** Where the body lies now: a carried one was laid down elsewhere. */
export const placeOf = (r: RitesRegister, t: ExoTake): ExoPoint => r.bodies.find(b => b.id === t.id) ?? t;
/** Laid down from the shoulder. */
export function layDown(r: RitesRegister, t: ExoTake, {lat, lon}: ExoPoint): RitesRegister {
  const old = r.bodies.find(b => b.id === t.id), row: Carcass = {...(old ?? {id: t.id, system: t.system, body: t.body, niche: t.niche, tick: t.tick, done: [], high: 0}), lat, lon};
  return {...r, bodies: [...r.bodies.filter(b => b !== old), row].slice(-data.bodies)};
}
export function performRite(r: RitesRegister, t: ExoTake, rite: Rite, a: Anatomy, jd: number, hold?: Support | null): RitesRegister {
  if (rite === 'carry' || riteBlock(r, t, rite, a, hold) || !validHuntDate(jd)) return r;
  const old = r.bodies.find(b => b.id === t.id), row: Carcass = old ? {...old, done: [...old.done, rite]} :
    {id: t.id, system: t.system, body: t.body, lat: t.lat, lon: t.lon, niche: t.niche, tick: t.tick, done: [rite], high: 0};
  // It hangs right under what holds it.
  if (rite === 'hang' && hold) Object.assign(row, {lat: hold.lat, lon: hold.lon, high: hold.high});
  const bodies = [...r.bodies.filter(b => b !== old), row].slice(-data.bodies);
  return {...r, bodies, pieces: isPart(rite) ? [...r.pieces, {id: t.id + '/' + rite, part: rite, system: t.system, body: t.body, niche: t.niche, jd, quality: qualityOf(t), state: 'raw', worn: false, studied: false}] : r.pieces};
}

/** What a passer-by sees of it: nothing for a plain body. */
export function staging(b: Pick<Carcass, 'done'>): keyof typeof data.found.fear | null {
  return b.done.includes('erase') ? null : b.done.includes('hang') ? 'hang' : b.done.includes('flay') ? 'flay' : b.done.includes('mark') ? 'mark' : null;
}
export type Omen = ExoPoint & {id: string; fear: number; seenM: number};
/** The bodies left in the open on this world, as the fauna meets them. */
export function omensOn(r: RitesRegister, takes: readonly ExoTake[], w: ExoWorld, tick: number, keep: number): Omen[] {
  const out: Omen[] = [];
  for (const t of takes) {
    if (!sameExoWorld(t, w) || tick - t.tick > keep) continue;
    const b = r.bodies.find(v => v.id === t.id); if (b?.done.includes('erase')) continue;
    const how = b && staging(b);
    // A plain body is only smelt; a staged one is read from afar.
    const {lat, lon} = placeOf(r, t);
    out.push({id: t.id, lat, lon, fear: how ? data.found.fear[how] : 4, seenM: how ? data.found.sightM : data.found.scentM});
  }
  return out;
}

/** After the bench. A perfect hand raises the piece by one step, at the last stage only. */
export function workPiece(r: RitesRegister, id: string, grade: Quality): RitesRegister {
  const p = r.pieces.find(v => v.id === id); if (!p || p.state === 'ready') return r;
  const state = stages[stages.indexOf(p.state) + 1], quality = state === 'ready' && grade === 'flawless' ? qualities[Math.min(3, qualities.indexOf(p.quality) + 1)] : p.quality;
  return {...r, pieces: r.pieces.map(v => v === p ? {...p, state, quality} : v)};
}
export const benchStep = (p: Piece): 'clean' | 'prepare' | null => p.state === 'raw' ? 'clean' : p.state === 'clean' ? 'prepare' : null;
export const wearable = (p: Piece) => p.state === 'ready' && data.parts[p.part].worn > 0;
/** On the armour or on the shelf: one use at a time. */
export function wearPiece(r: RitesRegister, id: string): RitesRegister | string {
  const p = r.pieces.find(v => v.id === id); if (!p || !wearable(p)) return 'Cette pièce ne se porte pas encore';
  if (!p.worn && wornPieces(r).length >= data.worn.most) return 'Trois trophées portés au plus';
  return {...r, pieces: r.pieces.map(v => v === p ? {...p, worn: !p.worn} : v)};
}
export const wornPieces = (r: RitesRegister) => r.pieces.filter(p => p.worn);
export const speciesKey = (p: ExoWorld & {niche: Niche}) => p.system + '/' + p.body + '/' + p.niche;
/** Read at the bench, it tells where that species is weak. The piece is kept. */
export function studyPiece(r: RitesRegister, id: string): RitesRegister | string {
  const p = r.pieces.find(v => v.id === id); if (!p || p.state === 'raw') return 'Nettoyez-la d’abord';
  const key = speciesKey(p); if (r.known.includes(key)) return 'Cette espèce est déjà connue';
  return {...r, known: [...r.known, key].slice(-256), pieces: r.pieces.map(v => v === p ? {...p, studied: true} : v)};
}
/** Given to another clan against materials: the original leaves for good. */
export function tradePiece(r: RitesRegister, id: string): {register: RitesRegister; crystal: number; metal: number} | string {
  const p = r.pieces.find(v => v.id === id); if (!p || p.state !== 'ready') return 'On n’offre pas une pièce inachevée';
  if (p.worn) return 'Ôtez-la d’abord de l’armure';
  const n = data.quality[p.quality].trade;
  return {register: {...r, pieces: r.pieces.filter(v => v !== p)}, metal: n, crystal: Math.ceil(n / 2)};
}
/** What the shelf says of the hunter to those who come aboard, 0 to 100. */
export const respect = (r: RitesRegister) => Math.min(data.respectMax, r.pieces.reduce((n, p) => n + (p.state === 'ready' && !p.worn ? data.quality[p.quality].respect : 0), 0));
/** What a beast makes of the trophies it sees: it breaks off sooner. */
export const awe = (r: RitesRegister) => Math.min(data.worn.fleeCeiling, wornPieces(r).reduce((n, p) => n + data.quality[p.quality].morale, 0) * data.worn.fleePerPoint);

const keys = (v: unknown, fields: readonly string[]) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
const list = (v: unknown, most: number): v is unknown[] => Array.isArray(v) && v.length <= most;
const niches = Object.keys(tuning.bestiary.species);
const place = (v: ExoWorld) => typeof v.system === 'string' && typeof v.body === 'string' && !!exoHuntBody(v);
export function validRites(value: unknown): value is RitesRegister {
  const r = value as RitesRegister;
  if (!keys(r, ['version', 'bodies', 'pieces', 'known']) || r.version !== 1 || !list(r.bodies, data.bodies) || !list(r.pieces, data.pieces) || !list(r.known, 256)) return false;
  const okBody = (b: Carcass) => keys(b, ['id', 'system', 'body', 'lat', 'lon', 'niche', 'tick', 'done', 'high']) && typeof b.id === 'string' && b.id.length < 160 && place(b) && niches.includes(b.niche) &&
    Number.isFinite(b.lat) && Math.abs(b.lat) <= 90 && Number.isFinite(b.lon) && Math.abs(b.lon) <= 180 && Number.isSafeInteger(b.tick) && b.tick >= 0 && Number.isFinite(b.high) && b.high >= 0 && b.high <= 20 && b.high > 0 === b.done?.includes?.('hang') &&
    list(b.done, rites.length) && new Set(b.done).size === b.done.length && b.done.every(d => rites.includes(d));
  const okPiece = (p: Piece) => keys(p, ['id', 'part', 'system', 'body', 'niche', 'jd', 'quality', 'state', 'worn', 'studied']) && parts.includes(p.part) && typeof p.id === 'string' && p.id.length < 180 && p.id.endsWith('/' + p.part) &&
    place(p) && niches.includes(p.niche) && validHuntDate(p.jd) && qualities.includes(p.quality) && stages.includes(p.state) && typeof p.worn === 'boolean' && typeof p.studied === 'boolean' && (!p.worn || wearable(p));
  return r.bodies.every(okBody) && r.pieces.every(okPiece) && new Set(r.pieces.map(p => p.id)).size === r.pieces.length && wornPieces(r).length <= data.worn.most && r.known.every(k => typeof k === 'string' && k.length < 160);
}
export function readRites(raw: string | null): RitesRegister | null {
  if (raw === null) return newRitesRegister();
  try { const v = JSON.parse(raw); return validRites(v) ? v : null; } catch { return null; }
}
