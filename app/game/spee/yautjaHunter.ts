import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {alloys} from './tailor';
import {bench,tailored,fittings,type DressView} from './yautjaFittings';
import {claws, flesh, joints, paint, skinMaterial} from './yautjaBody';
import {dress} from './yautjaArmour';
import {clad} from './matter';
import {Forge, gearMaterial, type Joint} from './yautjaForge';
import {coarser} from './sculpt';
import {cover, gape, headOf, type Head} from './yautjaHead';
import {castMask} from './yautjaMasks';
import {regalia} from './yautjaRegalia';
import {attire} from './yautjaAttire';
import {barsOf} from './yautjaLocks';
import {HOSES, MaskHoses} from './yautjaHoses';
import {Veil, yields} from './yautjaVeil';
import {FIRST_HUNTER, HUNTERS, hunterLook, KIN, type HunterLook} from './yautjaRoster';

export {FIRST_HUNTER, HUNTERS, hunterLook, KIN, type HunterLook};

export type Mood = 'calm' | 'alert';
type Live = {head: Head; hoses?: MaskHoses; more: T.Object3D[]; flaps: T.Object3D[]; legs: T.Object3D[]; cape?: T.Object3D; neck: T.Object3D; hinge: T.Object3D; last: number; gait: number; open: number; roar: number; roarFor: number; roarOpen: number; mood: Mood; tense: number; blink: number; stare: T.Group; flare: number; masked: boolean; /** 0 on the face, 1 at the belt. */ off: number; /** Parts that grow lighter with distance, and how light they are now. */ fine: {mesh: T.Mesh; near: T.BufferGeometry; /** Thin things keep a finer grain. */ grain: number}[]; level: number;budget?:{meshes:T.Mesh[];gain:number[]}};
const gears = new Map<string, Map<Joint, T.BufferGeometry>>(), FLAP = {'flap-1': [0, .05, -.135], flap1: [0, .05, .135], cape: [0, .69, .1]} as const;
// Static casts are shared. Custom suits use a short cache of refitted
// frames so browsing styles never retains every possible combination.
const masksMade=new Map<string,T.BufferGeometry>(),altered=new Map<string,Map<Joint,T.BufferGeometry>>();
/** A resident can bring a local costume. It is never registered as an
 * unlockable hunter or a donor of equipment in the player's wardrobe. */
export type NativeCostume={look:HunterLook;adorn:(bench:Forge)=>void};
export const hasRig=(look:HunterLook)=>gears.has(look.id)&&(!look.mask||masksMade.has(look.mask));
export function installRig(look:HunterLook,whole:Map<Joint,T.BufferGeometry>){
  const mask=whole.get('mask');
  if(look.mask&&mask&&!masksMade.has(look.mask))masksMade.set(look.mask,mask);
  if(!gears.has(look.id)){
    whole.delete('mask');
    gears.set(look.id,whole);
  }
}
export function gearOf(look:HunterLook,d?:DressView,costume?:NativeCostume){
  const cut=d?.fit.armour,key=cut?look.id+'/'+cut:look.id;
  const store=cut?altered:gears;
  let pieces=store.get(key);
  if(!pieces){
    const f=bench(look.build);
    dress(f,look.suit);
    costume?.adorn(f);
    if(look.suit.regalia)(regalia[look.suit.regalia]??attire[look.suit.regalia])!(f,look.suit);
    pieces=f.build();store.set(key,pieces);
    if(cut&&store.size>6)store.delete(store.keys().next().value!);
  }
  if(!look.mask)return pieces;
  let shell=masksMade.get(look.mask);
  if(!shell){
    const f=new Forge({});castMask(f,look.mask);
    shell=f.build().get('mask')!;masksMade.set(look.mask,shell);
  }
  return new Map(pieces).set('mask',shell);
}
const nails = new Map<string, T.BufferGeometry>(), nailsOf = (s: number, where: 'open' | 'grip' | 'foot') => nails.get(where + s) ?? nails.set(where + s, mergeGeometries(claws(s, where))!).get(where + s)!;

