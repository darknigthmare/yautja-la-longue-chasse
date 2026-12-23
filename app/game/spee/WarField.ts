import * as T from 'three';
import tuning from './data/warSiege.json';
import {Panels} from './Panels';
import {SIEGE_CONFIG_V1 as rules, type SiegeStateV1} from '../systems/clanWarSiegeV1';

/** The field of the siege: ground, camp, rampart with its three barriers, keep and brazier. Colours are those of the 2D siege. */
const {field: F} = rules, M = tuning.metresPerUnit, {wall, keep, camp, brazier} = tuning, wallZ = -F.wallX * M, keepZ = -F.keepX * M - keep.gate, killZ = -F.killZoneStartX * M;
const lanes = rules.lanes.map(l => ({...l, x: tuning.lanes[l.id as keyof typeof tuning.lanes]}));
const course = 0x4c372d, seam = 0x2a1f19, mud = 0x3a2c22, stone = 0x6a5444;
const rnd = (seed: number) => { let s = seed; return () => ((s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x6d2b79f5 | 0) >>> 0) / 4294967296; };
export const warLight = {sun: new T.Vector3(-58, 40, 34).normalize(), zenith: new T.Color(0x1c1714), middle: new T.Color(0x3b2a20), low: new T.Color(0x8a5232)};

const noise = `
float wh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float wn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float wf(vec3 p){return .5*wn(p)+.25*wn(p*2.03+7.)+.125*wn(p*4.1+3.)+.0625*wn(p*8.3+1.);}
`;
/** Matter with grain, stains and small relief computed from the place itself: no texture to load. `courses`: cut blocks. */
export function warMatter({grain = 1.6, bump = .5, courses = 0, rough = .92, metal = 0, ground = false} = {}) {
  const m = new T.MeshStandardMaterial({vertexColors: true, roughness: rough, metalness: metal});
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 warAt;varying vec3 warN;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 warP=vec4(transformed,1.);vec3 warNo=objectNormal;
      #ifdef USE_INSTANCING
        warP=instanceMatrix*warP;warNo=mat3(instanceMatrix)*warNo;
      #endif
      warAt=(modelMatrix*warP).xyz;warN=normalize(mat3(modelMatrix)*warNo);`);
    s.fragmentShader = 'varying vec3 warAt;varying vec3 warN;\n' + noise + `
      // Blocks: x the seam, y the shade of this stone.
      vec2 warCut(vec3 p,vec3 n){
        vec2 q=abs(n.y)>.7?p.xz*vec2(.6,.8):vec2(abs(n.x)>.7?p.z:p.x,p.y)*vec2(.42,.8);
        float row=floor(q.y);q.x+=.5*mod(row,2.)+.17*wh(vec3(row,3.,1.));vec2 c=fract(q),id=floor(q);
        vec2 e=min(c,1.-c)/vec2(.42,.8);return vec2(smoothstep(.015,.07,min(e.x,e.y)),wh(vec3(id,5.)));
      }
      float warHigh(vec3 p,vec3 n){float h=wf(p*${grain.toFixed(2)})*${ground ? '1.' : '.7'};${courses ? 'vec2 c=warCut(p,n);h+=c.x*.5+c.y*.16;' : ''}return h;}
      ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        {float far=smoothstep(130.,30.,length(vViewPosition));float a=wf(warAt*.23),b=wf(warAt*${(grain * 2.4).toFixed(2)});
        diffuseColor.rgb*=.62+.62*a+.42*(b-.45)*far;
        ${courses ? 'vec2 c=warCut(warAt,normalize(warN));diffuseColor.rgb*=mix(.42,1.,c.x)*(.78+.42*c.y);diffuseColor.rgb*=1.-.35*smoothstep(3.,0.,warAt.y)*a*1.4;' : ''}
        ${ground ? 'float g=smoothstep(.56,.72,wf(warAt*vec3(.7,1.,.7)+11.));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.6,.6),g*.7);' : ''}}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {float k=${bump.toFixed(2)}*smoothstep(70.,6.,length(vViewPosition));if(k>.01){vec3 w=normalize(warN);float e=.03,h=warHigh(warAt,w);
        vec3 g=vec3(warHigh(warAt+vec3(e,0,0),w)-h,warHigh(warAt+vec3(0,e,0),w)-h,warHigh(warAt+vec3(0,0,e),w)-h)/e;g-=w*dot(g,w);
        normal=normalize(normal-(viewMatrix*vec4(g,0.)).xyz*k*.16);}}`);
  };
  m.customProgramCacheKey = () => `war-${grain}-${bump}-${courses}-${ground}`;
  return m;
}
/** Joins what `Panels` gathered into one mesh of the given matter. */
const cast = (b: Panels, name: string, m: T.Material) => {
  const g = b.build(name), mesh = g.children[0] as T.Mesh; (mesh.material as T.Material).dispose(); mesh.material = m; mesh.castShadow = mesh.receiveShadow = true; return g;
};
const flameMatter = (green: {value: number}) => new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: {t: {value: 0}, seed: {value: 0}, green, size: {value: 1}},
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;uniform float t,seed,green;${noise}
  void main(){float y=v.y,x=(v.x-.5)*2.;float w=wf(vec3(x*1.7,y*2.4-t*1.9,seed+t*.35))-.42;x+=w*1.2*y;
    float body=1.-smoothstep(.12,.78*pow(1.-y,.62)+.03,abs(x)+.35*max(w,0.)*y);float a=body*smoothstep(0.,.06,y)*(1.-smoothstep(.55,1.,y+w*.6));
    float heat=clamp(a*(1.35-y),0.,1.);vec3 hot=mix(vec3(.9,.16,.03),vec3(1.,.72,.3),heat),leaf=mix(vec3(.18,.62,.08),vec3(.86,1.,.6),heat);
    gl_FragColor=vec4(mix(hot,leaf,green)*(.28+.75*heat),a);
    #include <colorspace_fragment>
  }`});
