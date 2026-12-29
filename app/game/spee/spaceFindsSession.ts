import {
  FINDS_KEPT, FINDS_KEY, aimedAt, findTuning as data, lodeRocks, newFindRegister, pulseSignal, readFindRegister, rockCell, rockMaterial, rockYield, rocksAround, signalHere,
  type Find, type FindRegister, type Rock,
} from './spaceFinds';
import {betweenFrames,hullContact,shipPoint,snapshot,socketPoint,type ShotFrame} from './shotFrame';
import {add, dot, mul, norm, sub} from './starCatalog';
import {starScene, type StarFlight} from './starflight';
import {materialCard, type Bag} from './exoGear';
import type {DuelCue} from './starDuel';
import type {Sighted} from './spaceDrive';
import type {Vec3} from './solar';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}
export type FindBolt = {side: 1 | -1; from:Vec3; to: Vec3; born: number; left: number; hit: boolean; target?:string};
export type FindBurst = {at: Vec3; time: number; size: number; kind: 'chip' | 'rock' | 'ship'};
export type FindScene = {time: number; rocks: readonly Rock[]; find: Find | null; bolts: readonly FindBolt[]; bursts: readonly FindBurst[]; aimed: string | null};
type Notice = {text: string; tone: 'good' | 'warn' | 'plain'; until: number};

