import * as T from 'three';
import {flayerModel} from './ExoTechRelics';
import type {HuntRiteTechniqueV281} from '../systems/huntRiteMethodsV281';
import {bend, poses, type Pose} from './ExoBannedView';
import {matter, shapeOf} from './ExoRitesView';
import {reachTo} from './yautjaReach';
import type {Part, Rite} from './exoRites';

const {lerp, smoothstep, clamp} = T.MathUtils, {sin, cos, PI, abs, floor} = Math;
type P3 = [number, number, number];
/** Where both hands are, from the ground under the hunter, and what the rest of the body does. */
export type RiteMove = {wrist?:number;right: P3; left: P3; /** 1: on one knee. */ kneel: number; lean: number; /** Blades out. */ blade: number; /** Index of the stroke: a new one opens the flesh. */ stroke: number; /** Share of the piece already torn free. */ free: number; part?: Part};
const stand: Pose = poses.rest, knee: Pose = {...poses.care, lean: -.62, head: -.12};
const parts: Partial<Record<Rite, Part>> = {tooth: 'tooth', claw: 'claw', horn: 'horn', hide: 'hide', bone: 'bone', spine: 'spine'};
/** Where along the body, from its middle (0) to its head (1). */
export const siteOf = (rite: Rite) => ({tooth: .92, horn: .95, claw: .34, flay: .3, hide: .1, bone: -.35, spine: .2} as Partial<Record<Rite, number>>)[rite] ?? 0;
/** One gesture at the share `k` of its time. No picture here: only places. */
export function riteMove(rite: Rite, k: number, technique?:HuntRiteTechniqueV281): RiteMove {
  const s = (a: number, b: number) => smoothstep(k, a, b), m: RiteMove = {right: [.16, .34, -.78], left: [-.16, .3, -.74], kneel: 1, lean: 0, blade: 0, stroke: 0, free: 0, part: parts[rite]};
  switch (rite) {
    case 'mark': { const t = k * 4, i = Math.min(3, floor(t)), u = t - i; m.right = [.34 - .17 * i + .05 * sin(u * PI), .07 + .1 * (1 - smoothstep(sin(u * PI), 0, .5)), -.92 + .36 * (i % 2 ? 1 - u : u)]; m.left = [-.24, .42, -.36]; m.stroke = i; break; }
    // Braced, worked loose, then pulled in one go.
    case 'tooth': case 'claw': { const pull = s(.72, .9), work = sin(k * 34) * (1 - pull); m.left = [-.17, .26, -.78]; m.right = [.1 + .035 * work, .27 + .5 * pull, -.8 + .22 * pull]; m.lean = .1 * work + .28 * pull; m.stroke = floor(k * 5.4); m.free = pull; break; }
    case 'horn': { const snap = s(.78, .86), wrench = sin(k * 19) * (1 - snap); m.right = [.15 + .17 * wrench, .42 + .13 * abs(wrench) + .34 * snap, -.72 + .2 * snap]; m.left = [-.15 + .17 * wrench, .42 - .06 * wrench + .32 * snap, -.72 + .2 * snap]; m.lean = .12 * wrench + .3 * snap; m.stroke = floor(k * 6); m.free = snap; break; }
    // Four long cuts, from the neck to the flank; the other hand holds the hide open.
    case 'flay': { const strokes=technique?.includes('-quick-')?2:4,t=k*strokes,i=Math.min(strokes-1,floor(t)), u = t - i, cut = smoothstep(u, .2, .85), up = 1 - smoothstep(u, .1, .24) + smoothstep(u, .85, 1); m.right = [-.3 + .68 * cut, .24 + .2 * up + .06 * sin(cut * PI), -.72 - .06 * i]; m.left = [-.26 + .3 * cut, .34 + .1 * cut, -.6]; m.lean = -.06 * sin(cut * PI); m.blade = 1; m.stroke = i * 2 + Number(u > .25); break; }
    // Both hands haul it back, a length at a time.
    case 'hide': { const t = k * 5, i = Math.min(4, floor(t)), u = t - i, haul = (i + smoothstep(u, .25, .8)) / 5, jerk = sin(smoothstep(u, .25, .8) * PI); m.right = [.24, .3 + .36 * haul + .04 * jerk, -.78 + .5 * haul]; m.left = [-.24, .3 + .36 * haul + .04 * jerk, -.78 + .5 * haul]; m.lean = .1 + .5 * haul + .06 * jerk; m.stroke = i; m.free = haul; break; }
    case 'bone': { const cut = 1 - s(.52, .6), saw = sin(k * 44) * cut, pull = s(.68, .88); m.right = [.12 + .16 * saw, .26 + .1 * (1 - cut), -.76]; m.left = [-.12 - .02 * saw, .26 + .48 * pull, -.78 + .24 * pull]; m.lean = .22 * pull; m.blade = cut; m.stroke = floor(k * 9); m.free = pull; break; }
    // Plunged to the wrists, shaken loose, torn out, then held up for all to see.
    case 'spine': { const deep = s(0, .16), rip = s(.44, .62), high = s(.66, .84), shake = sin(k * 58) * s(.16, .24) * (1 - rip); m.right = [.09 + .05 * shake + .3 * high, .36 - .2 * deep + .72 * rip + 1.36 * high, -.76 + .24 * rip + .2 * high]; m.left = [-.09 + .05 * shake, .3 - .16 * deep + .5 * rip + .3 * high, -.76 + .22 * rip + .3 * high]; m.kneel = 1 - s(.5, .72); m.lean = .1 * shake + .5 * rip; m.stroke = floor(k * 12); m.free = rip; break; }
    // The rope goes over the limb, then hand over hand.
    case 'hang': { const cast = 1 - s(.2, .3), swing = s(.04, .2); m.kneel = 0; if (cast > .5) { m.right = [.34, 1.1 + 1.15 * swing, .22 - .75 * swing]; m.left = [-.2, 1.15, -.4]; m.lean = .1 - .22 * swing; } else { const t = k * 13, a = .5 + .5 * sin(t), b = 1 - a; m.right = [.1, 1.05 + .85 * a, -.5]; m.left = [-.08, 1.05 + .85 * b, -.46]; m.lean = .14 + .06 * sin(t * 2); } m.stroke = floor(k * 6); break; }
    case 'erase': { const w = sin(k * 22); m.right = [.1 + .34 * w, .1, -.8 - .08 * cos(k * 22)]; m.left = [-.22, .4, -.4]; m.lean = -.05; m.stroke = floor(k * 7); break; }
    case 'carry': m.right = [.2, .3 + .7 * k, -.6]; m.left = [-.2, .3 + .7 * k, -.6]; m.kneel = 1 - k;
  }
  if(technique){
    // Firm hand over the hilt. The second handedness cuts back from the
    // flank, with short strokes and a final movement away from the hide.
    const short=technique.includes('-quick-'),sign=technique.endsWith('-1')?-1:1;
    const wave=sin(k*(short?4:9)*PI)*(1-m.free)*sin(k*PI);
    if(rite==='flay'&&sign<0)m.right[0]=.08-m.right[0];
    m.right[0]+=sign*wave*(short?.05:.022);
    m.right[1]+=.024*(1-m.free)+.012*wave;
    m.wrist=sign*(short?.4:.23)+wave*.12;
    m.blade=0;
  }
  return m;
}

