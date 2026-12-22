import {exoHuntBody, exoProtection} from './exoBestiary';
import {exoWorldOf} from './exoHuntSession';
import type {ExoHunt, ExoHuntEvent} from './exoHunt';
import type {WildTurn} from './exoWildSession';
import {
  RIVAL_KEY, comeBack, edgeOf, fellRival, lessons, newEncounter, readRivals, remember, residentOf, rivalHere, rivalName, rivalOf, rivalSize, rivalTuning, scarCode,
  newRivals, type Encounter, type Rival, type RivalEdge, type RivalRegister,
} from './exoRivals';
import {makeTerrain, rangeTo} from './exoTerrain';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const {back} = rivalTuning;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
/** What the drawing and the mask show of it. */
export type RivalMark = {id: string; name: string; size: number; scars: number; wounds: number; words: string[]};

/** Watches every fight on a distant world and writes down the beasts that walk away from it. */
export class ExoRivalSession {
  register: RivalRegister;
  private locked = false;
  private failed = false;
  /** Fights in progress, by resident. */
  private met = new Map<string, Encounter>();
  private lastHurt = '';
  private place = '';
  private afoot = 0;
  private wait: number = back.firstS;
  private found: {b: Rival; id: string} | null = null;
  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(RIVAL_KEY) ?? null; } catch { this.failed = true; }
    const read = readRivals(raw);
    this.locked = !read; this.register = read ?? newRivals();
  }
  get warning() { return this.locked ? 'Registre des rivales illisible par cette version ; il est conservé.' : this.failed ? 'Registre des rivales non enregistré.' : ''; }
  reset() { this.met.clear(); this.lastHurt = ''; this.found = null; this.place = ''; this.afoot = 0; this.wait = back.firstS; }

  /** Before the rules move: is the enemy of this world among the residents? */
  edge(log: SpaceLog): RivalEdge | undefined {
    const world = exoWorldOf(log), b = world && rivalOf(this.register, world), here = b && rivalHere(log.biosphere, b);
    const near = here && log.exo && rangeTo(log.exo, here.a, exoHuntBody(world!)!.radius).distance < back.stalkM && exoProtection(world!, here.a) === 'worthy';
    this.found = b && here && near ? {b, id: here.id} : null;
    return this.found ? edgeOf(this.found.b, this.found.id) : undefined;
  }
  get mark(): RivalMark | undefined {
    if (!this.found) return;
    const {b, id} = this.found, {blade, plasma, lance} = b.scars;
    return {id, name: rivalName(b), size: rivalSize(b), scars: scarCode(b), wounds: blade + plasma + lance, words: lessons(b).map(l => rivalTuning.words[l])};
  }

  /** After the rules: `quiet` while the hunter is where no beast would come. */
  step(log: SpaceLog, jd: number, seconds: number, now: {events: readonly ExoHuntEvent[]; hunt: ExoHunt; quiet: boolean}): WildTurn | null {
    const world = exoWorldOf(log), e = log.exo;
    if (!world || !e) { if (this.place) this.reset(); return null; }
    const key = world.system + '/' + world.body;
    if (key !== this.place) { this.reset(); this.place = key; }
    let turn: WildTurn | null = null;
    const of = (id: string) => { let n = this.met.get(id); if (!n) this.met.set(id, n = newEncounter()); return n; };
    for (const v of now.events) switch (v.type) {
      case 'wound': of(v.id).wounds[v.weapon]++; break;
      case 'evaded': of(v.id).dodge++; break;
      case 'parried': if (residentOf(log.biosphere, v.id)) of(v.id).parry++; break;
      case 'stalked': of(v.id).veil++; break;
      case 'hurt': this.lastHurt = v.id; if (residentOf(log.biosphere, v.id)) of(v.id).hurt++; break;
      case 'fall': {
        this.met.delete(v.take.id);
        const seed = Number(v.take.id.split('/')[3]), b = rivalOf(this.register, world), next = fellRival(this.register, world, seed, jd);
        if (b && next !== this.register) { this.register = next; this.found = null; turn = {text: rivalName(b) + ' est tombée · Prenez son crâne', good: true}; }
        break;
      }
      case 'defeat': turn = this.close(log, this.lastHurt, jd, true) ?? turn; this.met.clear(); this.lastHurt = ''; this.again(); break;
    }
    // A fight ends when the beast has lost the hunter, or when the hunter is gone.
    for (const [id, n] of this.met) {
      const actor = now.hunt.actors[id];
      if (e.onFoot && actor && actor.mode !== 'lost') continue;
      if (!n.wounds.blade && !n.wounds.plasma && !n.wounds.lance && !n.hurt && !n.dodge && !n.parry) { this.met.delete(id); continue; }
      turn = this.close(log, id, jd, false) ?? turn; this.met.delete(id);
    }
    const b = rivalOf(this.register, world);
    if (!b || !e.onFoot || e.underground || e.altitude) return turn;
    const calm = !now.quiet && !Object.values(now.hunt.actors).some(a => a.mode !== 'lost');
    if (calm) this.afoot += seconds;
    if (this.afoot < this.wait || !calm || !log.biosphere) return turn;
    const here = rivalHere(log.biosphere, b), body = exoHuntBody(world)!;
    this.again();
    if (here && rangeTo(e, here.a, body.radius).distance < back.calmM) return turn;
    const next = comeBack(log.biosphere, b, e, makeTerrain(body, log.exoDigs, world.system, log.exoGalleries), b.meets);
    if (next === log.biosphere) { this.wait = 20; return turn; }
    log.biosphere = next;
    return {text: rivalName(b) + ' vous a retrouvé · Elle arrive dans votre dos', good: false};
  }
  private again() { this.afoot = 0; this.wait = back.againS; }

  private close(log: SpaceLog, id: string, jd: number, won: boolean): WildTurn | null {
    const world = exoWorldOf(log)!, met = residentOf(log.biosphere, id), before = rivalOf(this.register, world);
    if (!met) return null;
    const next = remember(this.register, world, met.a, this.met.get(id) ?? newEncounter(), won, jd);
    if (next === this.register) return null;
    const old = lessons(before ?? rivalOf(next, world)!), b = rivalOf(next, world)!;
    this.register = next; this.again();
    if (!before) return {text: rivalName(b) + (won ? ' vous a laissé au sol · Elle s’en souviendra' : ' vous échappe · Elle s’en souviendra'), good: false};
    const learnt = lessons(b).find(l => !old.includes(l));
    return {text: rivalName(b) + (learnt ? ' a appris · ' + rivalTuning.words[learnt] : won ? ' vous a vaincu encore' : ' se retire avec une cicatrice de plus'), good: false};
  }

  persist() {
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(RIVAL_KEY);
      if (current === null && !this.register.beasts.length) return true;
      if (current !== null && !readRivals(current)) return false;
      const text = JSON.stringify(this.register);
      if (text !== current) this.store.setItem(RIVAL_KEY, text);
      this.failed = false; return true;
    } catch { this.failed = true; return false; }
  }
}
