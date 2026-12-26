import * as T from 'three';
import {bend, poses, type Pose} from './ExoBannedView';
import {noise, upright} from './ExoCampView';
import type {ExoChart} from './ExoGround';
import {gauntletModel, glyph} from './ExoTechModels';
import {stand} from './ExoMountView';
import {missionLook, missionShip, missionTuning, sitePoint, type Site} from './exoMissions';
import type {MissionScene} from './exoMissionSession';
import {spatialHash, type ExoPoint} from './exoTerrain';
import {animateHunter} from './models';
import {torn} from './SpaceFindsView';
import {fleetShip, type FleetId} from './yautjaFleet';
import {become, hold, roar, yautja} from './yautjaHunter';

export type MissionFrame = {time: number; dt: number; chart: ExoChart; at: (p: ExoPoint) => T.Vector3; feet: T.Vector3; sun: T.Color; night: number; own?: string; still: boolean};
const {smoothstep, clamp, lerp} = T.MathUtils, DROPS = 190, BEADS = 760, PLATES = 54, RINGS = 14, SPOKES = 40, SCAR = 34;
const soft = {transparent: true, depthWrite: false} as const;
const mix = (a: Pose, b: Pose, k: number) => { const o = {...a}; for (const key of Object.keys(o) as (keyof Pose)[]) o[key] = lerp(a[key], b[key], k); return o; };
/** Sitting against nothing, one leg out, a hand on the wound. */
const HURT: Pose = {...poses.care, lean: -.12, head: -.12, rx: .62, ry: .5, rz: .05, re: 1.1, lx: .2, ly: 0, lz: -.34, le: .3};

