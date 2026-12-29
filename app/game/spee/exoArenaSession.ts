import {accept,advance,decide,guestBook,guestPlace,guestReport,wake,type Guests} from './guestPath';
import {captiveBy, ARENA_KEY, arenaRival, arenaStart, arenaTitle, arenaTuning, clockLeft, flat, hitTarget, newArena, openBout, readArena, rivalFoe, settle, standing, stepArena, strikeTarget, trapAt,
  type ArenaBout, type ArenaCue, type ArenaOrder, type ArenaRegister, type LostBy} from './exoArena';
import {bannedInLine, type BannedFoe} from './exoBanned';
import {blowIn, type ExoHuntEvent} from './exoHunt';
import {exoHuntBody} from './exoBestiary';
import {exoWorldOf} from './exoHuntSession';
import {pyramid, pyramidRoom, stepPyramid, type PyramidShift} from './exoPyramid';
import {ARENA, countryOf, type ReserveCountry} from './exoReserve';
import {makeTerrain, rangeTo, type ExoPoint} from './exoTerrain';
import type {WildTurn} from './exoWildSession';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
/** Care, reading and marking the ground are not tricks. */
const FAIR = new Set<string>(['map', 'shard', 'beacon', 'flayer', 'sampler']), REACH = 5.5;
export type ArenaResult = {won: boolean; name: string; rivals: readonly string[]; by?: LostBy; reward: {kits: number; charge: number} | null; title: string | null; order: ArenaOrder; lesson: boolean};
export type ArenaScene = {guests?:Guests;bout: ArenaBout | null; country: ReserveCountry; /** Rivals already beaten: their faces go dark on the cube. */ register: ArenaRegister; tick: number; /** The partner waits in the training ring. */ idle: BannedFoe | null};
const laws: Record<LostBy, string> = {fall: 'Vous êtes à terre', clock: 'Le sable est écoulé, votre adversaire tient mieux', law: 'Disqualifié : lames seules, visage visible', ring: 'Cercle quitté'};

