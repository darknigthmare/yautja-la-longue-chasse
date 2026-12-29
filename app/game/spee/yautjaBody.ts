import * as T from 'three';
import {MATTER_GLSL, flesh as underSkin, matterShade, matterTexture, sheen} from './matter';
import {both, Sculpture, type Volume, type XYZ} from './sculpt';

/** The body of a hunter: one skin over real muscles, bent by the joints every other view already knows by name.
 * Space of the trunk: the pelvis is the origin, -z is ahead, +x is right. */
export const JOINT = {hip: [.16, 0, 0] as XYZ, knee: -.45, ankle: -.44, shoulder: [.35, .641, 0] as XYZ, elbow: -.37, neck: .831};
/** How the clay was laid down: arms away from the ribs, legs a little apart. */
const SPREAD = .66, STANCE = .1;
export type Build = {/** Girth of the muscles. */ bulk: number; /** Thickness of the waist. */ belly: number};
export type SkinLook = {pale: string; mid: string; dark: string; spot: string; net: string; /** Embers under the hide, in patches. */ flush?: string; /** Without it the hide is bare. */ bare?: boolean; /** Dark cloth under the net, on the trunk and the thighs. */ weave?: string; /** The cloth covers the arms too. */ sleeves?: boolean; /** Dark bands that run back over the crown. */ bands?: boolean; /** blotch, web, stripe or hide. */ pattern: 0 | 1 | 2 | 3; scale: number; wet: number};

const trunk = (b: Build): Volume[] => {
  const g = b.bulk, w = b.belly;
  return [
    {at: [0, .47, .012], r: [.195 * g, .235, .132 * g], k: .02}, {at: [0, .045, .004], r: [.155 * g, .125, .112 * g], k: .05}, {at: [0, .225, .006], r: [.132 * w, .2, .098 * w], k: .07},
    {at: [0, .655, .02], r: [.2 * g, .085, .085], k: .06}, {from: [0, .68, .03], to: [0, .875, -.012], r0: .092 * g, r1: .083, k: .06},
    ...both([
      // Chest, the deep line between, and the serrated flank.
      {at: [.1 * g, .548, -.092 * g], r: [.116 * g, .078, .055], turn: [0, -.28, -.14], k: .022}, {at: [.185 * g, .6, -.055], r: [.085, .06, .055], turn: [0, 0, .5], k: .05},
      ...[.445, .4, .355].map((y, i): Volume => ({at: [(.172 - .008 * i) * g, y, -.058 + .006 * i], r: [.03, .02, .04], turn: [0, -.6, -.45], k: .032})),
      // Belly: four rows, the lowest long and flat.
      {at: [.043, .392, -.098 * w], r: [.045, .034, .026], k: .024}, {at: [.043, .33, -.1 * w], r: [.044, .033, .025], k: .024}, {at: [.042, .266, -.098 * w], r: [.042, .034, .024], k: .024}, {at: [.036, .165, -.09 * w], r: [.038, .075, .024], k: .026},
      {at: [.112 * w, .2, -.032], r: [.046, .125, .066], turn: [0, 0, .1], k: .05}, {from: [.135 * g, .105, -.075], to: [.045, .0, -.105], r0: .02, r1: .016, k: .035},
      // Back.
      {at: [.158 * g, .465, .045], r: [.082, .185, .085], turn: [0, .2, -.22], k: .06}, {from: [.15 * g, .4, .03], to: [.1 * w, .14, .03], r0: .06, r1: .05, k: .08}, {at: [.095, .585, .108], r: [.1, .12, .048], turn: [.1, .35, .25], k: .03}, {from: [.045, .82, .035], to: [.27, .69, .028], r0: .05, r1: .052, k: .05},
      {from: [.045, .1, .082], to: [.05, .42, .108], r0: .034, r1: .036, k: .03}, {at: [.084, -.022, .085], r: [.094 * g, .1, .077], turn: [.2, 0, 0], k: .03},
      // Collar bone and the cords of the neck.
      {from: [.02, .672, -.078], to: [.27, .705, -.03], r0: .013, r1: .016, k: .03}, {from: [.02, .675, -.075], to: [.07, .86, .01], r0: .017, r1: .02, k: .022},
    ]),
    {from: [0, .1, .175], to: [0, .6, .188], r0: .024, r1: .024, k: .05, cut: true}, {from: [0, .5, -.182 * g], to: [0, .62, -.165 * g], r0: .012, r1: .012, k: .03, cut: true}, {from: [0, .13, -.138 * w], to: [0, .42, -.148 * w], r0: .008, r1: .008, k: .018, cut: true},
  ];
};
const upperArm = (b: Build, s: number): Volume[] => { const g = b.bulk; return [
  {from: [0, .01, 0], to: [0, -.37, 0], r0: .05 * g, r1: .043, k: .02}, {at: [-s * .006, -.035, .002], r: [.09 * g, .115, .092 * g], turn: [0, 0, s * .1], k: .03}, {at: [s * .035, -.09, -.004], r: [.05 * g, .11, .062], k: .02},
  {at: [-s * .006, -.2, -.034], r: [.049 * g, .108, .047 * g], k: .018}, {at: [s * .012, -.17, .037], r: [.046 * g, .125, .043 * g], k: .018}, {at: [-s * .022, -.2, .034], r: [.034 * g, .11, .036 * g], k: .014},
  {at: [0, -.365, .02], r: [.034, .035, .034], k: .03}, {at: [s * .03, -.345, -.012], r: [.03, .06, .034], k: .025}]; };