/** What the hands do on a body, and what they tear from it. */
export class RiteHands {
  readonly root = new T.Group();
  private readonly pieces = new Map<Part, T.Mesh>(); private readonly fresh = new T.Color(0xff9d8c);
  private stroke = -1; private rite?: Rite; private last?: {part: Part; left: number}; private on = 0; private readonly v = new T.Vector3(); private readonly w = new T.Vector3(); private readonly m = new T.Matrix4();
  private tool?:T.Group;
  private drawTool(move:RiteMove,at:T.Vector3,frame:T.Quaternion){
    if(move.wrist===undefined||move.free>.9)return;
    if(!this.tool){
      this.tool=flayerModel();this.tool.name='rite-flaying-tool';this.root.add(this.tool);
    }
    const g=this.tool;
    g.visible=true;g.position.copy(at);
    g.quaternion.copy(frame);g.rotateY(move.wrist);g.rotateX(-.53);g.rotateZ(.1);
    // The local handle extends to +13 cm. Bring its centre to the palm.
    g.translateZ(-.066);
    (g.userData.beam as T.Mesh).scale.z=.88+.16*Math.abs(move.wrist);
  }
  constructor() { this.root.name = 'rite-hands'; }
  /** True while a gesture, or the look at what it gave, holds the hands. */
  get busy() { return this.on > .02 || !!this.last; }
  /** A new stroke of the blade or the hands: the place to open. */
  begin(work: {rite: Rite; k: number; technique?:HuntRiteTechniqueV281} | undefined, dt: number) {
    if(this.tool)this.tool.visible=false;
    const move = work && riteMove(work.rite, work.k,work.technique); this.on = T.MathUtils.damp(this.on, Number(!!work), 11, dt); let hit = false;
    if (work && move) { if (this.rite !== work.rite) { this.rite = work.rite; this.stroke = move.stroke; this.last = undefined; } else if (this.stroke !== move.stroke) { this.stroke = move.stroke; hit = true; } if (move.free > .9 && move.part) this.last = {part: move.part, left: 1}; }
    else { this.rite = undefined; if (this.last && (this.last.left -= dt) <= 0) this.last = undefined; }
    return {move, hit, on: this.on};
  }
  /** Seen from outside. `at`: middle of the body on the ground. */
  far(hunter: T.Group, move: RiteMove | undefined, at: T.Vector3 | undefined, time: number, bulk = 0) {
    const lift = move?.part || move?.blade ? clamp(1.45 * bulk - .3, 0, .62) * (1 - move.free) : 0;
    const trunk = hunter.children[0], k = this.on; for (const p of this.pieces.values()) p.visible = false; if (k < .02 && !this.last) return;
    if (at && move) {
      // It turns to the body and comes within reach of it.
      const dx = at.x - hunter.position.x, dz = at.z - hunter.position.z, d = Math.hypot(dx, dz), want = Math.atan2(-dx, -dz), gap = Math.min(move.part || move.kneel ? Math.max(.95, .55 + bulk) : 2.1, d);
      if (d > .05) { hunter.rotation.y += Math.atan2(sin(want - hunter.rotation.y), cos(want - hunter.rotation.y)) * k; hunter.position.x += dx / d * (d - gap) * k; hunter.position.z += dz / d * (d - gap) * k; }
    }
    if (move) {
      const p = {} as Pose; for (const key of Object.keys(stand) as (keyof Pose)[]) p[key] = lerp(stand[key], knee[key], move.kneel * k); p.lean += move.lean * k; bend(trunk, p, 0, time);
      const [rx, ry, rz] = move.right, [lx, ly, lz] = move.left; reachTo(trunk, 1, rx, ry + lift, rz, k); reachTo(trunk, -1, lx, ly + lift, lz, k);
      if(move.wrist!==undefined){
        const hand=trunk.getObjectByName('elbow1')!;
        this.drawTool(move,hand.localToWorld(this.w.set(0,-.4,-.05)),hunter.quaternion);
      }
    }
    const part = move?.free ? move.part : this.last?.part; if (!part || !move && !this.last) return;
    if (!move) { reachTo(trunk, -1, -.12, 1.42, -.52, Math.min(1, this.last!.left * 4)); }
    const piece = this.piece(part), hand = (s: number, out: T.Vector3) => { const e = trunk.getObjectByName('elbow' + s)!; e.updateWorldMatrix(true, false); return e.localToWorld(out.set(0, -.4, -.05)); };
    const l = hand(-1, this.v), both = !!move && (part === 'horn' || part === 'hide'); if (both) l.add(hand(1, this.w)).multiplyScalar(.5); else if (part === 'spine' && move) hand(1, l); else if ((part === 'tooth' || part === 'claw') && move) hand(1, l);
    this.root.position.set(0, 0, 0); piece.position.copy(l); piece.rotation.set(.1, hunter.rotation.y + (part === 'hide' ? 0 : .5), 0, 'YXZ'); piece.scale.setScalar(part === 'spine' ? 1.75 : part === 'tooth' || part === 'claw' ? 1.35 : 1.2);
    if (part === 'hide' && move && at) { // Stretched from the hands to the flesh it leaves.
      const to = this.w.copy(at); to.y += .3; const long = Math.max(.25, l.distanceTo(to)); this.m.lookAt(l, to, this.v.clone().set(0, 1, 0)); piece.quaternion.setFromRotationMatrix(this.m).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), PI / 2)); piece.scale.set(2.1, long / .5, 2.1);
    }
    piece.visible = true;
  }
  /** Seen from the eyes: offsets of both forearms in the view. */
  near(right: T.Object3D, left: T.Object3D, move: RiteMove | undefined, narrow: number, camera: T.PerspectiveCamera) {
    const k = this.on; for (const p of this.pieces.values()) p.visible = false; if (k < .02 && !this.last) return;
    const place = (o: T.Object3D, [x, y, z]: P3, s: number) => { this.v.set(x * .95 * narrow + s * .05, clamp(-.36 + .3 * (y - .3), -.4, .06), -.52 + .55 * (z + .75) * .6 - .06); o.position.lerp(this.v, k); o.rotation.set(lerp(o.rotation.x, .28 - .5 * (y - .3), k), lerp(o.rotation.y, .32 * s, k), lerp(o.rotation.z, .2 * s, k)); };
    if (move) {
      place(right,move.right,1);place(left,move.left,-1);
      if(move.wrist!==undefined)this.drawTool(move,right.localToWorld(this.w.set(0,.035,-.04)),camera.quaternion);
    }
    const part = move?.free ? move.part : this.last?.part; if (!part) return; const piece = this.piece(part), f = move?.free ?? 1;
    // Lifted before the eyes.
    this.v.set(-.02 * narrow, lerp(-.34, part === 'spine' ? .2 : .06, f), -.72); piece.position.copy(this.v).applyQuaternion(camera.quaternion).add(camera.position); piece.quaternion.copy(camera.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(.1, .5, .05))); piece.scale.setScalar(part === 'hide' ? .95 : part === 'spine' ? 1 : .9); piece.visible = true;
  }
  private piece(part: Part) { let p = this.pieces.get(part); if (!p) { const m = matter().clone(); m.color.copy(this.fresh); m.roughness = .28; p = new T.Mesh(shapeOf(part), m); p.castShadow = true; p.frustumCulled = false; this.pieces.set(part, p); this.root.add(p); } return p; }
  dispose() {
    this.tool?.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();(o.material as T.Material).dispose();}});
    this.root.removeFromParent(); for (const p of this.pieces.values()) (p.material as T.Material).dispose(); this.pieces.clear(); }
}
