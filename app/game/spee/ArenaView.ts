import * as T from 'three';
import {alignFrame, type ExoChart} from './ExoGround';
import {ExoBannedView, type BannedFrame} from './ExoBannedView';
import {noise, upright} from './ExoCampView';
import {CUBE} from './arenaBodies';
import {GuestActors} from './GuestActors';
import {guestOf} from './guestPath';
import {CaptiveHallView} from './CaptiveHallView';
import {PyramidView} from './PyramidView';
import {ARENA_EVENTS, ARENA_RIVALS, arenaTuning, beaten, clockLeft, trapAt} from './exoArena';
import {ARENA, reserveRoll} from './exoReserve';
import type {ArenaScene} from './exoArenaSession';

import {pitPortrait} from './localMedia';
const {damp, clamp} = T.MathUtils, {trap} = arenaTuning;
/** Fires that never go out: along the wall, at the gates, around the training ring. */
export const BOWLS: readonly [x: number, z: number, y: number][] = [
  ...[80, 100, 260, 280].map((d): [number, number, number] => [36.5 * Math.sin(d * Math.PI / 180), -36.5 * Math.cos(d * Math.PI / 180), 0]),
  ...[-12.5, 12.5].map((x): [number, number, number] => [x, -23.4, 5.2]), [-47.5, 9.5, 0], [-47.5, -9.5, 0], [-9.6, 105, 0], [9.6, 105, 0], [-116, -9, 0], [-116, 5, 0],
];
export const fire = (time: {value: number}) => new T.ShaderMaterial({
  uniforms: {time, size: {value: new T.Vector2(1, 1)}, seed: {value: 0}, power: {value: 1}}, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: upright,
  fragmentShader: `varying vec2 at;uniform float time,seed,power;${noise}
    void main(){float y=at.y,x=(at.x-.5)*2.,t=time+seed*7.;x+=(soft(vec2(y*2.6-t*1.7,t*.6+seed))-.5)*y*1.2;
      float n=soft(vec2(x*3.+seed,y*3.4-t*2.8))*.6+soft(vec2(x*7.,y*7.-t*4.6))*.4,body=1.-smoothstep(.1,.74,abs(x)/(1.06-y)+y*.5-n*.45),k=clamp(body*(1.2-y)*1.5,0.,1.)*power;
      gl_FragColor=vec4(mix(vec3(1.,.16,.01),vec3(1.,.78,.34),smoothstep(.45,1.,k))*k*1.3,k);}`,
});

/** What lives in the arena: the fighters, the faces of the cube, the sand of the hourglass, the fire of the floor. The stone is
 * drawn with the other works of the country. */
