import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import type {EarthSpecies} from './planetEcology.ts';

declare const SPEE_EMBEDDED: Record<string, string> | undefined;

/** Sculpted bodies of the terrestrial fauna (scripts/blender/faune): true size, straight at rest, facing +z. */
const files: Record<EarthSpecies, [adult: string, young: string]> = {
  deer: ['cerf-de-virginie', 'cerf-jeune'], reindeer: ['renne', 'renne-jeune'], gazelle: ['gazelle', 'gazelle-jeune'],
  boar: ['sanglier', 'sanglier-jeune'], ibex: ['bouquetin', 'bouquetin-jeune'], wolf: ['loup', 'loup'],
};
export const herdFile = (species: EarthSpecies, young: boolean) => files[species][Number(young)];
export const herdFiles = [...new Set(Object.values(files).flat())];
const address = (name: string) => typeof SPEE_EMBEDDED === 'undefined' ? '/game/models/faune/' + name + '.glb' : SPEE_EMBEDDED[name + '.glb'];

const {atan2, acos, asin, sin, cos, hypot} = Math, {clamp, lerp} = T.MathUtils;
/** Where a foot goes: metres ahead of its rest place, and height of the ground plus the lift. */
export type Step = {ahead: number; height: number};
export type HerdPose = {
  matrix: T.Matrix4; level: number; rise: number; tilt: number;
  /** Changes from the standing pose, in radians: neck and head up, head to the left. */
  neck: number; head: number; yaw: number; graze: number; run: number; wave: number; youth: number;
  /** In the order right fore, right hind, left fore, left hind. */
  steps: readonly Step[];
  tone: number; frost: number; heat: T.Color | null;
};
type Leg = {hip: T.Bone; shin: T.Bone; a: number; b: number; thigh: number; shank: number; bend: number; z: number};
type Kind = {scene: T.Object3D; feet: Map<string, number>; nose: T.Vector3};
type Body = {
  name: string; group: T.Object3D; levels: T.SkinnedMesh[]; bones: Map<string, T.Bone>; legs: Leg[];
  neck: {rise: number; long: number; y: number}; nose: {rise: number; long: number};
  coat: T.MeshStandardMaterial; glow: T.ShaderMaterial; used: boolean;
};

/** Two bones that reach a foot: turns of the hip and of the joint below it, about the local x axis. */
export function reach(y: number, z: number, a: number, b: number, bend: number): [thigh: number, shank: number] {
  const d = clamp(hypot(y, z), Math.abs(a - b) + 1e-4, a + b - 1e-4), line = atan2(z, -y);
  const thigh = line + bend * acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  return [thigh, atan2(d * sin(line) - a * sin(thigh), d * cos(line) - a * cos(thigh))];
}

/** Warm trunk, cooler hooves and horns; the outline is colder than the flank turned to the eye. */
const heat = () => new T.ShaderMaterial({
  uniforms: {tint: {value: new T.Color()}, crown: {value: 9}},
  vertexShader: `
    #include <common>
    #include <skinning_pars_vertex>
    uniform float crown; varying vec3 n; varying vec3 eye; varying float warm;
    void main(){
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #include <project_vertex>
      n=transformedNormal;eye=-mvPosition.xyz;
      warm=smoothstep(.04,.42,position.y/crown)*(1.-.75*smoothstep(1.,1.06,position.y/crown));
    }`,
  fragmentShader: `
    uniform vec3 tint; varying vec3 n; varying vec3 eye; varying float warm;
    void main(){
      vec3 cold=vec3(.08,.03,.12);
      gl_FragColor=vec4(mix(cold,tint,.18+.82*warm)*(.38+.62*max(0.,dot(normalize(n),normalize(eye)))),1.);
      #include <colorspace_fragment>
    }`,
});

/** Light through thin skin: the ears glow red against the sun, and the edge of the coat catches it. */
function living(m: T.MeshStandardMaterial, ears: number[]) {
  const thin = `vec4 ofEar=vec4(${[0, 1, 2, 3].map(i => `skinIndex[${i}]==${ears[0]}.||skinIndex[${i}]==${ears[1]}.?1.:0.`).join(',')});thin=dot(ofEar,skinWeight);`;
  m.onBeforeCompile = shader => {
    shader.vertexShader = 'varying float thin;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + thin);
    shader.fragmentShader = 'varying float thin;\n' + shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      {vec3 l=directionalLights[0].direction,eye=normalize(vViewPosition);float behind=max(0.,dot(-normal,l)),against=max(0.,dot(-eye,l));
      reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*(vec3(1.,.26,.13)*.55*thin*behind+.5*(1.-thin)*pow(1.-max(0.,dot(normal,eye)),3.)*against*against);}
      #endif`);
  };
  m.customProgramCacheKey = () => 'living-' + ears.join();
  return m;
}