/** The arena, on the ground of its own world. */
export class ExoArenaSession {
  private host:{guests?:Guests}={};
  private empty=guestBook();
  get guests(){return this.host.guests??this.empty;}
  bind(s:{guests?:Guests}){this.host=s;this.empty=guestBook();this.reset();}
  register: ArenaRegister;
  bout: ArenaBout | null = null;
  result: ArenaResult | null = null;
  private locked = false;
  private failed = false;
  private harm: {id: string; damage: number}[] = [];
  private cues: ArenaCue[] = [];
  /** The healers of the ring have work: whole before an evening, never inside a relay. */
  care = false;
  /** The walls of the pyramid move since its seal was pressed. */
  shift: PyramidShift | null = null;
  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null; try { raw = store?.getItem(ARENA_KEY) ?? null; } catch { this.failed = true; }
    const read = readArena(raw); this.locked = !read; this.register = read ?? newArena();
  }
  get warning() { return this.locked ? 'Registre de la Fosse illisible par cette version ; il est conservé.' : this.failed ? 'Registre de la Fosse non enregistré.' : ''; }
  reset() { this.shift = null; countryOf(ARENA.body)?.tomb?.gates.fill(0); this.bout = null; this.result = null; this.harm = []; this.cues = []; this.care = false; }
  takeHarm() { const {harm} = this; this.harm = []; return harm; }
  drain() { const {cues} = this; this.cues = []; return cues; }
  takeCare() { const {care} = this; this.care = false; return care; }
  private ground(log: SpaceLog) {
    const e = log.exo, world = exoWorldOf(log), k = world?.body === ARENA.body ? countryOf(world.body) : null;
    return e && k ? {e, k, at: flat(k, e)} : null;
  }
  /** In the ring, in the training circle or by the stone: the council hears. */
  hears(log: SpaceLog) {
    const g = this.bout||this.guests.active ? null : this.ground(log); if (!g?.e.onFoot) return false;
    const {x, z} = g.at, [u, v] = arenaTuning.training.at, [a, b] = ARENA.council;
    return Math.hypot(x, z) < arenaTuning.ringM + 1 || Math.hypot(x - u, z - v) < arenaTuning.training.r || Math.hypot(x - a, z - b) < REACH + 3;
  }
  /** The gate closes behind the hunter. False when the council refuses. */
  begin(log: SpaceLog, order: ArenaOrder) {
    const g = this.ground(log); if (!g?.e.onFoot || this.bout) return false;
    const v=this.guests.active;
    if(order.kind==='guest'){
      if(!v||v.id!==order.id||v.stage!=='gate'||!guestReport(this.guests,g.at,g.e.heading)?.action||
        Math.hypot(g.at.x,g.at.z)>=18)return false;
      const bout=openBout(g.k,this.register,order);if(!bout)return false;
      const at=guestPlace(v);
      bout.foes[0].at=g.k.point(at.x,at.z);
      this.bout=bout;this.result=null;this.care=true;this.harm=[];
      return true;
    }
    if(v)return false;
    const b = openBout(g.k, this.register, order); if (!b) return false;
    const s = arenaStart(b), at = g.k.point(s.x, s.z), world = exoWorldOf(log)!, land = makeTerrain(exoHuntBody(world)!, log.exoDigs, world.system, log.exoGalleries);
    Object.assign(g.e, at, {heading: Math.atan2(s.look[0] - s.x, s.z - s.look[1]), pitch: 0, motion: 0, altitude: 0, floor: land.footing(at)});
    this.bout = b; this.result = null; this.care = true; this.harm = []; return true;
  }
  /** Whose blood or metal that is. */
  nearest(p: ExoPoint) {
    let id = 'banni', best = Infinity; for (const f of this.bout?.foes ?? []) { const d = rangeTo(f.at, p, 1).distance; if (d < best) { best = d; id = f.id!; } } return id;
  }
  ahead(log: SpaceLog, far = 0) {
    const g = this.bout && this.ground(log); if (!g || this.bout!.phase !== 'fight') return;
    const reach = Math.max(far, 20), i = hitTarget(g.k, this.bout!, {at: g.e, heading: g.e.heading}, reach);
    if (i >= 0) { const [x, z] = arenaTuning.training.targets[i]; return Math.hypot(x - g.at.x, z - g.at.z); }
    const seen = standing(this.bout!).flatMap(f => bannedInLine(f, {at: g.e, heading: g.e.heading, radius: g.k.radius, clear: () => true}, reach)?.distance ?? []);
    return seen.length ? Math.min(...seen) : undefined;
  }
  /** Metres of the plan of the pyramid, and what is there. */
  private tomb(at: {x: number; z: number}, k: ReserveCountry) {
    const p = k.tomb; if (!p) return null;
    const u = at.x - p.at[0], v = at.z - p.at[1], room = pyramidRoom(u, v), {at: [a, b], w, d, touchM} = pyramid.sarcophagus;
    return room && {p, u, v, room, seal: room.id === 'sarcophage' && Math.hypot(Math.max(0, Math.abs(u - a) - w / 2), Math.max(0, Math.abs(v - b) - d / 2)) < touchM};
  }
  /** A hand on the seal of the sarcophagus: the walls begin to change places, or rest again. */
  guest(log:SpaceLog,alternate=false){
    const g=!this.bout&&this.ground(log);
    if(!g||!g.e.onFoot||g.e.underground)return false;
    const {at,k,e}=g,v=this.guests.active;
    const r=guestReport(this.guests,at,e.heading,captiveBy(at.x,at.z));
    if(!r||!(alternate?r.extra:r.action))return false;
    if(!v){
      if(!wake(this.guests,r.id))return false;
      this.host.guests=this.guests;
      this.cues.push({type:'stone',at:k.point(at.x,at.z)});
      return true;
    }
    if(v.stage==='gate'&&!alternate)return this.begin(log,{kind:'guest',id:v.id});
    const accepted=accept(v,v.stage==='after'?!alternate:alternate);
    if(accepted)this.cues.push({type:'sworn',at:k.point(at.x,at.z)});
    return accepted;
  }
  touch(log: SpaceLog) {
    const g = this.bout ? null : this.ground(log), t = g?.e.onFoot ? this.tomb(g.at, g.k) : null; if (!t?.seal) return false;
    this.shift = this.shift ? null : {clock: 0, state: 0}; this.cues.push({type: 'stone', at: g!.k.point(g!.at.x, g!.at.z)}); return true;
  }
  /** The walls go on moving whatever the hunter does there. */
  private walls(log: SpaceLog, seconds: number) {
    const g = this.ground(log); if (!g?.k.tomb) return;
    if (stepPyramid(g.k.tomb, this.shift, seconds, [g.at]) && this.tomb(g.at, g.k)) this.cues.push({type: 'stone', at: g.k.point(g.at.x, g.at.z - 4)});
  }
  step(log: SpaceLog, seconds: number, now: {events: readonly ExoHuntEvent[]; dodging: boolean; veiled: boolean; health: number; full: number; high: number}): WildTurn | null {
    this.walls(log, seconds); const b = this.bout;
    if(!b){
      if(!this.guests.active)return null;
      const ground=this.ground(log);
      if(!ground?.e.onFoot||ground.e.underground)return null;
      const actor=guestPlace(this.guests.active),event=advance(this.guests,ground.at,seconds);
      if(event){
        this.cues.push({type:event==='free'?'cheer':event==='awake'?'stone':'enter',at:ground.k.point(actor.x,actor.z)});
        if(event==='free')return {text:'Passage accordé · Transport en vol',good:true};
      }
      return null;
    }
    const g = this.ground(log); if (!g?.e.onFoot || g.e.underground) { this.bout = null; return {text: 'Fosse quittée · Le combat est perdu', good: false}; }
    const {e, k} = g, blow = blowIn(now.events), was = b.phase, stage = b.stage, lesson = b.line.kind === 'lesson';
    const unfair = blow?.weapon === 'plasma' || now.veiled && b.tick % arenaTuning.hz === 0 || now.events.some(v => v.type === 'cloak' && v.on || v.type === 'tech' && v.state === 'used' && !FAIR.has(v.kind) || v.type === 'gadget' && v.state === 'thrown');
    if (lesson && blow && b.phase === 'fight') { const i = blow.weapon === 'plasma' || blow.reachM > 6 ? hitTarget(k, b, {at: e, heading: e.heading}, blow.reachM) : -1; if (i >= 0) { strikeTarget(b, i); const [x, z] = arenaTuning.training.targets[i]; this.cues.push({type: 'target', at: k.point(x, z)}); } }
    const {harm, cues} = stepArena(k, b, seconds, {at: {lat: e.lat, lon: e.lon}, heading: e.heading, pitch: e.pitch, radius: k.radius, dodging: now.dodging, veiled: now.veiled, still: e.motion < .05, holding: false, weapon: blow?.struck ? undefined : blow?.weapon, reachM: blow?.reachM ?? 0, arc: blow?.arc ?? 0, damage: blow?.damage ?? 0,
      parried: now.events.some(v => v.type === 'parried' && b.foes.some(f => f.id === v.id)), stunned: false, unfair, health: now.health, full: now.full, high: now.high});
    this.harm.push(...harm); this.cues.push(...cues); if (this.cues.length > 48) this.cues.splice(0, this.cues.length - 48);
    if (lesson && now.health < arenaTuning.training.careAt) this.care = true;
    if ((b.phase === 'won' || b.phase === 'lost') && b.tick - b.since > arenaTuning.wonS * arenaTuning.hz) return this.close(b,k);
    if (b.phase === 'won' && was !== 'won') return {text: lesson ? b.line.name + ' · Leçon retenue' : 'Les gradins se lèvent · Le cercle est à vous', good: true};
    if (b.phase === 'lost' && was !== 'lost') return {text: laws[b.lostBy!], good: false};
    if (b.phase === 'gesture' && was === 'enter') { const f = standing(b)[0]; return f ? {text: f.who.name + ' · Lames seules', good: true} : {text: 'Trois pierres dressées · Tirez', good: true}; }
    if (b.stage !== stage) return {text: b.foes.at(-1)!.who.name + ' quitte le cercle · Le suivant arrive', good: true};
    for (const c of cues) {
      if (c.type === 'fault') return {text: lesson ? 'Trop lent · La leçon recommence' : 'Faute devant les gradins · Lames seules, sans voile', good: false};
      if (c.type === 'warn') return {text: 'La grille rougit · Quittez le disque', good: false};
      if (c.type === 'turned') return {text: 'Lame détournée · Frappez lourd ou attendez son coup', good: false};
    }
    return b.outside === 1 ? {text: 'Vous quittez le cercle · Revenez', good: false} : null;
  }
  private close(b: ArenaBout,k:ReserveCountry): WildTurn | null {
    const {register, reward, title} = settle(this.register, b), won = b.phase === 'won';
    this.register = register; this.bout = null; this.care = true;
    if(b.order.kind==='guest'){
      decide(this.guests,won,flat(k,b.foes[0].at));
      this.result=null;
      return {text:won?'Épreuve remportée · Passage accordé':laws[b.lostBy!]+' · Passage accordé',good:won};
    }
    this.result = {won, name: b.line.name, rivals: b.line.rivals, by: b.lostBy, reward, title, order: b.order, lesson: b.line.kind === 'lesson'};
    return won ? {text: title ? 'Titre reçu · ' + title : 'Victoire inscrite sur les pierres', good: true, ...reward ?? {}} : null;
  }
  scene(log: SpaceLog): ArenaScene | null { const g = this.ground(log); return g ? {guests:this.guests,bout: this.bout, country: g.k, register: this.register, tick: (this.bout?.tick ?? 0) + (this.bout?.units ?? 0), idle: this.partner(g.k)} : null; }
  private waiting: BannedFoe | null = null;
  private partner(k: ReserveCountry) {
    const [x, z] = arenaTuning.training.at, r = arenaRival(arenaTuning.training.partner)!;
    return this.waiting ??= {...rivalFoe(r, 'lesson', k.point(x, z - 5), Math.PI, 1), mode: 'swear', gesture: 'stand'};
  }
  readout(log: SpaceLog) {
    const g = this.ground(log); if (!g?.e.onFoot) return null;
    const b = this.bout, [a, c] = ARENA.council, far = Math.hypot(g.at.x - a, g.at.z - c), way = Math.atan2(a - g.at.x, g.at.z - c) - g.e.heading, trap = b && trapAt(b), tomb = b ? null : this.tomb(g.at, g.k);
    const guest=b?null:guestReport(this.guests,g.at,g.e.heading,captiveBy(g.at.x,g.at.z));
    return {title:arenaTitle(this.register),guest,hears: this.hears(log), captive: b ? null : captiveBy(g.at.x, g.at.z),
      pyramid: tomb && {id: tomb.room.id, name: tomb.room.name, text: tomb.room.text, seal: tomb.seal, moving: !!this.shift, next: this.shift ? Math.ceil(pyramid.shift.everyS - this.shift.clock % pyramid.shift.everyS) : 0}, stone: {distance: far, turn: Math.atan2(Math.sin(way), Math.cos(way))},
      bout: b && {name: b.line.name, kind: b.line.kind, phase: b.phase, tier: b.line.tier, stage: b.stage, of: b.line.kind === 'melee' ? 1 : Math.max(1, b.line.rivals.length), left: Math.ceil(clockLeft(b)), faults: b.faults, done: b.done, goal: arenaTuning.training.goal, outside: b.outside > 0,
        trap: trap ? {state: trap.state, on: Math.hypot(g.at.x - trap.x, g.at.z - trap.z) < trap.r} : null,
        foes: b.foes.filter(f => f.leaving === undefined || b.line.kind === 'melee').map(f => { const q = flat(g.k, f.at), turn = Math.atan2(q.x - g.at.x, g.at.z - q.z) - g.e.heading; return {id: f.id!, name: f.who.name, hp: f.hp / f.full, mode: f.leaving === undefined ? f.mode : 'down' as const, distance: Math.hypot(q.x - g.at.x, q.z - g.at.z), turn: Math.atan2(Math.sin(turn), Math.cos(turn))}; })}};
  }
  persist() {
    if (this.locked || !this.store) return;
    try {
      const current = this.store.getItem(ARENA_KEY), r = this.register;
      if (current === null && !r.won && !r.lessons.length && !r.free || current !== null && !readArena(current)) return;
      this.store.setItem(ARENA_KEY, JSON.stringify(r)); this.failed = false;
    } catch { this.failed = true; }
  }
}
export type ArenaReadout = NonNullable<ReturnType<ExoArenaSession['readout']>>;
export {laws as arenaLaws};