const upperLeg = (b: Build, s: number): Volume[] => { const g = b.bulk; return [
  {from: [0, .02, 0], to: [0, -.45, 0], r0: .09 * g, r1: .057, k: .04}, {at: [s * .046, -.17, -.022], r: [.056 * g, .2, .066 * g], turn: [0, 0, s * .06], k: .02}, {at: [0, -.19, -.058], r: [.045 * g, .185, .043 * g], k: .018},
  {at: [-s * .042, -.315, -.034], r: [.041 * g, .095, .045], k: .018}, {at: [s * .046, -.34, -.034], r: [.034, .08, .038], k: .018}, {at: [-s * .044, -.11, .006], r: [.055 * g, .15, .07 * g], k: .03},
  {at: [s * .02, -.23, .056], r: [.045 * g, .175, .046 * g], k: .018}, {at: [-s * .026, -.23, .054], r: [.04 * g, .17, .044 * g], k: .016}, {at: [s * .04, -.03, .005], r: [.05, .1, .07], k: .04}]; };
const lowerLeg = (b: Build, s: number): Volume[] => { const g = b.bulk; return [
  {from: [0, .02, .004], to: [0, -.43, .004], r0: .052, r1: .036, k: .03}, {at: [0, -.004, -.044], r: [.036, .044, .026], k: .022}, {at: [0, -.075, -.036], r: [.026, .04, .022], k: .025},
  {at: [-s * .026, -.135, .04], r: [.041 * g, .12, .043 * g], k: .014}, {at: [s * .028, -.125, .038], r: [.038 * g, .105, .04 * g], k: .014}, {at: [s * .024, -.17, -.014], r: [.03, .15, .032], k: .022},
  {from: [-s * .008, -.05, -.036], to: [-s * .004, -.4, -.024], r0: .018, r1: .014, k: .03}, {from: [0, -.24, .05], to: [0, -.42, .036], r0: .018, r1: .015, k: .025}]; };
/** Broad, flat and bare: four splayed toes that end in black claws, and a spur on the inner side. */
const foot = (s: number): Volume[] => [
  {from: [0, .02, .004], to: [0, -.03, .01], r0: .04, r1: .045, k: .03}, {at: [0, -.036, .05], r: [.041, .038, .045], k: .03}, {at: [s * .004, -.03, -.05], r: [.052, .036, .1], turn: [-.16, 0, 0], k: .035}, {at: [0, -.052, -.03], r: [.052, .022, .1], k: .03},
  {at: [-s * .036, -.004, .008], r: [.017, .018, .018], k: .02}, {at: [s * .038, -.012, .012], r: [.017, .018, .018], k: .02},
  ...TOES.flatMap(([x, z, r]): Volume[] => [{from: [s * x * .8, -.044, -.1], to: [s * x * 1.12, -.036, z + .035], r0: r * 1.05, r1: r * .96, k: .02}, {from: [s * x * 1.12, -.037, z + .035], to: [s * x * 1.25, -.055, z - .012], r0: r, r1: r * .8, k: .008}]),
];
const TOES: [x: number, z: number, r: number][] = [[-.04, -.185, .023], [-.013, -.2, .019], [.015, -.192, .0185], [.041, -.168, .018]];

