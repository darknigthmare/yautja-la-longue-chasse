import * as T from 'three';
import type {Perch} from './fieldTraversal';
import type {LeapCue, LeapScene} from './exoLeapSession';
import {leapTuning} from './exoLeap';
import {travel, type ExoPoint} from './exoTerrain';
import type {ExoChart} from './ExoGround';

const {lerp, clamp, smoothstep} = T.MathUtils, POINTS = 40;
type Joint = 'shoulder' | 'elbow' | 'hip' | 'knee' | 'ankle';
type Pose = {lean: number; drop: number; joints: (side: number) => Partial<Record<Joint, [number, number]>>};
/** Low on both legs, arms drawn back. */
const loaded: Pose = {lean: -.62, drop: .33, joints: s => ({shoulder: [-.95, s * .3], elbow: [.35, 0], hip: [1.72, s * .16], knee: [-1.95, 0], ankle: [.72, 0]})};
/** One knee leads, the arms pull upwards. */
const rising: Pose = {lean: -.2, drop: 0, joints: s => ({shoulder: [s > 0 ? 2.35 : 1.2, s * .3], elbow: [.5, 0], hip: s > 0 ? [1.35, .05] : [-.3, -.05], knee: [s > 0 ? -1.6 : -.4, 0], ankle: [-.45, 0]})};
/** Feet ahead looking for the ground, arms wide. */
const falling: Pose = {lean: -.3, drop: 0, joints: s => ({shoulder: [.75, s * 1.15], elbow: [.6, 0], hip: [s > 0 ? .95 : .55, s * .14], knee: [s > 0 ? -.95 : -.75, 0], ankle: [.15, 0]})};
/** On a limb: folded on both legs, one hand on the bark, the head up. */
const perched: Pose = {lean: -.5, drop: .47, joints: s => ({shoulder: s > 0 ? [.62, .1] : [.35, -.5], elbow: [s > 0 ? .12 : .9, 0], hip: [2.02, s * .34], knee: [-2.35, 0], ankle: [.72, 0]})};
/** Hand over hand on the bark, the opposite knee high. `q` turns with the height gained. */
const climbing = (q: number): Pose => ({lean: -.12, drop: 0, joints: s => { const w = Math.sin(q) * s; return {shoulder: [2.3 + .55 * w, s * -.12], elbow: [.75 - .5 * w, 0], hip: [1.15 - .6 * w, s * .42], knee: [-1.65 + .7 * w, 0], ankle: [.3, 0]}; }});
/** The bound between two limbs: a long stride, arms open. `lead` is the leg in front. */
const striding = (lead: number, k: number): Pose => ({lean: -.42 + .3 * k, drop: .04, joints: s => s === lead
  ? {shoulder: [-.75 + .5 * k, s * .55], elbow: [.7, 0], hip: [1.45 - .35 * k, s * .08], knee: [-1.35 + 1.05 * k, 0], ankle: [-.2 + .4 * k, 0]}
  : {shoulder: [1.5 - .6 * k, s * .4], elbow: [.6, 0], hip: [-.72 + 1.1 * k, s * .08], knee: [-.35 - .9 * k, 0], ankle: [-.55, 0]}});
/** Both blades over the head. */
const striking: Pose = {lean: .14, drop: 0, joints: s => ({shoulder: [2.75, s * .12], elbow: [.85, 0], hip: [.75, s * .16], knee: [-1.3, 0], ankle: [-.2, 0]})};

function take(hunter: T.Group, pose: Pose, k: number) {
  if (k <= 0) return;
  const body = hunter.children[0];
  body.rotation.x = lerp(body.rotation.x, pose.lean, k); body.rotation.y = lerp(body.rotation.y, 0, k); body.position.y -= pose.drop * k;
  for (const s of [-1, 1]) for (const [name, [x, z]] of Object.entries(pose.joints(s))) {
    const r = body.getObjectByName(name + s)!.rotation;
    r.x = lerp(r.x, x, k); r.y = lerp(r.y, 0, k); r.z = lerp(r.z, z, k);
  }
}

