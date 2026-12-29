import {cityDeal,civicBoard,cityOffense,gates,honorNotice,localCity,passage,residents,settleCity,shiftFolk,type CivicAction,type Community} from './cityLife';
import {openExchange} from './portMarket';
import {exoHuntBody} from './exoBestiary';
import {exoWorldOf} from './exoHuntSession';
import {blowIn, type ExoHuntEvent} from './exoHunt';
import type {WildTurn} from './exoWildSession';
import {
  CITY_KEY, cityAim, fallenHere, isWanted, kindOf, markWanted, newCityRegister, periodOf, readCities, stepCity, takeContract, visitCity, wakeCity, wantedIn,
  type CityCue, type CityHarm, type CityRegister, type CityState, type Foe, type Spot,
} from './exoCityRules';
import {cityLocal, cityPoint, cityTuning, cityYaw, roofAt, type City, type CityStyle} from './exoCityPlan';
import {techTuning} from './exoTech';
import {makeTerrain, rangeTo, surfaceFrame, surfacePoint, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';
import {spatialHash} from './exoRelief';
import {mul} from './starCatalog';
import tuning from './data/exoHuntTuning.json';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const {contract, crowd, clock, blockM: BLOCK, pitchM: PITCH} = cityTuning;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
/** An unarmed passer-by on the pavement around a block. Never a target: no rule of the hunt can reach them. */
export type Passer = {block: number; x: number; z: number; yaw: number; along: number; way: number; speed: number; stride: number; walk: number; inside: number; seed: number};
export type CityScene = {life?:Community;city: City; state: CityState | null; tick: number; folk: Passer[]; reading: boolean; aimed: string | null; veiled: boolean};
const words: Partial<Record<CityCue['type'], [string, boolean]>> = {
  seen: ['Une sentinelle vous a remarqué · Quittez sa vue ou voilez-vous', false], alert: ['Alerte dans la cité', false], calm: ['La cité a perdu votre trace', true],
  machine: ['Un exécuteur quitte la grande place', false], silent: ['Frappe silencieuse', true], near: ['La cible vous a reconnu', false],
};
const alerts = ['Calme', 'Alerte · Sentinelles', 'Alerte haute · Renforts', 'Traque · Exécuteur'];

/** Walks around one block, on its pavement: 0 to 4, one unit per side. */
function onPavement(cx: number, cz: number, along: number) {
  const m = BLOCK / 2 + 1.7, side = Math.floor(along) % 4, t = (along % 1) * 2 - 1, at = [[t, -1], [1, t], [-t, 1], [-1, -t]][side];
  return {x: cx + at[0] * m, z: cz + at[1] * m, yaw: [Math.PI / 2, 0, -Math.PI / 2, Math.PI][side]};
}

/** The cities of this world around the hunter, their law and their register. */
export class ExoCitySession {
  register: CityRegister;
  readonly locked: boolean;
  private failed = false;
  private baseline:string|null=null;
  private community?:Community;
  private clock=-1;
  private state: CityState | null = null;
  private cues: CityCue[] = [];
  private harm: CityHarm[] = [];
  private folk = new Map<number, Passer[]>();
  private fear = 0;
  /** The terminal whose notice is open. */
  private reading: string | null = null;
  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(CITY_KEY) ?? null; } catch { this.failed = true; }
    this.baseline=raw;
    const known = readCities(raw);
    this.locked = !known; this.register = known ?? newCityRegister();
  }
  get warning() { return this.locked ? 'Registre des cités illisible par cette version. Il est conservé ; ces relevés ne seront pas enregistrés.' : this.failed ? 'Registre des cités non enregistré.' : ''; }
  private place(log: SpaceLog) {
    const world = exoWorldOf(log), e = log.exo;
    if (!world || !e || e.underground) return null;
    const body = exoHuntBody(world)!, terrain = makeTerrain(body, log.exoDigs, world.system, log.exoGalleries);
    return terrain.cities.lived ? {world, e, radius: body.radius, terrain} : null;
  }
  /** Distance to an armed citizen in the axis, for a spear. */
  ahead(log: SpaceLog, far = 0) {
    const p = this.place(log), s = this.state;
    return p?.e.onFoot && s ? cityAim(s, this.spot(s.city, p.e, p.radius), Math.max(far, tuning.throw.range))?.distance : undefined;
  }
  private nearest(p: {e: ExoPoint; radius: number; terrain: ExoTerrain}, reach: number) { return p.terrain.cities.near(mul(surfaceFrame(p.e).up, p.radius), reach)[0]; }
  /** The hunter in the plan of the city. Heights are over its streets. */
  private spot(c: City, e: ExoPoint & {heading: number; pitch: number; floor: number}, radius: number) {
    const frame = surfaceFrame(e), {x, z} = cityLocal(c, mul(frame.up, radius));
    return {x, z, y: e.floor - c.level, yaw: cityYaw(c, frame, e.heading), pitch: e.pitch};
  }
  /** Within the last blast of a bracelet. */
  lived(log: SpaceLog, reach: number) { const p = this.place(log), near = p && this.nearest(p, 900); return !!near && near.distance < near.city.radius + reach; }
  takeHarm() { const {harm} = this; this.harm = []; return harm; }
  drain() { const {cues} = this; this.cues = []; return cues; }
  reset() { this.community=undefined;this.clock=-1;this.state = null; this.cues = []; this.harm = []; this.folk.clear(); this.fear = 0; this.reading = null; }
  /** The banned one lies at hand: the confirm key belongs to them. */
  target(log: SpaceLog) { const p = this.place(log); return !!p?.e.onFoot && !!this.state && !!fallenHere(this.state, this.spot(this.state.city, p.e, p.radius)); }

  step(log: SpaceLog, jd: number, seconds: number, hunt: {events: readonly ExoHuntEvent[]; dodging: boolean; veiled: boolean; holding: boolean}): WildTurn | null {
    const p = this.place(log), near = p && this.nearest(p, cityTuning.leaveM);
    if (!p || !near || !p.e.onFoot && p.e.altitude > 900) { if (this.state) this.reset(); return null; }
    const {e, radius, world} = p, {city, distance} = near;
    if (this.state?.city.id !== city.id || this.state.period !== periodOf(jd) && !this.state.level) { this.reset(); this.state = wakeCity(city, jd, this.register); }
    const s = this.state!, at = this.spot(city, e, radius), inside = e.onFoot && distance < city.radius;
    let turn: WildTurn | null = null;
    if(inside&&!this.community){
      this.community=localCity(log,city,world);
      if(this.register.marks.some(m=>m.city===city.id&&m.period===s.period))this.community.claimed=s.period;
      if((this.community.claimed??-Infinity)>=s.period)s.foes=s.foes.filter(f=>!isWanted(f.kind));
    }
    const life=this.community,ticks=log.biosphere?.clock??0;
    if(life&&ticks!==this.clock){
      const late=life.parcel&&life.parcel.until<=ticks;
      settleCity(city,life,ticks);this.clock=ticks;
      if(late)turn={text:'Délai dépassé · Le destinataire a fermé son comptoir',good:false};
    }
    if (!e.onFoot) { this.crowd(city, at, seconds); return null; }
    const blow = blowIn(hunt.events), weapon = blow?.weapon, arm = blow ?? {reachM: tuning.blade.range, arc: 1, damage: 0, quiet: true, struck: false};
    // A guard that closed on a blow of the street leaves its author open.
    for (const v of hunt.events) if (v.type === 'parried') { const f = s.foes.find(n => n.id === v.id); if (f && f.mode !== 'dead' && !kindOf(f).bolt) { f.mode = 'recover'; f.since = s.tick; f.until = s.tick + tuning.parry.stunTicks; } }
    // A pulse stops every engine of the street, and leaves the living one deaf.
    for (const v of hunt.events) if (v.type === 'burst' && v.kind === 'shock') {
      const q = cityLocal(city, mul(surfaceFrame(v.at).up, radius));
      for (const f of s.foes) if (f.mode !== 'dead' && Math.hypot(f.x - q.x, f.z - q.z) <= techTuning.shock.reachM) { f.mode = 'recover'; f.since = s.tick; f.until = s.tick + techTuning.shock.machineTicks; }
    }
    const next = stepCity(s, seconds, {at, inside, passage:life&&passage(life),veiled: hunt.veiled, dodging: hunt.dodging, weapon: arm.struck ? undefined : weapon, quiet: arm.quiet, reachM: arm.reachM, arc: arm.arc, rangeM: arm.reachM, damage: arm.damage, holding: hunt.holding, still: !e.motion});
    this.harm.push(...next.harm); this.cues.push(...next.cues);
    if (this.cues.length > 48) this.cues.splice(0, this.cues.length - 48);
    if (weapon && inside || s.level) this.fear = crowd.fearS;
    this.crowd(city, at, seconds);
    if (this.reading && (this.reading!==this.post(city,at)||s.level)) this.reading = null;
    for (const {type, id} of next.cues) {
      const say = words[type], f = s.foes.find(n => n.id === id);
      if(life){
        if(type==='alert')cityOffense(life,false);
        if((type==='fall'||type==='silent')&&f&&!isWanted(f.kind))cityOffense(life,true);
      }
      if (say) turn = {text: type === 'alert' ? alerts[s.level] : say[0], good: say[1]};
      if (type === 'fall' && f && isWanted(f.kind)) turn = {text: wantedIn(city, s.period).name + ' est à terre · Prélevez sa marque', good: true};
    }
    if (inside) {
      const after = visitCity(this.register, world, city.id, jd);
      if (after !== this.register) { this.register = after; turn = {text: city.name + ' · ' + cityTuning.styles[city.style].name + ' inscrite au registre', good: true}; }
    }
    if (s.taking && s.taking.ticks >= contract.holdTicks) {
      const body = s.foes.find(f => f.id === s.taking!.id)!, called = this.register.contract?.city === city.id;
      body.marked=true;s.taking=null;
      if(life&&!honorNotice(life,s.period))return turn;
      this.register = markWanted(this.register, s, jd);
      turn = {text: called ? 'Avis honoré · ' + wantedIn(city, s.period).name : 'Marque prélevée · ' + wantedIn(city, s.period).name, good: true, kits: called ? contract.kits : 0, charge: contract.charge};
    }
    return turn;
  }
  /** Passers-by live around the hunter only. When arms speak, they run to the nearest door. */
  private crowd(c: City, at: Spot, dt: number) {
    this.fear = Math.max(0, this.fear - dt);
    const keep = new Set<number>(), reach = cityTuning.peopleM;
    const life=this.community,activity=life?residents(c,life).outside:1;
    c.lots.forEach((lot, i) => {
      if (lot.kind === 'jardin' || Math.hypot(lot.x - at.x, lot.z - at.z) > reach) return;
      keep.add(i);
      let list = this.folk.get(i);
      if (!list) this.folk.set(i, list = Array.from({length: crowd.perBlock + (Math.hypot(lot.x, lot.z) < 90 ? 2 : 0)}, (_, n) => {
        const seed = spatialHash(i, n, 3, c.seed), along = 4 * spatialHash(i, n, 4, c.seed);
        return {block: i, ...onPavement(lot.x, lot.z, along), along, way: seed < .5 ? -1 : 1, speed: crowd.walkMps * (.75 + .6 * ((seed * 7) % 1)), stride: seed * 9, walk: .2, inside: 0, seed};
      }));
      for (const f of list) {
        // Stable households have three watches. A curfew or a shortage
        // changes who uses the street. People go through their nearest door.
        const working=!life||Math.floor(f.seed*3)!==Math.floor(life.shift/4)%3;
        const sheltered=(f.seed*59)%1>activity||!working;
        const scared = this.fear > 0 && Math.hypot(f.x - at.x, f.z - at.z) < crowd.fearM + 70 * f.seed;
        if (scared||sheltered) {
          // Doors stand in the middle of each side.
          const door = Math.floor(f.along) + .5, left = door - f.along, step = (scared?crowd.runMps:f.speed) * dt / (BLOCK + 3.4);
          if (Math.abs(left) > step) { f.along += Math.sign(left) * step; f.way = Math.sign(left); f.stride += (scared?crowd.runMps:f.speed) * dt * 2.6; f.walk = scared?.7:.26; }
          else { f.inside = Math.min(1, f.inside + dt * 2); f.walk *= .8; }
        } else if (f.inside > 0) f.inside = Math.max(0, f.inside - dt * .5);
        else {
          // Someone in the way: they stop, look, then go on.
          const halt = Math.hypot(f.x - at.x, f.z - at.z) < 2.2 && Math.abs(at.y) < 2;
          if (!halt) { f.along = (f.along + f.way * f.speed * dt / (BLOCK + 3.4) + 4) % 4; f.stride += f.speed * dt * 3.1; }
          f.walk += ((halt ? 0 : .26) - f.walk) * Math.min(1, dt * 5);
        }
        const q = onPavement(lot.x, lot.z, f.along);
        f.x = q.x; f.z = q.z; const want = f.way > 0 ? q.yaw : q.yaw + Math.PI; f.yaw = wrap(f.yaw + wrap(want - f.yaw) * Math.min(1, dt * 6));
      }
    });
    for (const i of this.folk.keys()) if (!keep.has(i)) this.folk.delete(i);
  }
  private post(c: City, at: Spot) {
    const i = Math.abs(at.y) < 2 ? c.posts.findIndex(q => Math.hypot(q.x - at.x, q.z - at.z) < contract.readM) : -1;
    return i < 0 ? null : c.id + '#' + i;
  }
  /** The confirm key at a terminal: opens the notice, then takes it. */
  consult(log: SpaceLog,action?:CivicAction,time=0): {text: string; done: boolean} | null {
    const p = this.place(log), s = this.state;
    if (!p?.e.onFoot || !s) return null;
    const at = this.spot(s.city, p.e, p.radius), post = this.post(s.city, at);
    if (!post || s.level) return null;
    if(action&&this.reading!==post)return null;
    if(action==='close'){this.reading=null;return {text:'',done:false};}
    const life=this.community;
    if(this.reading!==post){
      this.reading=post;
      if(life)openExchange(log,time);
      return {text:'',done:false};
    }
    if(action){
      if(!life||!log.charts?.exchange)return null;
      const text=cityDeal(s.city,life,openExchange(log,time),Number(post.split('#').at(-1)),log.biosphere?.clock??0,action);
      if(text&&(action==='dispatch'||action==='handOver'))this.reading=null;
      return {text:text??'Offre indisponible · Vérifiez le stock et la soute.',done:!!text};
    }
    this.reading = null;
    if(life&&(life.claimed??-Infinity)>=s.period)return {text:'Marque déjà prélevée.',done:false};
    const after = takeContract(this.register, s.city.id, s.period);
    if (after === this.register) return {text: '', done: false};
    this.register = after;
    return {text: 'Avis intercepté · ' + wantedIn(s.city, s.period).name, done: true};
  }
  persist() {
    if (this.locked || !this.store) return;
    const {visits, marks, contract} = this.register;
    // Nothing seen yet: a hunter who never met a city leaves no key behind.
    try{
      const current=this.store.getItem(CITY_KEY);
      if(current!==this.baseline){this.failed=true;return;}
      if(visits.length||marks.length||contract||current!==null){
        const text=JSON.stringify(this.register);
        if(text!==current){this.store.setItem(CITY_KEY,text);this.baseline=text;}
      }
      this.failed=false;
    }catch{this.failed=true;}
  }
  scene(log: SpaceLog, veiled = false): CityScene | null {
    const p = this.place(log), near = p && this.nearest(p, cityTuning.drawM);
    if (!p || !near) return null;
    const mine = this.state?.city.id === near.city.id, s = mine ? this.state : null, at = this.spot(near.city, p.e, p.radius);
    const life=mine?this.community:log.cityMemory?.find(v=>v.system===p.world.system&&v.id===near.city.id);
    const folk=mine?[...this.folk.values()].flat():[];
    if(life&&mine)folk.push(...shiftFolk(near.city,life));
    return {city: near.city,life,state: s, tick: s ? s.tick + s.units : 0, folk, reading: !!this.reading, aimed: s && p.e.onFoot ? cityAim(s, at, tuning.plasma.range)?.foe.id ?? null : null, veiled};
  }
  readout(log: SpaceLog) {
    const p = this.place(log), near = p && this.nearest(p, p.e.onFoot ? cityTuning.signalM : cityTuning.overflyM);
    if (!p || !near) return null;
    const {e, radius} = p, {city: c, distance} = near, s = this.state?.city.id === c.id ? this.state : null, at = this.spot(c, e, radius), look = cityTuning.styles[c.style];
    const way = rangeTo(e, c, radius), inside = e.onFoot && distance < c.radius, period = s?.period ?? 0, w = wantedIn(c, period), hunted = this.register.contract?.city === c.id && this.register.contract.period === period;
    const aim = s && inside ? cityAim(s, at, 60)?.foe : undefined, bearing = (q: {x: number; z: number}) => wrap(Math.atan2(q.x - at.x, q.z - at.z) - at.yaw);
    const show = (f: Foe) => ({id: f.id, kind: f.kind, name: isWanted(f.kind) && (hunted || s!.told) ? w.name : kindOf(f).name, note: kindOf(f).note, hp: f.hp / kindOf(f).hp, distance: Math.hypot(f.x - at.x, f.z - at.z), mode: f.mode, turn: bearing(f)});
    const banned = s?.foes.find(f => isWanted(f.kind)), body = s && e.onFoot ? fallenHere(s, at) : undefined, post = inside && s ? this.post(c, at) : null;
    const life=s?this.community:undefined,ticks=log.biosphere?.clock??0,parcel=life?.parcel,dest=parcel&&c.posts[parcel.to];
    const civic=life&&post&&this.reading===post&&log.charts?.exchange?
      civicBoard(c,life,log.charts.exchange,Number(post.split('#').at(-1)),ticks):null;
    const route=parcel&&dest?{place:gates[parcel.to],distance:Math.hypot(dest.x-at.x,dest.z-at.z),
      turn:bearing(dest),seconds:Math.max(0,Math.ceil((parcel.until-ticks)/8)),arrived:post===c.id+'#'+parcel.to}:null;
    return {civic,route,passage:life&&passage(life),name: c.name, style: c.style as CityStyle, look: look.name, note: look.note, known: this.register.visits.some(v => v.id === c.id), distance, turn: wrap(way.bearing - e.heading), inside, roof: inside ? Math.round(at.y) : 0,
      high: inside && Math.abs(at.y - roofAt(c, at.x, at.z)) < .6 && at.y > 4,
      level: s?.level ?? 0, alert: alerts[s?.level ?? 0], suspicion: s?.suspicion ?? 0, foe: aim ? show(aim) : null,
      wanted: hunted && banned && banned.mode !== 'dead' ? {...show(banned), name: w.name, lift: Math.round(banned.y - at.y)} : null,
      post: post ? {open: this.reading === post, blocked: !!s!.level} : null,
      notice: post && this.reading === post ? {name: w.name, kind: cityTuning.foes[w.kind].name, note: cityTuning.foes[w.kind].note, taken: hunted, done: (life?.claimed??-Infinity)>=period||this.register.marks.some(m => m.city === c.id && m.period === period), lair: w.kind === 'tireur' ? 'Vu pour la dernière fois sur un toit' : 'Vu pour la dernière fois dans les jardins'} : null,
      gather: body ? {name: w.name, label: 'Prélever la marque', progress: s!.taking ? s!.taking.ticks / contract.holdTicks : 0} : null, warning: this.warning};
  }
}
export type CityReadout = NonNullable<ReturnType<ExoCitySession['readout']>>;
/** A visited city, found again from its cell. */
export function cityById({system, body, id}: {system: string; body: string; id: string}) {
  const b = exoHuntBody({system, body}), [x, y, z] = id.split('/').slice(-3).map(Number);
  return b && [x, y, z].every(Number.isSafeInteger) ? makeTerrain(b, [], system).cities.inCell(x, y, z) : null;
}
/** A spot of the plan, back on the globe. */
export const cityGround = (c: City, x: number, z: number, radius: number) => surfacePoint(cityPoint(c, x, z, radius));
export const cityHz = clock.hz, cityPitch = PITCH;