/** Forearm and hand in the space of the elbow: fingers down, the palm looks at the thigh. */
const forearm = (b: Build, s: number): Volume[] => { const g = b.bulk; return [
  {from: [0, .015, .004], to: [0, -.3, 0], r0: .045, r1: .031, k: .02, flat: [.92, 1, 1]}, {at: [s * .016, -.085, -.02], r: [.04 * g, .11, .042 * g], k: .02}, {at: [-s * .018, -.1, .012], r: [.036 * g, .12, .046 * g], k: .02}, {at: [0, -.02, .034], r: [.026, .045, .024], k: .025},
  {at: [0, -.315, -.002], r: [.026, .04, .034], k: .03}, {at: [0, -.365, 0], r: [.024, .055, .046], k: .025}, {at: [-s * .012, -.352, -.032], r: [.02, .036, .02], k: .02}, {at: [-s * .011, -.36, .03], r: [.017, .04, .018], k: .02}]; };
const FINGERS: [z: number, y: number, long: number, r: number][] = [[-.034, -.408, .098, .0135], [-.0115, -.414, .106, .014], [.0115, -.412, .1, .0135], [.034, -.402, .084, .0125]];
type Digit = {bones: [T.Vector3, T.Vector3][]; r: number};
/** `grip` closes the hand around a shaft that runs along z. */
function digits(s: number, grip: boolean): Digit[] {
  const chain = (at: T.Vector3, r: number, steps: [long: number, curl: number][], aim: (a: number) => T.Vector3) => { const bones: [T.Vector3, T.Vector3][] = []; let p = at, a = 0; for (const [l, c] of steps) { a += c; const q = p.clone().addScaledVector(aim(a), l); bones.push([p, q]); p = q; } return {bones, r}; };
  return [...FINGERS.map(([z, y, l, r], i) => chain(new T.Vector3(0, y, z), r, grip ? [[l * .42, .75], [l * .36, 1.35], [l * .3, 1.05]] : [[l * .42, .16 + .04 * i], [l * .36, .26 + .05 * i], [l * .3, .2]], a => new T.Vector3(-s * Math.sin(a), -Math.cos(a), (grip ? 0 : .28) * (z * 6)).normalize())),
    chain(new T.Vector3(-s * .008, -.338, -.036), .0165, grip ? [[.05, .5], [.042, .7], [.034, .5]] : [[.05, .2], [.042, .22], [.034, .14]], a => new T.Vector3(-s * Math.sin(a * (grip ? 1.3 : 1.1)), -Math.cos(a) * .86, -(grip ? .42 : .62)).normalize())];
}

const smooth = T.MathUtils.smoothstep, clamp = T.MathUtils.clamp, V = (p: XYZ) => new T.Vector3(...p);
/** Bones in the order of the skeleton: trunk, then hip, knee, ankle, shoulder for the left side and for the right. */
const BONES = ['scout', 'hip-1', 'knee-1', 'ankle-1', 'shoulder-1', 'hip1', 'knee1', 'ankle1', 'shoulder1'] as const;
/** Where each bone stood when the clay was laid. `wide`: how far out the shoulders sit. */
export function restFrames(wide = JOINT.shoulder[0]) {
  const out: T.Matrix4[] = [new T.Matrix4()];
  for (const s of [-1, 1]) {
    const hip = new T.Matrix4().makeRotationZ(s * STANCE).setPosition(s * JOINT.hip[0], JOINT.hip[1], 0), knee = hip.clone().multiply(new T.Matrix4().makeTranslation(0, JOINT.knee, 0)), ankle = knee.clone().multiply(new T.Matrix4().makeTranslation(0, JOINT.ankle, 0));
    out.push(hip, knee, ankle, new T.Matrix4().makeRotationZ(s * SPREAD).setPosition(s * wide, JOINT.shoulder[1], 0));
  }
  return out;
}
/** Bones: the flesh of two neighbours shares a fold as wide as the joint. Returns the bone that owns each point. */
export function weigh(whole: Sculpture, skin: T.BufferGeometry) {
  const p = skin.getAttribute('position'), index = new Uint8Array(p.count * 4), weight = new Float32Array(p.count * 4), owner = new Uint8Array(p.count);
  for (let i = 0; i < p.count; i++) {
    whole.sample(p.getX(i), p.getY(i), p.getZ(i));
    const near = [...whole.near].slice(0, 9).map((d, k) => [d, k] as const).sort((x, y) => x[0] - y[0]).slice(0, 3); let sum = 0; owner[i] = near[0][1];
    near.forEach(([d, k], q) => { const w = Math.exp(-(((d - near[0][0]) / .02) ** 1.4)); index[i * 4 + q] = k; weight[i * 4 + q] = w; sum += w; });
    for (let q = 0; q < 3; q++) weight[i * 4 + q] /= sum;
  }
  skin.setAttribute('skinIndex', new T.BufferAttribute(index, 4)); skin.setAttribute('skinWeight', new T.BufferAttribute(weight, 4)); return owner;
}
const same = new Map<string, Hide>();
export type Hide = {clay: Sculpture; skin: T.BufferGeometry; /** Each limb alone, in its own space: armour is laid on these. */ limb: Record<'trunk' | 'arm-1' | 'arm1' | 'thigh-1' | 'thigh1' | 'shin-1' | 'shin1' | 'foot-1' | 'foot1' | 'fore-1' | 'fore1', Sculpture>; hands: Record<'open-1' | 'open1' | 'grip-1' | 'grip1', T.BufferGeometry>};

