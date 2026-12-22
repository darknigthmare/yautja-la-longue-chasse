import * as T from 'three';
import {alignFrame, localChart, palette, type ExoChart} from './ExoGround';
import {ruinPlan, signStrokes, type RuinPart, type RuinSite} from './exoRuins';
import type {RuinScene} from './exoRuinSession';
import type {StarNode} from './starCatalog';
import {spatialHash} from './exoTerrain';
import type {ExoVision} from './exoVision';

const waiting = 0xffa84d, known = 0x5fcfbd, active = 0xc9fff2;
/** One horizontal section of a stone: height, then half width and half depth. */
type Ring = [y: number, w: number, d: number];
type Built = {root: T.Group; stones: T.Mesh; stelae: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[]; bands: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>};

/** Collects flat-shaded triangles for a whole site: one draw call for every stone. */
class Quarry {
  readonly at: number[] = [];
  readonly tint: number[] = [];
  private readonly p = new T.Vector3();
  constructor(private readonly seed: number, private readonly dark: T.Color, private readonly light: T.Color) {}
  roll(n: number) { return spatialHash(n, this.at.length & 0xffff, 7, this.seed); }

  /** Stacked worn sections with cut corners. `wear` moves each corner a little. */
  stone(m: T.Matrix4, rings: Ring[], wear: number, shade = 1) {
    const base = Math.floor(this.at.length / 9), sections = rings.map(([y, w, d], i) => {
      const cut = Math.min(w, d) * .24, corners = [[-w + cut, -d], [w - cut, -d], [w, -d + cut], [w, d - cut], [w - cut, d], [-w + cut, d], [-w, d - cut], [-w, -d + cut]];
      return corners.map(([x, z], k) => {
        const r = (n: number) => (spatialHash(base + i * 9, k, n, this.seed) - .5) * 2 * wear;
        return new T.Vector3(x + r(1), y + (i ? r(2) * .6 : 0), z + r(3));
      });
    });
    const tall = rings[rings.length - 1][0];
    const face = (a: T.Vector3, b: T.Vector3, c: T.Vector3, tone: number) => {
      for (const v of [a, b, c]) {
        this.p.copy(v).applyMatrix4(m);
        this.at.push(this.p.x, this.p.y, this.p.z);
        // Damp and moss gather at the foot; the top bleaches.
        const k = T.MathUtils.clamp(v.y / Math.max(1.6, tall), 0, 1), foot = T.MathUtils.smoothstep(v.y, -.1, 1.1);
        const lum = shade * tone * (.36 + .64 * foot);
        const mix = .3 + .45 * k;
        this.tint.push((this.dark.r + (this.light.r - this.dark.r) * mix) * lum, (this.dark.g + (this.light.g - this.dark.g) * mix) * lum,
          (this.dark.b + (this.light.b - this.dark.b) * mix) * lum);
      }
    };
    for (let i = 1; i < sections.length; i++) for (let k = 0; k < 8; k++) {
      const n = (k + 1) % 8, a = sections[i - 1][k], b = sections[i - 1][n], c = sections[i][k], d = sections[i][n];
      const tone = .84 + .3 * spatialHash(base + i, k, 9, this.seed);
      face(a, c, b, tone); face(b, c, d, tone);
    }
    const top = sections[sections.length - 1], mid = top.reduce((s, v) => s.add(v), new T.Vector3()).divideScalar(8);
    for (let k = 0; k < 8; k++) face(top[k], mid, top[(k + 1) % 8], 1.05);
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.at, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.tint, 3));
    g.computeVertexNormals();
    return g;
  }
}