const risers: Pose = {lean:.083,drop:0,joints:s=>({shoulder:[2.38,s*.37], elbow:[.92,0], hip:[s>0?.72:.51,s*.18], knee:[-.82,0], ankle:[.14,0]})};
const seated: Pose = {lean:-.06,drop:.12,joints:s=>({shoulder:[.74,s*.21], elbow:[1.02,0], hip:[.87,s*.16], knee:[-1.11,0], ankle:[.14,0]})};
export function dropPose(hunter:T.Group, a:import('./reserveFlight').Approach) {
  const feet = 1 - smoothstep(a.high,0,3);
  if(a.transport==='parachute') {
    take(hunter,falling,(1-a.canopy)*(1-feet));
    take(hunter,risers,a.canopy*(1-feet*.72));
    take(hunter,loaded,.83*feet*(1-smoothstep(a.landed,.06,.65)));
  } else take(hunter,seated,1-smoothstep(a.landed,.16,.71));
}

/** The stroke follows motion, the hands follow the height gained. */
export function passagePose(hunter:T.Group,p:Perch,time:number,pace:number){
  if(p.mode==='drop')take(hunter,falling,.81);
  else if(p.mode==='climb')take(hunter,climbing(4.68*p.lift),1);
  else if(p.mode==='swing'){
    const s=p.swing!;
    take(hunter,climbing(s.angle+.2),1);
    const body=hunter.children[0];body.rotation.x+=s.angle*.47;
    for(const n of [-1,1]){
      const arm=body.getObjectByName('shoulder'+n)!;
      arm.rotation.x=2.19+.23*n;arm.rotation.z=-n*.16;
    }
  }else if(p.mode==='swim'){
    const drive=T.MathUtils.clamp(pace/2.5,0,1),cycle=time*4.9;
    take(hunter,{lean:-.27-.88*drive,drop:.02,joints:s=>{
      const beat=cycle+s*Math.PI/2;
      return {shoulder:[.95+1.51*Math.sin(beat),s*(.78+.61*Math.cos(beat))],
        elbow:[.63+.52*Math.cos(beat),0],hip:[.31+.46*Math.sin(beat),s*.21],
        knee:[-.63-.41*Math.sin(beat+.72),0],ankle:[-.37,0]};
    }},.94);
  }
}

/** The body of a leap, and the mark of its landing on the ground. */
export class LeapView {
  readonly mark: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
  private low = 0; private air = 0; private fall = 0; private blade = 0; private shock = 0; private dip = 0; private charge = 0;
  private squat = 0; private bark = 0; private bound = 0; private lead = 1; private share = 0; private grip = 0;
  constructor() {
    const g = new T.BufferGeometry(), index: number[] = [];
    g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(POINTS * 6), 3));
    for (let i = 0; i < POINTS; i++) { const a = 2 * i, b = 2 * ((i + 1) % POINTS); index.push(a, a + 1, b, b, a + 1, b + 1); }
    // A crown of light: full on the ground, gone at the top, so it reads from any height.
    g.setAttribute('color', new T.Float32BufferAttribute(Array.from({length: POINTS * 2}, (_, i) => [1, 1, 1, i % 2 ? 0 : 1]).flat(), 4));
    g.setIndex(index);
    this.mark = new T.Mesh(g, new T.MeshBasicMaterial({color: 0x72ffeb, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, fog: false, vertexColors: true}));
    this.mark.frustumCulled = false; this.mark.visible = false;
  }
  /** Follows the leap. Returns how much the eyes sink, in metres. */
  update(l: LeapScene | null | undefined, cues: readonly LeapCue[] | undefined, dt: number, still: boolean) {
    for (const c of cues ?? []) if (c.type === 'land') this.shock = clamp(.25 + c.speed / 15, 0, 1);
    const go = (from: number, to: number, rate: number) => from + (to - from) * (1 - Math.exp(-dt * rate)), air = l?.phase === 'air';
    this.charge = l?.phase === 'crouch' ? l.charge : 0;
    this.low = go(this.low, l?.phase === 'crouch' ? .62 + .38 * l.charge : 0, air ? 26 : 16);
    this.air = go(this.air, Number(air), air ? 16 : 22);
    this.fall = go(this.fall, air ? smoothstep(-l!.speed, -1.5, 3.5) : 0, 9);
    const c = l?.canopy, bounds = c?.kind === 'hop' || c?.kind === 'climb' && !!c.limb.rim, up = c?.kind === 'climb' && !bounds || c?.kind === 'down';
    this.squat = go(this.squat, Number(c?.kind === 'stand' || up && c!.k > .9), 13); this.bark = go(this.bark, Number(up && c!.k > .08 && c!.k < .9), 14); this.bound = go(this.bound, Number(bounds), 20);
    if (c && bounds) { this.lead = c.foot ? 1 : -1; this.share = c.k; } if (up) this.grip += Math.abs(l!.speed) * dt * 2.6;
    this.blade = go(this.blade, Number(air && l!.blade), 14);
    this.shock = Math.max(0, this.shock - dt * (2.1 + 1.4 * (1 - this.shock)));
    this.dip = go(this.dip, .34 * this.low + .46 * this.shock, 24);
    return still ? 0 : this.dip;
  }
  pose(hunter: T.Group) {
    const {air} = this;
    take(hunter, rising, air * (1 - this.fall)); take(hunter, falling, air * this.fall); take(hunter, striking, air * this.blade);
    take(hunter, striding(this.lead, this.share), this.bound); take(hunter, climbing(this.grip), this.bark); take(hunter, perched, this.squat);
    take(hunter, loaded, Math.max(this.low * (1 - air), this.shock * .92 * (1 - air)));
  }
  /** A ring where the feet would come down, tighter as the legs load. */
  draw(at: ExoPoint | null | undefined, chart: ExoChart | undefined, radius: number, lift: (x: number, z: number) => number, from: T.Vector3) {
    this.mark.visible = !!at && !!chart;
    if (!at || !chart) return;
    const p = this.mark.geometry.getAttribute('position'), centre = chart.position(at), far = Math.hypot(centre.x - from.x, centre.z - from.z), r = 1.25 - .5 * this.charge + far * .02;
    for (let i = 0; i < 2 * POINTS; i++) { const q = chart.position(travel(at, 2 * Math.PI * (i >> 1) / POINTS, r, radius)); p.setXYZ(i, q.x, q.y + lift(q.x, q.z) + (i % 2 ? .55 + far * .045 : -.1), q.z); }
    p.needsUpdate = true;
    this.mark.material.opacity = far < 1 ? 0 : .55 + .4 * this.charge; this.mark.material.color.setHex(this.charge >= 1 ? 0xff8420 : 0x0fb39d);
  }
  dispose() { this.mark.geometry.dispose(); this.mark.material.dispose(); }
}
/** Dust thrown by the feet, from 0 to 1. */
export const kicked = (c: LeapCue) => c.type === 'leap' ? .25 + .5 * c.charge : c.type === 'land' ? clamp((c.speed - 2) / leapTuning.harm.freeMps, .12, 1.3) : 0;