/** `tone`: 0 on the belly, 1 on the back and the outer side. `mesh`: how much of the net covers it. */
function paint(g: T.BufferGeometry, rule: (p: T.Vector3, n: T.Vector3) => {tone: number; mesh: number; limb: T.Vector3; red?: number}, clay?: Sculpture) {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), limb = new Float32Array(p.count * 3), wear = new Float32Array(p.count * 3), a = new T.Vector3(), b = new T.Vector3();
  for (let i = 0; i < p.count; i++) { const r = rule(a.fromBufferAttribute(p, i), b.fromBufferAttribute(n, i)); r.limb.toArray(limb, i * 3); wear[i * 3] = r.tone; wear[i * 3 + 1] = r.mesh; wear[i * 3 + 2] = r.red ?? 0; }
  // The visions of the mask read a plain colour, one for the whole hide.
  g.setAttribute('color', new T.BufferAttribute(new Uint8Array(p.count * 3).map((_, i) => [120, 98, 66][i % 3]), 3, true));
  g.setAttribute('shade', new T.BufferAttribute(clay ? clay.hollows(g) : new Uint8Array(p.count).fill(255), 1, true));
  g.setAttribute('limb', new T.BufferAttribute(limb, 3)); g.setAttribute('wear', new T.BufferAttribute(wear, 3)); return g;
}
export {paint};