/** `group.children[0]` is the trunk, named `scout`; hips, knees, ankles, shoulders and elbows keep their names. */
export function yautja(id?: string,view?:DressView,costume?:NativeCostume): T.Group {
  const group = new T.Group(), trunk = new T.Group();
  group.name = 'yautja'; group.add(trunk); trunk.name = 'scout';
  const bones = joints(trunk), node = (n: string) => trunk.getObjectByName(n)!;
  for (const s of [-1, 1]) { const elbow = new T.Group(); elbow.name = 'elbow' + s; elbow.position.y = -.37; node('shoulder' + s).add(elbow); }
  const neck = new T.Group(), hinge = new T.Group(); neck.name = 'planet-neck'; hinge.name = 'planet-visor'; neck.position.y = .831; trunk.add(neck, hinge);
  group.userData.bones = bones; become(group,id,view,costume); return group;
}
/** The eyes that catch fire for an instant: a slanted slit, then a halo. They shine through the veil. */
function stareOf(color: string) {
  const g = new T.Group(), halo = () => new T.ShaderMaterial({uniforms: {tint: {value: new T.Color(color)}, power: {value: 0}}, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying vec2 at;void main(){at=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 at;uniform vec3 tint;uniform float power;void main(){float r=length(at),slit=exp(-pow(length(at*vec2(2.6,8.)),2.)),h=pow(max(0.,1.-r),2.6);gl_FragColor=vec4(mix(tint,vec3(1.,.97,.82),slit)*(slit*1.7+h*.55)*power,1.);}'}), m = halo();
  g.name = 'stare'; g.visible = false;
  for (const s of [-1, 1]) { const q = new T.Mesh(new T.PlaneGeometry(.15, .15), m); q.position.set(s * .047, .112, -.172); q.rotation.set(0, Math.PI + s * .22, s * .3, 'YXZ'); q.renderOrder = 8; q.userData.bare = true; g.add(q); }
  return g;
}
/** How far the plates of a shoulder stand out: the locks lie on them. */
const padOf = (pieces:Map<Joint,T.BufferGeometry>, s: -1 | 1) => { const g = pieces.get(`shoulder${s}`); if (!g) return 0; g.computeBoundingBox(); return T.MathUtils.clamp(g.boundingBox!.max.y * .92, 0, .17); };
const own = (o: T.Object3D) => { o.userData.own = true; return o; };
/** Another hunter on the same joints: what hangs from them, weapons and instruments, stays. False when nothing changes. */
export function become(group:T.Group,id?:string,view?:DressView,costume?:NativeCostume):boolean {
  const base=costume?.look??hunterLook(id),d=view?.id===base.id?view:undefined;
  const key=d&&(d.limbs.length||d.fit.plate||d.fit.armour||d.fit.alloy!=='native'||d.fit.pack!=='native')?d.key:'';
  if(group.userData.look===base.id&&group.userData.outfit===key)return false;
  const look=tailored(base,d),pieces=new Map(gearOf(look,d,costume));
  const implants=d&&(d.limbs.length||d.fit.pack!=='native')?fittings(look,d):undefined;
  if(implants)for(const [joint,g] of implants){
    if(joint==='neck')continue;
    const native=pieces.get(joint);
    // One draw for the moving joint, even with a fully reconstructed limb.
    // Leave all catalogue buffers untouched.
    pieces.set(joint,native?mergeGeometries([native,g])!:g);
    if(native)g.dispose();
  }
  const trunk = group.children[0] as T.Group, node = (n: string) => trunk.getObjectByName(n)!, old: T.Object3D[] = [], done = new Set<T.Material>();
  trunk.traverse(o => { if (o.userData.own) old.push(o); });
  for (const o of old) { o.removeFromParent(); o.traverse(m => { if (m instanceof T.Mesh || m instanceof T.Points) { done.add(m.material as T.Material); (m.geometry as T.BufferGeometry).dispose(); } if (m instanceof T.SkinnedMesh) m.skeleton.dispose(); }); }
  for (const m of done) m.dispose();
  const skin = skinMaterial(look.skin), gear = gearMaterial(), horn = clad(new T.MeshStandardMaterial({vertexColors: true, roughness: .42}), 'bone', 22, .4), claw = clad(new T.MeshStandardMaterial({color: 0x15110e, roughness: .34}), 'bone', 24, .4), steel = clad(new T.MeshStandardMaterial({color: 0x8f979f, roughness: .34, metalness: .6}), 'metal', 18, .6);
  const tint=d?.fit.alloy??'native';
  if(tint!=='native'){
    const color=new T.Color(alloys[tint].metal);
    gear.userData.alloy.value.set(color.r,color.g,color.b,.83);
  }
  const put = (to: T.Object3D, g: T.BufferGeometry, m: T.Material, name: string) => { const mesh = new T.Mesh(g, m); mesh.name = name; to.add(own(mesh)); return mesh; };
  const {h, mesh} = flesh(look.build, skin, trunk, group.userData.bones); own(mesh);
  for (const s of [-1, 1] as const) {
    for (const pose of ['open', 'grip'] as const) { const hand = new T.Group(); hand.name = 'hand-' + pose; hand.visible = pose === 'open'; const rebuilt = look.suit.fist===s||d?.limbs.some(v=>v.site===(s<0?'leftArm':'rightArm')); put(hand, h.hands[`${pose}${s}`], rebuilt ? steel : skin, 'hide'); put(hand, nailsOf(s, pose), rebuilt ? steel : claw, 'claw'); node('elbow' + s).add(own(hand)); }
    put(node('ankle' + s), nailsOf(s, 'foot'), claw, 'claw');
  }
  // Two more arms, lower on the flanks: `stir` makes them follow the first pair.
  const more: T.Object3D[] = [];
  if (look.suit.four) for (const s of [-1, 1] as const) {
    const arm = new T.Group(), elbow = new T.Group(); arm.name = 'second' + s; elbow.name = 'second-elbow' + s; arm.position.set(s * .245 * look.build.bulk, .43, .015); arm.scale.setScalar(.92); elbow.position.y = -.37; arm.add(elbow); trunk.add(own(arm)); more.push(arm);
    put(arm, paint(h.limb[`arm${s}`].skin(.0145, new T.Box3(new T.Vector3(-.16, -.44, -.16), new T.Vector3(.16, .13, .16))), (q, n) => ({tone: T.MathUtils.clamp(.6 + .3 * n.z + .3 * n.x * s, 0, 1), mesh: 0, limb: q.clone().setY(q.y + 3)})), skin, 'hide');
    put(elbow, h.hands[`open${s}`], skin, 'hide'); put(elbow, nailsOf(s, 'open'), claw, 'claw'); put(elbow, pieces.get(`elbow${s}`)!, gear, 'gear');
  }
  const neck = node('planet-neck'), hinge = node('planet-visor'), head = headOf(look, skin, horn, look.id, barsOf(look.build, [padOf(pieces, -1), padOf(pieces, 1)])), stare = stareOf(look.stare ?? '#ffc23a'); neck.add(own(head.root), own(stare)); head.locks?.bind(trunk);
  // Locks and eyes have their own: the whole head goes with the front.
  const cut = new Set<T.Material>([skin, gear, horn, claw, steel]); head.root.traverse(o => { if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial) cut.add(o.material); });
  // Hoses only where a sealed plate feeds them.
  const hoses = sealed(look.mask) ? new MaskHoses(new T.MeshStandardMaterial({color: 0x5d5a52, roughness: .42, metalness: .55})) : undefined;
  if (hoses) { neck.add(own(hoses.root)); hoses.root.traverse(o => { if (o instanceof T.Mesh) cut.add(o.material); }); }
  for (const m of cut) yields(m, veilOf(group).uniforms);
  const before = liveOf(group), live: Live = {head, hoses, more, neck, hinge, flaps: [], legs: [node('hip-1'), node('hip1')], last: before?.last ?? 0, gait: 0, open: 0, roar: -1, roarFor: 1.7, roarOpen: 1, mood: 'calm', tense: 0, blink: 0, stare, flare: 0, masked: false, off: before?.off ?? 0, fine: [], level: 0};
  delete group.userData.faceplate;
  for (const [joint, g] of pieces) {
    if (joint === 'mask') {
      const plate=gearMaterial();plate.userData.alloy.value.copy(gear.userData.alloy.value);yields(plate,veilOf(group).uniforms);
      group.userData.faceplate=put(hinge,g,plate,'planet-faceplate');continue;
    }
    if (joint === 'cape' || joint === 'flap-1' || joint === 'flap1') { const pivot = new T.Group(); pivot.name = joint; pivot.position.fromArray(FLAP[joint]); trunk.add(own(pivot)); put(pivot, g, gear, 'gear'); if (joint === 'cape') live.cape = pivot; else live.flaps.push(pivot); continue; }
    put(joint === 'scout' ? trunk : node(joint), g, gear, 'gear');
  }
  const optics=implants?.get('neck');
  if(optics){
    const lens=gearMaterial();yields(lens,veilOf(group).uniforms);
    const part=put(head.bare,optics,lens,'reconstruction-neck');
    delete part.userData.own;
  }
  group.userData.implants=implants?Array.from(implants.keys()):[];
  group.userData.outfit=key;
  group.userData.plate=look.mask;
  group.scale.setScalar(look.height / 2.2); group.userData.look = look.id; group.userData.live = live; group.userData.cloaked = undefined;
  group.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const lock=o.name==='locks'||o.name==='lock-bands',plate=o===group.userData.faceplate;
    const metal=o.material===gear,hand=o.material===steel;
    if(!(lock||plate||metal||hand||o.material===skin||o.name==='reconstruction-neck'))return;
    if((o.geometry.index?.count??o.geometry.getAttribute('position').count)<=900)return;
    const grain=lock?look.locks?.grain==='plait'?1.25:(key||costume)?.86:.4:plate?key?.53:.38:metal?key||costume?1.09:.7:1;
    live.fine.push({mesh:o,near:o.geometry,grain});
  });
  // When heavy regalia and a full set of replacement limbs share the rig,
  // keep every moving silhouette. Simplify sub-centimetre interior detail
  // on the suit before touching skin or optical parts.
  if(key||costume){
    const meshes:T.Mesh[]=[];
    const owned=(o:T.Object3D|null):boolean=>!!o&&o!==group&&(!!o.userData.own||owned(o.parent));
    group.traverse(o=>{
      // Budget for the whole uncovered head AND the plate on the hip.
      // Weapons attached by the live scene have a budget of their own.
      if(o instanceof T.Mesh&&o.name!=='under'&&o.parent?.name!=='hand-grip'&&owned(o))meshes.push(o);
    });
    live.budget={meshes,gain:[1,1,1]};
    const triangles=weigh(meshes);
    if(triangles>=277500){
      const cell=triangles<300000?.007:triangles<327000?.011:.014;
      for(const entry of live.fine)if(entry.mesh.material===gear||entry.mesh===group.userData.faceplate){
        entry.mesh.geometry=entry.near=coarser(entry.near,cell*entry.grain);
      }
      if(weigh(meshes)>=277500){
        for(const entry of live.fine)if(entry.mesh.material===skin||entry.mesh===group.userData.faceplate)
          entry.mesh.geometry=entry.near=coarser(entry.near,.007);
      }
    }
  }
  unmask(group, live.off);
  return true;
}
/** Metres from the eye where each lighter body takes over, and the grain it is drawn with. */
export const BODY_DETAIL = [{from: 9, cell: .022}, {from: 30, cell: .045}] as const;
/** Close to the eye every wart counts; far from it only the shape does. A step back of a tenth before the finer one returns. */
const weigh=(meshes:T.Mesh[])=>meshes.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3,0);
export function focus(live: Pick<Live, 'fine' | 'level' | 'hoses'|'budget'>, metres: number) {
  const level = BODY_DETAIL.reduce((n, d, i) => metres > d.from * (live.level > i ? .9 : 1) ? i + 1 : n, 0); if (level === live.level) return;
  live.level=level;if(live.hoses)live.hoses.root.visible=!level;
  const budget=live.budget;
  let gain=budget?.gain[level]??1;
  for(;;){
    for(const {mesh,near,grain} of live.fine)mesh.geometry=level?coarser(near,BODY_DETAIL[level-1].cell*grain*gain):near;
    if(!level||!budget||gain>=2||weigh(budget.meshes)<(level===1?118500:68500))break;
    budget.gain[level]=gain*=1.24;
  }
}
const liveOf = (group: T.Object3D) => group.userData.live as Live | undefined;
/** True when a mask can leave this face. */
export const masks = (group: T.Object3D) => !!group.userData.plate;
const belt = new T.Vector3(.262, .055, -.045), hung = new T.Quaternion().setFromEuler(new T.Euler(.16, -1.22, 0, 'YXZ')), middle = new T.Vector3(0, .11, -.12), from = new T.Vector3(), to = new T.Vector3();
/** Where the centre of the mask is, in the space of the trunk: the hand that carries it goes there. */
export function maskAt(group: T.Object3D, out: T.Vector3) { const live = liveOf(group)!; return out.copy(middle).applyQuaternion(live.hinge.quaternion).add(live.hinge.position); }
/** The mask leaves the face by the front, then hangs at the right hip: 0 worn, 1 hung. */
export function unmask(group: T.Object3D, off: number) {
  const live = liveOf(group); if (!live) return;
  live.off = off; place(live);
  // A breather leaves the face in the open.
  const worn = lifted(off) < .06 && sealed(group.userData.plate); live.hoses?.set(off);
  if (live.masked !== worn) { live.masked = worn; cover(live.head, worn); }
}
/** A plate that covers the whole face, and not a breather or glasses. */
const sealed = (id?: string | null) => !!id && id !== 'breather' && id !== 'goggles' && id !== 'corsair';
/** The way of the plate itself, once its hoses are off: 0 on the face, 1 at the belt. */
export const lifted = (off: number) => T.MathUtils.clamp((off - HOSES) / (1 - HOSES), 0, 1);
function place({hinge, neck, off: clock}: Live) {
  const off = lifted(clock);
  if (off <= 0) { hinge.position.copy(neck.position); hinge.quaternion.copy(neck.quaternion); return; }
  const {smoothstep} = T.MathUtils, down = smoothstep(off, .14, 1), out = smoothstep(off, 0, .22) * (1 - smoothstep(off, .5, 1));
  hinge.quaternion.slerpQuaternions(neck.quaternion, hung, smoothstep(off, .3, 1));
  from.copy(middle).applyQuaternion(neck.quaternion).add(neck.position); to.lerpVectors(from, belt, down); to.z -= .2 * out; to.x += .1 * Math.sin(Math.PI * down);
  hinge.position.copy(middle).applyQuaternion(hinge.quaternion).negate().add(to);
}
/** Closes a hand on a shaft, or opens it. */
export function hold(group: T.Object3D, s: -1 | 1, closed: boolean) { const e = group.getObjectByName('elbow' + s) ?? group.getObjectByName('hunt-arm' + s); for (const c of e?.children ?? []) if (c.name.startsWith('hand-')) c.visible = (c.name === 'hand-grip') === closed; }
/** A cry of so many seconds, the mandibles open to `open`. */
export const roar = (group: T.Object3D, seconds = 1.7, open = 1) => { const live = liveOf(group); if (live) { live.roar = 0; live.roarFor = seconds; live.roarOpen = open; } };
export const moodOf = (group: T.Object3D, mood: Mood) => { const live = liveOf(group); if (live) live.mood = mood; };
/** The eyes light up, then die down by themselves. */
export const glare = (group: T.Object3D, power = 1) => { const live = liveOf(group); if (live) live.flare = Math.max(live.flare, power); };
/** One veil for each body, made when it first needs it. */
export const veilOf = (group: T.Object3D): Veil => group.userData.veil ??= new Veil(group);

