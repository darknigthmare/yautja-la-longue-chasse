import data from './data/exoHonor.json';
import {sameExoWorld, validHuntDate, type ExoWorld} from './exoBestiary';
import type {ExoHuntState} from './exoHuntState';
import {exoTrophies, type ExoStyle, type ExoTake} from './exoTrophies';
import {seedOf} from './starCatalog';

/** The code of each world, the ranks, and the hearing of the elder. All is read on the hunt register:
 * nothing here gives or takes honour. A fault freezes the rank until it is repaired. */
export const HEARING_KEY = 'spee.exo.hearing';
const law = data.hearing;
type Hunt = Pick<ExoHuntState, 'takes' | 'honor'>;

// ---- The code of a world ----
export type CodeId = keyof typeof data.codes;
const codeIds = Object.keys(data.codes) as CodeId[];
/** Same world, same code, for good. */
export function worldCode(w: ExoWorld): {id: CodeId; name: string; text: string} {
  const id = codeIds[seedOf('code/' + w.system + '/' + w.body) % codeIds.length];
  return {id, ...data.codes[id]};
}
const obeys: Record<CodeId, (t: ExoTake) => boolean> = {
  face: t => t.style === 'duel', silent: t => t.style === 'stalk', cold: t => t.weapon !== 'plasma',
  blade: t => t.weapon === 'blade', crown: t => t.niche === 'alpha',
};
const faults: ExoStyle[] = ['massacre', 'pregnant', 'nursing', 'helpless'];
export const isFault = (t: ExoTake) => faults.includes(t.style);
/** Two kept trophies in a row hold the code of a world, for good. A kill against it starts the count again and costs nothing else. */
export function codeStanding(hunt: Hunt, w: ExoWorld) {
  const {id} = worldCode(w); let value = 0, held = false;
  for (const t of hunt.takes) {
    if (held || !sameExoWorld(t, w)) continue;
    if (!obeys[id](t) || isFault(t)) value = 0;
    else if (t.takenJd !== null) held = ++value >= data.streak;
  }
  return {value: held ? data.streak : value, goal: data.streak, held};
}
export const heldCodes = (hunt: Hunt) => [...new Map(hunt.takes.map(t => [t.system + '/' + t.body, t])).values()].filter(w => codeStanding(hunt, w).held).length;

// ---- The hearing ----
export type Plea = 'admit' | 'deny';
export type HearingAct = Plea | 'redeem' | 'leave' | 'back';
export type Verdict = {jd: number; /** Rows of the hunt register judged that day. */ faults: number; plea: Plea | null; outcome: 'cleared' | 'blame' | 'judgment' | 'exile' | 'left' | 'back'};
export type Sentence = {/** Takes already written when the sentence fell. */ from: number; goal: number; /** The rank that stays frozen. */ rank: number};
/** Out of the clan: since which take, the rank left behind, and whether an enforcer was faced. */
export type Exile = {from: number; rank: number; faced: boolean};
export type HearingRegister = {version: 1; /** Takes already heard. */ heard: number; sentence: Sentence | null; exile: Exile | null; verdicts: Verdict[]};
export const newHearings = (): HearingRegister => ({version: 1, heard: 0, sentence: null, exile: null, verdicts: []});

/** The acts that wait for the elder, as the mask recorded them. */
export const summons = (r: HearingRegister, hunt: Hunt) => r.exile ? [] : hunt.takes.slice(r.heard).filter(isFault);
/** A chain is excused when the beasts came of themselves: those that opened it were met face to face. */
function excused(hunt: Hunt, t: ExoTake) {
  if (t.style !== 'massacre') return false;
  const at = hunt.takes.indexOf(t); let first = at;
  while (first > 0 && hunt.takes[first].style === 'massacre') first--;
  return hunt.takes.slice(Math.max(0, first - 3), first).filter(x => x.style === 'duel').length >= law.chainDuels;
}
const sinceBack = (r: HearingRegister) => r.verdicts.slice(r.verdicts.findLastIndex(v => v.outcome === 'back') + 1);
/** What the record shows of each act, readable before the hunter chooses what to say. */
export const evidence = (r: HearingRegister, hunt: Hunt) => summons(r, hunt).map(t => ({take: t, charge: law.charge[t.style as keyof typeof law.charge],
  gravity: law.gravity[t.style as keyof typeof law.gravity] as 'blame' | 'judgment', excused: excused(hunt, t)}));