/** Everything that depends on the build alone. Kept for the whole session: hunters of one build share it. */
function anatomy(b: Build) {
  const frames = restFrames(), whole = new Sculpture().add(trunk(b), undefined, 0), limb = {trunk: new Sculpture().add(trunk(b))} as Hide['limb'];
  for (const s of [-1, 1] as const) {
    const o = s < 0 ? 0 : 4;
    whole.add(upperLeg(b, s), frames[1 + o], 1 + o).add(lowerLeg(b, s), frames[2 + o], 2 + o).add(foot(s), frames[3 + o], 3 + o).add(upperArm(b, s), frames[4 + o], 4 + o);
    limb[`arm${s}`] = new Sculpture().add(upperArm(b, s)); limb[`thigh${s}`] = new Sculpture().add(upperLeg(b, s)); limb[`shin${s}`] = new Sculpture().add(lowerLeg(b, s)); limb[`foot${s}`] = new Sculpture().add(foot(s)); limb[`fore${s}`] = new Sculpture().add(forearm(b, s));
  }
  return {frames,whole,limb};
}
const bodyKey=(b:Build)=>b.bulk+'/'+b.belly;
export const hasAnatomy=(b:Build)=>same.has(bodyKey(b));
export function installHide(b:Build,surface:Pick<Hide,'skin'|'hands'>){
  if(hasAnatomy(b))return;
  const {whole,limb}=anatomy(b);
  same.set(bodyKey(b),{clay:whole,limb,...surface});
}
export function hide(b: Build): Hide {
  const id=bodyKey(b),had=same.get(id);if(had)return had;
  const {frames,whole,limb}=anatomy(b);
  const skin = whole.skin(.0145, new T.Box3(V([-.72, -.99, -.27]), V([.72, .9, .24])));
  const owner = weigh(whole, skin), v = new T.Vector3(), back = frames.map(m => m.clone().invert());
  let i = 0;
  paint(skin, (q, n) => {
    const k = owner[i++], s = k > 4 ? 1 : -1, part = k ? (k - 1) % 4 : -1, at = v.copy(q).applyMatrix4(back[k]).clone();
    const out = part === 3 ? .5 * n.z + .55 * n.x * s + .16 : part >= 0 ? .55 * n.z + .6 * n.x * s + .2 : .72 * n.z + .34 * smooth(Math.abs(q.x), .09, .21) - .06;
    const high = part < 0 ? smooth(q.y, .6, .78) * .5 : part === 2 ? .45 : part === 1 ? .12 + .5 * smooth(-at.y, .1, .4) : 0;
    const mesh = part === 2 ? 0 : part === 1 ? 1 - smooth(-at.y, .02, .06) : part === 3 ? smooth(-at.y, .06, .1) * (1 - smooth(-at.y, .3, .34)) : part === 0 ? 1 : 1 - smooth(q.y, .66, .7);
    return {tone: clamp(.5 + .62 * out + high, 0, 1), mesh, limb: at.setY(at.y + (part < 0 ? 3 : part))};
  }, whole);
  const hands = {} as Hide['hands'];
  for (const s of [-1, 1] as const) for (const pose of ['open', 'grip'] as const) {
    const clay = new Sculpture().add(forearm(b, s));
    for (const d of digits(s, pose === 'grip')) d.bones.forEach(([a, c], q) => clay.add([{from: a.toArray(), to: c.toArray(), r0: d.r * (1.02 - .08 * q), r1: d.r * (.94 - .1 * q), k: q ? .006 : .016}, {at: a.toArray(), r: [d.r * 1.12, d.r * 1.12, d.r * 1.12], k: .008}]));
    hands[`${pose}${s}`] = paint(clay.skin(.0092, new T.Box3(V([-.13, -.56, -.15]), V([.13, .07, .09]))), (q, n) => ({tone: clamp(.5 + .55 * n.x * s + .25 * n.z + .35 * smooth(-q.y, .28, .4), 0, 1), mesh: 0, limb: q.clone().setY(q.y + 6)}), clay);
  }
  const made = {clay: whole, skin, limb, hands}; same.set(id, made); return made;
}
/** Black claws, one per finger and per toe. */
export function claws(s: number, where: 'open' | 'grip' | 'foot') {
  const tips: [T.Vector3, T.Vector3, number][] = where === 'foot' ? TOES.map(([x, z, r]) => [new T.Vector3(s * x * 1.24, -.05, z - .006), new T.Vector3(s * x * .12, -.42, -.9).normalize(), r]) : digits(s, where === 'grip').map(d => { const [a, b] = d.bones[2]; return [b, b.clone().sub(a).normalize(), d.r]; });
  return tips.map(([at, dir, r]) => {
    const long = where === 'foot' ? .046 : .038, g = new T.ConeGeometry(r * .74, long, 8, 4), p = g.getAttribute('position');
    // Each one hooks towards the ground it grips.
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + long / 2) / long; p.setZ(i, p.getZ(i) * .8 + .32 * long * t * t); }
    g.computeVertexNormals(); g.translate(0, long * .4, 0);
    const down = where === 'foot' ? new T.Vector3(0, -1, 0) : new T.Vector3(-s, 0, 0), z = down.addScaledVector(dir, -down.dot(dir)).normalize(), x = new T.Vector3().crossVectors(dir, z);
    return g.applyMatrix4(new T.Matrix4().makeBasis(x, dir, z).setPosition(at.clone().addScaledVector(dir, -.004)));
  });
}

const noise = `
  float sHash(vec3 p){p=fract(p*.3183+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float sNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(sHash(i),sHash(i+vec3(1,0,0)),f.x),mix(sHash(i+vec3(0,1,0)),sHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(sHash(i+vec3(0,0,1)),sHash(i+vec3(1,0,1)),f.x),mix(sHash(i+vec3(0,1,1)),sHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  vec2 sCells(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(x,y,z),q=i+g,o=vec3(sHash(q),sHash(q+37.),sHash(q+71.));vec3 r=g+o*.8+.1-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(sqrt(a),sqrt(b));}
  // Freckles: each with its own size, some missing, torn at the edge.
  float sDots(vec3 p,float many,float ragged){p+=ragged;vec3 i=floor(p-.5);float s=0.;for(int k=0;k<8;k++){vec3 q=i+vec3(k&1,k>>1&1,k>>2);float h=sHash(q),r=.1+.32*h*h;vec3 c=q+.5+(vec3(sHash(q+37.),sHash(q+71.),sHash(q+13.))-.5)*.7;s=max(s,step(1.-many,sHash(q+5.))*(1.-smoothstep(r*.72,r,length(p-c))));}return s;}`;