/** Raised strokes of a column of signs, on the face turned to -z. */
class Carving {
  private readonly at: number[] = [];
  private readonly m = new T.Matrix4();
  private readonly s = new T.Matrix4();
  sign(m: T.Matrix4, sign: number, x: number, y: number, z: number, size: number, side = 1) {
    for (const [a, b, c, d] of signStrokes(sign)) {
      // The grid is 4 wide and 6 tall, drawn upright from its lower left corner.
      const u = size / 6, x0 = x + (a - 2) * u, y0 = y + (6 - b) * u, x1 = x + (c - 2) * u, y1 = y + (6 - d) * u;
      const length = Math.hypot(x1 - x0, y1 - y0) + u * .5;
      const box = new T.BoxGeometry(length, u * .62, .022).toNonIndexed();
      this.s.makeRotationZ(Math.atan2(y1 - y0, x1 - x0)).setPosition((x0 + x1) / 2, (y0 + y1) / 2, z);
      if (side < 0) this.s.premultiply(this.m.makeRotationY(Math.PI));
      box.applyMatrix4(this.s).applyMatrix4(m);
      this.at.push(...box.getAttribute('position').array);
      box.dispose();
    }
  }
  mesh(color: number) {
    const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(this.at, 3));
    return new T.Mesh(g, new T.MeshBasicMaterial({color}));
  }
}

/** Sections of each kind of stone, for a height of 1 m to be scaled by the plan. */
function sections(p: RuinPart, roll: (n: number) => number): Ring[] {
  const {height: h, r} = p;
  switch (p.part) {
    case 'obelisk': return [[-1, r, r], [.5, r, r], [.55, r * .8, r * .8], [1.1, r * .78, r * .78], [1.15, r * .58, r * .58], [h * .45, r * .5, r * .5], [h - 1.5, r * .4, r * .4], [h, .06, .06]];
    case 'pyramid': {
      const list: Ring[] = [];
      for (let i = 0; i < 5; i++) {
        const w = r * .74 * (1 - i * .175), y = i * h * .17;
        list.push([i ? y + .02 : -1.4, w, w], [y + h * .17, w * .955, w * .955]);
      }
      list.push([h * .86, r * .17, r * .17], [h, r * .13, r * .13]);
      return list;
    }
    case 'pylon': return [[-1, r * .78, r * .5], [.4, r * .78, r * .5], [.45, r * .66, r * .4], [h * .5, r * .56, r * .34], [h * .93, r * .46, r * .28], [h, r * .3, r * .2]];
    case 'jamb': return [[-1.2, r * .75, r * .8], [.7, r * .75, r * .8], [.75, r * .66, r * .68], [h * .55, r * .58, r * .6], [h, r * .54, r * .56]];
    case 'pillar': return [[-1, r * .8, r * .8], [.35, r * .8, r * .8], [.4, r * .58, r * .58], [h * .5, r * .55, r * .55], [h * .82, r * .54, r * .53], [h, r * (.2 + .3 * roll(1)), r * .38]];
    case 'stela': return [[-.7, .52, .3], [.22, .52, .3], [.25, .44, .15], [h * .8, .41, .14], [h * .94, .3, .13], [h, .12, .12]];
    case 'menhir': return [[-1, r * .72, r * .5], [h * .2, r * .74, r * .54], [h * .55, r * .62, r * .46], [h * .85, r * .44, r * .34], [h, r * .2, r * .17]];
    default: return [[-.4, r * .62, r * .42], [h * .55, r * .6, r * .42], [h, r * .4, r * .28]];
  }
}
const wear: Record<RuinPart['part'], number> = {obelisk: .025, pyramid: .05, pylon: .05, jamb: .05, pillar: .06, stela: .012, menhir: .16, rubble: .14};

/** Ancient stones around the hunter. A site is baked once in its own tangent frame, then
 * follows the floating chart as a rigid body. Its signs carry the state of the reading. */
export class ExoRuinView {
  readonly root = new T.Group();
  private readonly built = new Map<RuinSite, Built>();
  private readonly rock = new T.MeshLambertMaterial({vertexColors: true});
  private readonly wake = new T.Color();