export class ArenaView {
  readonly root = new T.Group();
  private readonly frame = new T.Group();
  private readonly fighters = new Map<string, ExoBannedView>();
  private readonly time = {value: 0};
  private readonly quad = new T.PlaneGeometry(1, 1);
  private readonly bowls = BOWLS.map(([x, z, y], i) => { const m = new T.Mesh(this.quad, fire(this.time)); m.position.set(x, y + 1.6, z); m.material.uniforms.size.value.set(1.15, 1.9); m.material.uniforms.seed.value = i * 1.7; m.frustumCulled = false; m.renderOrder = 3; return m; });
  private readonly jets = Array.from({length: 13}, (_, i) => { const m = new T.Mesh(this.quad, fire(this.time)), a = i * 2.4, d = Math.sqrt(i / 13) * (trap.radiusM - .35); m.position.set(Math.sin(a) * d, .02, Math.cos(a) * d); m.material.uniforms.seed.value = i; m.frustumCulled = false; m.renderOrder = 3; return m; });
  private readonly pit = new T.Group();
  private readonly ember = new T.Mesh(new T.CircleGeometry(trap.radiusM, 40).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: {time: this.time, k: {value: 0}}, transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: 'varying vec2 at;void main(){at=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 at;uniform float time,k;${noise}
      void main(){float d=length(at)/${trap.radiusM.toFixed(2)},n=soft(at*2.6+time*.7),edge=smoothstep(.86,.97,d)*(1.-smoothstep(.98,1.,d));
        float b=k*(.25+.5*n+.2*sin(time*11.))*(1.-.4*d)+edge*(.5+.5*k);gl_FragColor=vec4(mix(vec3(.9,.09,.01),vec3(1.,.5,.12),b)*b*1.5,1.);}`}));
  private readonly lamp = new T.PointLight(0xff6a22, 0, 26, 1.7);
  private readonly canvas = typeof document === 'undefined' ? null : Object.assign(document.createElement('canvas'), {width: 768, height: 768});
  private readonly map = this.canvas ? new T.CanvasTexture(this.canvas) : new T.Texture();
  private readonly glass = new T.MeshBasicMaterial({map: this.map, color: 0xb8a690});
  private readonly faces = new Map<string, HTMLImageElement | null>();
  private readonly upper: T.Mesh; private readonly lower: T.Mesh; private readonly thread: T.Mesh;
  private readonly guests=new GuestActors();
  private readonly hall = new CaptiveHallView();
  private readonly pyramid = new PyramidView();
  private shown = '';
  private cheer = .28;
  constructor() {
    this.map.colorSpace = T.SRGBColorSpace; this.map.anisotropy = 4;
    const S = CUBE.half, plane = new T.PlaneGeometry(2 * S - .3, 2 * S - .3), y = CUBE.y;
    for (let i = 0; i < 4; i++) { const m = new T.Mesh(plane, this.glass), a = i * Math.PI / 2; m.position.set(Math.sin(a) * (S - .06), y, Math.cos(a) * (S - .06)); m.rotation.y = a; this.frame.add(m); }
    // Two bulbs, the sand of each, and the thread between them.
    const y0 = y + S + .55, H = CUBE.glass, half = H / 2, bulb = (s: number) => [[.02, half], [.05, half + s * .06], [.34, half + s * .4], [.66, half + s * .85], [.7, half + s * 1.12], [.58, half + s * (half - .12)]].map(([r, v]) => new T.Vector2(r, v));
    const shell = new T.MeshStandardMaterial({color: 0xd8c3a2, roughness: .08, metalness: .1, transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false}), sand = new T.MeshLambertMaterial({color: 0xe7a657, emissive: 0x5a2a0a});
    for (const s of [1, -1]) { const m = new T.Mesh(new T.LatheGeometry(bulb(s), 26), shell); m.position.y = y0; m.renderOrder = 2; this.frame.add(m); }
    this.upper = new T.Mesh(new T.LatheGeometry([[.02, 0], [.32, .36], [.62, .82], [.02, .8]].map(([r, v]) => new T.Vector2(r, v)), 22), sand); this.upper.position.y = y0 + half + .04;
    this.lower = new T.Mesh(new T.LatheGeometry([[.6, 0], [.56, .3], [.02, .78]].map(([r, v]) => new T.Vector2(r, v)), 22), sand); this.lower.position.y = y0 + .14;
    this.thread = new T.Mesh(new T.CylinderGeometry(.018, .025, half - .1, 6), sand); this.thread.position.y = y0 + half / 2 + .1;
    this.frame.add(this.upper, this.lower, this.thread, ...this.bowls, this.pit); this.pit.add(this.ember, ...this.jets, this.lamp); this.lamp.position.y = 1.6; this.pit.visible = false;
    this.root.add(this.frame, this.hall.root, this.pyramid.root,this.guests.root); this.root.visible = false;
  }
  /** Whether the stands shout: read by whoever moves the crowd. */
  get noise() { return this.root.visible ? this.cheer : .28; }
  private face(id: string) {
    if (this.faces.has(id)) return this.faces.get(id);
    this.faces.set(id, null);
    if (typeof Image !== 'undefined'&&pitPortrait(id)) { const image = new Image(); image.onload = () => { this.faces.set(id, image); this.shown = ''; }; image.src = pitPortrait(id); }
    return null;
  }
  /** Five fighters of the rank and the sign of the challenger. Those already beaten go dark. */
  private paint(s: ArenaScene) {
    const next = ARENA_EVENTS[Math.min(s.register.won, ARENA_EVENTS.length - 1)], tier = s.bout ? s.bout.line.tier : next.tier, now = new Set(s.bout?.foes.filter(f => f.leaving === undefined).map(f => f.id)), key = [tier, s.register.won, [...now].join()].join('/');
    if (this.shown === key || !this.canvas) return; this.shown = key;
    const g = this.canvas.getContext('2d')!, w = 256, h = 384; g.fillStyle = '#0b0807'; g.fillRect(0, 0, 768, 768);
    ARENA_RIVALS.slice(tier * 5, tier * 5 + 5).map(r => r.id).concat('').forEach((id, i) => {
      const x = i % 3 * w, y = Math.floor(i / 3) * h, image = id ? this.face(id) : null, lost = !!id && beaten(s.register, id), hot = now.has(id) || !id;
      const back = g.createLinearGradient(0, y, 0, y + h); back.addColorStop(0, hot ? '#7a2d12' : '#33241a'); back.addColorStop(1, '#120c09'); g.fillStyle = back; g.fillRect(x + 7, y + 7, w - 14, h - 14);
      if (image) { const k = Math.max((w - 14) / image.width, (h - 14) / image.height); g.save(); g.beginPath(); g.rect(x + 7, y + 7, w - 14, h - 14); g.clip(); if (lost && !hot) g.filter = 'grayscale(1) brightness(.35)'; g.drawImage(image, x + w / 2 - image.width * k / 2, y + h / 2 - image.height * k / 2, image.width * k, image.height * k); g.restore(); }
      else { const roll = reserveRoll(i * 53 + tier * 7 + (id ? 1 : 400)); g.strokeStyle = lost && !hot ? '#3c2a1e' : '#ff9a4e'; g.lineWidth = 11; for (let q = 0; q < 9; q++) { const a = Math.floor(roll() * 4) * Math.PI / 4, u = x + w * (.3 + .2 * (q % 3)), v = y + h * (.28 + .22 * Math.floor(q / 3)), l = 14 + 22 * roll(); g.beginPath(); g.moveTo(u - Math.cos(a) * l, v - Math.sin(a) * l); g.lineTo(u + Math.cos(a) * l, v + Math.sin(a) * l); g.stroke(); } }
      if (lost && !hot) { g.strokeStyle = '#8c2b14'; g.lineWidth = 9; g.beginPath(); g.moveTo(x + 40, y + h - 50); g.lineTo(x + w - 40, y + 50); g.stroke(); }
      g.strokeStyle = hot ? '#ffb060' : '#5a4433'; g.lineWidth = hot ? 8 : 4; g.strokeRect(x + 7, y + 7, w - 14, h - 14);
    });
    this.map.needsUpdate = true;
  }
  update(s: ArenaScene | null | undefined, chart: ExoChart, v: BannedFrame, still: boolean) {
    this.root.visible = !!s;
    const seen = new Set(s?.bout?.foes.filter(f => !f.gone).map(f => f.id!) ?? []); if (s?.idle && !seen.has(s.idle.id!)) seen.add(s.idle.id!);
    for (const [id, view] of this.fighters) if (!seen.has(id)) { view.update(null, v); this.root.remove(view.root); view.dispose(); this.fighters.delete(id); }
    if (!s) return;
    this.time.value = still ? 3 : v.time; this.cheer = damp(this.cheer, s.bout?.cheer ?? .28, 5, v.dt);
    alignFrame(s.country.point(0, 0), chart, this.frame.matrix); this.frame.matrix.decompose(this.frame.position, this.frame.quaternion, this.frame.scale); const floor = v.at(s.country.point(0, 0)).y; this.frame.position.y = floor;
    this.bowls.forEach((m, i) => { const [x, z, y] = BOWLS[i]; m.position.y = v.at(s.country.point(x, z)).y - floor + y + 1.6; });
    this.paint(s); this.hall.update(s.country,v,still,s.guests);this.guests.update(s,v,still); this.pyramid.update(s.country, v, still);
    const b = s.bout, whole = b?.line.kind === 'lesson' ? arenaTuning.training.seconds : b?.line.kind === 'melee' ? arenaTuning.meleeClockS : arenaTuning.clockS, left = b ? clamp(clockLeft(b) / whole, 0, 1) : 1;
    this.upper.scale.setScalar(Math.max(.02, Math.cbrt(left))); this.lower.scale.set(1, Math.max(.03, 1 - left), 1); this.thread.visible = !!b && b.phase === 'fight' && left > 0;
    const hot = b && trapAt(b); this.pit.visible = !!hot;
    if (hot) {
      const burn = hot.state === 'fire'; this.pit.position.set(hot.x, .1, hot.z); (this.ember.material as T.ShaderMaterial).uniforms.k.value = burn ? 1 : .15 + .7 * hot.k;
      const high = burn ? Math.min(1, hot.k * 7) * Math.min(1, (1 - hot.k) * 5) : 0; this.jets.forEach((m, i) => { m.visible = high > .02; m.material.uniforms.size.value.set(1.5, (2.3 + .9 * Math.sin(i * 2.1)) * high); m.material.uniforms.power.value = high; }); this.lamp.intensity = burn ? 150 * high : 22 * hot.k;
    } else this.lamp.intensity = 0;
    for (const f of [...b?.foes.filter(q => !q.gone) ?? [], ...s.idle && !b?.foes.some(q => q.id === s.idle!.id) ? [s.idle] : []]) {
      if(guestOf(f.id!))continue;
      let view = this.fighters.get(f.id!); if (!view) { view = new ExoBannedView(f.id!); this.fighters.set(f.id!, view); this.root.add(view.root); }
      view.update({foe: f, tick: f.tick + f.units}, v);
    }
  }
  dispose() {
    this.guests.dispose();this.hall.dispose(); this.pyramid.dispose(); for (const view of this.fighters.values()) view.dispose(); this.fighters.clear();
    this.frame.traverse(m => { if (m instanceof T.Mesh) { m.geometry.dispose(); (m.material as T.Material).dispose(); } }); this.map.dispose(); this.root.removeFromParent();
  }
}
/** Where the pieces of the ring stand, beside its works: read once by the view of the country. */
export type RingPiece = {name: string; at: [x: number, y: number, z: number]; turn: number; wide: number; reach: number; room: number; tone: number; shout?: number};
export function crowdSeats(): (RingPiece & {form: number})[] {
  const list: (RingPiece & {form: number})[] = [], roll = reserveRoll(2207);
  for (const w of ARENA.works) if (w.kind === 'tier') {
    const r = w.ring![2] + .32, step = 4.3 / r, a0 = w.from! * Math.PI / 180 + step * .6, a1 = w.to! * Math.PI / 180 - step * .6, n = Math.floor((a1 - a0) / step);
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n, x = Math.sin(a) * r, z = -Math.cos(a) * r; if (Math.abs(x) < 9.4 && z < 0 || roll() < .07) continue;
      list.push({form: Math.floor(roll() * 5), name: '', at: [x, w.h! + .06, z], turn: Math.PI - a, wide: 2.6, reach: 9, room: 150, tone: .74 + .4 * roll(), shout: roll() * 6.3});
    }
  }
  return list.map(p => ({...p, name: 'gradin/' + p.form}));
}
