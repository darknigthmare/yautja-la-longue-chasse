import * as T from 'three';
import {bend, poses, type Pose} from './ExoBannedView';
import {bodySlots, bodyTuning, type BodyRegister, type BodySlot} from './exoBody';
import {glow} from './ExoTechModels';
import {hurtOf, WOUNDS} from './yautjaBody';
import {hold, roar} from './yautjaHunter';
import {burnerModel, careCase, careTool, pinsModel, type CareKit, type CareTool} from './yautjaMedicompModels';
import {handTo} from './yautjaReach';

const {smoothstep, lerp, damp} = T.MathUtils, {sin, cos, PI, min, max} = Math, {needleAt, clampAt} = bodyTuning.care;
/** One tool from the case to the flesh and back. `acts`: when it bites. */
type Step = {tool: CareTool; from: number; to: number; acts: readonly number[]};
export const careSteps: Record<CareKit, readonly Step[]> = {
  field: [{tool: 'vial', from: .15, to: .36, acts: [.25]}, {tool: 'syringe', from: .36, to: .58, acts: [needleAt]}, {tool: 'clamp', from: .58, to: .87, acts: [.655, clampAt, .75]}],
  burner: [{tool: 'vial', from: .14, to: .3, acts: [.21]}, {tool: 'spatula', from: .3, to: .6, acts: [.4, needleAt, .53]}, {tool: 'needle', from: .6, to: .87, acts: [clampAt]}],
  stapler: [{tool: 'stapler', from: .15, to: .87, acts: [.3, needleAt, .59, clampAt]}],
  torch: [{tool: 'torch', from: .06, to: .9, acts: [.3, needleAt, .6, clampAt]}],
  leaves: [{tool: 'leaf', from: .06, to: .9, acts: [needleAt, clampAt]}],
};
/** The tool in hand at the share `k` of the care, how far it is from the case (0) to the flesh (1), and how hard it bites. */
export function careMoment(kit: CareKit, k: number) {
  const step = careSteps[kit].find(s => k >= s.from && k < s.to); if (!step) return;
  const u = (k - step.from) / (step.to - step.from), long = step.to - step.from, first = min(...step.acts), last = max(...step.acts);
  const reach = smoothstep(k, step.from + .16 * long, first - .02) * (1 - smoothstep(k, last + .035, step.to - .12 * long)), bite = max(0, ...step.acts.map(a => 1 - Math.abs(k - a) / .026));
  return {...step, u, reach, bite};
}
const slotAt = (s: BodySlot) => WOUNDS[bodySlots.indexOf(s)], mirror = (p: Pose): Pose => ({...p, hr: p.hl, kr: p.kl, hl: p.hr, kl: p.kr});
const kneel: Pose = {...poses.care, lean: -.34, head: -.34, hr: 1.5, kr: -1.55};

