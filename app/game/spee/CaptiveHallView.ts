import * as T from 'three';
import {noise} from './ExoCampView';
import {bend, poses, type BannedFrame, type Pose} from './ExoBannedView';
import {arenaTuning, CAPTIVES, type Captive} from './exoArena';
import {guardGear, POD} from './captiveBodies';
import {gearMaterial} from './yautjaForge';
import {human} from './humanPrey';
import {dressHuman, wearPose, type Who} from './humanSkin';
import {animateHunter} from './models';
import {weaponModel} from './ExoArsenalModels';
import {hold, yautja} from './yautjaHunter';
import {ARENA, type ReserveCountry} from './exoReserve';

/** Asleep on their feet, arms along the body. */
const SLEEP: Pose = {...poses.rest, lean: 0, head: -.1, rx: .04, rz: .1, re: .12, lx: .04, lz: -.1, le: .12, hr: 0, kr: 0, hl: 0, kl: 0};
const WATCH: Pose = {...poses.rest, lean: 0, rx: .1, rz: .12, re: .18, lx: .1, lz: -.12, le: .18};
const SPEAR: Pose = {...WATCH, rx: .62, ry: .1, rz: .16, re: 1.15};
/** Metres from which nobody in the hall is drawn, and where the glass is read. */
const FAR = 90, NEAR = 46;
type Sleeper = {who: Captive; group?: T.Group};
type Guard = {at: number[]; turn: number; arm: string; group?: T.Group};
/** Those who stand in the hall of the captives: four sleepers of flesh behind their glass, four guards, and the cold and red lamps. */
export class CaptiveHallView {
  readonly root = new T.Group();
  private readonly time = {value: 0};
  private readonly ice = new T.ShaderMaterial({uniforms: {time: this.time}, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 at,rim;varying float away;void main(){vec4 p=instanceMatrix*vec4(position,1.);at=(uv-.5)*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz))+instanceMatrix[3].xy*7.3+instanceMatrix[3].z*3.1;rim=abs(uv*2.-1.);vec4 e=modelViewMatrix*p;away=length(e.xyz);gl_Position=projectionMatrix*e;}`,
    // Ice in patches, thicker towards the edges, and a slow breath of mist behind it.
    fragmentShader: `varying vec2 at,rim;varying float away;uniform float time;${noise}
      void main(){float broad=soft(at*1.9),n=broad*.55+soft(at*5.3+4.)*.28+soft(at*21.+9.)*.17,edge=smoothstep(.35,1.05,max(rim.x,rim.y)),ice=smoothstep(.5,.95,n+.34*edge-.06),mist=soft(at*1.7+vec2(time*.05,-time*.03));
        // Needles of frost, only seen from close by.
        float needle=smoothstep(.62,.9,soft(vec2(at.x*9.+at.y*31.,at.y*7.-at.x*26.)))*smoothstep(9.,3.,away);
        vec3 c=mix(vec3(.24,.33,.32),vec3(.62,.73,.72),.35*broad+.4*soft(at*11.)+.4*needle);gl_FragColor=vec4(mix(vec3(.28,.38,.36),c,ice),(.05+.12*mist+.62*ice+.12*needle*edge)*smoothstep(62.,24.,away));
        #include <colorspace_fragment>
      }`});
  private readonly people: Sleeper[];
  private readonly guards: Guard[] = arenaTuning.hall.guards.map(g => ({...g}));
  /** Every window of the hall: its middle in the plan, its height, the way it faces, its size. */
  private readonly windows = ARENA.works.flatMap(w => {
    const a = (w.turn ?? 0) * Math.PI / 180, at = (x: number, z: number) => [w.at![0] + x * Math.cos(a) - z * Math.sin(a), w.at![1] + x * Math.sin(a) + z * Math.cos(a)];
    if (w.kind === 'vault') return [{at: at(0, w.d! / 2 - .12), y: 4.6, turn: a, w: w.w! - 3, h: 6.2}];
    return w.kind !== 'pods' ? [] : Array.from({length: Math.floor(w.h! / POD.tall) * POD.bays}, (_, i) => ({at: at(-w.w! / 2 + (i % POD.bays + .5) * POD.wide, w.d! / 2 - .06), y: Math.floor(i / POD.bays) * POD.tall + (POD.low + POD.high) / 2, turn: a, w: 2 * POD.half, h: POD.high - POD.low}));
  });
  private readonly panes = new T.InstancedMesh(new T.PlaneGeometry(1, 1), this.ice, this.windows.length);
  private readonly set = new T.Object3D();
  private readonly bone = gearMaterial();
  private readonly lamps = ([[-161, 52, 5.5, 0xbfe6cf, 90], [-181, 52, 5.5, 0xbfe6cf, 90], [-199, 52, 4.5, 0xbfe6cf, 80], [-159.5, 65, 3.4, 0xff2a16, 60]] as const).map(([x, z, y, hue, power]) => { const lamp = new T.PointLight(hue, 0, 24, 1.7); lamp.userData = {x, z, y, power}; return lamp; });
  constructor() {
    this.bone.vertexColors = true;
    this.people = CAPTIVES.filter(c => c.body).map(who => ({who})); this.panes.frustumCulled = false; this.panes.renderOrder = 2;
    this.root.add(this.panes, ...this.lamps); this.root.visible = false;
  }
  private sleeper({who}: Sleeper) {
    const group = human('raider', who.tall); (group.userData.gun as T.Object3D).visible = false; this.root.add(group);
    void dressHuman(group, who.id, () => { (group.userData.gun as T.Object3D).visible = false; }, {body: who.body!, weapon: 'court', skin: who.skin!, coat: who.coat!, legs: who.legs!, hair: who.hair!} satisfies Who); return group;
  }
  private guard(g: Guard) {
    const group = yautja('war-lancer'), put = (to: string, geometry: T.BufferGeometry) => { const m = new T.Mesh(geometry, this.bone); m.castShadow = true; group.getObjectByName(to)!.add(m); };
    // The skull of the beast takes the place of the mask.
    group.getObjectByName('planet-visor')!.visible = false; put('planet-neck', guardGear('helm')); for (const s of [1, -1] as const) put('shoulder' + s, guardGear('pad', s));
    if (g.arm === 'spear') { const m = weaponModel('dark-spear'); m.position.set(0, -.36, -.03); m.rotation.set(-1.95, 0, 0); m.scale.setScalar(1.15); group.getObjectByName('elbow1')!.add(m); hold(group, 1, true); }
    this.root.add(group); return group;
  }
  update(k: ReserveCountry, v: BannedFrame, still: boolean) {
    const heart = v.at(k.point(-176, 52)), far = heart.distanceTo(v.camera.position); this.root.visible = far < FAR + 30; if (!this.root.visible) return;
    this.time.value = still ? 3 : v.time;
    for (const lamp of this.lamps) { const {x, z, y, power} = lamp.userData as Record<string, number>, p = v.at(k.point(x, z)); lamp.position.set(p.x, p.y + y, p.z); lamp.intensity = power * T.MathUtils.clamp((FAR + 20 - far) / 40, 0, 1); }
    this.windows.forEach((w, i) => { const at = k.point(w.at[0], w.at[1]), {set} = this; set.position.copy(v.at(at)); set.position.y += w.y; set.rotation.y = -v.yaw(at, w.turn); set.scale.set(w.w, w.h, 1); set.updateMatrix(); this.panes.setMatrixAt(i, set.matrix); }); this.panes.instanceMatrix.needsUpdate = true;
    this.people.forEach((s, i) => {
      const {who} = s, at = k.point(who.at[0], who.at[1]), p = v.at(at), turn = -v.yaw(at, who.turn * Math.PI / 180), gap = p.distanceTo(v.camera.position);
      const near = gap < NEAR; if (near) s.group ??= this.sleeper(s); if (!s.group) return; s.group.visible = near; if (!near) return;
      s.group.position.copy(p).setY(p.y + POD.floor); s.group.rotation.set(0, turn, 0); animateHunter(s.group, still ? 0 : v.time * .3 + i, false, false); bend(s.group.children[0], SLEEP, 0, v.time * .25 + i); wearPose(s.group, gap, false, 0, 0, v.time * .3 + i);
    });
    this.guards.forEach((g, i) => {
      const at = k.point(g.at[0], g.at[1]), p = v.at(at), near = p.distanceTo(v.camera.position) < FAR; if (near) g.group ??= this.guard(g); if (!g.group) return; g.group.visible = near; if (!near) return;
      g.group.position.copy(p); g.group.rotation.set(0, -v.yaw(at, g.turn * Math.PI / 180), 0); animateHunter(g.group, v.time + i * 2, false, false); bend(g.group.children[0], g.arm === 'spear' ? SPEAR : WATCH, 0, v.time + i * 2);
    });
  }
  dispose() { this.root.traverse(o => { if (o instanceof T.Mesh && !o.userData.shared) { o.geometry.dispose(); (o.material as T.Material).dispose(); } }); this.ice.dispose(); this.bone.dispose(); this.root.removeFromParent(); }
}
