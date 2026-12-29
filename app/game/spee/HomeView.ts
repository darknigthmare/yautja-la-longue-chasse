import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {alignFrame, type ExoChart} from './ExoGround';
import {figures} from './FigureStream';
import {VillageView,humanFromFar} from './VillageView';
import {approaching} from './civicCast';
import {CitySeals} from './CivicGates';
import {fire} from './ArenaView';
import {upright} from './ExoCampView';
import {PLINTH} from './cityBodies';
import {HOME, RESIDENTS, residentAt} from './exoHome';
import {clad} from './matter';
import {animateHunter} from './models';
import {coarser} from './sculpt';
import {fleetShip, type FleetId} from './yautjaFleet';
import {yautja} from './yautjaHunter';
import type {HomeScene} from './exoHomeSession';
import type {ExoPoint} from './exoTerrain';

const BRAZIERS = HOME.works.filter(w => w.kind === 'brazier').map(w => ({at: w.at!, up: 1.5, wide: 1.5, high: 2.3})), GREAT = HOME.works.find(w => w.kind === 'ziggurat')!;
const FIRES = [...BRAZIERS, {at: GREAT.at!, up: GREAT.h! + 2.3, wide: 5, high: 7.5}];
/** Columns of light that rise from the city, as on the poster of the 2007 film. */
const BEAMS: readonly [number, number][] = [[-452, 118], [-150, -230], [214, -40], [40, 250]];
const FLIGHTS: readonly {ship: FleetId; r: number; y: number; pace: number; at: [number, number]; turn: number}[] = [{ship: 'conque', r: 330, y: 118, pace: 24, at: [-40, 60], turn: 0}, {ship: 'argent', r: 470, y: 176, pace: -31, at: [30, -60], turn: 2}, {ship: 'harponneur', r: 250, y: 150, pace: 21, at: [240, 160], turn: 4}];
const MOORED: readonly FleetId[] = ['conque', 'reserve', 'harponneur'];
export const homeCrowd = {/** Whole bodies at most, and the distance where they take over from the light ones. */ near: 9, fromM: 42, untilM: 52, farM: 340} as const;
type Frame = {dt: number; time: number; at: (p: ExoPoint) => T.Vector3; yaw: (p: ExoPoint, heading: number) => number; camera: T.PerspectiveCamera};
const o = new T.Object3D(), frame = new T.Matrix4(), spot = new T.Vector3();
/** Seen from afar, five silhouettes stand for all: the ones most worn in these streets, and the nearest build for the rest. */
const SHAPES = ['war-youth', 'tarno', 'campaign-nathi', 'war-lancer', 'war-shield'], shapeOf = new Map(RESIDENTS.map(r => [r.id, Math.max(0, SHAPES.indexOf(r.look)) || (r.look === SHAPES[0] ? 0 : 1 + r.look.length % (SHAPES.length - 1))]));
/** Cell of the light bodies, in metres, and how far each kind is drawn. */
const LIGHT = [{cell: .1, toM: 95}, {cell: .2, toM: homeCrowd.farM}];