export type CareInput = {k: number; slot: BodySlot; kit: CareKit; time: number; dt: number; /** Height of the ground, in the space of the scene. */ surface: (x: number, z: number) => number; body: BodyRegister; still?: boolean};
/** Down on one knee, the case open, the tools one after the other: what a hunter does with a wound. */
export class Medicomp {
  readonly root = new T.Group();
  private readonly tools = new Map<CareTool, T.Group>(); private readonly cases = new Map<CareKit, T.Group | undefined>(); private readonly burner = burnerModel(); private readonly pins = pinsModel();
  private readonly pour: T.Mesh; private readonly spark = glow(0xffb45a, .05); private readonly smoke: T.Points; private readonly puffs: {at: T.Vector3; age: number}[] = Array.from({length: 22}, () => ({at: new T.Vector3(), age: 9}));
  private readonly blood = bodySlots.map(() => 0); private readonly bites = new Set<number>(); private pinned?: BodySlot; private spill = 0;
  private readonly a = new T.Vector3(); private readonly b = new T.Vector3(); private readonly c = new T.Vector3(); private readonly n = new T.Vector3(); private readonly q = new T.Quaternion(); private readonly m = new T.Matrix4(); private readonly home = new T.Matrix4();
  constructor(private readonly body: T.Group) {
    this.root.name = 'medicomp'; this.pour = new T.Mesh(new T.CylinderGeometry(1, .75, 1, 10), new T.MeshStandardMaterial({color: 0x6dff1c, emissive: 0x4fd010, emissiveIntensity: .8, roughness: .1, transparent: true, opacity: .9}));
    const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(66), 3)).setAttribute('fade', new T.BufferAttribute(new Float32Array(22), 1));
    this.smoke = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, vertexShader: 'attribute float fade;varying float vFade;void main(){vFade=fade;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=(60.+170.*(1.-fade))/max(.6,-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float vFade;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.74,.78,.76),vFade*.3*pow(max(0.,1.-r),1.6));}'}));
    this.smoke.frustumCulled = false; this.root.add(this.burner, this.pour, this.spark, this.smoke); for (const o of this.root.children) o.visible = false;
  }
  /** The marks of the body, whatever the hunter does. */
  private marks(i: CareInput) {
    const skin = this.body.children[0].getObjectByName('hide') as T.Mesh | undefined, hurt = skin && hurtOf(skin.material as T.Material); if (!hurt) return;
    bodySlots.forEach((s, n) => { const w = i.body.wounds.find(v => v.slot === s); this.blood[n] = damp(this.blood[n], w ? w.severity === 2 ? 1 : .6 : 0, w ? 5 : 1.1, i.dt); hurt[n].set(this.blood[n], min(1, i.body.scars[s] / 2)); });
  }
  private tool(kind: CareTool) { let t = this.tools.get(kind); if (!t) { t = careTool(kind); this.tools.set(kind, t); this.root.add(t); } return t; }
  /** From the space of the scene to the joints and back: the root of this view lies in the scene itself. */
  private world(node: T.Object3D, p: readonly number[], out: T.Vector3) { return node.localToWorld(out.set(p[0], p[1], p[2])); }
  update(i: CareInput) {
    this.marks(i); this.puff(i); const {k} = i, trunk = this.body.children[0];
    for (const t of this.tools.values()) t.visible = false; for (const c of this.cases.values()) if (c) c.visible = false; this.burner.visible = this.pour.visible = this.spark.visible = false;
    if (k <= 0) { if (this.bites.size) { this.bites.clear(); hold(this.body, 1, false); hold(this.body, -1, false); } return; }
    const site = slotAt(i.slot), left = i.slot === 'leftLeg' || i.slot === 'leftArm', works: 1 | -1 = i.slot === 'rightArm' ? -1 : 1, helps = -works as 1 | -1, down = smoothstep(k, 0, .075) * (1 - smoothstep(k, .92, 1));
    // The hurt leg goes forward, bent, where both hands reach it.
    const goal = left || i.slot === 'torso' ? mirror(kneel) : kneel, p = {} as Pose; for (const key of Object.keys(poses.rest) as (keyof Pose)[]) p[key] = lerp(poses.rest[key], goal[key], down);
    const now = careMoment(i.kit, k), pain = smoothstep(k, clampAt - .012, clampAt + .01) * (1 - smoothstep(k, clampAt + .09, clampAt + .17)); p.lean += .3 * pain; p.head += .74 * pain; p.lean -= .1 * (now?.reach ?? 0) * (1 - pain); bend(trunk, p, 0, i.time);
    if (pain) { trunk.rotation.z += pain * .012 * sin(i.time * 51); trunk.getObjectByName('planet-neck')!.rotation.z += pain * .05 * sin(i.time * 33); }
    this.body.updateWorldMatrix(true, true);
    const joint = trunk.getObjectByName(site.joint) ?? trunk, wound = this.world(joint, site.at, this.a), out = this.n.set(...site.out).transformDirection(joint.matrixWorld);
    // The case leaves the back, and is set down on the side of the working hand.
    const yaw = this.body.rotation.y, scale = this.body.scale.x, side = works * .44, ahead = .52, cx = this.body.position.x + (cos(yaw) * side - sin(yaw) * ahead) * scale, cz = this.body.position.z + (-sin(yaw) * side - cos(yaw) * ahead) * scale, ground = i.surface(cx, cz);
    if (!this.cases.has(i.kit)) { const made = careCase(i.kit); this.cases.set(i.kit, made); if (made) this.root.add(made); }
    const box = this.cases.get(i.kit), laid = this.c.set(cx, ground + .02, cz), setting = smoothstep(k, .03, .12) * (1 - smoothstep(k, .9, .96)), pack = this.world(trunk, [works * .12, .5, .2], this.b);
    if (box) {
      box.visible = true; box.scale.setScalar(scale); box.position.lerpVectors(pack, laid, setting); box.position.y += .22 * sin(PI * setting); box.rotation.set(0, yaw + works * 1.25, 0); (box.userData.open as (n: number) => void)(smoothstep(k, .11, .16) * (1 - smoothstep(k, .87, .91)));
    }
    if (box) laid.y += .1; const belt = this.world(trunk, i.kit === 'leaves' ? [works * .2, .06, -.12] : [works * .27, .02, .02], this.b);
    const store = box ? laid : belt, inner = this.home.copy(trunk.matrixWorld).invert();
    if (now) {
      const tool = this.tool(now.tool), grip = tool.userData.grip as number * scale, target = new T.Vector3(), from = new T.Vector3().copy(store); tool.visible = now.u > .1 && now.u < .93; tool.scale.setScalar(scale);
      const work = this.goal(now, i, wound, out, trunk, target), t = now.reach; const tip = from.lerp(target, t); tip.y += .16 * sin(PI * t);
      // The point on the wound, the shaft towards the hand.
      const dir = work.dir.lerp(new T.Vector3(0, 1, 0), 1 - t).normalize(); tool.position.copy(tip); tool.quaternion.setFromRotationMatrix(this.m.lookAt(dir, new T.Vector3(), Math.abs(dir.y) > .97 ? new T.Vector3(sin(yaw), 0, cos(yaw)) : new T.Vector3(0, 1, 0)));
      if (now.tool === 'vial') tool.rotateX(-1.1 * (1 - work.tilt));
      const jaws = [-1, 1].map(s => tool.getObjectByName('jaw' + s)); jaws.forEach((j, n) => { if (j) j.rotation.y = (n ? 1 : -1) * (-.34 * (1 - max(now.bite, Number(k > clampAt) * .8)) * now.reach - .02); }); const gel = tool.getObjectByName('gel'); if (gel) gel.scale.setScalar(smoothstep(k, .335, .35) * (1 - .8 * smoothstep(k, .39, .54)) + .001);
      const hand = tip.clone().addScaledVector(new T.Vector3(0, 0, 1).applyQuaternion(tool.quaternion), grip); handTo(trunk, works, hand.applyMatrix4(inner), min(1, down * 1.3)); hold(this.body, works, true);
      this.effects(now, i, k, wound, out, scale);
    } else { hold(this.body, works, false); if (box && k < .15 || k > .87) handTo(trunk, works, (box ? box.position.clone().setY(box.position.y + .1) : belt.clone()).applyMatrix4(inner), down); }
    // The other hand presses the edges together, or, when its own arm is hurt, rests on the knee.
    const rest = i.slot === 'leftArm' || i.slot === 'rightArm' ? this.world(trunk.getObjectByName('knee' + (left || i.slot === 'leftArm' ? -1 : 1))!, [0, .06, -.06], new T.Vector3()) : wound.clone().addScaledVector(out, .075).add(this.world(joint, [site.at[0], site.at[1] + .16, site.at[2]], new T.Vector3()).sub(wound).multiplyScalar(i.slot === 'torso' ? -.9 : .75));
    handTo(trunk, helps, rest.applyMatrix4(inner), down * (1 - .55 * pain));
    if (i.kit === 'burner') this.cook(i, cx + cos(yaw) * -works * .3 * scale, cz + sin(yaw) * works * .3 * scale, scale, down);
    // What each bite leaves.
    now?.acts.forEach(a => { if (k >= a && !this.bites.has(a)) { this.bites.add(a); if (a === clampAt) { roar(this.body, 1.25); if (i.kit === 'field' || i.kit === 'stapler') this.pin(joint, site, i.slot); } } }); if (!this.bites.size && k > .01) this.bites.add(-1);
  }
  /** Where the tool works, and from which side it comes. */
  private goal(now: NonNullable<ReturnType<typeof careMoment>>, i: CareInput, wound: T.Vector3, out: T.Vector3, trunk: T.Object3D, target: T.Vector3) {
    const up = new T.Vector3(0, 1, 0), chest = this.world(trunk, [0, .62, -.3], new T.Vector3()).sub(wound).normalize(), arm = i.slot === 'leftArm' || i.slot === 'rightArm', dir = out.clone().multiplyScalar(arm ? .5 : .75).addScaledVector(chest, arm ? 1 : .7).addScaledVector(up, .25).normalize(), sway = i.still ? 0 : sin(i.time * 5);
    if (now.tool === 'vial') { const plate = i.kit === 'burner'; if (plate) target.copy(this.burner.position).setY(this.burner.position.y + .2); else target.copy(wound).addScaledVector(up, .15).addScaledVector(chest, .03 * sway); return {dir: dir.setY(.35).normalize(), tilt: smoothstep(now.u, .2, .36)}; }
    if (now.tool === 'leaf' && i.k < .4) { this.world(trunk.getObjectByName('planet-neck')!, [0, .03, -.19], target); return {dir: new T.Vector3(0, -.35, 0).add(chest.multiplyScalar(-.8)).add(out).normalize(), tilt: 0}; }
    target.copy(wound).addScaledVector(dir, .02 - .022 * now.bite); if (now.tool === 'spatula' || now.tool === 'torch' || now.tool === 'leaf') target.addScaledVector(new T.Vector3().crossVectors(out, chest).normalize(), .034 * sway); return {dir, tilt: 0};
  }
  private effects(now: NonNullable<ReturnType<typeof careMoment>>, i: CareInput, k: number, wound: T.Vector3, out: T.Vector3, scale: number) {
    const tool = this.tools.get(now.tool)!;
    if (now.tool === 'vial' && now.reach > .85 && now.bite > .02) {
      // It runs, thick and lit, from the mouth of the tube to where it falls.
      const to = i.kit === 'burner' ? this.burner.position.clone().setY(this.burner.position.y + .04) : wound, high = max(.02, tool.position.y - to.y); this.pour.visible = true; this.pour.position.set(lerp(tool.position.x, to.x, .5), to.y + high / 2, lerp(tool.position.z, to.z, .5)); this.pour.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tool.position.clone().sub(to).normalize());
      this.pour.scale.set(.0055 * scale, tool.position.distanceTo(to), .0055 * scale); const m = this.pour.material as T.MeshStandardMaterial, blue = i.kit === 'burner'; m.color.setHex(blue ? 0x2f66ff : 0x6dff1c); m.emissive.setHex(blue ? 0x1c48e0 : 0x4fd010);
    }
    if (now.tool === 'torch' && now.reach > .9 && k < clampAt + .02 || now.tool === 'stapler' && now.bite > .55) { const f = i.still ? 1 : .8 + .3 * sin(i.time * 61); this.spark.visible = true; this.spark.position.copy(wound).addScaledVector(out, .012); this.spark.scale.setScalar(now.tool === 'torch' ? f : .5 * f); if (now.tool === 'torch') this.breathe(i, wound, 14); }
    if (now.tool === 'spatula' && now.reach > .9) this.breathe(i, wound, 5);
  }
  private cook(i: CareInput, x: number, z: number, scale: number, down: number) {
    const {k} = i, b = this.burner, on = smoothstep(k, .14, .18) * (1 - smoothstep(k, .52, .58)), {fire, fan} = b.userData as {fire: T.Group; fan: T.Group}, open = smoothstep(k, .1, .15) * (1 - smoothstep(k, .86, .91)); b.visible = open > .02 && down > .2; b.position.set(x, i.surface(x, z) + .01, z); b.scale.setScalar(scale * 1.1);
    fan.children.forEach((m, n) => { m.rotation.y = -(1 - open) * n * PI / 4; }); fire.visible = on > .02; const f = i.still ? 1 : .9 + .14 * sin(i.time * 27) * sin(i.time * 11); fire.scale.set(on, on * f * (1 + 1.3 * smoothstep(k, .2, .24) * (1 - smoothstep(k, .27, .33))), on); if (on > .3) this.breathe(i, b.position.clone().setY(b.position.y + .3), 6);
  }
  private pin(joint: T.Object3D, site: (typeof WOUNDS)[number], slot: BodySlot) { this.pinned = slot; joint.add(this.pins); this.pins.visible = true; this.pins.position.set(...site.at); this.pins.quaternion.copy(this.q.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(...site.out).normalize())); this.pins.position.addScaledVector(new T.Vector3(...site.out).normalize(), .012); }
  private breathe(i: CareInput, at: T.Vector3, rate: number) { this.spill += i.dt * rate; if (this.spill < 1) return; this.spill = 0; const p = this.puffs.find(v => v.age > 1.5); if (p) { p.age = 0; p.at.copy(at); } }
  private puff(i: CareInput) {
    const at = this.smoke.geometry.getAttribute('position') as T.BufferAttribute, fade = this.smoke.geometry.getAttribute('fade') as T.BufferAttribute; let any = false;
    this.puffs.forEach((p, n) => { p.age += i.dt; if (p.age < 1.5) { any = true; p.at.y += i.dt * (.34 - .1 * p.age); p.at.x += i.dt * .05 * sin(n * 3 + p.age * 4); } at.setXYZ(n, p.at.x, p.at.y, p.at.z); fade.setX(n, p.age < 1.5 ? smoothstep(p.age, 0, .2) * (1 - p.age / 1.5) : 0); }); this.smoke.visible = any; at.needsUpdate = fade.needsUpdate = true;
  }
  /** A fresh wound tears the clamps out. */
  settle(b: BodyRegister) { if (this.pinned && b.wounds.some(w => w.slot === this.pinned && w.age < 1)) { this.pins.removeFromParent(); this.pinned = undefined; } }
}