/** Rocks and signals around one flight: what is near, what the gun breaks, what is brought back. */
export class SpaceFindSession {
  register: FindRegister;
  readonly locked: boolean;
  find: Find | null = null;
  /** Heard at great speed: leaving the drive now leads to it. */
  offer: {find: Find; until: number} | null = null;
  private rocks: Rock[] = [];
  private cell = '';
  private anchor = '';
  private previous:ShotFrame|undefined;
  private readonly gone = new Set<string>();
  private readonly hurt = new Map<string, number>();
  private time = 0;
  private nextShot = 0;
  private side: 1 | -1 = 1;
  private bolts: FindBolt[] = [];
  private bursts: FindBurst[] = [];
  private cues: DuelCue[] = [];
  private notice?: Notice;
  private pulse = 0;
  private listened = 0;
  private rest = 0;
  private near = false;
  private failed = false;

  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(FINDS_KEY) ?? null; } catch { this.failed = true; }
    const known = readFindRegister(raw);
    this.locked = !known;
    this.register = known ?? newFindRegister();
  }
  get warning() {
    return this.locked ? 'Carnet des signaux illisible par cette version. Il est conservé tel quel.' : this.failed ? 'Signaux non enregistrés.' : '';
  }
  private say(text: string, tone: Notice['tone'] = 'plain', seconds = 4) { this.notice = {text, tone, until: this.time + seconds}; }

  /** The wide scan also listens. Returns true when it hears something. */
  listen(f: StarFlight, jd: number) {
    if (f.leg || f.mode === 'docked' || f.mode === 'boost' || this.find && !this.find.done) return false;
    const heard = signalHere(f, jd, this.register.taken);
    if (!heard) return false;
    this.adopt(heard);
    return true;
  }
  private adopt(find: Find) {
    this.find = find; this.cell = ''; this.near = false;
    this.say('Signal · ' + data.kinds[find.kind].name, 'good', 6);
    this.cues.push({type: 'sweep', found: true});
  }
  private count(find: Find) {
    if (this.locked) return;
    const {taken, counts} = this.register;
    this.register = {...this.register, counts: {...counts, [find.kind]: counts[find.kind] + 1}, taken: find.key.startsWith('pulse/') ? taken : [...taken, find.key].slice(-FINDS_KEPT)};
  }
  private range(f: StarFlight, find: Find) { return norm(sub(find.at, f.position)); }
  private readonly wide = (f: StarFlight) => f.skiff ? data.ship.skiffM : data.ship.carrierM;
  /** What the pilot can do here, once close and slow enough. */
  reach(f: StarFlight): Find | null {
    // The pilot lines the mark up from a camera above the hull, far above it on a narrow screen: that offset is forgiven.
    const above = norm(sub(this.eye, mul(f.forward, dot(this.eye, f.forward))));
    const n = this.find;
    return n && !n.done && !f.leg && f.mode !== 'boost' && f.mode !== 'docked' && data.kinds[n.kind].reachM > 0 && this.range(f, n) <= data.kinds[n.kind].reachM + data.kinds[n.kind].radiusM + above + this.wide(f) ? n : null;
  }
  act(f: StarFlight) {
    const n = this.reach(f);
    if (!n) return false;
    if (norm(f.velocity) > 120) { this.say('Trop vite · Freinez', 'warn', 2); return true; }
    if (!n.work) n.work = 1e-6;
    return true;
  }

  /** One step of flight. `stow` puts parts in the bag and tells how many found room. */
  step(f: StarFlight, firing: boolean, dt: number, stow: (bag: Bag) => number) {
    this.time += dt;
    if (this.bursts.length && this.time - this.bursts[0].time > 4) this.bursts.shift();
    let changed = false;
    if (this.anchor && this.anchor !== f.anchor) {
      // The ship now counts from another world: the signal keeps its place in the sky.
      const {system, relative} = starScene(f);
      if (this.find && system.bodies.some(b => b.id === this.anchor)) this.find.at = add(this.find.at, relative(this.anchor)); else this.find = null;
      this.bolts = []; this.bursts = []; this.previous=undefined;
    }
    this.anchor = f.anchor;
    this.cross(f, dt);
    if (this.find && (f.leg || f.mode === 'docked' || this.range(f, this.find) > data.signal.lostM)) { this.find = null; this.cell = ''; }
    const cell = [rockCell(f), f.mode === 'boost' || !!f.leg || f.mode === 'docked' || norm(f.velocity) > data.rocks.maxSpeed, this.find?.key ?? ''].join('|');
    if (cell !== this.cell) {
      this.cell = cell;
      this.rocks = [...rocksAround(f), ...this.find ? lodeRocks(this.find) : []].filter(r => !this.gone.has(r.id));
    }
    this.bump(f,dt);
    this.bolts=this.bolts.filter(b=>{
      if(this.time-b.born<b.left)return true;
      if(b.hit)changed=this.hit(f,b,stow)||changed;
      return false;
    });
    if (firing && this.time >= this.nextShot && !f.leg && f.mode !== 'boost' && f.mode !== 'docked') this.shoot(f);
    return this.work(f, dt, stow) || changed;
  }
  private cross(f: StarFlight, dt: number) {
    const p = data.signal.pulse;
    if (f.mode === 'boost') {
      this.pulse += dt;
      if (this.offer && this.time > this.offer.until) { this.offer = null; this.rest = this.time + p.restS; this.say('Signal perdu', 'warn', 2); }
      while (this.pulse > p.afterS + this.listened * p.everyS) {
        this.listened++;
        if (this.offer || this.time < this.rest) continue;
        const heard = pulseSignal(f, this.listened);
        if (heard) { this.offer = {find: heard, until: this.time + p.openS}; this.cues.push({type: 'sweep', found: true}); }
      }
      return;
    }
    this.pulse = this.listened = 0;
    if (!this.offer) return;
    const {find} = this.offer;
    this.offer = null; this.rest = this.time + p.restS;
    if (f.leg || f.mode === 'docked') return;
    find.at = add(f.position, f.forward, p.aheadM);
    this.adopt(find);
  }
  /** Blows against stone or a hull since the last reading: the damage of the ship is counted elsewhere. */
  private knocks: {at: Vec3; speed: number}[] = [];
  takeKnocks() { return this.knocks.splice(0); }
  /** Stone is hard: the ship is pushed back and loses its way. The mother ship grinds it to dust. */
  private bump(f: StarFlight,dt:number) {
    if(f.leg||f.mode==='boost'||f.mode==='docked'){this.previous=undefined;return;}
    const n=this.find,skiff=f.skiff;
    // A transfer, camera cut or loaded pose is not a path through space.
    const before=this.previous&&norm(sub(f.position,this.previous.position))<Math.max(3,dt*(norm(f.velocity)+45))?
      this.previous:snapshot(f);
    const id=skiff?this.hull:'carrier',max=skiff?24:390;
    const velocity=norm(f.velocity),extent=max+norm(sub(f.position,before.position));
    let closest=Infinity,at:Vec3|undefined,centre:Vec3|undefined,radius=0,stone=false;
    const test=(p:Vec3,r:number,rock?:Rock)=>{
      const limit=extent+r;
      const x=p.x-f.position.x,y=p.y-f.position.y,z=p.z-f.position.z;
      if(x*x+y*y+z*z>limit*limit)return;
      const hit=hullContact(id,before,f,p,p,r);
      if(!hit)return;
      if(rock&&!skiff){this.shatter(rock);return;}
      if(hit.fraction>=closest)return;
      closest=hit.fraction;centre=p;radius=r;stone=!!rock;at=hit.local;
    };
    for(const rock of this.rocks)test(rock.at,rock.radius,rock);
    if(n&&!n.erased&&n.kind!=='lode')test(n.at,data.kinds[n.kind].radiusM);
    if(at&&centre){
      const frame=betweenFrames(before,f,closest);
      const touch=shipPoint(frame,at);
      let axis=sub(touch,centre);
      const d=norm(axis);
      // The first sample can be a loaded save already inside the stone.
      if(d<.001||!closest&&d<radius*.92)axis=sub(frame.position,centre);
      const out=norm(axis)>.0001?mul(axis,1/norm(axis)):mul(f.forward,-1);
      const into=dot(f.velocity,out);
      if(closest>0||into<0||d<radius-.002){
        Object.assign(f,frame);
        f.position=add(frame.position,out,.01+Math.max(0,radius-d));
        if(into<0){
          f.velocity=mul(add(f.velocity,out,-into*1.25),.45);
          if(into< -25){
            this.knocks.push({at:touch,speed:Math.min(velocity,-into)});
            this.cues.push({type:'hurt',hull:false,harm:0,at:touch});
            this.say('Choc · '+(stone?'Roche':'Coque'),'warn',2);
          }
        }
      }
    }
    this.previous=snapshot(f);
  }
  private shatter(r: Rock) {
    this.gone.add(r.id); this.hurt.delete(r.id);
    this.rocks = this.rocks.filter(o => o !== r);
    this.bursts.push({at: r.at, time: this.time, size: r.radius, kind: 'rock'});
    this.cues.push({type: 'broken'});
  }
  /** The camera, seen from the ship. */
  hull='classic-predator-spaceship';
  eye: Vec3 = {x: 0, y: 0, z: 0};
  private targets() {
    const n = this.find, wreck = n?.kind === 'wreck' && !n.erased ? [{at: n.at, radius: data.kinds.wreck.radiusM, rock: null as Rock | null, id: n.key}] : [];
    return [...this.rocks.map(rock => ({at: rock.at, radius: rock.radius, rock: rock as Rock | null, id: rock.id})), ...wreck];
  }
  private shoot(f: StarFlight) {
    const g = data.gun, met = aimedAt(f, this.targets(), this.eye);
    this.nextShot = this.time + g.everyS; this.side = this.side > 0 ? -1 : 1;
    const from=socketPoint(f,f.skiff?this.hull:'carrier',this.side);
    const target=met?.target;
    const to=target?add(target.at,sub(from,target.at),target.radius/(norm(sub(from,target.at))||1)):
      add(from,f.forward,g.rangeM);
    const left=Math.max(.001,norm(sub(from,to))/g.speed);
    this.bolts.push({side:this.side,from,to,born:this.time,left,hit:!!target,target:target?.id});
    this.cues.push({type:'shot',from:'pilot',kind:'plasma'});
  }
  /** Commit the impact at time of arrival. Crossing a sector or an earlier
   * shot breaking the rock makes a late second hit harmless. */
  private hit(f:StarFlight,bolt:FindBolt,stow:(bag:Bag)=>number){
    const rock=this.rocks.find(r=>r.id===bolt.target);
    if(!rock&&(!this.find||this.find.key!==bolt.target||this.find.erased||this.find.kind!=='wreck'))return false;
    this.bursts.push({at:bolt.to,time:this.time,size:6,kind:'chip'});
    if(!rock)return this.burn(f);
    const left = (this.hurt.get(rock.id) ?? rock.hull) - 1;
    if (left > 0) { this.hurt.set(rock.id, left); return false; }
    this.shatter(rock);
    const gain = rockYield(rock), before = f.charge, parts = stow(gain.bag), wanted = Object.values(gain.bag).some(Boolean);
    f.charge = Math.min(100, f.charge + gain.charge);
    const words = [f.charge - before >= .5 ? 'Énergie +' + Math.round(f.charge - before) : '', wanted ? parts ? materialCard(rockMaterial(rock)).name + ' +' + parts : 'Paquetage plein' : ''].filter(Boolean);
    this.say(words.join(' · ') || 'Roche brisée', parts || !wanted ? 'good' : 'warn', 2.5);
    if (this.find?.kind === 'lode' && !this.find.done && !this.rocks.some(r => r.id.startsWith(this.find!.key))) { this.find.done = true; this.count(this.find); this.say('Filon épuisé', 'good'); }
    return true;
  }
  /** No machine of the clans is left behind for others to find. */
  private burn(f: StarFlight) {
    const n = this.find!;
    if (!n.done) { this.say('Fouillez d’abord l’épave', 'warn', 2); return false; }
    if (--n.hull > 0) return false;
    n.erased = true; f.charge = Math.min(100, f.charge + data.erase.charge);
    if (!this.locked) this.register = {...this.register, erased: this.register.erased + 1};
    this.bursts.push({at: n.at, time: this.time, size: 120, kind: 'ship'});
    this.cues.push({type: 'won', at: n.at});
    this.say('Traces effacées · Énergie +' + data.erase.charge, 'good', 5);
    return true;
  }
  private work(f: StarFlight, dt: number, stow: (bag: Bag) => number) {
    const n = this.find, k = n && data.kinds[n.kind];
    if (!n || !k || n.done || n.kind === 'lode') return false;
    const near = this.range(f, n) < 1800;
    if (near && !this.near) this.say(k.found, 'plain', 4);
    this.near = near;
    if (!n.work) return false;
    if (!this.reach(f)) { n.work = 0; this.say('Trop loin · Revenez', 'warn', 2); return false; }
    n.work += dt / k.workS;
    if (n.work < 1) return false;
    n.work = 1; n.done = true;
    // The stranger leaves, the capsule comes aboard: nothing is left to touch.
    if (n.kind !== 'wreck') n.erased = true;
    const before = f.charge, wanted = Object.values(k.bag).some(Boolean), parts = wanted ? stow({...k.bag}) : 0;
    f.charge = Math.min(100, f.charge + k.charge); this.count(n);
    const gain = f.charge - before >= 1 ? ' · Énergie +' + Math.round(f.charge - before) : '';
    this.say((n.kind === 'kin' ? 'Salut rendu' : wanted && !parts ? 'Paquetage plein' : parts + (parts > 1 ? ' parts récupérées' : ' part récupérée')) + gain + (n.kind === 'wreck' ? ' · Détruisez l’épave' : ''), 'good', 6);
    this.cues.push({type: 'freed'});
    return true;
  }

  /** The closest rock the gun can reach. In the dark, a hand needs to know where to turn. */
  private nearest(f: StarFlight): Sighted | null {
    if (f.mode === 'boost' || f.mode === 'docked') return null;
    let best: Sighted | null = null, least = data.gun.rangeM;
    for (const r of this.rocks) {
      const offset = sub(r.at, f.position), range = norm(offset) - r.radius;
      if (range < least) { least = range; best = {id: 'rock', kind: 'rock', name: 'Roche', known: true, radius: r.radius, offset}; }
    }
    return best;
  }
  /** The signal on the glass, like a world without ground. */
  sighted(f: StarFlight): Sighted[] {
    const n = this.find;
    if (f.leg) return [];
    const rock = !n || n.erased || n.done ? this.nearest(f) : null, rocks = rock ? [rock] : [];
    if (!n || n.erased) return rocks;
    const k = data.kinds[n.kind];
    return [{id: 'signal', kind: 'signal', name: this.near || n.done ? k.found : k.name, known: true, radius: 0, offset: sub(n.at, f.position)}, ...rocks];
  }
  scene(f: StarFlight): FindScene { return {time: this.time, rocks: this.rocks, find: this.find, bolts: this.bolts, bursts: this.bursts, aimed: aimedAt(f, this.targets(), this.eye)?.target.id ?? null}; }
  readout(f: StarFlight) {
    const n = this.reach(f), met = f.leg || f.mode === 'boost' || f.mode === 'docked' ? null : aimedAt(f, this.targets(), this.eye);
    return {
      note: this.notice && this.time < this.notice.until ? {text: this.notice.text, tone: this.notice.tone} : null,
      offer: this.offer && {name: data.kinds[this.offer.find.kind].name, left: Math.max(0, this.offer.until - this.time) / data.signal.pulse.openS},
      act: n && {text: data.kinds[n.kind].act, work: n.work}, find: this.find && {kind: this.find.kind, done: this.find.done, erased: this.find.erased, range: this.range(f, this.find)},
      rocks: this.rocks.length, aimed: met && {rock: !!met.target.rock, range: met.range}, warning: this.warning,
    };
  }
  drain() { return this.cues.splice(0); }
  reset() { this.previous=undefined;this.knocks=[];this.find = this.offer = null; this.rocks = []; this.cell = this.anchor = ''; this.bolts = []; this.bursts = []; this.cues = []; this.notice = undefined; this.pulse = this.listened = 0; }
  persist() {
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(FINDS_KEY);
      if (current === null && !this.register.taken.length && !this.register.erased && !Object.values(this.register.counts).some(Boolean)) return true;
      if (current !== null && !readFindRegister(current)) return false;
      const text = JSON.stringify(this.register);
      if (text !== current) this.store.setItem(FINDS_KEY, text);
      this.failed = false;
      return true;
    } catch { this.failed = true; return false; }
  }
}
export type FindReadout = ReturnType<SpaceFindSession['readout']>;
