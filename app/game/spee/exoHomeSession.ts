import {HOME, HOME_SERVICES, RESIDENTS, residentAt, residentWords, type HomeService} from './exoHome';
import {exoWorldOf} from './exoHuntSession';
import {countryOf, type ReserveCountry} from './exoReserve';
import {surfaceFrame} from './exoTerrain';
import type {SpaceLog} from './space';
import {mul} from './starCatalog';

export type HomeScene = {boots?:{x:number;z:number};roads?:import('./regionalTravels').Travels;village?:import('./VillageView').VillageScene;selected?:string;country: ReserveCountry; /** Seconds of the world: the same second, the same street. */ time: number; talking: string | null; /** Bearing towards the hunter, for the one who speaks. */ facing: number};
export type HomeTurn = {do: HomeService['do'] | 'talk'; who: string; text?: string};
const SPEAK = 3.4, /** Before a door, only someone this close is meant rather than the door. */ TOUCH = 1.3, HOLD = 7;
/** The first city, on the ground: who is at hand, what a door offers, and the last words heard. Nothing here is saved. */
export class ExoHomeSession {
  /** What was said, by whom, and until when. */
  said: {who: string; text: string; until: number; id: string | null} | null = null;
  private heard = 0;
  reset() { this.said = null; }
  private ground(log: SpaceLog) {
    const e = log.exo, world = exoWorldOf(log), k = world?.body === HOME.body ? countryOf(world.body) : null; if (!e || !k) return null;
    const {x, y, z} = mul(surfaceFrame(e).up, k.radius), p = k.local(x, y, z); return {e, k, at: {x: p.x, z: p.z}, time: log.interstellar!.time};
  }
  private service(at: {x: number; z: number}) {
    let best: HomeService | null = null, d = Infinity;
    for (const s of HOME_SERVICES) { const p = HOME.places.find(q => q.id === s.at)!, far = Math.hypot(p.at[0] - at.x, p.at[1] - at.z); if (far < p.r * .62 + 2 && far < d) { best = s; d = far; } } return best;
  }
  private person(at: {x: number; z: number}, time: number, door: boolean) {
    let best = null as {r: typeof RESIDENTS[number]; x: number; z: number} | null, d = door ? TOUCH : SPEAK;
    for (const r of RESIDENTS) { const n = residentAt(r, time), far = Math.hypot(n.x - at.x, n.z - at.z); if (far < d) { d = far; best = {r, x: n.x, z: n.z}; } } return best;
  }
  /** The confirm key: the door one stands at, or the person one stands by. `words`: what this place answers to this hunter. */
  act(log: SpaceLog, words: (s: HomeService) => string | undefined): HomeTurn | null {
    const g = this.ground(log); if (!g?.e.onFoot) return null;
    const s = this.service(g.at), p = this.person(g.at, g.time, !!s); if (p) { const text = residentWords(p.r, g.time); this.said = {who: p.r.role, text, until: g.time + HOLD, id: p.r.id}; return {do: 'talk', who: p.r.role, text}; }
    if (!s) return null;
    const who = HOME.places.find(q => q.id === s.at)!.name, text = s.words ? s.words[this.heard++ % s.words.length] : words(s); if (text) this.said = {who, text, until: g.time + HOLD + 3, id: null}; return {do: s.do, who, text};
  }
  scene(log: SpaceLog,selected?:string,village?:HomeScene['village'],roads?:HomeScene['roads']): HomeScene | null {
    const g = this.ground(log); if (!g) return null; const id = this.said && this.said.until > g.time ? this.said.id : null, r = id ? RESIDENTS.find(q => q.id === id) : null, n = r && residentAt(r, g.time);
    return {boots:g.e.onFoot?g.at:undefined,selected,village,roads,country: g.k, time: g.time, talking: id, facing: n ? Math.atan2(g.at.x - n.x, n.z - g.at.z) : 0};
  }
  readout(log: SpaceLog) {
    const g = this.ground(log); if (!g?.e.onFoot) return null;
    const {x, z} = g.at, way = (p: readonly [number, number]) => { const a = Math.atan2(p[0] - x, z - p[1]) - g.e.heading; return Math.atan2(Math.sin(a), Math.cos(a)); }, far = (p: {at: readonly [number, number]}) => Math.hypot(p.at[0] - x, p.at[1] - z);
    const here = HOME.places.find(p => far(p) < p.r + 4), s = this.service(g.at), p = this.person(g.at, g.time, !!s), said = this.said && this.said.until > g.time ? this.said : null;
    // The doors that matter, nearest first.
    const near = HOME_SERVICES.filter(q => q.at !== here?.id).map(q => { const v = HOME.places.find(w => w.id === q.at)!; return {id: v.id, name: v.name, distance: far(v), turn: way(v.at)}; }).sort((a, b) => a.distance - b.distance).slice(0, 3);
    return {place: here?.name ?? HOME.name, note: here?.note ?? '', key: p ? 'Parler · ' + p.r.role : s?.key ?? null, act: p ? 'talk' as const : s?.do ?? null, said: said && {who: said.who, text: said.text}, near};
  }
}
export type HomeReadout = NonNullable<ReturnType<ExoHomeSession['readout']>>;
