import * as T from 'three';
import {alignFrame, type ExoChart} from './ExoGround';
import {hex, identityOf} from './exoIdentity';
import {reserveRoll, workPath, workWidth, type ReserveCountry, type ReserveWork} from './exoReserve';
import {reserveBody, reserveHazard, reservePlant, reserveTrunk, type ReserveHues} from './exoReserveBodies';
import {BOWLS, crowdSeats} from './ArenaView';
import {pyramid} from './exoPyramid';
import {gateBody} from './pyramidBodies';
import {bowlBody, chainBody, crowdBody, CUBE, cubeBody, grateBody} from './arenaBodies';
import {arenaTuning} from './exoArena';
import type {LivingPools} from './ExoLife';
import type {StarNode} from './starCatalog';
import type {Visibility} from './Visibility';

import type {MeshDraft} from './meshDraft';
import {forBankSamples} from './exoStone';
import {reserveBounds, screened, type ReserveBounds} from './reserveSight';

type Piece = {draft?: MeshDraft; bounds?: ReserveBounds;name: string; at: T.Vector3; turn: number; size: number; wide: number; reach: number; room: number; tone: number; lean?: boolean; /** One of the crowd: when they rise. */ shout?: number; /** A closed room: nobody sees it from farther than this. */ shut?: number; /** Metres it hangs over its place at this moment. */ lift?: () => number; sculpt: (detail: number) => T.BufferGeometry};
const o = new T.Object3D(), frame = new T.Matrix4(), full = new T.Matrix4(), tint = new T.Color(), eye = new T.Vector3(), mid = new T.Vector3();
const rocks = [11, 42] as const, stands = [5.5, 14] as const;
const reach = [.34, .8], local = new T.Vector3(), inverse = new T.Matrix4(), worldBox = new T.Box3();
/** Everything that stands in a reserve, in the rigid frame of its country, sent to the pools of the living things. */
export class ReserveView {
  private country?: ReserveCountry;
  private pieces: Piece[] = [];
  private hue = '#000';
  private walls:T.Box3[]=[];
  drawn = 0;
  occluded = 0;
  /** How loud the stands of the arena are, and the time that moves them. */
  cheer = 0; time = 0;
  constructor(private readonly pools: LivingPools) {}
  private settle(k: ReserveCountry, body: StarNode, chart: ExoChart) {
    this.country = k; this.pieces = []; this.walls = [];
    const [soil, crest, , leaf, bloom] = identityOf(body).tones[1], w = k.world, h: ReserveHues = {rock: hex(crest), live: hex(leaf), soil: hex(soil), glow: hex(bloom), biome: w.biome}; this.hue = h.live;
    const {terrain} = chart, r = terrain.radius, soilAt = (x: number, z: number) => { const s = Math.sqrt(r * r - x * x - z * z); return terrain.base(k.up.x * s + k.east.x * x - k.north.x * z, k.up.y * s + k.east.y * x - k.north.y * z, k.up.z * s + k.east.z * x - k.north.z * z) - (x * x + z * z) / (2 * r); };
    const put = (p: Omit<Piece, 'at' | 'turn' | 'size' | 'room' | 'tone'> & Partial<Piece>, x: number, z: number, y = soilAt(x, z)) => {
      const at = new T.Vector3(x, y, z);
      const bounds = w.id === 'carriere' && p.name.startsWith('ouvrage/')
        ? reserveBounds(w.works[Number(p.name.slice(8))], at, this.walls) : undefined;
      if(w.id==='carriere' && p.shout!==undefined){
        p.bounds={box:new T.Box3(new T.Vector3(-2.45,-.2,-2.45),new T.Vector3(2.45,3.55,2.45)).translate(at),bands:stands};
      }
      if(p.name.startsWith('fin/')){
        const size=p.size!,edge=2.1*size,y=Math.max(p.wide,5.4*size)+.05;
        p.bounds={box:new T.Box3(new T.Vector3(-edge,-1.2*size,-edge),new T.Vector3(edge,y,edge)).translate(at),bands:rocks};
      }
      this.pieces.push({turn: 0, size: 1, room: 2, tone: 1, at, bounds, ...p});
    };
    const trunk = (g: ReserveWork, i: number) => { const ratio = g.h! / g.r!, slim = [7.6, 9.5, 12, 15, 19].reduce((a, b) => Math.abs(b - ratio) < Math.abs(a - ratio) ? b : a), form = i % 3; put({name: 'arbre/' + form + slim, turn: (g.turn ?? i * 67) * Math.PI / 180, size: g.r!, wide: g.h! * .62, reach: g.h! * 2.6, room: 90, tone: .86 + .28 * ((i * .618) % 1), draft:{kind:'tree',form,slim,hues:h}, sculpt: d => reserveTrunk(form, slim, h, d)}, ...g.at!); };
    w.works.forEach((g, i) => {
      if (g.kind === 'trunk') return trunk(g, i);
      if (g.kind === 'block') return put({name: 'maison/' + g.form, turn: -(g.turn ?? 0) * Math.PI / 180, size: g.r!, wide: g.r! * 2.2, reach: 26 + g.r! * 4, room: 130, tone: .82 + .06 * (i % 7), draft:{kind:'work',work:{...g,r:1,h:1},hues:h,seed:1}, sculpt: d => reserveBody({...g, r: 1, h: 1}, [], () => 0, h, d, 1)}, ...g.at!);
      if (g.at) { const wide = Math.max(g.h ?? 8, (g.w ?? g.r! * 2)) * (g.kind === 'digger' ? 1.3 : .8); put({name: 'ouvrage/' + i, turn: -(g.turn ?? 0) * Math.PI / 180, wide, reach: 60 + wide * 5, ...(g.kind === 'pyramid' && g.form ? {shut: 46} : {}), draft:g.kind==='camp'?undefined:{kind:'work',work:g,hues:h,seed:i+1}, sculpt: d => reserveBody(g, [], g.kind === 'camp' ? (u, v) => soilAt(g.at![0] + u, g.at![1] + v) - soilAt(...g.at!) : () => 0, h, d, i + 1)}, ...g.at, soilAt(...g.at) + (g.air ?? 0)); return; }
      const path = workPath(g), x0 = path.map(p => p[0]), z0 = path.map(p => p[1]), x = (Math.min(...x0) + Math.max(...x0)) / 2, z = (Math.min(...z0) + Math.max(...z0)) / 2, y = soilAt(x, z), top = Math.max(...path.map(p => p[2])), wide = Math.hypot(Math.max(...x0) - x, Math.max(...z0) - z) + workWidth(g) + top * .6;
      const line=path.map(p=>[p[0]-x,p[1]-z,p[2]]),ground=(u:number,v:number)=>soilAt(x+u,z+v)-y;
      let draft:MeshDraft|undefined;
      if(g.kind==='tier'||g.kind==='rampart'){
        const levels:[number,number,number][]=[];
        forBankSamples(line,(u,v)=>levels.push([u,v,ground(u,v)]));
        draft={kind:'work',work:g,path:line,levels,hues:h,seed:i+1};
      }
      put({name: 'ouvrage/' + i,wide,reach:60+wide*4,draft,sculpt:d=>reserveBody(g,line,ground,h,d,i+1)},x,z,y);
    });
    const {tomb} = k;
    // The slabs of the pyramid hang in the vault until the walls move.
    if (tomb) pyramid.gates.forEach((g, i) => { const [u0, v0, u1, v1] = g.box; put({name: 'dalle/' + i, wide: 6, reach: 60, shut: 46, lift: () => g.high * (1 - tomb.gates[i]) + .02, sculpt: d => gateBody(i, d)}, tomb.at[0] + (u0 + u1) / 2, tomb.at[1] + (v0 + v1) / 2); });
    k.grove.forEach((g, i) => {
      if (g.kind === 'trunk') return trunk(g, i + 40);
      const form = i % 4, slim = g.h! / g.r! > 4.6 ? 5.4 : 3.8; put({name: g.kind + '/' + form + slim, turn: g.turn! * Math.PI / 180, size: g.r!, wide: g.h!, reach: 40 + g.h! * 5, room: 70, draft:{kind:'work',work:{...g,r:1,h:slim},hues:h,seed:form+60}, sculpt: d => reserveBody({...g, r: 1, h: slim}, [], () => 0, h, d, form + 60)}, ...g.at!);
    });
    w.hazards.forEach((g, i) => put({name: 'piege/' + i, wide: g.r + 1, reach: 110, sculpt: d => reserveHazard(g.kind, g.r, h, d)}, ...g.at));
    if (w.id === 'carriere') {
      for (const {at: [x, y, z], form, ...p} of crowdSeats()) put({...p, draft:{kind:'crowd',form},sculpt: d => crowdBody(form, d)}, x, z, soilAt(x, z) + y);
      const mid = soilAt(0, 0) + CUBE.y, S = CUBE.half; put({name: 'cube', wide: 5, reach: 60, sculpt: cubeBody}, 0, 0, mid);
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, x = Math.sin(a) * (S + .5) * 1.414, z = Math.cos(a) * (S + .5) * 1.414, far = 32.6; put({name: 'chaine/' + i, wide: 30, reach: 14, sculpt: d => chainBody([Math.sin(a) * far - x, 13 - CUBE.y - S - .7, Math.cos(a) * far - z], 1.7, d)}, x, z, mid + S + .7); }
      for (const [x, z] of arenaTuning.trap.spots) put({name: 'grille', room: 4, wide: 4, reach: 34, sculpt: d => grateBody(arenaTuning.trap.radiusM, d)}, x, z, soilAt(x, z) + .03);
      BOWLS.forEach(([x, z, y], i) => put({name: 'vasque', room: 14, turn: i, wide: 2, reach: 24, sculpt: bowlBody}, x, z, soilAt(x, z) + y));
    }
    // Growth follows water, paths and walls: it tells the way.
    const roll = reserveRoll(r + 5);
    for (const g of w.plants) for (let n = 0, tries = 0; n < g.count && tries < g.count * 9; tries++) {
      let x = 0, z = 0, y: number | undefined;
      if (g.near === 'high') { const walls = w.works.filter(q => q.path && !['palisade'].includes(q.kind) && workPath(q).some(p => p[2] > 4.5)), q = walls[Math.floor(roll() * walls.length)], path = workPath(q), i = Math.floor(roll() * (path.length - 1)), a = path[i], b = path[i + 1], t = roll(), L = Math.hypot(b[0] - a[0], b[1] - a[1]), s = (roll() > .5 ? 1 : -1) * workWidth(q) * .52; x = a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / L * s; z = a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / L * s; y = soilAt(x, z) + (a[2] + (b[2] - a[2]) * t) * .9; if (a[2] + (b[2] - a[2]) * t < 4) continue; }
      else if (g.near === 'place') { const p = w.places[Math.floor(roll() * w.places.length)], a = roll() * 6.3, d = p.r * (.5 + .7 * roll()); x = p.at[0] + Math.sin(a) * d; z = p.at[1] + Math.cos(a) * d; }
      else if (g.near === 'trail') { const t = k.trails[Math.floor(roll() * k.trails.length)].path, i = Math.floor(roll() * (t.length - 1)), u = roll(), L = Math.hypot(t[i + 1][0] - t[i][0], t[i + 1][1] - t[i][1]), s = (roll() > .5 ? 1 : -1) * (3.6 + 5 * roll()); x = t[i][0] + (t[i + 1][0] - t[i][0]) * u - (t[i + 1][1] - t[i][1]) / L * s; z = t[i][1] + (t[i + 1][1] - t[i][1]) * u + (t[i + 1][0] - t[i][0]) / L * s; }
      else { const p = w.places[Math.floor(roll() * w.places.length)].at; x = p[0] + (roll() - .5) * 300; z = p[1] + (roll() - .5) * 300; if (Math.abs(k.stream(x, z)) < .8 || Math.abs(k.stream(x, z)) > 1.5) continue; }
      if (g.near !== 'high' && (k.top(x, z) > 0 || g.near !== 'water' && Math.abs(k.stream(x, z)) < 1.4)) continue;
      const form = n++ % 3; put({name: g.kind + '/' + form, turn: roll() * 6.3, size: .75 + .7 * roll(), wide: 3, reach: 26, room: 260, lean: true, sculpt: d => reservePlant(g.kind, form, h, d)}, x, z, y);
    }
  }
  update(body: StarNode, chart: ExoChart, visibility: Visibility, lean: boolean) {
    this.drawn = this.occluded = 0; const k = chart.terrain.country; if (!k) return;
    if (this.country !== k) this.settle(k, body, chart);
    alignFrame(k.point(0, 0), chart, frame);
    eye.copy(visibility.camera.position);
    if (eye.lengthSq() > 6000 ** 2) return;
    local.copy(eye).applyMatrix4(inverse.copy(frame).invert());
    const lens = T.MathUtils.clamp(Math.tan(visibility.camera.getEffectiveFOV() * Math.PI / 360) / .625, .22, 1.5);
    const radius = Math.hypot(local.x, local.z);
    for (const p of this.pieces) {
      mid.copy(p.at).applyMatrix4(frame); const far = mid.distanceTo(eye), wide = p.wide;
      if (far > (p.shut ?? Infinity) || p.lean && far > (lean ? 46 : 95) || far > 2600 || far > p.reach * 14) continue;
      const b = p.bounds;
      const name='reserve/'+k.world.id+'/'+p.name;
      // Prime neighbours in a metric radius even behind the pilot. Visible
      // upgrades always win over the background queue.
      const distance = b ? Math.max(p.shout !== undefined ? far : b.box.distanceToPoint(local),
        b.ring ? Math.abs(radius - b.ring) - 1.5 : 0) : far;
      if(p.draft&&distance<=(lean?38:70)){
        const level=b?distance<b.bands[0]?0:distance<b.bands[1]?1:2:distance<p.reach*.5?0:1;
        this.pools.prime(name,level,p.room,p.draft,180+distance);
      }
      let lod: number;
      if (b) {
        if (!visibility.staticBox(p, worldBox.copy(b.box).applyMatrix4(frame))) continue;
        if (screened(local, b.box, this.walls)) { this.occluded++; continue; }
        lod = visibility.lod(p, distance * lens * (lean ? 1.3 : 1), b.bands);
      } else {
        if (!visibility.sphereVisible(mid.x, mid.y + (p.lean ? 0 : wide * .5), mid.z, wide * 1.15)) continue;
        lod = Math.min(2, visibility.lod(p, far * lens / (p.reach * (lean ? 1.1 : 2)), reach));
      }
      o.position.copy(p.at); if (p.lift) o.position.y += p.lift(); o.rotation.set(0, p.turn, 0); o.scale.setScalar(p.size);
      // They breathe, then stand up together when a blow lands.
      if (p.shout !== undefined) { const t = this.time * (2 + 5 * this.cheer) + p.shout; o.position.y += this.cheer ** 2 * .3 * Math.max(0, Math.sin(t)); o.rotation.z = .02 * Math.sin(t * .6) * (.4 + this.cheer); }
      o.updateMatrix(); full.multiplyMatrices(frame, o.matrix);
      this.pools.thing(name, lod, p.room, p.sculpt, full, tint.setScalar(p.tone), this.hue, p.shout === undefined ? p.size : .4, .5, p.draft, distance); this.drawn++;
    }
  }
}