/** The herd around the hunter: one skinned body per animal, taken from a small reserve. */
export class EarthHerd {
  readonly root = new T.Group();
  private readonly kinds = new Map<string, Kind | null>();
  private readonly bodies: Body[] = [];
  private readonly owners = new Map<string, Body>();
  private readonly spare = new T.Object3D();
  private gone = false;
  constructor() { this.root.name = 'Corps sculptés'; }

  /** Reads the file once. Until it is there, the caller draws its simple body. */
  private request(name: string) {
    this.kinds.set(name, null);
    if (typeof window === 'undefined') return;
    new GLTFLoader().loadAsync(address(name)).then(g => { if (!this.gone) this.adopt(name, g.scene); }, () => undefined);
  }
  /** Measures a loaded body: where its feet stand and how far its muzzle reaches. */
  adopt(name: string, scene: T.Object3D) {
    const feet = new Map<string, number>(), sum = new Map<string, [number, number]>(), nose = new T.Vector3(0, 0, -9);
    scene.updateMatrixWorld(true);
    scene.traverse(o => {
      const mesh = o as T.SkinnedMesh;
      if (!mesh.isSkinnedMesh || !mesh.name.endsWith('_0')) return;
      const {position: p, skinIndex, skinWeight} = mesh.geometry.attributes, head = mesh.skeleton.bones.findIndex(b => b.name === 'head');
      const top = new T.Vector3().setFromMatrixPosition(mesh.skeleton.bones[head].matrixWorld).y;
      for (let i = 0; i < p.count; i++) {
        let k = 0; for (let j = 1; j < 4; j++) if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, k)) k = j;
        const bone = skinIndex.getComponent(i, k), y = p.getY(i), z = p.getZ(i), id = mesh.skeleton.bones[bone].name;
        if (bone === head && y < top + .03 && z > nose.z) nose.set(0, y, z);
        if (y < .05 && id.startsWith('shin')) { const s = sum.get(id) ?? [0, 0]; s[0] += z; s[1]++; sum.set(id, s); }
      }
    });
    for (const [id, [z, n]] of sum) feet.set(id, z / n);
    this.kinds.set(name, {scene, feet, nose});
  }

  private make(name: string, kind: Kind): Body {
    const group = clone(kind.scene), levels: T.SkinnedMesh[] = [], bones = new Map<string, T.Bone>();
    group.updateMatrixWorld(true);
    group.traverse(o => {
      if ((o as T.Bone).isBone) bones.set(o.name, o as T.Bone);
      const mesh = o as T.SkinnedMesh;
      if (mesh.isSkinnedMesh) { levels[Number(mesh.name.slice(-1))] = mesh; mesh.frustumCulled = false; }
    });
    const at = (id: string) => new T.Vector3().setFromMatrixPosition(bones.get(id)!.matrixWorld);
    const legs = [0, 1, 2, 3].map((i): Leg => {
      const hip = bones.get('leg' + i)!, shin = bones.get('shin' + i)!, z = kind.feet.get('shin' + i) ?? at('shin' + i).z;
      const h = at('leg' + i), k = at('shin' + i), a = hypot(k.y - h.y, k.z - h.z), b = hypot(k.y, z - k.z), bend = i % 2 ? -1 : 1;
      const [thigh, shank] = reach(-h.y, z - h.z, a, b, bend);
      return {hip, shin, a, b, thigh, shank, bend, z};
    });
    const n = at('neck'), h = at('head'), m = kind.nose, order = levels[0].skeleton.bones.map(b => b.name), coat = living((levels[0].material as T.MeshStandardMaterial).clone(), [order.indexOf('earL'), order.indexOf('earR')]), glow = heat();
    glow.uniforms.crown.value = h.y + .1;
    const body: Body = {name, group, levels, bones, legs, coat, glow, used: true,
      neck: {rise: atan2(h.y - n.y, h.z - n.z), long: hypot(h.y - n.y, h.z - n.z), y: n.y},
      nose: {rise: atan2(m.y - h.y, m.z - h.z), long: hypot(m.y - h.y, m.z - h.z)}};
    group.matrixAutoUpdate = false; this.root.add(group); this.bodies.push(body);
    return body;
  }

  begin() { for (const b of this.bodies) b.used = false; }
  /** The body of an animal, or nothing while its file is on its way. */
  take(id: string, species: EarthSpecies, young: boolean): Body | null {
    const name = herdFile(species, young), kind = this.kinds.get(name);
    if (kind === undefined) this.request(name);
    if (!kind) return null;
    let body = this.owners.get(id);
    if (body?.name !== name || body.used) {
      const owned = new Set(this.owners.values());
      body = this.bodies.find(b => b.name === name && !b.used && !owned.has(b)) ?? this.make(name, kind);
      this.owners.set(id, body);
    }
    body.used = true;
    return body;
  }
  end() {
    for (const b of this.bodies) b.group.visible = b.used;
    for (const [id, b] of this.owners) if (!b.used) this.owners.delete(id);
    this.root.visible = this.bodies.some(b => b.used);
  }

  pose(body: Body, p: HerdPose) {
    const {bones, legs, neck, nose, coat, glow} = body, turn = (id: string, x: number, y = 0, z = 0) => bones.get(id)?.rotation.set(x, y, z);
    this.spare.rotation.set(0, Math.PI, 0); this.spare.updateMatrix();
    body.group.matrix.multiplyMatrices(p.matrix, this.spare.matrix); body.group.matrixWorldNeedsUpdate = true;
    const root = bones.get('root')!, c = cos(p.tilt), s = sin(p.tilt);
    root.position.y = p.rise; root.rotation.x = -p.tilt;
    legs.forEach((leg, i) => {
      // The foot in the frame of the leaning trunk, then the two joints that reach it.
      const y = p.steps[i].height - p.rise, z = leg.z + p.steps[i].ahead, h = leg.hip.position;
      const [thigh, shank] = reach(y * c - z * s - h.y, y * s + z * c - h.z, leg.a, leg.b, leg.bend);
      leg.hip.rotation.x = leg.thigh - thigh; leg.shin.rotation.x = leg.shank - shank - leg.hip.rotation.x;
    });
    // Grazing: the muzzle meets the grass, so the neck angle follows from the lengths.
    const down = -1.2, low = asin(clamp((.02 - nose.long * sin(down) - neck.y - p.rise) / neck.long, -.99, .5));
    const rise = clamp(lerp(neck.rise + p.neck, low, p.graze), -1.45, 1.4) - neck.rise, look = lerp(p.head, down - nose.rise, p.graze);
    turn('neck', -rise, p.yaw * .45); turn('head', rise - look, p.yaw * .55);
    bones.get('head')!.scale.setScalar(1 + .16 * p.youth);
    const flick = .16 * sin(p.wave * 1.3);
    turn('earL', -.25 * p.run, flick); turn('earR', -.25 * p.run, .16 * sin(p.wave * 1.7 + 2));
    turn('tail', .75 * p.run + .08 * p.graze, .22 * sin(p.wave)); turn('tail1', .2 * p.run, .25 * sin(p.wave - .8));
    body.levels.forEach((mesh, i) => { mesh.visible = i === Math.min(p.level, body.levels.length - 1); mesh.material = p.heat ? glow : coat; });
    if (p.heat) glow.uniforms.tint.value.copy(p.heat);
    else coat.color.setRGB(p.tone * (1 + .35 * p.frost), p.tone * (1 + .42 * p.frost), p.tone * (1 + .55 * p.frost));
  }

  dispose() {
    this.gone = true; this.root.removeFromParent();
    const held = new Set<{dispose(): void}>();
    for (const b of this.bodies) {
      held.add(b.coat); held.add(b.glow);
      for (const m of b.levels) { held.add(m.geometry); held.add(m.skeleton); }
    }
    for (const kind of this.kinds.values()) kind?.scene.traverse(o => {
      const mesh = o as T.SkinnedMesh; if (!mesh.isMesh) return;
      const m = mesh.material as T.MeshStandardMaterial; held.add(mesh.geometry); held.add(m); if (m.map) held.add(m.map); if (m.normalMap) held.add(m.normalMap);
    });
    for (const thing of held) thing.dispose();
    this.bodies.length = 0; this.kinds.clear(); this.owners.clear(); this.root.clear();
  }
}
