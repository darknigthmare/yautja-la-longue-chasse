import * as T from 'three';
import {MATTER_GLSL, matterShade, matterTexture} from './matter.ts';

/** What a part is made of. The number travels with each vertex. */
export const matter = {steel: 0, bronze: 1, bone: 2, leather: 3, wood: 4, enamel: 5} as const;
export type Matter = keyof typeof matter;

const known: Record<number, Matter> = {
  0xb8a37c: 'bone', 0xcdbf9d: 'bone', 0x8f7650: 'bone', 0x2c2521: 'leather', 0xa38a63: 'leather', 0x4b3124: 'leather', 0x33302c: 'wood', 0x6b2a22: 'wood',
  0x5f5040: 'bronze', 0x7a674f: 'bronze', 0x8f8568: 'bronze', 0xb0702c: 'enamel', 0x5c5a50: 'steel', 0x6e4636: 'bronze', 0x9c6f35: 'bone', 0xb9b28a: 'bone', 0xb08a52: 'bronze',
  0x8a5a38: 'bronze', 0x9a5a3a: 'bronze', 0x7c5436: 'bronze', 0x966040: 'bronze', 0xa8843c: 'bronze', 0x7d5138: 'bronze', 0xc79a78: 'bronze',
};
/** Reads the matter from the colour: the named tones first, then grey is steel, warm is metal or bone, the rest is lacquer. */
export function matterOf(hex: number): Matter {
  if (known[hex]) return known[hex];
  const c = new T.Color(hex).getHSL({h: 0, s: 0, l: 0}, T.SRGBColorSpace);
  if (c.s < .24) return 'steel';
  if (c.h > .04 && c.h < .17) return c.l > .55 && c.s < .5 ? 'bone' : c.l < .22 ? 'leather' : 'bronze';
  return c.h > .48 && c.h < .7 && c.s < .45 ? 'steel' : 'enamel';
}

/** Box with softened edges, in place of a sharp one: the edge catches the light. Keeps the turn and the place of the original. */
export function softBox(box: T.BufferGeometry, limit = .004): T.BufferGeometry {
  const p = box.attributes.position, spot = (i: number) => new T.Vector3().fromBufferAttribute(p, i);
  const face = (i: number) => spot(i).add(spot(i + 1)).add(spot(i + 2)).add(spot(i + 3)).multiplyScalar(.25);
  const faces = [0, 4, 8, 12, 16, 20].map(face), mid = faces[0].clone().add(faces[1]).multiplyScalar(.5), axes = [0, 2, 4].map(i => faces[i].clone().sub(mid)), size = axes.map(a => a.length());
  const cut = Math.min(limit, Math.min(...size) * .34);
  if (!(cut > .0003)) return box;
  const unit = axes.map(a => a.clone().normalize()), at: number[] = [], normals: number[] = [];
  // Each corner has three vertices, one per face that meets there.
  const put = (signs: readonly number[], own: number) => {
    const v = mid.clone(); for (let k = 0; k < 3; k++) v.addScaledVector(unit[k], signs[k] * (size[k] - (k === own ? 0 : cut)));
    const n = unit[own].clone().multiplyScalar(signs[own]); at.push(v.x, v.y, v.z); normals.push(n.x, n.y, n.z);
  };
  type Corner = readonly [signs: readonly number[], own: number];
  const tri = (a: Corner, b: Corner, c: Corner) => {
    const from = at.length; for (const q of [a, b, c]) put(q[0], q[1]);
    const v = [0, 3, 6].map(i => new T.Vector3(at[from + i], at[from + i + 1], at[from + i + 2])), out = v[0].clone().add(v[1]).add(v[2]).divideScalar(3).sub(mid);
    if (v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).dot(out) < 0) for (const list of [at, normals]) for (let i = 0; i < 3; i++) [list[from + 3 + i], list[from + 6 + i]] = [list[from + 6 + i], list[from + 3 + i]];
  };
  const quad = (a: Corner, b: Corner, c: Corner, d: Corner) => { tri(a, b, c); tri(a, c, d); };
  const signs = (k: number, a: number, b: number, c: number) => { const s = [0, 0, 0]; s[k] = a; s[(k + 1) % 3] = b; s[(k + 2) % 3] = c; return s; };
  for (let k = 0; k < 3; k++) for (const a of [-1, 1]) {
    quad([signs(k, a, -1, -1), k], [signs(k, a, 1, -1), k], [signs(k, a, 1, 1), k], [signs(k, a, -1, 1), k]);
    const next = (k + 1) % 3;
    for (const b of [-1, 1]) quad([signs(k, a, b, -1), k], [signs(k, a, b, 1), k], [signs(k, a, b, 1), next], [signs(k, a, b, -1), next]);
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri([[x, y, z], 0], [[x, y, z], 1], [[x, y, z], 2]);
  box.dispose();
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)).setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
}