const clean = (hunt: Hunt, from: number) => hunt.takes.slice(from).filter(t => t.takenJd !== null && (t.style === 'duel' || t.style === 'stalk')).length;
export function repair(r: HearingRegister, hunt: Hunt) {
  if (!r.sentence) return null;
  const {from, goal} = r.sentence;
  const value = Math.min(goal, clean(hunt, from));
  return {value, goal, met: value >= goal && !summons(r, hunt).length};
}
/** The elder hears every waiting act at once. Denying what the mask shows makes the repair longer. */
export function hear(r: HearingRegister, hunt: Hunt, plea: Plea, marks: number, jd: number): HearingRegister {
  const acts = evidence(r, hunt);
  if (!acts.length || !validHuntDate(jd) || r.verdicts.length >= law.verdicts) return r;
  const heard = hunt.takes.length, guilty = plea === 'deny' ? acts.filter(a => !a.excused) : acts;
  const verdict = (outcome: Verdict['outcome']) => [...r.verdicts, {jd, faults: acts.length, plea, outcome}];
  if (!guilty.length) return {...r, heard, verdicts: verdict('cleared')};
  // The third fault since the clan last took the hunter in closes the door.
  if (sinceBack(r).filter(v => v.outcome === 'blame' || v.outcome === 'judgment').length + 1 >= law.exileAt)
    return {version: 1, heard, sentence: null, exile: {from: heard, rank: r.sentence?.rank ?? honorRank(r, hunt, marks).index, faced: false}, verdicts: verdict('exile')};
  const outcome = guilty.some(a => a.gravity === 'judgment') ? 'judgment' : 'blame', left = repair(r, hunt);
  const again = sinceBack(r).some(v => v.outcome !== 'cleared') ? law.again : 0;
  const goal = Math.min(law.max, law[outcome] + (plea === 'deny' ? law.lie : 0) + again + (left ? left.goal - left.value : 0));
  return {version: 1, heard, exile: null, sentence: {from: heard, goal, rank: r.sentence?.rank ?? honorRank(r, hunt, marks).index}, verdicts: verdict(outcome)};
}
/** The repair is shown aboard, and the rank is free again. */
export const redeem = (r: HearingRegister, hunt: Hunt): HearingRegister => repair(r, hunt)?.met ? {...r, sentence: null} : r;
// ---- Out of the clan ----
/** The hunter walks out. Waiting acts are left unanswered, and the enforcers will ask. */
export const leaveClan = (r: HearingRegister, hunt: Hunt, marks: number, jd: number): HearingRegister => r.exile || r.verdicts.length >= law.verdicts || !validHuntDate(jd) ? r :
  {version: 1, heard: hunt.takes.length, sentence: null, exile: {from: hunt.takes.length, rank: r.sentence?.rank ?? honorRank(r, hunt, marks).index, faced: false}, verdicts: [...r.verdicts, {jd, faults: 0, plea: null, outcome: 'left'}]};
/** The way back: clean trophies, and an enforcer faced, won or lost. */
export function wayBack(r: HearingRegister, hunt: Hunt) {
  if (!r.exile) return null;
  const goal = law.exileClean, value = Math.min(goal, clean(hunt, r.exile.from));
  return {value, goal, faced: r.exile.faced, met: value >= goal && r.exile.faced};
}
export const faced = (r: HearingRegister): HearingRegister => r.exile && !r.exile.faced ? {...r, exile: {...r.exile, faced: true}} : r;
export const rejoinClan = (r: HearingRegister, hunt: Hunt, jd: number): HearingRegister => !wayBack(r, hunt)?.met || r.verdicts.length >= law.verdicts || !validHuntDate(jd) ? r :
  {version: 1, heard: hunt.takes.length, sentence: null, exile: null, verdicts: [...r.verdicts, {jd, faults: 0, plea: null, outcome: 'back'}]};