/** Middle of each wound in the space of its limb: left arm, right arm, left leg, right leg, flank. The outside of a limb is where a blow lands. */
export const WOUNDS: {joint: string; at: XYZ; out: XYZ}[] = [
  {joint: 'shoulder-1', at: [-.05, -.2, -.066], out: [-.55, 0, -.84]}, {joint: 'shoulder1', at: [.05, -.2, -.066], out: [.55, 0, -.84]},
  {joint: 'hip-1', at: [-.055, -.24, -.075], out: [-.5, 0, -.87]}, {joint: 'hip1', at: [.055, -.24, -.075], out: [.5, 0, -.87]}, {joint: 'scout', at: [-.105, .27, -.092], out: [-.5, 0, -.87]}];
/** x: how much it bleeds, y: how marked the scar is. One array for each hunter, read by the skin at every frame. */
export const hurtOf = (m: T.Material) => m.userData.hurt as T.Vector2[];
/** Living hide: pale in front, dark behind, spotted, scaled; the net lies on it in relief. */
export function skinMaterial(look: SkinLook) {
  const m = new T.MeshStandardMaterial({roughness: .62, metalness: 0}), color = (c: string) => ({value: new T.Color(c)});
  const own = {sPale: color(look.pale), sMid: color(look.mid), sDark: {value: color(look.dark).value.lerp(color(look.mid).value, .42)}, sSpot: color(look.spot), sNet: color(look.net), sFlush: color(look.flush ?? look.mid), sWeave: color(look.weave ?? look.net), sCloth: {value: look.weave ? look.sleeves ? 2 : 1 : 0}, sBands: {value: look.bands ? 1 : 0}, sHot: {value: look.flush ? 1 : 0}, sPattern: {value: look.pattern}, sScale: {value: look.scale}, sWet: {value: look.wet}, sMesh: {value: look.bare ? 0 : 1}};
  const hurt = WOUNDS.map(() => new T.Vector2()), offset = [3, 3, 0, 0, 3], own2 = {sHurt: {value: hurt}, sHurtAt: {value: WOUNDS.map((w, i) => new T.Vector3(w.at[0], w.at[1] + offset[i], w.at[2]))}, sHurtOut: {value: WOUNDS.map(w => new T.Vector3(...w.out))}};
  m.userData.hurt = hurt;
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, own, own2);
    shader.uniforms.mMap = {value: matterTexture()};
    shader.vertexShader = 'attribute vec3 limb,wear;attribute float shade;varying vec3 sAt,sWear,sPos,sNor;varying float sShade;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsAt=limb;sWear=wear;sPos=position;sNor=normal;sShade=shade;');
    shader.fragmentShader = `varying vec3 sAt,sWear,sPos,sNor;varying float sShade;uniform vec3 sPale,sMid,sDark,sSpot,sNet,sFlush,sWeave;uniform float sCloth,sBands,sHot, sPattern,sScale,sWet,sMesh;uniform vec2 sHurt[5];uniform vec3 sHurtAt[5],sHurtOut[5];float sHigh,sRope,sBlood,sCave,sPolish;${noise}${MATTER_GLSL}\n` + shader.fragmentShader
      .replace('#include <color_fragment>', `{
        vec3 p=sPos;float wide=max(length(fwidth(p)),1e-5),fine=1.-smoothstep(.0011,.0032,wide);
        float big=sNoise(p*7.)*.6+sNoise(p*17.)*.4,tone=sWear.x+(big-.5)*1.05;
        // Pads of leather everywhere; gravel where the hide darkens, folds in the face.
        vec3 sn=normalize(sNor);float face=step(8.,sAt.y),rough_=clamp(smoothstep(.42,.86,tone)+.75*step(.5,sPattern)*step(sPattern,1.5),0.,1.);
        vec4 pad=mLook(p,sn,0.,sScale*mix(.075,.105,face),mix(.7,.5,face)),knob=mLook(p,sn,1.,sScale*mix(.068,.115,face),1.15*rough_);
        sCave=mix(1.,smoothstep(.25,.74,pad.z),.55)*mix(1.,smoothstep(.12,.8,knob.z),rough_*.85);sPolish=mix(pad.w,knob.w-.12*face,rough_)-.5;
        vec3 tint=mix(sPale,sMid,smoothstep(.18,.5,tone));tint=mix(tint,sDark,smoothstep(.5,.86,tone));
        if(sPattern<.5){float torn=.3*sNoise(p*170.),many=smoothstep(.12,.6,tone);
          float s=max(max(sDots(p*150.,.12+many*.8,torn),sDots(p*88.+9.,many*.75,torn)*fine),sDots(p*40.+3.,many*.42*(1.-face*.5),torn*.7));tint=mix(tint,sSpot,s*(1.-.3*smoothstep(.7,1.,tone))*.9);
          tint=mix(tint,sDark,smoothstep(.52,.7,sNoise(p*15.)*.7+sNoise(p*38.)*.3+.2*(tone-.4))*smoothstep(.25,.62,tone)*.7);}
        else if(sPattern<1.5){vec2 c=sCells(p*vec3(30.,24.,30.)+big*.8);float web=smoothstep(.05,.24,c.y-c.x),hot=sHot*smoothstep(.52,.72,sNoise(p*5.3+3.));tint=mix(mix(tint,mix(sPale,sFlush,hot),.62),mix(tint,sSpot,mix(.16,.82,smoothstep(.12,.5,tone+.25*hot))),web);}
        else if(sPattern<2.5){float w=sin(p.y*46.+5.*sNoise(p*vec3(9.,5.,9.))+3.*abs(p.x)*9.);tint=mix(tint,sSpot,smoothstep(.35,.75,w)*smoothstep(.22,.6,tone)*.85);}
        else{float c=sNoise(p*vec3(38.,24.,38.));tint=mix(tint,sSpot,smoothstep(.45,.8,c)*.6*smoothstep(.1,.5,tone));tint*=.86+.28*sNoise(p*70.);}
        // Marbling: brown runs under the pale hide, thicker where the leather folds.
        if(sPattern<.5||sPattern>1.5){float vein=1.-abs(2.*sNoise(p*vec3(26.,20.,26.)+2.*big)-1.),cloud=sNoise(p*19.+7.);tint=mix(tint,mix(sMid,sSpot,.25),(.5*smoothstep(.8,1.,vein)+.42*smoothstep(.42,.8,cloud))*(.45+.55*smoothstep(-.1,.4,tone))*(1.-.45*face));}
        // The crown is a crust of its own, almost black, and it eats into the brow by freckles.
        if(face>.5){float crust=smoothstep(.62,.95,sWear.x+(big-.5)*.7+.5*(sNoise(p*64.)-.5));tint=mix(tint,mix(sSpot,sDark,.45),crust*.82*step(sPattern,1.5));}
        // Bands from the brow to the back of the crown, broken into spots.
        if(sBands>.5&&sAt.y>8.){float up=smoothstep(.17,.25,sAt.y-9.),side=abs(p.x)*62.+1.6*sNoise(p*vec3(16.,30.,16.)),band=smoothstep(.2,.75,sin(side*1.9-1.1));tint=mix(tint,sSpot,band*up*(.35+.5*sNoise(p*vec3(60.,24.,60.))));}
        tint=mix(tint,mix(vec3(.3,.11,.09),vec3(.055,.008,.008),smoothstep(.6,1.,sWear.z)),sWear.z);
        tint*=.5+.58*sCave;tint=mix(tint,tint*vec3(1.1,.9,.8),smoothstep(.45,.75,sNoise(p*11.+5.))*.5);tint*=.86+.28*sNoise(p*31.);sHigh=0.;
        // Cords cross in diamonds and never meet the skin at a seam.
        float turn=atan(sAt.x,-sAt.z)*.159155,n=sAt.y>2.?32.:16.,net=smoothstep(.45,.55,sWear.y)*sMesh;
        float along=sAt.y*(sAt.y>2.?22.:25.),wa=min(fwidth(turn),fwidth(fract(turn+.5)))*n,wb=fwidth(along);
        vec2 lines=vec2(turn*n*.5+along*.5,turn*n*.5-along*.5);vec2 off=abs(fract(lines+.5)-.5);float px=.5*(wa+wb);
        float half_=.042;vec2 cord=1.-smoothstep(vec2(half_-px*.5),vec2(half_+px*.75),off);sRope=max(cord.x,cord.y)*net*min(1.,.12/max(px,.001)*.9);
        vec2 round_=sqrt(max(vec2(0.),1.-pow(off/half_,vec2(2.))));sHigh+=sRope*max(round_.x,round_.y)*.0017;
        float shade=1.-.35*(1.-smoothstep(half_,half_*2.6,min(off.x,off.y)))*net;
        float torso=1.-smoothstep(.001,.02,length(sAt-sPos-vec3(0.,3.,0.))),cloth=min(1.,sCloth)*(sAt.y<2.||torso>.5?smoothstep(.45,.55,sWear.y):sAt.y<4.&&sCloth>1.5?1.:0.);if(cloth>0.){float thread=.5+.5*sin(turn*620.)*sin(sAt.y*700.);tint=mix(tint,sWeave*(.78+.3*thread*fine+.3*sNoise(p*9.)),cloth);sHigh*=1.-cloth*.8;mSlope*=1.-cloth;sCave=mix(sCave,1.,cloth);}
        diffuseColor.rgb=mix(tint*shade,sNet,sRope);
        // Three claw strokes, and the blood that runs from them, bright as it was in the leaves.
        sBlood=0.;
        for(int i=0;i<5;i++){vec3 d=sAt-sHurtAt[i];if(sHurt[i].x+sHurt[i].y<.01||abs(d.y)>.36||dot(d,d)>.14||(i<4&&sPos.x*sHurtAt[i].x<0.))continue;
          vec3 o=normalize(sHurtOut[i]);if(dot(d,o)<-.075)continue;float u=dot(d,vec3(-o.z,0.,o.x)),cut=0.;
          for(int j=-1;j<2;j++){float l=u-float(j)*.021-d.y*.38+.004*sin(d.y*90.+float(j)*2.);cut=max(cut,(1.-smoothstep(.0022,.0062,abs(l)))*(1.-smoothstep(.036-.008*float(j*j),.05,abs(d.y))));}
          float open=sHurt[i].x,lane=sNoise(vec3(u*75.,d.y*5.,float(i)*7.)),wet=sNoise(p*46.);
          float run=smoothstep(.52,.63,lane)*smoothstep(-.33*open,-.04,d.y)*(1.-smoothstep(.0,.03,d.y))*(1.-smoothstep(.02,.044,abs(u+d.y*.05)));
          float pool=smoothstep(.45,.62,wet+.55*(1.-smoothstep(.015,.06,length(vec2(u,d.y*.8)))))*(1.-smoothstep(.045,.07,length(vec2(u,d.y*.7))));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.27,.2),cut*sHurt[i].y*.75);sHigh+=cut*(sHurt[i].y*.0014-open*.002);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.09,.01),cut*open*.8);sBlood=max(sBlood,open*max(max(run,pool),cut*.55));}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.14,.66,.0),sBlood*.94);
      }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(mix(.76,.36,sWet)+sPolish*.7+.14*(1.-sCave),.16,1.);roughnessFactor=mix(roughnessFactor,.85,sRope);roughnessFactor=mix(roughnessFactor,.25,sWear.z);roughnessFactor=mix(roughnessFactor,.12,sBlood);')
      .replace('#include <emissivemap_fragment>', sheen('.16', 1, 'sShade*sCave') + '\ntotalEmissiveRadiance+=vec3(.12,.7,.0)*sBlood*.42;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        mSlope*=1.-.8*sRope;normal=mTilt(sPos,vViewPosition,normal,vec2(dFdx(sHigh),dFdy(sHigh)));`)
      .replace('#include <lights_fragment_end>', underSkin('vec3(1.25,.55,.3)*(1.-sRope)'))
      .replace('#include <aomap_fragment>', matterShade('sShade*mix(1.,sCave,.6)'));
  };
  m.customProgramCacheKey = () => 'yautja-hide';
  return m;
}