/** Rod with rounded rims, along y, centred, as `CylinderGeometry` gives it. */
export function softRod(r1: number, r0: number, long: number, sides: number, limit = .0035): T.BufferGeometry {
  const cut = Math.min(limit, r0 * .3, r1 * .3, long * .2);
  if (cut < .0006) return new T.CylinderGeometry(r1, r0, long, sides);
  const h = long / 2, slope = (r0 - r1) / long, rows: [r: number, y: number, nr: number, ny: number][] = [[0, -h, 0, -1], [r0 - cut, -h, 0, -1], [r0, -h + cut, 1, slope], [r1, h - cut, 1, slope], [r1 - cut, h, 0, 1], [0, h, 0, 1]];
  const at: number[] = [], normals: number[] = [], index: number[] = [];
  rows.forEach(([r, y, nr, ny], k) => {
    const l = Math.hypot(nr, ny);
    for (let i = 0; i <= sides; i++) { const a = i / sides * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); at.push(s * r, y, c * r); normals.push(s * nr / l, ny / l, c * nr / l); }
    if (k) for (let i = 0; i < sides; i++) { const p = (k - 1) * (sides + 1) + i, q = p + sides + 1; if (k > 1) index.push(p, p + 1, q); if (k < rows.length - 1) index.push(p + 1, q + 1, q); }
  });
  const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3)).setAttribute('normal', new T.Float32BufferAttribute(normals, 3)); geo.setIndex(index);
  return geo;
}

const GRAIN = `
varying vec3 vRub,vRubOut; varying float vMatter;
float rubHash(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float rubNoise(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(rubHash(i),rubHash(i+vec3(1,0,0)),f.x),mix(rubHash(i+vec3(0,1,0)),rubHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(rubHash(i+vec3(0,0,1)),rubHash(i+vec3(1,0,1)),f.x),mix(rubHash(i+vec3(0,1,1)),rubHash(i+vec3(1,1,1)),f.x),f.y),f.z); }
// Weapons lie along z: brushed lines, fibres and cracks follow them.
vec3 grain(vec3 p,int m,float near){
  float broad=rubNoise(p*38.),mid=rubNoise(p*96.+7.),fine,h;
  if(m==0){ fine=rubNoise(vec3(p.x*620.,p.y*620.,p.z*26.)); h=broad*.0011+mid*.00042+fine*.00011*near; }
  else if(m==1){ fine=rubNoise(p*300.); h=broad*.0010+mid*.00055+fine*.00016*near; }
  else if(m==2){ fine=rubNoise(vec3(p.x*230.,p.y*230.,p.z*22.)); h=broad*.001-smoothstep(.45,.85,fine)*.00045*near; }
  else if(m==3){ float a=abs(rubNoise(p*150.)*2.-1.),b=abs(rubNoise(p*310.+3.)*2.-1.); fine=a*.6+b*.4; h=broad*.0005+a*.0004+b*.0002*near; }
  else if(m==4){ fine=rubNoise(vec3(p.x*260.,p.y*260.,p.z*11.)); h=fine*.0007+rubNoise(vec3(p.x*90.,p.y*90.,p.z*7.))*.0011; }
  else { fine=rubNoise(p*240.); h=broad*.0008+fine*.00008*near; }
  return vec3(h,broad*.55+mid*.45,fine);
}
`;