/** Crossed sheets of fire. */
function flame(wide: number, high: number, seed: number, green: {value: number}) {
  const g = new T.Group(), m = flameMatter(green), plane = new T.PlaneGeometry(wide, high, 1, 1).translate(0, high / 2, 0); m.uniforms.seed.value = seed * 9.1;
  for (let i = 0; i < 3; i++) { const p = new T.Mesh(plane, m); p.rotation.y = i * Math.PI / 3 + seed; g.add(p); }
  g.name = 'flame'; return g;
}

type Chunk = {home: T.Matrix4; at: T.Vector3; size: T.Vector3; turn: T.Quaternion; v: T.Vector3; spin: T.Vector3; until: number; gone: boolean; order: number};
/** One barrier of the rampart, made of pieces that leave one after the other. */
class Barrier {
  readonly mesh: T.InstancedMesh;
  private readonly chunks: Chunk[] = [];
  private lost = 0;
  private moving = false;
  private readonly tint: T.Color[] = [];
  constructor(readonly id: string, x: number) {
    const roll = rnd(x * 7 + 91), half = wall.gap, put = (px: number, py: number, pz: number, sx: number, sy: number, sz: number, color: number, tilt = 0, order = roll()) => {
      const at = new T.Vector3(x + px, py, wallZ + pz), size = new T.Vector3(sx, sy, sz), turn = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), tilt);
      this.chunks.push({home: new T.Matrix4().compose(at, turn, size), at: at.clone(), size, turn, v: new T.Vector3(), spin: new T.Vector3(roll() - .5, roll() - .5, roll() - .5), until: 0, gone: false, order}); this.tint.push(new T.Color(color));
    };
    if (id === 'rempart') {
      // The surrounding wall, mended here with pale stones: the weak place.
      for (let r = 0; r < 10; r++) for (let c = 0; c < 7; c++) { const w = 2 * half / 7, off = r % 2 ? w / 2 : 0; put(-half + w * (c + .5) + off * (c < 6 ? 1 : 0), .4 + r * .8, (roll() - .5) * .3 + 1.2, w * (r % 2 && c === 6 ? .5 : .98), .79, 1.5 + .4 * roll(), [0x8f7450, 0x7d6546, 0x9a7d58][Math.floor(roll() * 3)], 0, .25 * roll() + .75 * Math.abs(r - 3.5) / 7 + .1 * Math.abs(c - 3)); }
    } else if (id === 'porte') {
      // The forge gate: two leaves of plates under bars of bronze.
      for (const s of [-1, 1]) for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) put(s * (half / 4 + c * half / 2), .82 + r * 1.62, 1.6, half / 2 - .06, 1.56, .34, [0x8f7450, 0x7a6040][(r + c) % 2], 0, .2 + .7 * roll());
      for (const s of [-1, 1]) for (let r = 0; r < 4; r++) put(s * half / 2, 1.63 + r * 1.62, 1.86, half - .1, .26, .24, 0x5c4026, 0, .3 + .6 * roll());
      for (const s of [-1, 1]) { put(s * .16, 4, 1.9, .26, 8, .26, 0x5c4026, 0, .85); put(s * (half - .16), 4, 1.88, .28, 8, .26, 0x5c4026, 0, .97); }
      put(0, 3.3, 2.05, 5.4, .5, .34, 0x6a3a22, 0, .55); for (const s of [-1, 1]) for (let r = 0; r < 4; r++) put(s * half / 2, 1.63 + r * 1.62, 2.02, .34, .34, .2, 0xb07030, Math.PI / 4, .4 + .5 * roll());
    } else {
      // Kennel grating: thick bars, gnawed at the foot.
      for (let i = 0; i < 13; i++) { put(-half + .36 + i * (2 * half - .72) / 12, 3.9, 1.6, .2, 7.8, .2, 0x8f7450, 0, .25 + .7 * Math.abs(i - 6) / 6 + .05 * roll()); }
      for (let r = 0; r < 5; r++) for (const s of [-1, 1]) put(s * half / 2, .5 + r * 1.75, 1.6, half - .05, .24, .3, 0x6f5838, 0, .35 + .6 * roll());
      for (let i = 0; i < 12; i++) put(-half + .7 + i * .68, 1.7 + (i % 3) * 2.1, 1.85, .16, .5, .14, 0xb8a888, (i % 2 ? 1 : -1) * .5, roll());
    }
    this.chunks.sort((a, b) => a.order - b.order);
    this.mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1, 1, 1, 1), warMatter({grain: 3, bump: .6, rough: .8, metal: id === 'rempart' ? 0 : .25}), this.chunks.length); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    this.mesh.geometry.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(72).fill(1), 3));
    this.chunks.forEach((c, i) => { this.mesh.setMatrixAt(i, c.home); this.mesh.setColorAt(i, this.tint[i]); });
  }
  private readonly hue = new T.Color();
  private seen = -1;
  update(share: number, breached: boolean, dt: number, time: number) {
    const n = this.chunks.length, want = breached ? n : Math.floor((1 - share) * n * .42);
    while (this.lost < want) {
      const c = this.chunks[this.lost++], a = c.order * 40; c.gone = true; c.until = time + 6;
      c.v.set(Math.sin(a) * 2.4, 2 + 2.6 * Math.abs(Math.cos(a)), breached ? -3 - 5 * Math.abs(Math.sin(a * 1.7)) : 2.4); this.moving = true;
    }
    if (this.moving) {
      this.moving = false; const m = new T.Matrix4(), q = new T.Quaternion();
      this.chunks.forEach((c, i) => {
        if (!c.gone || time > c.until) return; this.moving = true;
        const rest = c.size.z < .45 ? .12 + .1 * c.order : .2 + c.size.y * .25, flat = c.size.z < .45;
        if (c.at.y > rest || c.v.y > 0) { c.v.y -= 14 * dt; c.at.addScaledVector(c.v, dt); c.turn.multiply(q.setFromAxisAngle(new T.Vector3().copy(c.spin).normalize(), 3.4 * dt)); }
        if (c.at.y <= rest && c.v.y <= 0) { c.at.y = rest; if (c.v.y < -3) c.v.set(c.v.x * .4, -c.v.y * .22, c.v.z * .4); else { c.v.set(0, 0, 0); c.until = 0; if (flat) c.turn.setFromEuler(new T.Euler(Math.PI / 2, 0, c.order * 6)); } }
        // What falls in the way of the squads breaks smaller.
        this.mesh.setMatrixAt(i, m.compose(c.at, c.turn, q0.copy(c.size).multiplyScalar(c.size.x > 1.5 && c.size.y > 1 ? .6 : .85)));
      });
      this.mesh.instanceMatrix.needsUpdate = true;
    }
    // From bronze to ember as it gives way, as the bar of the 2D siege.
    const step = breached ? 3 : share > .5 ? 0 : share > .25 ? 1 : 2; if (step === this.seen) return; this.seen = step;
    this.chunks.forEach((c, i) => this.mesh.setColorAt(i, this.hue.copy(this.tint[i]).lerp(ember[step], step === 3 ? .5 : step * .2))); this.mesh.instanceColor!.needsUpdate = true;
  }
}
const q0 = new T.Vector3(), ember = [new T.Color(0x8f7450), new T.Color(0xb07a4a), new T.Color(0xc0603c), new T.Color(stone)];

