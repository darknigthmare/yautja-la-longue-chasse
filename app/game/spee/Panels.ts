import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clad } from './matter';

type XYZ = [number, number, number];
export type PilotLamp={level:T.Vector4;index:number};
type Light=boolean|PilotLamp;

/** Keep the original shared light pass. The triangles of a door move
 * with the door and their illumination follows the same engine channel
 * as the rest of the nozzle. LOD only changes indices, not vertex IDs. */
function bindLamps(parts:T.BufferGeometry[],lamps:Map<T.BufferGeometry,PilotLamp>,material:T.MeshBasicMaterial){
  let base=0,level:T.Vector4|undefined;
  const runs:{first:number;end:number;index:number}[]=[];
  for(const geo of parts){
    const end=base+geo.getAttribute('position').count,lamp=lamps.get(geo);
    if(lamp){
      const last=runs.at(-1);
      level=lamp.level;
      if(last&&last.end===base&&last.index===lamp.index)last.end=end;
      else runs.push({first:base,end,index:lamp.index});
    }
    base=end;
  }
  if(!level)return;
  const apply=runs.map(({first,end,index})=>
    'if(gl_VertexID >= '+first+' && gl_VertexID < '+end+') vColor.rgb=mix(vec3(.006,.009,.012),vColor.rgb,speeLamp['+index+']);').join('\n');
  material.onBeforeCompile=shader=>{
    shader.uniforms.speeLamp={value:level};
    shader.vertexShader='uniform vec4 speeLamp;\n'+shader.vertexShader.replace(
      '#include <color_vertex>','#include <color_vertex>\n'+apply+'\n');
  };
  material.customProgramCacheKey=()=> 'spee-lamp-1|'+runs.map(r=>[r.first,r.end,r.index].join('.')).join('|');
}
const { PI, sin, cos } = Math;

/** A block whose edges catch the light: every edge is cut, and shaded from one face to the next. */
export function block(w: number, h: number, d: number, cut = Math.min(Math.min(w, h, d) * .16, Math.max(w, h, d) * .02)) {
  const half = [w / 2, h / 2, d / 2], place: number[] = [], turn: number[] = [];
  // The corner `s`, on the face that looks along `axis`.
  const put = (s: number[], axis: number) => { for (let k = 0; k < 3; k++) { place.push(s[k] * (half[k] - (k === axis ? 0 : cut))); turn.push(k === axis ? s[k] : 0); } };
  const quad = (q: [number[], number][], flip: boolean) => { for (const i of flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) put(...q[i]); };
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, c = (a + 2) % 3, at = (x: number, y: number, z: number) => { const s = [0, 0, 0]; s[a] = x; s[b] = y; s[c] = z; return s; };
    for (const x of [-1, 1]) {
      quad([[at(x, -1, -1), a], [at(x, 1, -1), a], [at(x, 1, 1), a], [at(x, -1, 1), a]], x < 0);
      for (const y of [-1, 1]) quad([[at(x, y, -1), a], [at(x, y, -1), b], [at(x, y, 1), b], [at(x, y, 1), a]], x * y < 0);
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) for (const a of x * y * z > 0 ? [0, 1, 2] : [0, 2, 1]) put([x, y, z], a);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(place, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(turn, 3));
  return geo;
}

/** Batch parts per rigid joint, with a second unlit draw for instrument lights.
 * Materials and geometries belong exclusively to the returned graph. */
export class Panels {
  private solid: T.BufferGeometry[] = [];
  private lights: T.BufferGeometry[] = [];
  private litBy?:Map<T.BufferGeometry,PilotLamp>;

  add(shape: T.BufferGeometry, color: number, x: number, y: number, z: number, lit:Light = false) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    if (geo !== shape) shape.dispose();
    geo.deleteAttribute('uv');
    geo.translate(x, y, z);
    // Une peau peut déjà porter ses pigments (patine et chants par sommet).
    if (!geo.hasAttribute('color')) {
      const colors = new Float32Array(geo.attributes.position.count * 3);
      const tint = new T.Color(color);
      for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    }
    if(typeof lit==='object')(this.litBy??=new Map()).set(geo,lit);
    (lit ? this.lights : this.solid).push(geo);
  }

  box(color: number, x: number, y: number, z: number, w: number, h: number, d: number, lit = false) {
    this.add(lit ? new T.BoxGeometry(w, h, d) : block(w, h, d), color, x, y, z, lit);
  }

  beam(color: number, a: XYZ, b: XYZ, width: number, lit:Light = false) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b);
    const span = end.clone().sub(start);
    const middle = start.lerp(end, .5);
    const geo = lit ? new T.BoxGeometry(width, width, span.length()) : block(width, width, span.length());
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), span.normalize()));
    this.add(geo, color, middle.x, middle.y, middle.z, lit);
  }

  // Octagonal cross sections, specified from the nose towards the stern.
  shell(color: number, sections: [z: number, x: number, y: number, rx: number, ry: number][]) {
    const rings = sections.map(([z, x, y, rx, ry]) =>
      Array.from({length: 8}, (_, k): XYZ => {
        const a = (k + .5) * PI / 4;
        return [x + cos(a) * rx, y + sin(a) * ry, z];
      }));
    this.loft(color, rings);
  }

  // Même nombre de sommets par section, sens antihoraire vu de l'arrière.
  loft(color: number, rings: XYZ[][], lit = false) {
    const vertices: number[] = [];
    const n = rings[0].length;
    for (let i = 1; i < rings.length; i++) {
      const a = rings[i - 1], b = rings[i];
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        vertices.push(...a[j], ...a[k], ...b[k], ...a[j], ...b[k], ...b[j]);
      }
    }
    const front = rings[0], back = rings[rings.length - 1];
    for (let i = 1; i < n - 1; i++) vertices.push(...front[0], ...front[i + 1], ...front[i], ...back[0], ...back[i], ...back[i + 1]);
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geo.computeVertexNormals();
    this.add(geo, color, 0, 0, 0, lit);
  }

  build(name: string, finish?: Partial<Pick<T.MeshStandardMaterial, 'roughness' | 'metalness' | 'onBeforeCompile'>>) {
    const root = new T.Group();
    root.name = name;
    for (const parts of [this.solid, this.lights]) {
      if (!parts.length) continue;
      const mesh = new T.Mesh(mergeGeometries(parts), parts === this.lights
        ? new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
        : finish?.onBeforeCompile ? new T.MeshStandardMaterial({ vertexColors: true, roughness: .48, metalness: .32, ...finish })
          : clad(new T.MeshStandardMaterial({ vertexColors: true, roughness: .48, metalness: .32, ...finish }), 'metal', 1.25, .24));
      if(this.litBy&&mesh.material instanceof T.MeshBasicMaterial)bindLamps(parts,this.litBy,mesh.material);
      parts.forEach(part => part.dispose());
      root.add(mesh);
    }
    return root;
  }
}