/** The wind of the place on the locks, in m/s over the ground. A storm lifts them, never tears them off. */
export function blow(group: T.Object3D, x: number, z: number) {
  const locks = (group.userData.live as Live | undefined)?.head.locks, v = Math.hypot(x, z), k = v ? Math.min(6, .04 * v * v) / v : 0; locks?.wind.set(x * k, 0, z * k);
}
/** All that moves by itself: locks, loincloth and cape that lag behind, mandibles that click, the mask that follows the head.
 * Called before a new pose is laid down, it reads the legs as they were last drawn. */
export function stir(group: T.Object3D, time: number, moving: boolean) {
  const live = liveOf(group); if (!live) return;
  const dt = T.MathUtils.clamp(time - live.last, 0, .1); live.last = time; live.gait = T.MathUtils.damp(live.gait, moving ? 1 : 0, 6, dt);
  place(live);
  const [a, b] = live.legs.map(l => l.rotation.x), {sin, max, min} = Math, breath = sin(time * 1.6);
  for (const f of live.flaps) f.rotation.x = f.name === 'flap-1' ? max(0, a, b) * .82 + .03 * live.gait : min(0, a, b) * .75;
  live.more.forEach((arm, i) => {
    const s = i ? 1 : -1, up = group.getObjectByName('shoulder' + s)!.rotation, low = group.getObjectByName('elbow' + s)!.rotation.x;
    arm.rotation.set(up.x * .62 + .08 + .04 * breath, up.y * .7, s * .34 + up.z * .35); arm.children[0].rotation.x = .45 + low * .6;
  });
  if (live.cape) live.cape.rotation.set(-.1 * live.gait - .02 * breath + min(0, a, b) * .22, 0, .02 * sin(time * 1.1));
  if (live.head.locks) { live.head.locks.time = time; focus(live, live.head.locks.far); }
  if (live.roar >= 0) { live.roar += dt; if (live.roar > live.roarFor) live.roar = -1; }
  const cry = live.roar < 0 ? 0 : T.MathUtils.smoothstep(live.roar, 0, .22) * (1 - T.MathUtils.smoothstep(live.roar, live.roarFor - .5, live.roarFor)) * live.roarOpen;
  // A click now and then, never on a beat.
  const click = max(0, sin(time * .73) + sin(time * 1.31) - 1.55) * 1.4;
  // On its guard the face tightens: the tusks half open, and they quiver.
  live.tense = T.MathUtils.damp(live.tense, Number(live.mood === 'alert'), 5, dt);
  live.open = max(cry, click * .4, .26 * live.tense); gape(live.head, live.open + .03 * breath, sin(time * 41) * (cry + click) + .35 * live.tense * sin(time * 23));
  // The gaze never closes on a prey. At peace the lids fall now and then.
  live.blink = max(0, live.blink - dt); if (!live.blink && !live.tense && cry < .1 && sin(time * .9) + sin(time * 2.3) > 1.93) live.blink = .16;
  const eyes = live.head.eyes, shut = live.blink ? sin(Math.PI * (1 - live.blink / .16)) : 0; eyes.scale.y = 1 - .92 * shut; eyes.position.y = .113 * .92 * shut;
  // Behind the lenses of a mask, or in the eyes themselves.
  live.flare = max(0, live.flare - dt * 1.35); const lit = min(1, live.flare * 1.6) * (.86 + .14 * sin(time * 37)), {stare} = live; stare.visible = lit > .01;
  if (stare.visible) { ((stare.children[0] as T.Mesh).material as T.ShaderMaterial).uniforms.power.value = lit; stare.position.z = live.masked ? 0 : .052; }
}
