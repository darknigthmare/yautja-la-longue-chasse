import * as T from 'three';
import {alignFrame, type ExoChart} from './ExoGround';
import {ExoBannedView, type BannedFrame} from './ExoBannedView';
import {noise, upright as facing} from './ExoCampView';
import {fire} from './ArenaView';
import {warPiece, type WarPiece} from './warPieces';
import {warMatter} from './WarField';
import {battleFlat, battlePoint, battleStep, battleWorks, type Battle} from './exoWarBattle';
import {warData} from './exoWar';
import type {BannedFoe} from './exoBanned';
import type {ExoPoint} from './exoTerrain';

const POSTS = 28, {holds, duelRingM} = warData, PLUMB = new Set<WarPiece>(['tower', 'arch', 'shelter', 'banner', 'beacon']);
type Work = {form: WarPiece; mesh: T.Mesh; at: ExoPoint; x: number; z: number; sink: number; turn: T.Quaternion; mark: number; lost: boolean; burn?: T.Group};
const e = new T.Euler(), q = new T.Quaternion(), q1 = new T.Quaternion(), m = new T.Matrix4(), one = new T.Vector3(1, 1, 1);

/** Ground kept free of plants: the place and each of its works. */
export const warClearings = (b: Battle | null | undefined) => !b || b.kind === 'hunt' ? [] : [{lat: b.site.lat, lon: b.site.lon, clear: 27}, ...battleWorks(b).map(([, x, z]) => ({...battlePoint(b, [x as number, z as number]), clear: 5}))];
/** The battle as it stands on the ground: works, banners, convoy, those who fight and those who wait. */
export class ExoWarView {
  readonly root = new T.Group();
  private readonly fighters = new Map<string, ExoBannedView>();
  private readonly shapes = new Map<string, T.BufferGeometry>();
  private readonly skin = warMatter({grain: 9, bump: .55, rough: .74, sculpted: true, still: true});
  private readonly time = {value: 0};
  private readonly flame = new T.PlaneGeometry(1, 1);
  private readonly smoke = new T.ShaderMaterial({
    uniforms: {time: this.time, size: {value: new T.Vector2(15, 46)}, power: {value: .8}}, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: facing, fragmentShader: `varying vec2 at;uniform float time,power;${noise}
      void main(){float y=at.y,x=(at.x-.5)*2.-.3*y*y;x+=(soft(vec2(y*5.-time*.16,7.))-.5)*.8*(y+.05);float wide=.1+.62*pow(y,.8);
        float n=soft(vec2(x*3./wide*.3+3.,y*11.-time*.5))*.55+soft(vec2(x*8.,y*25.-time*.9))*.3+soft(vec2(x*17.,y*52.-time*1.4))*.15;
        float k=(1.-smoothstep(0.,1.,abs(x)/wide+.5*(.5-soft(vec2(x*9.,y*21.-time*.5)))))*smoothstep(.22,.68,n+.1)*smoothstep(0.,.05,y)*pow(1.-y,1.1);
        gl_FragColor=vec4(vec3(.035,.032,.03)+vec3(.5,.16,.03)*pow(1.-y,9.)*n,k*power);}`,
  });
  /** Small lamps around a place to hold, or around the ground of a duel. */
  private readonly stakes = new T.InstancedMesh(new T.CylinderGeometry(.02, .035, .5, 6).translate(0, .25, 0), new T.MeshStandardMaterial({color: 0x6d5233, roughness: .6, metalness: .3}), POSTS);
  private readonly lamps = new T.InstancedMesh(new T.SphereGeometry(.055, 10, 8).translate(0, .54, 0), new T.MeshBasicMaterial({color: 0xffa640, toneMapped: false}), POSTS);
  private works: Work[] = [];
  private sled?: T.Mesh;
  private key = '';
  /** Whose seal the banners bear. */
  clan = '';
  private circle = '';
  private ring: ExoPoint[] = [];

  constructor() { for (const o of [this.stakes, this.lamps]) { o.frustumCulled = false; o.count = 0; this.root.add(o); } this.stakes.castShadow = true; this.root.visible = false; }