/** An enforcer walks after an exile, and after one who lets a fault wait too long. */
export const pursued = (r: HearingRegister, hunt: Hunt, after: number) => !!r.exile || r.heard < hunt.takes.length && (first => first >= 0 && hunt.takes.length - r.heard - first > after)(hunt.takes.slice(r.heard).findIndex(isFault));

/** The elders give no new call to one who still has to answer or to repair. */
export const shunned = (r: HearingRegister, hunt: Hunt) => !!r.sentence || !!r.exile || summons(r, hunt).length > 0;

// ---- The ranks ----
const trials = {
  alpha: (h: Hunt) => exoTrophies(h as ExoHuntState).filter(t => t.niche === 'alpha' && t.style === 'duel' && t.weapon === 'blade').length,
  codes: heldCodes, words: (_: Hunt, marks: number) => marks,
};
export const ranks = data.ranks;
/** A rank asks for the honour of the trophies and for its own trial. A sentence freezes it as it stood. */
export function honorRank(r: HearingRegister, hunt: Hunt, marks: number) {
  const done = ranks.map(k => k.trial ? Math.min(k.goal!, trials[k.trial as keyof typeof trials](hunt, marks)) : 0);
  let index = 0;
  while (index + 1 < ranks.length && hunt.honor >= ranks[index + 1].honor && done[index + 1] >= ranks[index + 1].goal!) index++;
  const held = r.sentence ?? r.exile, frozen = !!held; if (held) index = Math.min(index, held.rank);
  const next = ranks[index + 1];
  return {index, name: r.exile ? 'Sans clan' : ranks[index].name, frozen, next: next ? {name: next.name, honor: next.honor, text: next.text, value: done[index + 1], goal: next.goal!} : null};
}

// ---- The slot ----
const keys = (v: unknown, fields: string[]) => !!v && typeof v === 'object' && !Array.isArray(v) &&
  Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
const whole = (n: unknown, max: number, min = 0) => Number.isSafeInteger(n) && (n as number) >= min && (n as number) <= max;
export function readHearings(raw: string | null): HearingRegister | null {
  if (raw === null) return newHearings();
  try {
    const r = JSON.parse(raw) as HearingRegister, s = r?.sentence;
    return keys(r, ['version', 'heard', 'sentence', 'exile', 'verdicts']) && r.version === 1 && whole(r.heard, 512) &&
      (s === null || keys(s, ['from', 'goal', 'rank']) && whole(s.from, 512) && whole(s.goal, law.max, 1) && whole(s.rank, ranks.length - 1) && r.verdicts.some?.(v => v.outcome !== 'cleared')) &&
      (r.exile === null || s === null && keys(r.exile, ['from', 'rank', 'faced']) && whole(r.exile.from, 512) && whole(r.exile.rank, ranks.length - 1) && typeof r.exile.faced === 'boolean') &&
      Array.isArray(r.verdicts) && r.verdicts.length <= law.verdicts && r.verdicts.every(v => keys(v, ['jd', 'faults', 'plea', 'outcome']) && validHuntDate(v.jd) &&
        (v.plea === null ? v.faults === 0 && ['left', 'back'].includes(v.outcome) : whole(v.faults, 512, 1) && ['admit', 'deny'].includes(v.plea) && ['cleared', 'blame', 'judgment', 'exile'].includes(v.outcome))) ? r : null;
  } catch { return null; }
}
type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
/** An unknown register is kept as it is, and the elder stays silent. */
export class HearingSlot {
  register: HearingRegister;
  readonly locked: boolean;
  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null; try { raw = store?.getItem(HEARING_KEY) ?? null; } catch { /* Session only. */ }
    const known = readHearings(raw); this.locked = !known; this.register = known ?? newHearings();
  }
  persist() {
    if (this.locked || !this.store) return;
    try { const text = JSON.stringify(this.register); if (this.register.verdicts.length && text !== this.store.getItem(HEARING_KEY)) this.store.setItem(HEARING_KEY, text); } catch { /* Session only. */ }
  }
}
/** What the elder says. */
export const elder = law;