/** One knee down beside the fallen, a hand on the mask. */
export function kneel(hunter: T.Group, k: number, time: number) { bend(hunter.children[0], mix(poses.rest, {...poses.care, lean: -.42, head: -.5, lx: 1.15, ly: 0, lz: .02, le: .25, rx: .5, re: .6}, k), 0, time); }
/** The place of an errand: a torn scout, a pod, luminous blood, and the one who bled. Built when the hunter comes near. */
export class ExoMissionView {
  readonly root = new T.Group();
  private readonly time = {value: 0};
  private readonly smoke = new T.ShaderMaterial({
    uniforms: {time: this.time, size: {value: new T.Vector2(20, 120)}, tint: {value: new T.Color(.2, .2, .2)}, power: {value: .7}, lean: {value: .3}}, ...soft, side: T.DoubleSide,
    vertexShader: upright, fragmentShader: `varying vec2 at;uniform float time,power,lean;uniform vec3 tint;${noise}
      void main(){float y=at.y,x=(at.x-.5)*2.-lean*y*y+.12*y;x+=(soft(vec2(y*5.-time*.1,7.))-.5)*.75*(y+.06)+(soft(vec2(y*17.-time*.33,at.x*3.))-.5)*.34*(y+.1);
        float wide=.09+.62*pow(y,.8),n=soft(vec2(x*2.6/wide*.3+3.,y*13.-time*.42))*.55+soft(vec2(x*7.,y*29.-time*.8))*.3+soft(vec2(x*16.,y*60.-time*1.3))*.15;
        float k=(1.-smoothstep(.0,1.,abs(x)/wide+.55*(.5-soft(vec2(x*9.,y*21.-time*.5)))))*smoothstep(.22,.68,n+.1)*smoothstep(0.,.03,y)*pow(1.-y,.9);
        gl_FragColor=vec4(tint*(.55+.75*n),k*power);}`,
  });
  private readonly fire = new T.ShaderMaterial({
    uniforms: {time: this.time, size: {value: new T.Vector2(3.4, 4.2)}}, ...soft, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: upright, fragmentShader: `varying vec2 at;uniform float time;${noise}
      void main(){float y=at.y,x=(at.x-.5)*2.;x+=(soft(vec2(y*3.-time*1.5,time*.5))-.5)*y*1.3;
        float n=soft(vec2(x*4.,y*4.-time*2.3))*.6+soft(vec2(x*9.,y*9.-time*4.))*.4,k=clamp((1.-smoothstep(.1,.8,abs(x)/(1.1-y)+y*.6-n*.5))*(1.2-y)*1.4,0.,1.)*smoothstep(0.,.16,y+.12*n-.05);
        gl_FragColor=vec4(mix(vec3(1.,.16,.01),vec3(1.,.72,.28),smoothstep(.55,1.,k*(.55+.6*n)))*k*.95,k);}`,
  });
  private readonly blood = new T.ShaderMaterial({
    uniforms: {power: {value: 1}}, ...soft, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'varying vec2 at;varying float seed;void main(){at=uv-.5;seed=instanceMatrix[3].x*.37+instanceMatrix[3].z*.61;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 at;varying float seed;uniform float power;${noise}
      void main(){float r=length(at)*2.,n=soft(at*7.+seed)*.6+soft(at*17.+seed*2.)*.4,k=1.-smoothstep(.5,.62,r+n*.55-.12);if(k<.02)discard;
        float wet=smoothstep(.3,.9,soft(at*11.+seed*3.));gl_FragColor=vec4(mix(vec3(.10,.42,.03),vec3(.42,1.,.12),wet)*power,k*.94);}`,
  });
  private readonly scar = new T.ShaderMaterial({
    uniforms: {time: this.time, ember: {value: 0}}, ...soft, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 at;uniform float ember,time;${noise}
      void main(){float r=length(at),n=soft(at*5.)*.5+soft(at*14.+9.)*.25+soft(at*47.)*.15+soft(at*131.)*.1,k=1.-smoothstep(.35,1.,r+(n-.5)*.75);
        float glow=ember*smoothstep(.6,.86,soft(at*150.)*.6+soft(at*61.+4.)*.4)*smoothstep(.45,.7,soft(at*9.+time*.05))*(1.-smoothstep(.1,.75,r));
        gl_FragColor=vec4(mix(vec3(.018,.016,.015)+.055*pow(n,2.),vec3(1.5,.28,.04),glow),k*.93);}`,
  });
  private readonly drops: T.InstancedMesh;
  /** What the grass caught on the way. */
  private readonly beads = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({color: 0x86ff2e}), BEADS);
  private readonly plates: T.InstancedMesh;
  private readonly ground = new T.Mesh(new T.BufferGeometry(), this.scar);
  private readonly quad = new T.PlaneGeometry(1, 1);
  private readonly column = new T.Mesh(this.quad, this.smoke);
  private readonly flames = [0, 1, 2].map(() => new T.Mesh(this.quad, this.fire));
  private readonly lamp: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  private readonly ghostly = new T.MeshPhongMaterial({color: 0, specular: 0, transparent: true, opacity: .5, fog: false});
  private readonly streak = new T.Mesh(new T.CylinderGeometry(.05, .05, 1, 6, 1, true).rotateX(Math.PI / 2), new T.MeshBasicMaterial({color: 0xff8a5c, ...soft, blending: T.AdditiveBlending, fog: false, toneMapped: false}));
  private readonly charge = gauntletModel();
  /** A stump of frame: the bracelet lies on it, in sight. */
  private readonly stump = new T.Mesh(new T.CylinderGeometry(.2, .36, .7, 6), new T.MeshStandardMaterial({color: 0x2c2a27, roughness: .58, metalness: .6}));
  private hull?: {key: string; root: T.Group; parts: T.Object3D[]};
  private body?: T.Group;
  private ghost?: T.Group;
  private laid = '';
  private chart?: ExoChart;
  private gait = 0;
  private spot?: T.Vector3;
  private readonly o = new T.Object3D();

  constructor() {
    // Light on the edges only: an image, not a body.
    this.ghostly.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float rim=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),1.5);
      outgoingLight=vec3(1.,.13,.04)*(.16+1.7*rim)*(.72+.28*sin(gl_FragCoord.y*1.9));diffuseColor.a=opacity*(.7+.9*rim);
      #include <opaque_fragment>`); };
    this.ghostly.customProgramCacheKey = () => 'mask-memory';
    this.drops = new T.InstancedMesh(this.quad.clone().rotateX(-Math.PI / 2), this.blood, DROPS);
    this.plates = new T.InstancedMesh(new T.BoxGeometry(1, .07, .7), new T.MeshStandardMaterial({color: 0x35332f, roughness: .62, metalness: .55}), PLATES);
    this.plates.castShadow = this.plates.receiveShadow = true;
    const uv: number[] = [], index: number[] = [];
    for (let i = 0; i <= RINGS; i++) for (let j = 0; j < SPOKES; j++) {
      const r = i / RINGS, a = j / SPOKES * 2 * Math.PI; uv.push(r * Math.cos(a), r * Math.sin(a));
      if (i) { const k = (j + 1) % SPOKES, a0 = (i - 1) * SPOKES; index.push(a0 + j, a0 + k, a0 + SPOKES + j, a0 + k, a0 + SPOKES + k, a0 + SPOKES + j); }
    }
    this.ground.geometry.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(uv.length / 2 * 3), 3)).setAttribute('uv', new T.Float32BufferAttribute(uv, 2)).setIndex(index);
    this.lamp = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)), new T.ShaderMaterial({uniforms: {size: {value: 30}, power: {value: 1}}, ...soft, blending: T.AdditiveBlending,
      vertexShader: 'uniform float size;void main(){vec4 o=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*o;gl_PointSize=clamp(size*26./-o.z,9.,size);}',
      fragmentShader: 'uniform float power;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),2.6);gl_FragColor=vec4(mix(vec3(1.,.12,.06),vec3(1.,.85,.8),g*g)*1.5,g*power);}'}));
    for (const m of [this.drops, this.beads, this.plates, this.ground, this.column, this.lamp, ...this.flames]) m.frustumCulled = false;
    this.column.renderOrder = 2; for (const f of this.flames) f.renderOrder = 3;
    this.charge.scale.setScalar(2); this.stump.castShadow = this.stump.receiveShadow = true; for (const s of this.charge.userData.signs as T.Mesh[]) s.userData.shared = true;
    this.root.add(this.ground, this.drops, this.beads, this.plates, this.column, ...this.flames, this.lamp, this.streak, this.charge, this.stump); this.root.visible = false;
  }

  /** The wreck or the pod, in the plan of the rules: x to the right, z behind. */
  private build(m: MissionScene['mission']) {
    const key = m.kind + '/' + m.n; if (this.hull?.key === key) return this.hull;
    this.strip();
    const root = new T.Group(), parts: T.Object3D[] = [];
    if (m.kind === 'wreck') for (const side of [-1, 1] as const) {
      const half = fleetShip(missionShip(m) as FleetId).root;
      half.traverse(n => {
        if (!(n instanceof T.Mesh)) return;
        n.castShadow = n.receiveShadow = true;
        // Only the torn metal is left: no light aboard.
        if (n.material instanceof T.MeshStandardMaterial) torn(n.material, side, -1.5, .1); else n.visible = false;
      });
      parts.push(half); root.add(half);
    } else {
      const pod = fleetShip('capsule').root; pod.traverse(n => { if (n instanceof T.Mesh) n.castShadow = n.receiveShadow = true; });
      parts.push(pod); root.add(pod);
    }
    this.root.add(root); return this.hull = {key, root, parts};
  }
  private strip() {
    const root = this.hull?.root; this.hull = undefined; if (!root) return; root.removeFromParent();
    root.traverse(n => { if (n instanceof T.Mesh) { n.geometry.dispose(); for (const m of [n.material].flat() as T.Material[]) m.dispose(); } });
  }

  /** Everything that lies on the ground is laid once for each chart. */
  private lay(s: MissionScene, v: MissionFrame) {
    const {mission: m, site, body} = s, wreck = m.kind === 'wreck', h = (k: number) => spatialHash(k, m.n, 7, 4111), {o} = this, radius = v.chart.terrain.radius;
    const yaw = -v.chart.yaw(site, site.heading), c = v.at(site), local = (x: number, z: number) => v.at(sitePoint(site, [x, z], radius));
    const p = this.ground.geometry.attributes.position as T.BufferAttribute, uv = this.ground.geometry.attributes.uv, wide = wreck ? SCAR : 5.5;
    for (let i = 0; i < p.count; i++) {
      const x = uv.getX(i) * wide * (wreck ? .72 : 1), z = uv.getY(i) * wide, X = c.x + x * Math.cos(yaw) + z * Math.sin(yaw), Z = c.z - x * Math.sin(yaw) + z * Math.cos(yaw);
      p.setXYZ(i, X, v.chart.surface(X, Z) + .05, Z);
    }
    p.needsUpdate = true;
    let grains = 0; const bead = (x: number, z: number, k: number) => {
      if (grains >= BEADS) return; const a = 2000 + grains * 5; o.position.set(x + (h(a) - .5) * k, 0, z + (h(a + 1) - .5) * k); o.position.y = v.chart.surface(o.position.x, o.position.z) + .03 + .24 * h(a + 2) ** 1.6;
      const r = .009 + .017 * h(a + 3) ** 2; o.rotation.set(0, 0, 0); o.scale.set(r, r * (1 + 2.4 * h(a + 4)), r); o.updateMatrix(); this.beads.setMatrixAt(grains++, o.matrix);
    };
    let n = 0; const drop = (at: ExoPoint, size: number, off = 0) => {
      if (n >= DROPS) return; const q = v.at(at), a = 6.283 * h(300 + n), x = q.x + off * Math.cos(a), z = q.z + off * Math.sin(a), y = v.chart.surface, e = .3;
      o.position.set(x, y(x, z) + .035, z); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(y(x - e, z) - y(x + e, z), 2 * e, y(x, z - e) - y(x, z + e)).normalize());
      o.rotateY(a); o.scale.set(size, 1, size * (.6 + .5 * h(500 + n))); o.updateMatrix(); this.drops.setMatrixAt(n++, o.matrix);
      for (let i = 0; i < 4 + size * 9; i++) bead(x, z, .3 + size * 1.5);
    };
    const pool = (at: ExoPoint, size: number) => { drop(at, size); for (let i = 0; i < 5; i++) drop(at, size * (.18 + .3 * h(700 + n)), size * (.45 + .5 * h(800 + n))); };
    let from: ExoPoint = sitePoint(site, [1.6, 1.2], radius);
    if (s.trail.length) pool(from, 1.4);
    s.trail.forEach((t, i) => {
      const a = v.at(from), b = v.at(t), steps = Math.floor(Math.hypot(a.x - b.x, a.z - b.z) / 1.7);
      // A wounded body bleeds in runs, then holds the wound for a few steps.
      for (let k = 1; k < steps; k++) if (h(900 + i * 40 + k) > .3) drop({lat: lerp(from.lat, t.lat, k / steps), lon: lerp(from.lon, t.lon, k / steps)}, .26 + .5 * h(1200 + n) ** 2, .5 * h(1300 + n));
      pool(t, i === s.trail.length - 1 ? 1.7 : 1.4); from = t;
    });
    if (!s.trail.length) pool(body, wreck ? 1.8 : 1);
    this.drops.count = n; this.drops.instanceMatrix.needsUpdate = true; this.beads.count = grains; this.beads.instanceMatrix.needsUpdate = true;
    let q = 0; if (wreck) for (; q < PLATES; q++) {
      const a = 6.283 * h(q), r = 4 + 27 * h(q + 60) ** 1.4, at = local(Math.sin(a) * r * .7, 4 + Math.cos(a) * r), k = .25 + 1.5 * h(q + 120) ** 2;
      o.position.copy(at).y += .06 * k; o.rotation.set((h(q + 180) - .5) * 1.1, a * 3, (h(q + 240) - .5) * 1.1); o.scale.set(k, .6 + k * .5, k * (.5 + h(q + 330))); o.updateMatrix(); this.plates.setMatrixAt(q, o.matrix);
    }
    this.plates.count = q; this.plates.instanceMatrix.needsUpdate = true;

    const hull = this.build(m); hull.root.position.copy(c); hull.root.rotation.set(0, yaw, 0);
    if (wreck) {
      const [front, rear] = hull.parts, low = (x: number, z: number) => local(x, z).y - c.y;
      front.position.set(0, low(0, -7) + 2.3, 0); front.rotation.set(-.1, 0, .16);
      rear.position.set(4.5, low(4.5, 21) + 2.6, 17); rear.rotation.set(.07, -.42, -.34);
      this.flames.forEach((f, i) => { const [x, z, y] = [[2.6, -.6, .5], [7.5, 15.4, .8], [-3.4, -5, 2.2]][i]; f.position.copy(local(x, z)).y += y; });
      this.column.position.copy(local(1.5, 4)).y += 1; this.charge.position.copy(local(...missionTuning.wreck.coreAt as [number, number])).y += .68; this.stump.position.copy(this.charge.position).y -= .36; this.stump.rotation.set(.06, 1, -.08);
      this.charge.rotation.set(.42, yaw + Math.PI * .6, 0, 'YXZ');
      (this.lamp.geometry.attributes.position as T.BufferAttribute).setXYZ(0, ...local(0, -1).add(new T.Vector3(0, 8.6, 0)).toArray());
    } else {
      // Nose in the ground, as they come down.
      hull.parts[0].position.y = .95; hull.parts[0].rotation.set(-.42, .3, .34);
      this.column.position.copy(c).y += 1.2; this.flames[0].position.copy(local(.5, -.6));
      (this.lamp.geometry.attributes.position as T.BufferAttribute).setXYZ(0, c.x, c.y + 4.1, c.z);
    }
    this.lamp.geometry.attributes.position.needsUpdate = true; this.root.updateMatrixWorld(true);
  }

  private hunter(look: string) {
    if (!this.body) { this.body = yautja(look); this.root.add(this.body); this.body.traverse(n => { if (n instanceof T.Mesh) n.castShadow = true; }); } else become(this.body, look);
    return this.body;
  }
  private down(actor: T.Group, at: T.Vector3, yaw: number, k: number) { actor.position.copy(at); actor.rotation.set(0, yaw, 0); actor.rotateX(k * 1.5); actor.position.y += .16 * k; }

  update(s: MissionScene | null | undefined, v: MissionFrame | null) {
    this.root.visible = !!s && !!v; if (!s || !v) { this.spot = undefined; return; }
    const {mission: m} = s, wreck = m.kind === 'wreck', key = [m.kind, m.n, s.trail.length].join(), kinHere = m.kind !== 'kin' || !!s.walker;
    this.time.value = v.time % 4096;
    if (this.laid !== key || this.chart !== v.chart) { this.laid = key; this.chart = v.chart; this.lay(s, v); }
    this.hull!.root.visible = !s.erased; this.plates.visible = wreck; this.drops.visible = this.beads.visible = !s.erased && !s.old; (this.beads.material as T.MeshBasicMaterial).color.setRGB(.24, 1, .05).multiplyScalar(.55 + .6 * v.night);
    this.scar.uniforms.ember.value = s.old ? 0 : s.erased ? 1 : wreck ? .35 : .08;
    this.blood.uniforms.power.value = .5 + .75 * v.night;
    const {size, tint, power} = this.smoke.uniforms; (size.value as T.Vector2).set(...(wreck ? [62, 165] : [9, 48]) as [number, number]); power.value = s.old ? 0 : s.erased ? .55 : wreck ? .85 : .5;
    (tint.value as T.Color).copy(v.sun).multiplyScalar(.24).lerp(new T.Color(.09, .085, .08), .5);
    this.flames.forEach((f, i) => { f.visible = !s.old && wreck && !(s.erased && i > 1) || !i && m.step === 'find'; const k = wreck ? 1 : .3; f.scale.setScalar(k); });
    const blink = v.time * 1.1 % 1; this.lamp.visible = !s.erased && !s.old; this.lamp.material.uniforms.power.value = v.still ? .6 : blink < .16 ? 1 : .12;
    this.charge.visible = this.stump.visible = wreck && m.step === 'charge';
    const spark = this.lamp.geometry.attributes.position as T.BufferAttribute; spark.setXYZ(1, this.charge.position.x, this.charge.visible && s.fuse !== null ? this.charge.position.y + .12 : -900, this.charge.position.z); spark.needsUpdate = true;
    if (this.charge.visible) {
      const {lid, signs} = this.charge.userData as {lid: T.Group; signs: T.Mesh[]}, on = s.fuse !== null; lid.rotation.z = on ? 1.9 : .2;
      signs.forEach((n, i) => { n.visible = on && s.fuse! / missionTuning.wreck.fuseS > i / 4; if (on) n.geometry = glyph(Math.floor(s.fuse! * 60 / (6 + i * 9)) + i * 3); });
    }

    const show = kinHere && !s.erased, look = missionLook(m, v.own), actor = show || this.body ? this.hunter(look) : null;
    if (actor) actor.visible = show && (s.walker ? v.at(s.walker.at) : v.at(s.body)).distanceTo(v.feet) < 240;
    if (actor?.visible) this.pose(actor, s, v);
    this.replay(s, v, look);
  }
  private pose(actor: T.Group, s: MissionScene, v: MissionFrame) {
    const w = s.walker, trunk = actor.children[0], at = v.at(w?.at ?? s.body), yaw = -v.chart.yaw(w?.at ?? s.body, (w?.at ?? s.body).heading);
    if (!w) { animateHunter(actor, 0, false, false); stand(actor); bend(trunk, poses.fallen, 0, 0); for (const side of [1, -1] as const) hold(actor, side, false); return this.down(actor, at, yaw, 1); }
    if (this.spot && this.spot.distanceTo(at) < 5) this.spot.lerp(at, 1 - Math.exp(-v.dt * 14)); else this.spot = at.clone();
    this.gait += v.dt * .62; animateHunter(actor, w.moving ? this.gait : v.time, w.moving, false, 2.6); stand(actor);
    actor.position.copy(this.spot); actor.rotation.set(0, yaw, 0);
    if (!w.moving) bend(trunk, w.tended ? poses.rest : HURT, 0, v.time);
    // The bad leg is spared: the trunk falls on the other one at each step.
    else { trunk.rotation.z = .07 + .06 * Math.sin(this.gait * 9); trunk.position.y -= .03; trunk.getObjectByName('shoulder1')!.rotation.set(.55, 0, .05); trunk.getObjectByName('elbow1')!.rotation.x = 1.1; }
  }
  /** What the mask kept: the same hunter, in red light, up to the last image. */
  private replay(s: MissionScene, v: MissionFrame, look: string) {
    const t = s.memory; this.streak.visible = false;
    if (t === null) { if (this.ghost) this.ghost.visible = false; return; }
    if (!this.ghost) { this.ghost = yautja(look); this.root.add(this.ghost); } else if (!this.ghost.visible) become(this.ghost, look);
    this.ghost.traverse(n => { if (n instanceof T.Mesh) { n.material = this.ghostly; n.castShadow = false; } });
    const g = this.ghost, trunk = g.children[0], end = v.at(s.body), yaw = -v.chart.yaw(s.body, s.body.heading), back = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), beat = t * 3;
    if (!g.visible) { g.visible = true; }
    const walk = beat < 1, away = walk ? lerp(4.6, 1.3, beat) : lerp(1.3, 0, smoothstep(beat, 2, 2.35)), at = end.clone().addScaledVector(back, away); at.y = v.chart.surface(at.x, at.z);
    animateHunter(g, v.time, walk, false); stand(g);
    const fall = smoothstep(beat, 2.12, 2.4);
    if (!walk) bend(trunk, beat < 2 ? mix(poses.rest, poses.aim, smoothstep(beat, 1, 1.2)) : mix(poses.reel, poses.fallen, fall), 0, v.time);
    if (beat > 1.95 && beat < 2) roar(g);
    this.down(g, at, yaw, fall);
    // An old recording: it jumps, tears and dims.
    const jump = v.still ? 0 : spatialHash(Math.floor(v.time * 11), 1, 1, 5); this.ghostly.opacity = (.62 + .12 * Math.sin(v.time * 31)) * (jump > .9 ? .3 : 1) * (1 - .85 * smoothstep(beat, 2.75, 3)); if (jump > .94) g.position.x += .12;
    const shot = (beat - 1.35) % .22; if (beat > 1.35 && beat < 1.9 && shot < .06) {
      const ahead = back.clone().negate(), from = at.clone().add(new T.Vector3(0, 1.9, 0)); this.streak.visible = true; this.streak.position.copy(from).addScaledVector(ahead, 4 + shot * 200); this.streak.scale.set(1, 1, 5); this.streak.lookAt(this.root.localToWorld(from.addScaledVector(ahead, 60)));
    }
    this.ghostly.opacity = clamp(this.ghostly.opacity, .02, .9);
  }
  /** Bare circles in the plants. */
  static clearings(s: MissionScene | null | undefined): (Site & {clear: number})[] { return !s ? [] : [{...s.site, clear: s.mission.kind === 'wreck' ? 24 : 4.5}, ...s.trail.map(p => ({...p, clear: 2.1})), ...s.mission.kind === 'kin' ? [{...s.body, clear: 2}] : []]; }

  dispose() {
    this.strip();
    this.root.traverse(n => { if (n instanceof T.Mesh || n instanceof T.Points) { if (!n.userData.shared) n.geometry.dispose(); for (const m of [n.material].flat() as T.Material[]) m.dispose(); } });
    this.ghostly.dispose(); this.drops.dispose(); this.beads.dispose(); this.plates.dispose();
  }
}