/** What lives in the first city: its people, its fires, the ships over it and the colossi it raised. */
export class HomeView {
  readonly root = new T.Group();
  private readonly still = new T.Group();
  private doors?:CitySeals;
  private monumental:{mesh:T.Mesh;full:T.BufferGeometry;medium:T.BufferGeometry;far:T.BufferGeometry}[]=[];
  private parked:T.Group[]=[];
  private readonly time = {value: 0};
  private readonly quad = new T.PlaneGeometry(1, 1);
  private readonly bodies = new Map<string, {group: T.Group; walk: number; turn?: number}>();
  private readonly crowd: T.InstancedMesh[][] = [];
  /** What is still to be made. One piece at a time: arriving never stops the game. */
  private jobs: (() => void|false)[] = [];
  private fallback?:T.InstancedMesh;
  private flames: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>[] = [];
  private flying: T.Object3D[] = [];
  private wait = 0;
  /** Height of the drawn earth, from the middle of the city. */
  private ground: (x: number, z: number) => number = () => 0;
  private readonly villages=new VillageView();
  constructor() { this.root.add(this.still,this.villages.root); this.root.visible = false; }
  private build() {
    const low = (x: number, z: number) => this.ground(x, z), put = (m: T.Object3D, x: number, z: number, y: number) => { m.position.set(x, low(x, z) + y, z); this.still.add(m); return m; };
    this.doors=new CitySeals(this.still,this.ground);
    this.flames = FIRES.map((f, i) => { const m = new T.Mesh(this.quad, fire(this.time)); m.material.uniforms.size.value.set(f.wide, f.high); m.material.uniforms.seed.value = i * 1.7; m.frustumCulled = false; m.renderOrder = 3; put(m, f.at[0], f.at[1], f.up); return m; });
    const beam = new T.ShaderMaterial({uniforms: {time: this.time, size: {value: new T.Vector2(5, 420)}}, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: upright, fragmentShader: 'varying vec2 at;uniform float time;void main(){float x=abs(at.x-.5)*2.,y=at.y,k=(exp(-x*x*26.)+.22*exp(-x*x*4.))*pow(1.-y,1.6)*(.85+.15*sin(time*1.7+y*40.));gl_FragColor=vec4(vec3(1.,.47,.1)*k*.8,1.);}'});
    for (const [x, z] of BEAMS) { const m = new T.Mesh(this.quad, beam); m.frustumCulled = false; m.renderOrder = 3; put(m, x, z, 0); }
    const size = (g: T.BufferGeometry) => { if(!g.boundingBox)g.computeBoundingBox(); return g.boundingBox!; };
    // The grain of the stone keeps its size whatever the size of the figure.
    const stone = (scale: number) => clad(new T.MeshStandardMaterial({color: 0x54473c, roughness: .92}), 'pebble', .85 * scale, .5);
    const raise = (g: T.BufferGeometry, x: number, z: number, y: number, scale: number, turn: number) => { const m = new T.Mesh(g, stone(scale)); m.scale.setScalar(scale); m.rotation.y = -turn; m.castShadow = m.receiveShadow = true;
      this.monumental.push({mesh:m,full:g,medium:coarser(g,.046),far:coarser(g,.115)});
      put(m, x, z, y); return m; };
    let statue!: T.BufferGeometry, helm!: T.BufferGeometry, tall = 0, helmed = 0, leg = 0, berth = 0; const legs: T.BufferGeometry[] = [];
    this.jobs.push(()=>{
      const stone=figures.statue({cast:'city',style:'guard'},77);if(!stone)return false;
      [statue]=stone;tall=size(statue).max.y;legs.push(stone[1],stone[2]);
    },()=>{
      const stone=figures.statue({cast:'cleaner',style:'bust'},88);if(!stone)return false;
      [helm]=stone;helmed=size(helm).max.y;
    });
    for (const w of HOME.works) if (['guard', 'bust', 'leg', 'berth'].includes(w.kind)) this.jobs.push(() => {
      const [x, z] = w.at ?? [0, 0], turn = (w.turn ?? 0) * Math.PI / 180;
      if (w.kind === 'guard') {
        const scale = (w.h! - PLINTH.guard) / tall; raise(statue, x, z, PLINTH.guard - .1, scale, turn);
        const pole = new T.Mesh(this.spear(), stone(scale)), side = .47 * scale; pole.scale.setScalar(scale); pole.castShadow = true; put(pole, x + Math.cos(turn) * side, z + Math.sin(turn) * side, PLINTH.guard); pole.rotation.y = -turn;
      } else if (w.kind === 'bust') { const scale = (w.h! - PLINTH.bust) / (helmed * .36); raise(helm, x, z, PLINTH.bust - helmed * .64 * scale, scale, turn); }
      else if (w.kind === 'leg') raise(legs[leg++ % 2], x, z, -.8, w.h! / .8, turn);
      else if (w.kind === 'berth') { const m = fleetShip(MOORED[berth++ % 3]).root, box = new T.Box3().setFromObject(m), scale = 17 / Math.max(box.max.z - box.min.z, box.max.x - box.min.x); m.scale.setScalar(scale); m.rotation.y = -turn; m.traverse(n => { if (n instanceof T.Mesh) n.castShadow = n.receiveShadow = true; }); this.parked.push(m); put(m, x, z, .5 - box.min.y * scale); }
    });
    for (const f of FLIGHTS) this.jobs.push(() => { const m = fleetShip(f.ship).root, box = new T.Box3().setFromObject(m); m.scale.setScalar(26 / Math.max(box.max.z - box.min.z, box.max.x - box.min.x)); this.still.add(m); this.flying.push(m); });
    const flesh = new T.MeshStandardMaterial({vertexColors: true, roughness: .8});
    const light=humanFromFar().children[0] as T.Mesh;
    light.geometry.scale(2.15,2.3,2.15);
    this.fallback=new T.InstancedMesh(light.geometry,light.material,RESIDENTS.length);
    this.fallback.frustumCulled=false;this.fallback.count=0;this.still.add(this.fallback);
    SHAPES.forEach((look, i) => this.jobs.push(() => {
      const body=figures.statue({cast:look,style:'crowd'},102+i);if(!body)return false;
      this.crowd[i]=body.map(g=>{const m=new T.InstancedMesh(g, flesh, RESIDENTS.length); m.frustumCulled = false; m.count = 0; m.name = 'foule'; this.still.add(m); return m; }); }));
  }
  private pole?: T.BufferGeometry;
  /** The lance of the guards: a long shaft and a blade at each end. */
  private spear() {
    if (this.pole) return this.pole;
    const shaft = new T.CylinderGeometry(.022, .022, 2.2, 10).translate(0, 1.15, 0), blade = (y: number, l: number) => { const g = new T.ConeGeometry(.07, l, 4).scale(1, 1, .35); if (l < 0) g.rotateX(Math.PI); return g.translate(0, y, 0); };
    return this.pole = mergeGeometries([shaft, blade(2.55, .62), blade(.02, .3), new T.CylinderGeometry(.045, .045, .12, 10).translate(0, 2.2, 0)])!;
  }
  update(s: HomeScene | null | undefined, chart: ExoChart, v: Frame, still: boolean) {
    this.root.visible = !!s; if (!s) { for (const [id, b] of this.bodies) this.drop(id, b.group); return; }
    this.villages.update(s.country,chart,v.camera,s.time,v.dt,s.village,s.roads);
    const middle = v.at(s.country.point(0, 0)).y; this.ground = (x, z) => v.at(s.country.point(x, z)).y - middle;
    if(!this.flames.length)this.build();
    else if(this.wait<=0&&this.jobs.length&&this.jobs[0]()!==false){this.jobs.shift();this.wait=.1;}
    if(this.fallback)this.fallback.count=0;
    if(s.boots)approaching(s.boots,s.selected,(role,cost)=>figures.request({role},cost));
    this.doors?.update(s.selected,this.ground);
    this.wait -= v.dt; this.time.value = still ? 3 : v.time;
    const k = s.country; alignFrame(k.point(0, 0), chart, frame); frame.decompose(this.still.position, this.still.quaternion, this.still.scale); this.still.position.y = v.at(k.point(0, 0)).y;
    this.flying.forEach((m, i) => { const f = FLIGHTS[i], a = f.turn + (still ? 0 : v.time) * f.pace / f.r; m.position.set(f.at[0] + Math.sin(a) * f.r, f.y + 9 * Math.sin(a * 3), f.at[1] - Math.cos(a) * f.r); m.rotation.set(0, -(a + (f.pace > 0 ? Math.PI / 2 : -Math.PI / 2)), f.pace > 0 ? .22 : -.22); });
    this.still.updateMatrix();
    spot.copy(v.camera.position).applyMatrix4(frame.copy(this.still.matrix).invert());
    for(const statue of this.monumental){
      const size=statue.mesh.scale.x,far=statue.mesh.position.distanceTo(spot)/size;
      statue.mesh.geometry=far>73?statue.far:far>24?statue.medium:statue.full;
    }
    for(const ship of this.parked)ship.visible=ship.position.distanceToSquared(spot)<760*760;
    for(const m of this.still.children)if(m.name==='Seuils de la cité')m.visible=spot.lengthSq()<920*920;
    if(spot.lengthSq()>1000*1000){
      for(const row of this.crowd)for(const m of row)m.count=0;
      for(const [id,b] of this.bodies)this.drop(id,b.group);
      return;
    }
    // The nearest are whole bodies; the others keep their place in the street with a light one.
    const eye = v.camera.position, list = RESIDENTS.map(r => { const now = residentAt(r, s.time), p = k.point(now.x, now.z); return {r, now, p, at: v.at(p).clone(), far: 0}; });
    for (const l of list) l.far = l.at.distanceTo(eye); list.sort((a, b) => a.far - b.far);
    const whole = new Set(list.filter((l, i) => i < homeCrowd.near && l.far < (this.bodies.has(l.r.id) ? homeCrowd.untilM : homeCrowd.fromM)).map(l => l.r.id));
    for (const [id, b] of this.bodies) if (!whole.has(id)) this.drop(id, b.group);
    const lights = this.crowd.flat();
    if(this.fallback)lights.push(this.fallback); for (const m of lights) m.count = 0; this.still.updateMatrixWorld(true); const back = frame.copy(this.still.matrixWorld).invert();
    for (const {r, now, p, at, far} of list) {
      let b = this.bodies.get(r.id);
      const ready=!!b||far<83&&figures.request({look:r.look},far);
      if (!b && ready && whole.has(r.id) && this.wait <= 0) { b = {group: yautja(r.look), walk: r.shift}; this.bodies.set(r.id, b); this.root.add(b.group); this.wait = .12; }
      const heading = v.yaw(p, s.talking === r.id ? s.facing : now.heading), pace = s.talking === r.id ? 0 : now.pace;
      if (b) { b.turn = b.turn === undefined ? heading : b.turn + Math.atan2(Math.sin(heading - b.turn), Math.cos(heading - b.turn)) * (1 - Math.exp(-v.dt * 5)); b.walk += v.dt * (pace ? pace / 1.55 : 1); b.group.position.copy(at); b.group.rotation.y = b.turn; animateHunter(b.group, pace ? b.walk : v.time + r.shift, pace > 0, false, pace || undefined); }
      else if (far < homeCrowd.farM) { const m = this.crowd[shapeOf.get(r.id)!]?.[far < LIGHT[0].toM ? 0 : 1]??this.fallback; if (!m) continue; o.position.copy(spot.copy(at)).y += pace ? .03 * Math.abs(Math.sin(v.time * 5 + r.shift)) : 0; o.rotation.set(0, heading, 0); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix.premultiply(back)); }
    }
    for (const m of lights) m.instanceMatrix.needsUpdate = true;
  }
  private drop(id: string, group: T.Group) { group.removeFromParent(); group.traverse(n => { if (n instanceof T.Mesh) (n.material as T.Material).dispose(); }); this.bodies.delete(id); }
  dispose() {
    this.villages.dispose();
    for(const statue of this.monumental)statue.full.dispose();
    this.monumental=[];this.parked=[];
    for (const [id, b] of this.bodies) this.drop(id, b.group);
    this.still.traverse(m => { if (m instanceof T.Mesh) { if(m instanceof T.InstancedMesh)m.dispose(); m.geometry.dispose(); (m.material as T.Material).dispose(); } }); this.pole?.dispose(); this.quad.dispose(); this.root.removeFromParent();
  }
}