/** Measured clearance above the sole. Fold both knees first. At a
 * crawl, alternate the extended forearm and the opposite knee. */
export function lowPose(hunter:T.Group,room:number,time:number,pace:number){
  const k=1-smoothstep(room,1.31,2.38);
  if(k<=0)return;
  const flat=1-smoothstep(room,.72,1.42);
  const stroke=Math.sin(time*7)*Math.min(1,pace*.24);
  take(hunter,{lean:lerp(-.89,-1.545,flat),drop:0,joints:s=>{
    const lead=s*stroke,reach=smoothstep(flat,.05,1);
    return {
      shoulder:[lerp(.9+lead*.21,2.53+lead*.5,reach),s*(.33+.21*reach)],
      elbow:[.57+.12*lead+.53*reach,0],
      hip:[lerp(2.07+.42*lead,.39+.35*lead,flat),s*lerp(.34,.48,flat)],
      knee:[lerp(-2.31-.33*lead,-.55-.42*lead,flat),0],
      ankle:[lerp(.93,-.62,flat),0]
    };
  }},k);
  const hip=hunter.children[0].position;
  hip.y=lerp(hip.y,lerp(.494,.305,flat),k);
}

/** The taking hand follows the same clock as the six actual inputs. */
export function claimPose(hunter:T.Group,rite:import('../systems/trophyRitual').TrophyRitualState|null,lift:number){
  const pulse=rite?.phase==='cue'?Math.sin(Math.min(1,rite.cueElapsedSeconds/.54)*Math.PI):0;
  const hold=rite?.sequence[rite.cueIndex];
  const k=rite?smoothstep(rite.elapsedSeconds,0,.24):1;
  take(hunter,{lean:lerp(-.63-.15*pulse,.12,lift),drop:.48*(1-lift),joints:s=>{
    const hand=(s<0)===(hold==='left'||hold==='interact');
    return {
      shoulder:[lerp(1.02+(hand?.4:-.13)*pulse,s>0?2.81:-.37,lift),s*(.19+.23*lift)],
      elbow:[lerp(.34+(hand?0:.44),s>0?.51:.16,lift),0],
      hip:[lerp(s>0?1.83:1,.17,lift),s*.25],
      knee:[lerp(s>0?-1.78:-2.3,-.24,lift),0],ankle:[.57*(1-lift),0]
    };
  }},k);
}