  constructor(noise: T.Texture) {
    this.rock.onBeforeCompile = shader => {
      shader.uniforms.grainMap = {value: noise};
      shader.vertexShader = 'varying vec3 rock;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nrock=position;');
      shader.fragmentShader = 'varying vec3 rock;uniform sampler2D grainMap;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        float pits=texture2D(grainMap,rock.xy*.31+rock.zz*.17).r;
        float vein=texture2D(grainMap,vec2(rock.x+rock.z,rock.y*2.6)*.11).r;
        float stain=texture2D(grainMap,rock.zy*.043).r;
        diffuseColor.rgb*=.42+.5*pits+.38*vein+.32*stain;
      `);
    };
  }

  private build(site: RuinSite, chart: ExoChart, body: StarNode): Built {
    const [soil, crest] = palette(body), seed = Math.floor(site.seed * 1e9);
    const grey = new T.Color(0x8d8778), quarry = new Quarry(seed, new T.Color(soil).lerp(grey, .3), new T.Color(crest).lerp(grey, .55));
    const own = localChart(site, chart.terrain), c = Math.cos(site.heading), s = Math.sin(site.heading);
    const roll = (n: number) => spatialHash(n, 3, 5, seed);
    const place = (x: number, z: number, yaw: number, tilt: number, foot: number, lift?: number) => {
      const X = x * c - z * s, Z = x * s + z * c;
      const ground = lift ?? Math.min(own.surface(X, Z), own.surface(X + foot, Z), own.surface(X - foot, Z), own.surface(X, Z + foot), own.surface(X, Z - foot));
      return new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt, -(site.heading + yaw), tilt * .6, 'YXZ')).setPosition(X, ground, Z);
    };
    const bands = new Carving(), stelae: Built['stelae'] = [], plan = ruinPlan(site);
    const jambs = plan.filter(p => p.part === 'jamb');
    const sill = jambs.length ? Math.max(...jambs.map(p => own.surface(p.x * c - p.z * s, p.x * s + p.z * c))) : 0;
    for (const p of plan) {
      const rigid = p.part === 'obelisk' || p.part === 'pyramid' || p.part === 'jamb';
      const m = place(p.x, p.z, p.yaw, rigid ? 0 : p.part === 'stela' ? p.tilt * .3 : p.tilt, p.r * .6, p.part === 'jamb' ? sill : undefined);
      const shape = sections(p, n => roll(p.index * 7 + n));
      // Rubble is what fell: the same block, on its side.
      if (p.part === 'jamb') shape[0] = [-6, shape[0][1], shape[0][2]];
      quarry.stone(m, shape, wear[p.part], .85 + .3 * roll(p.index + 60));
      const sign = (n: number) => Math.floor(roll(p.index * 31 + n) * 24);
      if (p.part === 'stela') {
        const carved = new Carving();
        for (let side = 1; side >= -1; side -= 2) for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++)
          carved.sign(m, sign(row * 3 + col), (col - 1) * .235, .46 + row * .34, -.153, .23, side);
        const mesh = carved.mesh(waiting);
        stelae.push(mesh);
      } else if (p.part === 'obelisk') {
        for (let face = 0; face < 4; face++) {
          const turned = m.clone().multiply(new T.Matrix4().makeRotationY(face * Math.PI / 2));
          for (let i = 0; i < 7; i++) bands.sign(turned, sign(face * 9 + i), 0, 1.9 + i * 1.08, -p.r * (.592 - i * .0205), .74);
        }
      } else if (p.part === 'pyramid') {
        for (let face = 0; face < 4; face++) {
          const turned = m.clone().multiply(new T.Matrix4().makeRotationY(face * Math.PI / 2));
          for (let i = -2; i <= 2; i++) bands.sign(turned, sign(face * 9 + i + 2), i * 1.25, p.height * .034, -p.r * .738, .86);
        }
      } else if (p.part === 'jamb') for (let side = 1; side >= -1; side -= 2) for (let i = 0; i < 5; i++)
        bands.sign(m, sign(i + side), 0, 1.6 + i * 1.5, -p.r * (.7 - i * .018), .95, side);
      else if (p.part === 'pylon') for (let i = 0; i < 3; i++) bands.sign(m, sign(i), 0, 1.2 + i * 1.3, -p.r * (.415 - i * .018), .8);
    }
    if (jambs.length) {
      const [x, z] = [0, jambs[0].z], m = place(x, z, 0, 0, 1, sill + jambs[0].height);
      quarry.stone(m, [[-.02, 6.4, 1.15], [1.15, 6.4, 1.15], [1.2, 5.9, 1.3], [1.7, 5.7, 1.25]], .06, 1.05);
      for (let side = 1; side >= -1; side -= 2) for (let i = -3; i <= 3; i++) bands.sign(m, Math.floor(roll(200 + i + side) * 24), i * 1.45, .14, -1.2, .84, side);
    }
    // Fallen chips, too low to stop anyone.
    for (let i = 0; i < 26; i++) {
      const a = roll(300 + i) * 7, d = 3 + 13 * roll(340 + i), size = .14 + .3 * roll(380 + i) ** 2;
      quarry.stone(place(d * Math.sin(a), d * Math.cos(a), a * 3, .2 * roll(420 + i), size), [[-.2, size, size * .7], [size * .7, size * .8, size * .5]], size * .22, .9);
    }
    const root = new T.Group(), stones = new T.Mesh(quarry.geometry(), this.rock), glow = bands.mesh(waiting);
    root.matrixAutoUpdate = false;
    root.add(stones, glow, ...stelae);
    return {root, stones, stelae, bands: glow};
  }

  update(scene: RuinScene | undefined, chart: ExoChart, body: StarNode, time: number, vision: ExoVision, still = false) {
    const keep = new Set<RuinSite>();
    for (const {site, read} of scene?.sites ?? []) {
      let b = this.built.get(site);
      // One new site per frame: the next one is still far away.
      if (!b) {
        if (keep.size && this.built.size && !this.built.has(site)) continue;
        b = this.build(site, chart, body);
        this.built.set(site, b); this.root.add(b.root);
      }
      keep.add(site);
      alignFrame(site, chart, b.root.matrix);
      b.root.matrixWorldNeedsUpdate = true;
      const breath = still ? .8 : .72 + .28 * Math.sin(time * 1.7 + site.seed * 9), done = read.length === b.stelae.length;
      b.stelae.forEach((mesh, i) => {
        const open = scene!.reading?.site === site && scene!.reading.stela === i;
        mesh.material.color.setHex(open ? active : read.includes(i) ? known : waiting).multiplyScalar(open ? 1 : read.includes(i) ? .62 : breath);
        if (vision === 'relief' || vision === 'current') mesh.material.color.multiplyScalar(1.9);
        else if (vision !== 'bare') mesh.material.color.lerp(this.wake.setHex(0x3f55e8), .55);
      });
      b.bands.material.color.setHex(done ? known : 0x6b5438).multiplyScalar(done ? .55 + .3 * breath : .5 + .18 * read.length);
      if (vision === 'relief') b.bands.material.color.setHex(known).multiplyScalar(.9);
      else if (vision !== 'bare') b.bands.material.color.lerp(this.wake.setHex(0x2c3bb0), .7);
    }
    for (const [site, b] of this.built) if (!keep.has(site)) { this.release(b); this.built.delete(site); }
  }
  private release(b: Built) {
    this.root.remove(b.root);
    b.stones.geometry.dispose(); b.bands.geometry.dispose(); b.bands.material.dispose();
    for (const m of b.stelae) { m.geometry.dispose(); m.material.dispose(); }
  }
  dispose() { for (const b of this.built.values()) this.release(b); this.built.clear(); this.rock.dispose(); }
}