export class WarField {
  readonly root = new T.Group();
  readonly barriers = new Map<string, Barrier>();
  private readonly flames: T.Group[] = [];
  private readonly green = {value: 0};
  private readonly none = {value: 0};
  private readonly fire = new T.PointLight(0xef9a4a, 260, 60, 1.6);
  private readonly pennant: T.Mesh;
  private readonly rags: T.InstancedMesh;
  private readonly ring: T.Mesh;
  private readonly sky: T.Mesh;
  private readonly scans = new Map<string, T.Mesh>();

  constructor() {
    this.root.name = 'war-field';
    this.sky = this.dome(); this.root.add(this.sky, this.land(), this.rampart(), this.donjon(), this.tents());
    for (const l of lanes) { const b = new Barrier(l.id, l.x); this.barriers.set(l.id, b); this.root.add(b.mesh);
      const veil = new T.Mesh(new T.BoxGeometry(2 * tuning.laneHalf, 5, (F.keepX - F.wallX) * M - 6).translate(l.x, 2.5, (wallZ + keepZ) / 2), new T.MeshBasicMaterial({color: 0x3c78aa, transparent: true, opacity: .13, depthWrite: false, depthTest: false, fog: false})); veil.visible = false; veil.renderOrder = 5; this.scans.set(l.id, veil); this.root.add(veil); }
    const [bx, bz] = camp.banner, pole = new Panels(); pole.add(new T.CylinderGeometry(.07, .11, 8.4, 8), 0xb89772, bx, 4.2, bz); pole.add(new T.SphereGeometry(.16, 8, 6), 0xb89772, bx, 8.45, bz); this.root.add(cast(pole, 'pole', warMatter({grain: 6})));
    const cloth = new T.PlaneGeometry(3.2, 1.7, 16, 6).translate(1.6, 0, 0), at = cloth.getAttribute('position'); for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) * (1 - at.getX(i) / 3.2));
    this.pennant = new T.Mesh(cloth, new T.MeshStandardMaterial({color: 0xc9eb93, side: T.DoubleSide, roughness: .85})); this.pennant.position.set(bx, 7.3, bz); this.pennant.castShadow = true; this.root.add(this.pennant);
    // Rust banners of the other clan, on the wall.
    const rag = new T.PlaneGeometry(1.5, 4.4, 12, 24).translate(0, -2.2, 0), rp = rag.getAttribute('position'), dye: number[] = [];
    for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i); rp.setZ(i, .07 * Math.sin(x * 7 + y * .6) * Math.min(1, -y)); if (y < -4.2) rp.setY(i, y + .5 * Math.abs(x) + .25 * Math.sin(x * 9));
      // A claw mark, three strokes over a bar.
      const mark = y < -1 && y > -2.9 && [-.32, 0, .32].some(k => Math.abs(x - k - (y + 2) * .12) < .07) || Math.abs(y + 3.15) < .1 && Math.abs(x) < .5, hue = new T.Color(mark ? 0xb08a5c : 0x5e2716); dye.push(hue.r, hue.g, hue.b); }
    rag.setAttribute('color', new T.Float32BufferAttribute(dye, 3)); rag.computeVertexNormals(); const woven = warMatter({grain: 5, bump: .5, rough: .97}); woven.side = T.DoubleSide; this.rags = new T.InstancedMesh(rag, woven, 8);
    [-45, -21, -14, -9.5, 9.5, 14, 21, 45].forEach((x, i) => this.rags.setMatrixAt(i, new T.Matrix4().setPosition(x, 8.6, wallZ + wall.thick / 2 + .28))); this.rags.castShadow = true; this.root.add(this.rags);
    this.fire.position.set(brazier.x, 6, -F.keepX * M - brazier.ahead + 1.2); this.root.add(this.fire);
    this.ring = new T.Mesh(new T.RingGeometry(3.5, 3.85, 60, 1, Math.PI / 2, .001).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({color: 0xc9eb93, transparent: true, opacity: .9, depthWrite: false})); this.ring.position.set(brazier.x, .06, -F.keepX * M - brazier.ahead); this.root.add(this.ring);
    this.root.traverse(o => { if (o instanceof T.Mesh) o.matrixAutoUpdate = o === this.pennant; });
    this.root.updateMatrixWorld(true);
  }
  private dome() {
    const m = new T.ShaderMaterial({side: T.BackSide, depthWrite: false, depthTest: false, uniforms: {t: {value: 0}, sun: {value: warLight.sun}, a: {value: warLight.zenith}, b: {value: warLight.middle}, c: {value: warLight.low}},
      vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);}',
      fragmentShader: `varying vec3 d;uniform float t;uniform vec3 sun,a,b,c;${noise}
      void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 k=mix(c,b,smoothstep(0.,.2,h));k=mix(k,a,smoothstep(.12,.62,h));
        float s=max(dot(n,normalize(vec3(sun.x,.06,sun.z))),0.);k+=vec3(.5,.2,.07)*pow(s,5.)*exp(-h*4.);
        vec2 p=n.xz/(h+.16);float w=wf(vec3(p*.9+t*.006,3.)),e=wf(vec3(p*2.6-t*.004,8.));float cloud=smoothstep(.42,.72,w+.25*e)*smoothstep(.02,.2,h);
        vec3 lit=mix(vec3(.075,.052,.042),vec3(.46,.2,.095),pow(s,2.)*.7+.22*exp(-h*3.));k=mix(k,lit,cloud*.78);
        gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
      }`});
    const s = new T.Mesh(new T.SphereGeometry(1, 40, 24), m); s.renderOrder = -10; s.frustumCulled = false; s.name = 'dusk'; return s;
  }
  private land() {
    const g = new T.PlaneGeometry(420, 420, 210, 210).rotateX(-Math.PI / 2).translate(0, 0, -95), p = g.getAttribute('position'), tint = new Float32Array(p.count * 3), k = new T.Color(), base = new T.Color(mud), road = new T.Color(0x5e4c3c), rust = new T.Color(0x5a3428), hill = new T.Color(0x2b211b);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), out = Math.max(Math.abs(x) - 56, z - 26, -228 - z, 0), wave = Math.sin(x * .061 + 1.3) * Math.cos(z * .047) + .5 * Math.sin(x * .13 - z * .09);
      // Flat where feet go, broken hills around: the ridges of the 2D horizon.
      p.setY(i, out > 0 ? Math.min(1, out / 26) * (9 + 9 * wave + out * .24) + .12 * Math.sin(x * 1.7) * Math.cos(z * 1.3) : -.02);
      const lane = Math.min(...lanes.map(l => Math.abs(x - l.x))), on = 1 - T.MathUtils.smoothstep(lane, 4.6, 7.6);
      k.copy(base).lerp(road, on * .75); if (z < killZ && z > wallZ) k.lerp(rust, .5 * Math.min(1, (killZ - z) / 9)); if (out) k.lerp(hill, Math.min(1, out / 14));
      k.toArray(tint, i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(tint, 3)); g.computeVertexNormals();
    const root = new T.Group(), soil = new T.Mesh(g, warMatter({grain: 1.7, bump: .75, ground: true})); soil.receiveShadow = true; root.add(soil);
    // Broken stones, stakes and old bones off the roads.
    const roll = rnd(417), rock = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), warMatter({grain: 3, bump: .7}), 260), m = new T.Matrix4(), q = new T.Quaternion(), pos = rock.geometry.getAttribute('position'); rock.geometry.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(pos.count * 3).fill(1), 3));
    for (let i = 0; i < 260; i++) {
      let x = 0, z = 0; do { x = (roll() - .5) * 150; z = 20 - roll() * 240; } while (lanes.some(l => Math.abs(x - l.x) < 7.4) || Math.abs(z - wallZ) < 5 || Math.abs(x) < 52 && (z < keepZ + 3 || z > -14));
      const s = .14 + .5 * roll() ** 3 + (Math.abs(x) > 54 ? roll() * 1.3 : 0); rock.setMatrixAt(i, m.compose(new T.Vector3(x, s * .12, z), q.setFromEuler(new T.Euler(roll() * 3, roll() * 6, roll() * 3)), new T.Vector3(s, s * (.55 + .4 * roll()), s * (.7 + .5 * roll())))); rock.setColorAt(i, k.set(roll() > .5 ? 0x4f3d30 : 0x3f3027));
    }
    rock.castShadow = rock.receiveShadow = true; root.add(rock);
    const b = new Panels();
    for (let i = 0; i < 46; i++) { const side = [-22, -15, -8.6, 8.6, 15, 22, -39, 39, -44, 44][i % 10], x = side + (roll() - .5) * 4, z = killZ - 4 - roll() * 46, a = (roll() - .5) * .7; b.beam(0x4a3626, [x, -.2, z], [x + a, 1.5 + roll() * .8, z + 1.1], .15); if (i % 3 === 0) b.beam(0x4a3626, [x - .9, .5, z + .3], [x + 1, .62, z + .35], .11); }
    root.add(cast(b, 'stakes', warMatter({grain: 5}))); return root;
  }
  private rampart() {
    const b = new Panels(), half = 74, face = wallZ + wall.thick / 2, back = wallZ - wall.thick / 2, edges = [-half, ...lanes.flatMap(l => [l.x - wall.gap, l.x + wall.gap]), half];
    for (let i = 0; i < edges.length; i += 2) { const a = edges[i], z = edges[i + 1]; b.box(course, (a + z) / 2, wall.high / 2, wallZ, z - a, wall.high, wall.thick);
      // Sloping foot, that makes the wall heavy.
      const foot = new T.CylinderGeometry(.01, 1.5, 3.4, 4, 1).rotateY(Math.PI / 4).scale((z - a) / 2.14, 1, 1); b.add(foot, 0x443127, (a + z) / 2, 1.7, face - .1); }
    for (const l of lanes) { b.box(course, l.x, 9.6, wallZ, wall.gap * 2, 2.8, wall.thick); b.box(0x56402f, l.x, 8.3, face + .12, wall.gap * 2 + 1.6, .6, .7);
      for (const s of [-1, 1]) { b.box(0x56402f, l.x + s * (wall.gap + .6), 4.2, face + .16, 1.2, 8.4, .8); b.add(new T.ConeGeometry(.5, 1.6, 4), 0x56402f, l.x + s * (wall.gap + .6), 9.4, face + .3); }
      // Two towers hold each gate.
      for (const s of [-1, 1]) { const x = l.x + s * (wall.gap + 3.4); b.add(new T.CylinderGeometry(1.9, 2.7, 13.4, 8), 0x523c31, x, 6.7, wallZ + 1.2); b.add(new T.CylinderGeometry(2.3, 1.9, .9, 8), 0x56402f, x, 13.6, wallZ + 1.2); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.box(0x56402f, x + 1.85 * Math.sin(a), 14.6, wallZ + 1.2 + 1.85 * Math.cos(a), .7, 1.1, .7); } } }
    for (let x = -half; x < half; x += 2.6) b.box(0x56402f, x + .8, wall.high + .55, face - .3, 1.5, 1.1, .6);
    b.box(0x3f2e25, 0, wall.high + .02, back + .5, half * 2, .3, .8);
    // Spikes of dark metal under the parapet, turned outwards.
    for (let x = -half + 2; x < half; x += 4.4) if (!lanes.some(l => Math.abs(x - l.x) < 8)) { const c = new T.ConeGeometry(.14, 1.9, 5).rotateX(Math.PI / 2 - .35); b.add(c, seam, x, 9.7, face + .8); }
    const root = new T.Group(); root.add(cast(b, 'rampart', warMatter({grain: 2.2, bump: .8, courses: 1})));
    for (const l of lanes) for (const s of [-1, 1]) { const f = flame(.9, 1.7, l.x + s, this.none); f.position.set(l.x + s * (wall.gap + .6), 5.7, face + 1); this.flames.push(f); root.add(f); }
    const t = new Panels(); for (const l of lanes) for (const s of [-1, 1]) { const x = l.x + s * (wall.gap + .6); t.beam(seam, [x, 5.1, face + .4], [x, 5.7, face + 1], .1); t.add(new T.CylinderGeometry(.32, .16, .36, 8), 0x3a2a1c, x, 5.7, face + 1); } root.add(cast(t, 'torches', warMatter({metal: .4, rough: .5})));
    return root;
  }
  private donjon() {
    const b = new Panels(), dark = 0x3d2d24, pale = 0x56402f, {half, high, deep} = keep, z0 = keepZ;
    // Three storeys set back, each with its merlons; the whole width of the field, as in the 2D siege.
    for (const [w, h, y, z] of [[half, high * .42, 0, 0], [half * .7, high * .34, high * .42, 4.5], [half * .4, high * .36, high * .76, 9]] as const) {
      const g = new T.CylinderGeometry(.92, 1, h, 4, 1).rotateY(Math.PI / 4).scale(w * 1.414, 1, (deep / 2) * 1.414); b.add(g, dark, 0, y + h / 2, z0 - deep / 2 - z);
      for (let x = -w * .9; x < w * .9; x += 3.4) b.box(pale, x + .9, y + h + .7, z0 - .8 - z, 1.9, 1.5, 1);
      for (const s of [-1, 1]) for (let i = 1; i < 4; i++) { const x = s * w * i / 4; b.box(pale, x, y + h * .46, z0 - .2 - z, 1.3, h * .92, 1.2); b.add(new T.ConeGeometry(.8, 2.6, 4), pale, x, y + h + 1.8, z0 - .2 - z); } }
    b.box(seam, 0, 3.6, z0 + .05, 5.4, 7.2, .5); for (const s of [-1, 1]) { b.box(pale, s * 3.4, 4, z0 + .5, 1.4, 8, 1.6); b.add(new T.ConeGeometry(1.1, 5, 4), pale, s * 3.4, 10.4, z0 + .5); } b.box(pale, 0, 7.8, z0 + .5, 8.2, 1, 1.6);
    // The bowl: a wide cup on a foot, on two steps.
    const bz = -F.keepX * M - brazier.ahead, B = 0x7c5b3b; b.add(new T.CylinderGeometry(brazier.radius, brazier.radius + .35, .35, 12), pale, 0, .17, bz); b.add(new T.CylinderGeometry(1.5, 1.9, .4, 12), pale, 0, .5, bz);
    const cup = new Panels(); cup.add(new T.CylinderGeometry(.42, .7, 1.4, 10), B, 0, 1.35, bz); cup.add(new T.LatheGeometry([[.3, 0], [.95, .16], [1.55, .6], [1.82, 1.15], [1.7, 1.18], [1.4, .66], [.8, .3], [0, .24]].map(([x, y]) => new T.Vector2(x, y)), 28), B, 0, 2, bz);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; cup.add(new T.ConeGeometry(.13, .8, 5).rotateX(.5).rotateY(a), 0xb8a888, 1.95 * Math.sin(a), 3.3, bz + 1.95 * Math.cos(a)); }
    const root = new T.Group(); root.add(cast(b, 'keep', warMatter({grain: 1.6, bump: .8, courses: 1})), cast(cup, 'bowl', warMatter({grain: 4, rough: .5, metal: .5})));
    const f = flame(3.6, 5.4, 3, this.green); f.position.set(0, 2.7, bz); this.flames.push(f); root.add(f);
    const w = new Panels(); for (const [n, y, z] of [[7, high * .24, 0], [4, high * .6, 4.5]] as const) for (let i = 0; i < n; i++) for (const s of [-1, 1]) w.box(0x9c4c1a, s * (7.4 + i * 5.7), y, z0 + .02 - z, .42, 1.5, .5, true);
    const lit = w.build('windows'); lit.traverse(o => { if (o instanceof T.Mesh) (o.material as T.MeshBasicMaterial).toneMapped = false; }); root.add(lit); return root;
  }
  private tents() {
    const b = new Panels(), hide = 0x5d4a37;
    for (const [x, z] of camp.tents) { const a = 8, skin: number[] = [], top = [x, 4.6, z];
      for (let i = 0; i < a; i++) { const p = (k: number) => { const q = (k + .5) * 2 * Math.PI / a, r = 2.75 + .22 * Math.sin(k * 2.4); return [x + r * Math.sin(q), 0, z + r * Math.cos(q)]; }, [u, v] = [p(i), p(i + 1)], mid = [(u[0] + v[0]) / 2 * .5 + x * .5, 2.05, (u[2] + v[2]) / 2 * .5 + z * .5]; if (i === 3) continue; skin.push(...u, ...v, ...mid, ...v, ...top, ...mid, ...top, ...u, ...mid); b.beam(0x3c2c1e, [u[0], 0, u[2]], [x + (x - u[0]) * .12, 5.3, z + (z - u[2]) * .12], .12); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(skin, 3)); g.computeVertexNormals(); b.add(g, hide, 0, 0, 0); }
    // Racks of spears by the fire.
    for (const x of [-4, 6]) { for (const s of [-1, 1]) b.beam(0x4a3626, [x + s * 1.1, 0, 9.4], [x + s * .9, 1.6, 9.2], .11); b.beam(0x4a3626, [x - 1.2, 1.45, 9.25], [x + 1.2, 1.45, 9.25], .09); for (let i = 0; i < 4; i++) { b.beam(0xa87038, [x - .75 + i * .5, 0, 9.75], [x - .75 + i * .5, 2.6, 9], .045); b.add(new T.ConeGeometry(.07, .34, 4), 0xb9b2a8, x - .75 + i * .5, 2.75, 8.96); } }
    for (let i = 0; i < 9; i++) { const a = i * .7; b.add(new T.IcosahedronGeometry(.26, 0), 0x4f3d30, 1 + .85 * Math.sin(a), .1, 11 + .85 * Math.cos(a)); }
    const m = warMatter({grain: 3.4, bump: .5}); m.side = T.DoubleSide; const root = cast(b, 'camp', m), f = flame(1.3, 1.7, 1, this.none); f.position.set(1, .1, 11); this.flames.push(f); root.add(f); return root;
  }
  /** What metal reflects: the dusk above, the ground below. */
  around() { const s = new T.Scene(), sky = this.sky.clone(), floor = new T.Mesh(new T.CircleGeometry(60, 24).rotateX(-Math.PI / 2).translate(0, -2, 0), new T.MeshBasicMaterial({color: 0x4a3a2e})); s.add(sky, floor); return s; }
  scan(id: string, on: boolean) { this.scans.get(id)!.visible = on; }
  update(s: SiegeStateV1, time: number, dt: number, still: boolean) {
    const flow = still ? 0 : time;
    (this.sky.material as T.ShaderMaterial).uniforms.t.value = flow;
    this.flames.forEach(f => { (f.children[0] as T.Mesh<T.BufferGeometry, T.ShaderMaterial>).material.uniforms.t.value = flow; });
    const won = s.outcome === 'victory'; this.green.value = T.MathUtils.damp(this.green.value, Number(won), 1.6, dt); this.fire.color.setHex(0xef9a4a).lerp(leaf, this.green.value); this.fire.intensity = 260 * (1 + (still ? 0 : .12 * Math.sin(time * 11) + .08 * Math.sin(time * 17.3)));
    for (const l of s.lanes) this.barriers.get(l.id)!.update(l.barrierHp / l.barrierMax, l.breached, dt, time);
    const p = this.pennant.geometry.getAttribute('position') as T.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, .16 * x * Math.sin(x * 2.1 - flow * 5)); } p.needsUpdate = true; this.pennant.geometry.computeVertexNormals();
    const share = s.captureProgress / rules.captureSeconds; this.ring.visible = share > 0; if (share > 0) { this.ring.geometry.dispose(); this.ring.geometry = new T.RingGeometry(3.5, 3.85, 60, 1, Math.PI / 2, Math.PI * 2 * Math.min(1, share)).rotateX(-Math.PI / 2); }
  }
}
const leaf = new T.Color(0xc9eb93);