/** Gives each part the look of its matter: grain in relief, worn ridges, dirt in the hollows, and the sky on the metal. `depth` is the age. */
export function forged<O extends T.Object3D>(root: O, depth: number): O {
  const kinds = new Map<number, number>();
  root.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return;
    const geo = o.geometry as T.BufferGeometry, tint = geo.getAttribute('color');
    if (tint && !geo.hasAttribute('matter')) {
      const kind = new Float32Array(tint.count), c = new T.Color();
      for (let i = 0; i < kind.length; i++) {
        const r = tint.getX(i), g = tint.getY(i), b = tint.getZ(i), key = Math.round(r * 4095) * 16777216 + Math.round(g * 4095) * 4096 + Math.round(b * 4095);
        let m = kinds.get(key); if (m === undefined) kinds.set(key, m = matter[matterOf(c.setRGB(r, g, b).getHex())]);
        kind[i] = m;
      }
      geo.setAttribute('matter', new T.BufferAttribute(kind, 1));
    }
    const rough = o.material.roughness;
    o.material.roughness = 1; o.material.metalness = 1;
    o.material.onBeforeCompile = shader => {
      shader.uniforms.mMap = {value: matterTexture()};
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float matter; varying vec3 vRub,vRubOut; varying float vMatter;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRub=position; vRubOut=normal; vMatter=matter;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>' + MATTER_GLSL + GRAIN)
        .replace('#include <color_fragment>', `#include <color_fragment>
          int kind=int(vMatter+.5);
          float foot=length(fwidth(vRub)),near=1.-smoothstep(.0012,.006,foot),fair=1.-smoothstep(.006,.03,foot);
          vec3 grit=grain(vRub,kind,near);
          // Ridges rub bright, hollows keep the dirt: the turn of the surface tells one from the other.
          vec3 turnX=dFdx(normalize(vNormal)),turnY=dFdy(normalize(vNormal)),stepX=dFdx(-vViewPosition),stepY=dFdy(-vViewPosition);
          float bend=(dot(turnX,stepX)+dot(turnY,stepY))/max(1e-9,dot(stepX,stepX)+dot(stepY,stepY));
          float ridge=smoothstep(45.,260.,bend)*(.45+.55*grit.y),hollow=smoothstep(30.,200.,-bend);
          float age=${depth.toFixed(2)},stain=mix(.5,grit.y,fair);
          // The worked surface: hammer marks and nicks on metal, pores on bone, creases on leather, fibres on wood.
          float lay=kind==3?3.:kind==2?4.:kind==4?5.:2.; vec4 worked=mLook(vRub,normalize(vRubOut),lay,kind==3?7.:kind==2?5.5:kind==4?4.:3.4,kind==5?.16:kind<2?.42:.6);
          float cave=mix(1.,smoothstep(.32,.74,worked.z),kind==5?.4:.8),worn=worked.w-.5; diffuseColor.rgb*=.5+.58*cave;
          diffuseColor.rgb*=mix(1.,.55+.9*stain,age)*(1.-.45*hollow*age);
          if(kind==0){ diffuseColor.rgb*=.93+.14*mix(.5,grit.z,near); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.66,.69),ridge*.55); diffuseColor.rgb*=mix(vec3(1.),vec3(.78,.62,.5),smoothstep(.62,.86,stain)*age*.5); }
          else if(kind==1){ diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.17,.13),smoothstep(.56,.8,1.-stain)*age*.55); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.44,.25),ridge*.5); }
          else if(kind==2){ diffuseColor.rgb*=mix(vec3(1.),vec3(.6,.45,.3),smoothstep(.55,.8,grit.z)*near*.8); diffuseColor.rgb*=mix(vec3(1.),vec3(.72,.58,.42),smoothstep(.5,.85,1.-stain)*age); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.71,.55),ridge*.35); }
          else if(kind==3){ diffuseColor.rgb*=mix(1.,.55+.75*grit.z,.7*fair); diffuseColor.rgb*=1.+.5*ridge; }
          else if(kind==4){ diffuseColor.rgb*=mix(1.,.55+.85*grit.z,.8*fair); diffuseColor.rgb*=1.+.45*ridge; }
          else { diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.31,.32),smoothstep(.55,.95,ridge+age*.25*smoothstep(.7,.9,grit.y))*.7); }`)
        .replace('#include <roughnessmap_fragment>', `float roughnessFactor=kind==0?${(rough * .82).toFixed(3)}+.2*stain-.1*ridge:kind==1?${(rough + .06).toFixed(3)}+.24*(1.-stain)-.12*ridge:kind==2?.6+.2*grit.z:kind==3?.74+.14*(1.-grit.z):kind==4?.56+.22*(1.-grit.z):.32+.2*stain;
          roughnessFactor=clamp(roughnessFactor+worn*.6+.14*(1.-cave),.12,1.);`)
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=kind==0?.78:kind==1?.72-.35*smoothstep(.56,.8,1.-stain):kind==5?.12:0.;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec3 acrossX=cross(stepY,normal),acrossY=cross(normal,stepX); float det=dot(stepX,acrossX)*faceDirection;
            float hx=grain(vRub+dFdx(vRub),kind,near).x-grit.x,hy=grain(vRub+dFdy(vRub),kind,near).x-grit.x; hx=hx*fair+dot(mSlope,dFdx(vRub));hy=hy*fair+dot(mSlope,dFdy(vRub)); vec3 lean=sign(det)*(hx*acrossX+hy*acrossY);
            normal=normalize(abs(det)*normal-lean); }`)
        // The metal mirrors the sky above and the ground below, taken from the light that fills the scene.
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          #if NUM_HEMI_LIGHTS > 0
          { vec3 back=reflect(-geometryViewDir,normal); float up=dot(back,hemisphereLights[0].direction),blur=.08+.55*roughnessFactor;
            vec3 sky=mix(hemisphereLights[0].groundColor*.8,hemisphereLights[0].skyColor*mix(1.25,.8,smoothstep(.1,.9,up)),smoothstep(-blur,blur,up));
            sky*=1.+.55*exp(-up*up/(blur*blur*.5));
            reflectedLight.indirectSpecular+=sky*.42*EnvironmentBRDF(normal,geometryViewDir,material.specularColorBlended,material.specularF90,roughnessFactor)*(1.-.5*hollow); }
          #endif`)
        .replace('#include <aomap_fragment>', matterShade('mix(1.,cave,.7)'));
    };
    o.material.customProgramCacheKey = () => 'forged-' + depth + '-' + rough;
  });
  return root;
}