/** The joints alone: hips, knees, ankles and shoulders of both sides, under the trunk. */
export function joints(root: T.Group, wide = JOINT.shoulder[0]): T.Bone[] {
  const bones = BONES.map((n, i) => { const o = i ? new T.Bone() : (root as unknown as T.Bone); o.name = n; return o; });
  for (const s of [-1, 1]) {
    const o = s < 0 ? 0 : 4, [hip, knee, ankle, shoulder] = bones.slice(1 + o, 5 + o);
    hip.position.set(s * JOINT.hip[0], 0, 0); knee.position.y = JOINT.knee; ankle.position.y = JOINT.ankle; shoulder.position.set(s * wide, JOINT.shoulder[1], 0);
    hip.add(knee); knee.add(ankle); root.add(hip, shoulder);
  }
  return bones;
}
/** The skin on those joints. */
export function flesh(b: Build, m: T.Material, root: T.Group, bones: T.Bone[]) {
  const h = hide(b), mesh = new T.SkinnedMesh(h.skin, m);
  const skeleton = new T.Skeleton(bones, restFrames().map(f => f.invert()));
  mesh.name = 'hide'; root.add(mesh); mesh.bind(skeleton, new T.Matrix4()); mesh.boundingSphere = new T.Sphere(new T.Vector3(0, .1, 0), 1.5); mesh.frustumCulled = false;
  return {mesh, h};
}