  private shape(form: WarPiece, hue = 0, ours = false, on = true) {
    const key = [form, form === 'banner' ? hue.toFixed(2) + ours + this.clan : '', on].join('/'); let g = this.shapes.get(key);
    if (!g) { g = warPiece(form, {hue, ours, on, clan: this.clan}); this.shapes.set(key, g); } return g;
  }
  private raise(form: WarPiece, b: Battle, ours = false) { const o = new T.Mesh(this.shape(form, b.hue, ours), this.skin); o.name = 'guerre-' + form; o.castShadow = o.receiveShadow = true; this.root.add(o); return o; }
  private build(b: Battle, high: (p: ExoPoint) => number) {
    this.clear();
    const place = ([form, x, z, turn]: readonly [string, number, number, number], ours = false) => {
      const at = battlePoint(b, [x, z]), [w, d] = (warData.solid as unknown as Record<string, number[]>)[form] ?? [0, 0], spot = (u: number, v: number) => high(battlePoint(b, [x + u * Math.cos(turn) + v * Math.sin(turn), z - u * Math.sin(turn) + v * Math.cos(turn)])), here = high(at);
      const wide = Math.max(.6, w), deep = Math.max(.6, d), l = spot(-wide, 0), r = spot(wide, 0), f = spot(0, deep), k = spot(0, -deep), plumb = PLUMB.has(form as WarPiece);
      // Low works follow the slope; tall ones stand straight, their feet in the ground on the high side.
      const roll = plumb ? 0 : T.MathUtils.clamp(Math.atan2(r - l, 2 * wide), -.3, .3), pitch = plumb ? 0 : T.MathUtils.clamp(Math.atan2(k - f, 2 * deep), -.3, .3);
      const sink = plumb ? Math.min(l, r, f, k, here) - here : (l + r + f + k) / 4 - here;
      const mark = b.marks.findIndex(o => o.kind === 'work' && Math.hypot(...flat(b, o.at, x, z)) < 1.5);
      this.works.push({form: form as WarPiece, mesh: this.raise(form as WarPiece, b, ours), at, x, z, sink: sink - .04, turn: new T.Quaternion().setFromEuler(e.set(pitch, turn, roll, 'YXZ')), mark, lost: false});
    };
    for (const w of battleWorks(b)) place(w as unknown as [string, number, number, number]);
    // The clan's own colours behind the drop.
    const [x, z] = warData.layouts[b.kind].drop; for (const s of [-1, 1]) place(['banner', x + s * 4.5, z + 7, s * .2], true);
    if (b.sled) this.sled = this.raise('sled', b);
  }
  private clear() {
    for (const w of this.works) { w.mesh.removeFromParent(); w.burn?.removeFromParent(); } this.works = []; this.sled?.removeFromParent(); this.sled = undefined; this.circle = '';
  }
  private burning() {
    const g = new T.Group(); for (const [i, [x, z, w, h]] of [[-.7, .1, 2, 2.6], [.6, -.1, 2.3, 3.2], [0, .4, 1.6, 2]].entries()) { const f = fire(this.time); f.uniforms.size.value.set(w, h); f.uniforms.seed.value = i * 3.1; const o = new T.Mesh(this.flame, f); o.position.set(x, .5, z); o.frustumCulled = false; o.renderOrder = 3; g.add(o); }
    const s = new T.Mesh(this.flame, this.smoke); s.position.y = 1; s.frustumCulled = false; s.renderOrder = 2; const lamp = new T.PointLight(0xff7a2a, 42, 26, 1.8); lamp.position.y = 2; g.add(s, lamp); this.root.add(g); return g;
  }
  update(scene: {battle: Battle; clan: string} | null | undefined, chart: ExoChart, v: BannedFrame, high: (p: ExoPoint) => number) {
    const b = scene?.battle; this.root.visible = !!b; if (!b) { if (this.key) { this.clear(); for (const [, o] of this.fighters) { o.update(null, v); this.root.remove(o.root); o.dispose(); } this.fighters.clear(); this.key = ''; } return; }
    const key = [b.kind, b.site.lat, b.site.lon].join('/'); if (this.key !== key) { this.key = key; this.clan = scene!.clan; this.build(b, high); }
    this.time.value = v.time;
    // Every work was laid out around the site: the frame of the site carries them into the present map.
    alignFrame(b.site, chart, m); q.setFromRotationMatrix(m); q.multiply(q1.setFromAxisAngle(up, -b.site.heading));
    for (const w of this.works) {
      w.mesh.position.copy(v.at(w.at)); w.mesh.position.y += w.sink; w.mesh.quaternion.copy(q).multiply(w.turn);
      const done = w.mark >= 0 && b.marks[w.mark].done;
      if (done && !w.lost) { w.lost = true; if (w.form === 'relay') w.mesh.geometry = this.shape('relay', 0, false, false); else w.burn = this.burning(); }
      if (w.burn) { w.burn.position.copy(w.mesh.position); (w.burn.children[4] as T.PointLight).intensity = 36 + 9 * Math.sin(v.time * 11) + 6 * Math.sin(v.time * 23); }
    }
    if (this.sled && b.sled) { const to = v.at(b.sled.at); if (this.sled.position.distanceTo(to) > 5) this.sled.position.copy(to); else this.sled.position.lerp(to, 1 - Math.exp(-v.dt * 14)); this.sled.rotation.set(0, -v.yaw(b.sled.at, b.sled.heading), 0); }
    const step = battleStep(b).id, hold = b.over ? undefined : b.marks.find(o => o.kind === 'hold' && !o.done), centre = b.kind === 'duel' ? b.site : hold && step !== 'scan' ? hold.at : null, name = centre ? centre.lat + '/' + centre.lon : '';
    if (this.circle !== name) { this.circle = name; const [x, z] = centre ? flat(b, centre, 0, 0) : [0, 0], r = b.kind === 'duel' ? duelRingM : holds.radiusM; this.ring = centre ? Array.from({length: POSTS}, (_, i) => battlePoint(b, [x + r * Math.sin(i * 2 * Math.PI / POSTS), z - r * Math.cos(i * 2 * Math.PI / POSTS)])) : []; }
    this.ring.forEach((p, i) => { m.compose(v.at(p), q.identity(), one); this.stakes.setMatrixAt(i, m); this.lamps.setMatrixAt(i, m); });
    for (const o of [this.stakes, this.lamps]) { o.count = this.ring.length; o.instanceMatrix.needsUpdate = true; } if (hold && b.kind !== 'duel') (this.lamps.material as T.MeshBasicMaterial).color.setHSL(.09 + .2 * hold.k, 1, .5 + .1 * Math.sin(v.time * 5)); else (this.lamps.material as T.MeshBasicMaterial).color.setHex(0xffa640);
    this.people(b, v);
  }
  private people(b: Battle, v: BannedFrame) {
    const all: BannedFoe[] = [...b.foes, ...b.allies, ...b.still, ...b.hauler ? [b.hauler] : []], seen = new Set(all.map(f => f.id!));
    for (const [id, o] of this.fighters) if (!seen.has(id)) { o.update(null, v); this.root.remove(o.root); o.dispose(); this.fighters.delete(id); }
    // One new body a picture: a wave that comes in never holds the view back.
    let fresh = 0;
    for (const f of all.map(f => ({f, d: v.at(f.at).distanceTo(v.feet)})).sort((a, c) => a.d - c.d).map(o => o.f)) {
      let o = this.fighters.get(f.id!); if (!o) { if (fresh++) continue; o = new ExoBannedView(f.id!); this.fighters.set(f.id!, o); this.root.add(o.root); }
      o.update({foe: f, tick: f.tick + f.units}, v);
    }
  }
  dispose() {
    for (const o of this.fighters.values()) o.dispose(); this.fighters.clear(); this.clear(); for (const g of this.shapes.values()) g.dispose(); this.skin.dispose(); this.smoke.dispose(); this.flame.dispose();
    for (const o of [this.stakes, this.lamps]) { o.geometry.dispose(); (o.material as T.Material).dispose(); o.dispose(); } this.root.removeFromParent();
  }
}
const up = new T.Vector3(0, 1, 0);
/** From a point of the plan to a place, in metres. */
function flat(b: Battle, p: ExoPoint, x: number, z: number): [number, number] { const f = battleFlat(b, p); return [f.x - x, f.z - z]; }
