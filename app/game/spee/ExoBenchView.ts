import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {TROPHY_WORKSHOP_TIMING as clock, type TrophyWorkshopInput, type TrophyWorkshopState} from '../systems/trophyWorkshop';
import {bend, poses} from './ExoBannedView';
import {shapeOf} from './ExoRitesView';
import {createHunter} from './models';
import {spatialHash} from './exoTerrain';
import {hold} from './yautjaHunter';
import {reachTo} from './yautjaReach';
import type {Piece} from './exoRites';

/** What the mini-game shows of itself: the piece, the kind of work, and its clock. */
export type BenchWork = {piece: Pick<Piece, 'id' | 'part' | 'state'>; step: 'clean' | 'prepare'; state: TrophyWorkshopState};
const {smoothstep, damp, lerp} = T.MathUtils, TOP = 1.02, way: Record<TrophyWorkshopInput, [number, number]> = {left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1], confirm: [0, 0]};
/** Size on the bench, and how each piece lies there. */
const lies: Record<Piece['part'], {scale: number; turn: [number, number, number]}> = {
  tooth: {scale: 2.6, turn: [0, 0, 1.45]}, claw: {scale: 2.7, turn: [0, 0, 1.45]}, horn: {scale: 1.45, turn: [.2, 0, 1.1]}, bone: {scale: 1.7, turn: [0, 0, 1.57]}, spine: {scale: 1.55, turn: [0, 0, 1.57]}, hide: {scale: 1.25, turn: [-1.5, 0, 0]},
};
const metal = (color: number, roughness = .45) => new T.MeshStandardMaterial({color, metalness: .8, roughness});
type Crumb = {mesh: number; cue: number; at: T.Vector3; v: T.Vector3; size: number; spin: number; loose: number; life: number};

/** The work itself: the hunter bent over the bench, the piece under its hands, each good gesture seen on the piece. */
export class ExoBenchView {
  readonly scene = new T.Scene(); readonly camera = new T.PerspectiveCamera(34, 1, .05, 20);
  private readonly hunter: T.Group; private readonly piece = new T.Group(); private readonly body: T.Mesh<T.BufferGeometry, T.MeshPhysicalMaterial>;
  private readonly dirt = new T.InstancedMesh(clump(), new T.MeshStandardMaterial({roughness: .34, flatShading: true}), 260); private readonly chips = new T.InstancedMesh(new T.TetrahedronGeometry(1), new T.MeshBasicMaterial(), 90);
  private readonly tool: T.Group; private readonly fittings: T.Object3D[] = []; private readonly lamp = new T.SpotLight(0xffdcae, 25, 5, .62, .7, 1.4); private readonly spark = new T.PointLight(0xffa050, 0, 1.6, 2);
  private crumbs: Crumb[] = []; private flying: {p: T.Vector3; v: T.Vector3; life: number; span: number; size: number; hot: boolean}[] = [];
  private cue = 0; private mistakes = 0; private swept = 9; private slipped = 9; private last: TrophyWorkshopInput = 'left'; private spin = 0; private time = 0; private rise = 0; private half = .12;
  private readonly at = new T.Vector3(0, TOP + .02, .02); private readonly gone = {value: new Array<number>(8).fill(0)}; private readonly o = new T.Object3D(); private readonly tone = new T.Color(); private readonly tip = new T.Vector3(); private env?: T.WebGLRenderTarget;
  constructor(readonly work: BenchWork, hunterId: Parameters<typeof createHunter>[1]) {
    const {scene} = this, part = work.piece.part, how = lies[part]; scene.background = new T.Color(0x0a0d0e); scene.fog = new T.Fog(0x0a0d0e, 2.6, 5.4);
    const top = new T.Mesh(new T.BoxGeometry(2.3, .1, .86), metal(0x3a3230, .62)), slab = new T.Mesh(new T.CylinderGeometry(.42, .46, .05, 8).scale(1.15, 1, .72), new T.MeshStandardMaterial({color: 0x3f3a36, roughness: .9})); top.position.y = TOP - .08; slab.position.set(0, TOP - .01, .02); slab.rotation.y = .39;
    // Clan metal behind: ribs, and one strip of low amber light.
    for (let i = -3; i <= 3; i++) { const rib = new T.Mesh(new T.CylinderGeometry(.11, .19, 3.4, 6), metal(0x2c2f2d, .55)); rib.position.set(i * .82, 1.6, -1.9 - .12 * (i % 2)); rib.rotation.z = -i * .035; scene.add(rib); }
    const strip = new T.Mesh(new T.BoxGeometry(5, .03, .03), new T.MeshBasicMaterial({color: 0xff7a2a})); strip.position.set(0, .72, -1.72); const wall = new T.Mesh(new T.PlaneGeometry(8, 5), metal(0x1b1e1d, .8)); wall.position.set(0, 1.8, -2.15);
    for (let i = 0; i < 4; i++) { const jar = new T.Mesh(new T.CylinderGeometry(.05, .058, .13 + .03 * (i % 2), 10), new T.MeshPhysicalMaterial({color: [0x5fae6a, 0xb5522a, 0x3a86a0, 0xc79a3a][i], roughness: .12, transparent: true, opacity: .72, emissive: [0x123a18, 0x3a1206, 0x062a3a, 0x3a2806][i]})); jar.position.set(-.86 + .13 * i, TOP + .05, -.24 + .04 * (i % 2)); jar.castShadow = true; const lid = new T.Mesh(new T.CylinderGeometry(.053, .053, .018, 10), metal(0x8a5f30, .35)); lid.position.y = .07 + .015 * (i % 2); jar.add(lid); scene.add(jar); }
    for (let i = 0; i < 3; i++) { const t = toolShape(i); t.position.set(.62 + .13 * i, TOP - .01, -.12); t.rotation.set(Math.PI / 2, 0, .2 - .12 * i); scene.add(t); }
    this.lamp.position.set(-.5, 2.35, .75); this.lamp.target.position.set(0, TOP + .06, 0); this.lamp.castShadow = true; this.lamp.shadow.mapSize.set(1024, 1024); this.lamp.shadow.bias = -.0006;
    const rim = new T.DirectionalLight(0x7fb8c8, 1.5); rim.position.set(1.8, 2.2, -1.6); const warm = new T.PointLight(0xff8436, 5, 4, 1.6); warm.position.set(0, .8, -1.5); scene.add(top, slab, strip, wall, this.lamp, this.lamp.target, rim, new T.HemisphereLight(0x7f949c, 0x3a2616, 1.25), warm, this.spark);
    this.hunter = createHunter(false, hunterId); this.hunter.position.set(0, 0, -.62); this.hunter.rotation.y = Math.PI; scene.add(this.hunter); hold(this.hunter, 1, true); hold(this.hunter, -1, false);
    this.tool = toolShape(work.step === 'clean' ? 0 : 1); scene.add(this.tool);
    const g = shapeOf(part).clone(); g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new T.Vector3()); g.translate(-c.x, -c.y, -c.z); g.scale(how.scale, how.scale, how.scale); g.rotateX(how.turn[0]).rotateZ(how.turn[2]); g.computeBoundingBox(); this.at.y -= g.boundingBox!.min.y * .92; this.half = T.MathUtils.clamp(g.boundingBox!.max.x * .8, .07, .24);
    this.body = new T.Mesh(g, new T.MeshPhysicalMaterial({vertexColors: true, roughness: .8, side: T.DoubleSide, clearcoat: 0})); if (work.step === 'clean') this.grime(g); this.body.castShadow = this.body.receiveShadow = true; this.piece.add(this.body); this.piece.position.copy(this.at); scene.add(this.piece);
    if (work.step === 'clean') this.soil(g); else this.fit(g, part);
    this.dirt.castShadow = true; this.dirt.frustumCulled = this.chips.frustumCulled = false; this.piece.add(this.dirt); scene.add(this.chips); this.dirt.count = this.crumbs.length;
    top.receiveShadow = slab.receiveShadow = true; this.camera.position.set(.16, 1.82, 1.42);
  }
  /** The film of blood and earth, share by share along the piece: each good gesture takes one away, with a ragged edge. */
  private grime(g: T.BufferGeometry) {
    const {min, max} = g.boundingBox!, n = this.work.state.sequence.length;
    this.body.material.onBeforeCompile = s => {
      Object.assign(s.uniforms, {gone: this.gone, span: {value: new T.Vector3(min.x, max.x - min.x, n)}});
      s.vertexShader = 'varying vec3 vRaw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRaw=position;');
      s.fragmentShader = `varying vec3 vRaw;uniform float gone[8];uniform vec3 span;
        float dust(vec3 p){vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);vec4 n=vec4(0.,57.,113.,170.)+dot(i,vec3(1.,57.,113.));
          #define H(x) fract(sin(x)*43758.5453)
          return mix(mix(mix(H(n.x),H(n.x+1.),u.x),mix(H(n.y),H(n.y+1.),u.x),u.y),mix(mix(H(n.z),H(n.z+1.),u.x),mix(H(n.w),H(n.w+1.),u.x),u.y),u.z);}
        ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float a=dust(vRaw*38.),b=dust(vRaw*140.),at=clamp((vRaw.x-span.x)/span.y+.16*(a-.5),0.,.999)*span.z,left=1.-gone[int(at)];
        float film=smoothstep(.18,.5,left*(.45+.75*a+.3*b)),pit=smoothstep(.62,.8,b)*.35*(1.-film);
        vec3 gore=mix(vec3(.13,.012,.01),vec3(.085,.05,.028),smoothstep(.35,.7,dust(vRaw*22.+9.)))*(.5+1.1*b);
        diffuseColor.rgb=mix(diffuseColor.rgb*(1.-pit),gore,film*.94);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,film);');
    };
  }
  /** Flesh, sinew and clay left on the piece: one share for each gesture. */
  private soil(g: T.BufferGeometry) {
    const p = g.attributes.position, cues = this.work.state.sequence.length, seed = p.count;
    for (let i = 0; i < 130; i++) { const h = (n: number) => spatialHash(i, n, seed, 91), k = Math.floor(h(1) * p.count); this.crumbs.push({mesh: i, cue: Math.min(cues - 1, Math.floor((p.getX(k) - g.boundingBox!.min.x) / (g.boundingBox!.max.x - g.boundingBox!.min.x) * cues)), at: new T.Vector3().fromBufferAttribute(p, k), v: new T.Vector3(), size: .005 + .013 * h(3) ** 2, spin: h(4) * 6, loose: 0, life: 1}); this.dirt.setColorAt(i, this.tone.setHex([0x4a0d0b, 0x34090a, 0x5c2a20, 0x241910, 0x6b4a32][Math.floor(h(5) * 5)]).multiplyScalar(.7 + .6 * h(6))); }
  }
  /** What the clan adds to a prize: turns of cord, bronze rings, studs. One for each gesture. */
  private fit(g: T.BufferGeometry, part: Piece['part']) {
    const p = g.attributes.position, {min, max} = g.boundingBox!, n = this.work.state.sequence.length, v = new T.Vector3(), flat = part === 'hide', wide = max.x - min.x;
    const slice = (x: number) => { const mid = new T.Vector3(), all: T.Vector3[] = []; for (let j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j); if (Math.abs(v.x - x) < wide * .06) all.push(v.clone()); } if (!all.length) all.push(new T.Vector3(x, 0, 0)); for (const q of all) mid.add(q); return {mid: mid.divideScalar(all.length), all}; };
    for (let i = 0; i < n; i++) {
      const x = lerp(min.x, max.x, flat ? (i + .5) / n : .1 + .6 * i / (n - 1)), {mid, all} = slice(x), along = slice(x + wide * .08).mid.sub(slice(x - wide * .08).mid).normalize(); let r = 0; for (const q of all) { q.sub(mid); r += q.addScaledVector(along, -q.dot(along)).length(); } r = Math.min(r / all.length, .07) + .004;
      const bronze = i % 2 === 0, o = flat ? new T.Mesh(new T.SphereGeometry(.014, 10, 8), metal(0xb07a3a, .3)) : new T.Mesh(new T.TorusGeometry(r, bronze ? .0065 : .0045, 8, 26), bronze ? metal(0xb07a3a, .3) : new T.MeshStandardMaterial({color: 0x4a2f1c, roughness: .9}));
      if (flat) mid.y = max.y; else o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), along); if (!bronze && !flat) for (const s of [-1, 1]) { const two = o.clone(); two.quaternion.identity(); two.position.set(0, 0, s * .009); o.add(two); }
      o.position.copy(mid); o.visible = false; o.castShadow = true; o.userData.home = mid; this.fittings.push(o); this.piece.add(o);
    }
  }
  private throwChips(n: number, hot: boolean, d: [number, number]) { for (let i = 0; i < n && this.flying.length < 90; i++) { const h = (k: number) => spatialHash(i, k, Math.floor(this.time * 997), 13); this.flying.push({p: this.tip.clone(), v: new T.Vector3(d[0] * .9 + (h(1) - .5) * 1.3, .5 + h(2) * 1.1 + d[1] * .3, .5 * h(3)), life: .35 + .5 * h(4), span: .85, size: hot ? .0045 : .006 + .006 * h(5), hot}); } }
  /** One picture of the work, from the clock of the mini-game. */
  update(work: BenchWork, dt: number, still: boolean) {
    const {state} = work, playing = state.status === 'playing' && state.phase === 'cue', done = state.status === 'success', now = state.sequence[Math.min(state.cueIndex, state.sequence.length - 1)], {at} = this; this.time += dt; this.swept += dt; this.slipped += dt;
    if (state.cueIndex < this.cue || state.phase === 'ready' && this.cue) this.reset();
    if (state.mistakes > this.mistakes) { this.slipped = 0; this.throwChips(still ? 4 : 14, true, way[now]); }
    if (state.cueIndex > this.cue) { const good = state.mistakes === this.mistakes; this.last = state.sequence[this.cue]; if (good) { this.swept = 0; this.free(this.cue, way[this.last]); this.throwChips(still ? 5 : work.step === 'clean' ? 16 : 20, work.step === 'prepare', way[this.last]); } this.cue = state.cueIndex; }
    this.mistakes = state.mistakes;
    const share = done ? 1 : this.cue / state.sequence.length, m = this.body.material, clean = work.step === 'clean';
    m.color.setRGB(clean ? .84 : lerp(.84, 1.02, share), clean ? .78 : lerp(.78, .98, share), clean ? .68 : lerp(.68, .9, share)); for (let i = 0; i < 8; i++) this.gone.value[i] = damp(this.gone.value[i], Number(i < this.cue || done), 7, dt); m.roughness = clean ? lerp(.5, .72, share) : lerp(.7, .26, share); m.clearcoat = clean ? 0 : .75 * share;
    // The tool is drawn back while the mark runs, then crosses the piece with the key.
    const aim = playing ? now : this.last, [dx, dy] = this.swept < .3 ? way[this.last] : way[aim], ready = playing ? smoothstep(state.cueElapsedSeconds, 0, clock.perfectHitSeconds) : 0, across = this.swept < .3 ? smoothstep(this.swept, 0, .2) * 2 - 1 : -ready, press = this.swept < .3 ? 1 : 0, slip = Math.exp(-this.slipped * 7) * Math.sin(this.slipped * 60) * .03, tap = aim === 'confirm' || this.swept < .3 && this.last === 'confirm';
    const reach = .17, x = dx * across * reach + slip, z = -dy * across * reach * .55, y = tap ? .05 + .16 * ready * (1 - press) - .03 * press : .05 + .035 * ready * (1 - press) + (playing || press ? 0 : .12);
    this.tip.set(damp(this.tip.x, at.x + x, 26, dt), damp(this.tip.y || at.y + y, at.y + y, 26, dt), damp(this.tip.z, at.z + .03 + z, 26, dt));
    this.spin = damp(this.spin, state.cueIndex * .5, 5, dt); this.rise = damp(this.rise, Number(done), 2.4, dt);
    this.piece.rotation.set(.16 * Math.sin(this.spin * 1.7) + this.rise * .1, .22 * Math.sin(this.spin) + this.rise * Math.sin(this.time * .7) * .5, 0); if (this.work.piece.part === 'hide') this.piece.rotation.set(.9 * this.rise, 0, 0); this.piece.position.set(at.x + slip * .6, at.y + .2 * this.rise, at.z + .02 * this.rise);
    const trunk = this.hunter.children[0]; bend(trunk, {...poses.rest, lean: -.4 + .26 * this.rise + .012 * Math.sin(this.time * 1.7), head: -.42 + .2 * this.rise, twist: .05 * this.tip.x}, 0, this.time);
    // Its right hand is on our left: the bench is seen from the other side.
    const local = (v: T.Vector3): [number, number, number] => [-v.x, v.y, -(v.z - this.hunter.position.z)], grip = this.tip.clone().add(new T.Vector3(-.09, .13, -.1)); 
    // Once done, the tool lies on the bench and both hands lift the piece to the light.
    const held = this.half, up = this.rise, take = new T.Vector3(-held, at.y + .2 * up - .02, at.z - .03), palm = grip.clone().lerp(take, up); reachTo(trunk, 1, ...local(palm)); reachTo(trunk, -1, ...local(new T.Vector3(lerp(Math.min(.19, held + .02) - .02 * press, held, up), at.y + .035 + .165 * up, lerp(-.06, at.z - .03, up)))); if (up > .04) { this.tool.position.set(-.5, TOP + .01, .2); this.tool.rotation.set(Math.PI / 2, 0, .7); }
    else {
    this.tool.position.copy(grip).lerp(this.tip, .32); this.tool.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), this.tip.clone().sub(grip).normalize()); }
    this.settle(dt, share); this.spark.position.copy(this.tip); this.spark.intensity = damp(this.spark.intensity, 0, 9, dt);
    // The eye leans in with the work.
    const c = this.camera, drift = still ? 0 : .012 * Math.sin(this.time * .6); c.position.set(.2 + drift, 1.8 - .1 * share, 1.36 - .16 * share + .12 * this.rise); c.lookAt(0, 1.13 + .15 * this.rise, -.1);
  }
  private free(cue: number, d: [number, number]) {
    for (const b of this.crumbs) if (b.cue === cue && !b.loose) { b.loose = .001; b.v.set(d[0] * (.35 + .5 * spatialHash(b.mesh, 8, 1, 3)), .35 + .7 * spatialHash(b.mesh, 9, 1, 3) + d[1] * .3, .3 * spatialHash(b.mesh, 10, 1, 3)); }
    const f = this.fittings[cue]; if (f) { f.visible = true; f.userData.fall = 0; this.spark.intensity = 3.2; }
  }
  private settle(dt: number, share: number) {
    const {o} = this;
    this.crumbs.forEach((b, i) => {
      // Behind the first gestures, what remains is thinner.
      if (b.loose) { b.loose += dt; b.v.y -= 5.5 * dt; b.at.addScaledVector(b.v, dt); if (b.at.y < -.12) { b.at.y = -.12; b.v.multiplyScalar(.2); } b.life = Math.max(0, 1 - b.loose / 1.6); }
      o.position.copy(b.at); o.rotation.set(b.spin, b.spin * 2 + b.loose * 5, b.loose * 7); const s = share >= 1 && !b.loose ? 0 : b.size * Math.min(1, b.life * 2.4); o.scale.set(s, s * .4, s * 1.5); o.updateMatrix(); this.dirt.setMatrixAt(i, o.matrix);
    }); this.dirt.instanceMatrix.needsUpdate = true;
    for (const f of this.fittings) if (f.visible && f.userData.fall < 1) { f.userData.fall = Math.min(1, f.userData.fall + dt * 6); const k = f.userData.fall ** 2; f.position.copy(f.userData.home).add(new T.Vector3(0, .16 * (1 - k), 0)); f.scale.setScalar(1 + .7 * (1 - k)); }
    this.flying = this.flying.filter(f => (f.life -= dt) > 0); this.chips.count = this.flying.length;
    this.flying.forEach((f, i) => { f.v.y -= 6 * dt; f.p.addScaledVector(f.v, dt); if (f.p.y < TOP + .02) { f.p.y = TOP + .02; f.v.multiplyScalar(.3); } o.position.copy(f.p); o.rotation.set(f.life * 20, i, 0); o.scale.setScalar(f.size * Math.min(1, f.life * 5)); o.updateMatrix(); this.chips.setMatrixAt(i, o.matrix); this.chips.setColorAt(i, f.hot ? this.tone.setRGB(3.2, 1.5, .45) : this.tone.setHex(0xb59a78)); }); this.chips.instanceMatrix.needsUpdate = true; if (this.chips.instanceColor) this.chips.instanceColor.needsUpdate = true;
  }
  private reset() { this.cue = this.mistakes = 0; this.swept = this.slipped = 9; const p = this.body.geometry.attributes.position; for (const b of this.crumbs) { b.loose = 0; b.life = 1; b.v.set(0, 0, 0); b.at.fromBufferAttribute(p, Math.floor(spatialHash(b.mesh, 1, p.count, 91) * p.count)); } for (const f of this.fittings) f.visible = false; }
  render(renderer: T.WebGLRenderer) {
    if (!this.env) { const p = new T.PMREMGenerator(renderer), room = new RoomEnvironment(); this.env = p.fromScene(room, .04); p.dispose(); room.dispose(); this.scene.environment = this.env.texture; this.scene.environmentIntensity = .22; }
    const size = renderer.getSize(new T.Vector2()), aspect = size.x / size.y; if (this.camera.aspect !== aspect) { this.camera.aspect = aspect; this.camera.fov = aspect < 1 ? 54 : 39; this.camera.updateProjectionMatrix(); }
    const old = {map: renderer.toneMapping, expose: renderer.toneMappingExposure, shadow: renderer.shadowMap.enabled}; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.shadowMap.enabled = true;
    try { renderer.render(this.scene, this.camera); } finally { renderer.toneMapping = old.map; renderer.toneMappingExposure = old.expose; renderer.shadowMap.enabled = old.shadow; }
  }
  dispose() { this.env?.dispose(); this.lamp.shadow.map?.dispose(); this.scene.traverse(m => { if (m instanceof T.Mesh) { if (!m.userData.shared) m.geometry.dispose(); for (const x of [m.material].flat()) x.dispose(); } }); this.scene.clear(); }
}
/** A torn lump, never a ball. */
function clump() { const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = .78 + .4 * spatialHash(Math.round(p.getX(i) * 50), Math.round(p.getY(i) * 50), Math.round(p.getZ(i) * 50), 3); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; }
/** Scraper with a hooked edge, setting stylus, hammer. Tip down, 26 cm. */
function toolShape(kind: number) {
  const g = new T.Group(), grip = new T.Mesh(new T.CylinderGeometry(.013, .016, .13, 8).translate(0, .06, 0), new T.MeshStandardMaterial({color: 0x3b2a20, roughness: .85})), ring = new T.Mesh(new T.TorusGeometry(.016, .004, 6, 14).rotateX(Math.PI / 2).translate(0, -.006, 0), metal(0xb07a3a, .3)); g.add(grip, ring);
  if (kind === 0) { const s = new T.Shape(); s.moveTo(-.008, 0); s.lineTo(.01, 0); s.quadraticCurveTo(.034, -.06, .004, -.125); s.quadraticCurveTo(.008, -.06, -.008, 0); g.add(new T.Mesh(new T.ExtrudeGeometry(s, {depth: .003, bevelEnabled: true, bevelSize: .0015, bevelThickness: .0015, bevelSegments: 1}), metal(0xb9c2c6, .22))); }
  else if (kind === 1) g.add(new T.Mesh(new T.CylinderGeometry(.009, .0025, .12, 8).translate(0, -.066, 0), metal(0x9aa6aa, .25)), new T.Mesh(new T.SphereGeometry(.0045, 8, 6).translate(0, -.127, 0), new T.MeshBasicMaterial({color: 0xff8a3c})));
  else g.add(new T.Mesh(new T.CylinderGeometry(.02, .02, .075, 8).rotateZ(Math.PI / 2).translate(0, -.03, 0), metal(0x7d7a74, .4)));
  g.traverse(m => { m.castShadow = true; }); return g;
}
