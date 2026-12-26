import * as T from 'three';

type XYZ = readonly [number, number, number];
/** Lamps of the clan rooms: place, colour, strength, reach. They live in the walls' own shader, so that
 * walking from one room to the next never adds a light to the scene, which would rebuild every material. */
const lamps: readonly (readonly [XYZ, number, number, number])[] = [
  // Trophy room: gold behind the pillars, embers under the dome, lilac in the alcove.
  [[-6.8, 3.5, 32.7], 0xffa63a, 9, 7], [[6.8, 3.5, 32.7], 0xffa63a, 9, 7], [[-10.6, 3.4, 50], 0xffa63a, 9.5, 7], [[6.6, 3.6, 53.4], 0xffa63a, 9, 7],
  [[0, 3.6, 43], 0xff6a26, 6, 10], [[-5, 5.7, 53], 0xffb14c, 8, 6], [[14.4, 4.4, 43], 0xcaa2ff, 13, 7], [[15.4, 1, 39.6], 0xa98cff, 5, 5],
  // Corridors.
  [[0, 3, 26], 0xff9a48, 5, 7], [[0, 3, 60], 0x86b7e6, 5, 8], [[-17.5, 3, 43], 0xff5a42, 4, 7],
  // Bridge: cold planet light from the window, white strips, a red breath.
  [[-41.5, 2.4, 43], 0x9ec8ef, 12, 13], [[-31.5, 2.6, 43], 0xbfe2ff, 6, 6], [[-26, 5.6, 43], 0xff4a35, 4, 7],
  // Great hall: the three doors and the ring above.
  [[0, 1.6, 136], 0xbfdcff, 30, 24], [[-20.6, 1.6, 130.4], 0xbfdcff, 20, 20], [[20.6, 1.6, 130.4], 0xbfdcff, 20, 20], [[0, 12, 103], 0x4a7cb0, 13, 40],
];
const at = lamps.map(([p]) => new T.Vector3(...p));
const tint = lamps.map(([, c, s]) => { const k = new T.Color(c); return new T.Vector3(k.r, k.g, k.b).multiplyScalar(s); });
const reach = lamps.map(l => l[3]);

export type Dress = {
  /** Second light from within: 0 for plain matter, 1 for a wall lit from behind. */ glow?: number;
  /** How wet the surface is. */ wet?: number;
};
/** Gives a material the lamps and the haze of the rooms. Positions are those of the hangar. */
export function clanDress<M extends T.MeshStandardMaterial>(m: M, {glow = 0, wet = 0}: Dress = {}): M {
  if (wet) m.userData.soak = wet * .7;
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {lampAt: {value: at}, lampTint: {value: tint}, lampReach: {value: reach}, own: {value: glow}, wet: {value: wet}});
    shader.vertexShader = 'varying vec3 roomAt;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 roomPoint=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        roomPoint=instanceMatrix*roomPoint;
      #endif
      roomAt=(modelMatrix*roomPoint).xyz;`);
    shader.fragmentShader = `varying vec3 roomAt;
      uniform vec3 lampAt[${lamps.length}],lampTint[${lamps.length}];uniform float lampReach[${lamps.length}],own,wet;
      vec4 roomHaze(vec3 eye,vec3 p){
        vec3 way=p-eye;float far=length(way),dy=way.y;
        float hall=smoothstep(56.,68.,p.z),bridge=smoothstep(-15.,-24.,p.x)*(1.-hall),lilac=smoothstep(11.6,14.,p.x)*(1.-hall);
        float low=max(.0,1.-bridge*.94),sink=mix(1.05,2.4,hall);
        float a=exp(-max(eye.y,0.)/sink),b=exp(-max(p.y,0.)/sink);
        float mean=abs(dy)>.02?abs(sink*(a-b)/dy):a;
        float thick=low*far*(mix(.17,.03,hall)*mean+mix(.009,.0065,hall));
        vec3 tone=mix(mix(mix(vec3(.125,.04,.012),vec3(.15,.1,.23),lilac),vec3(.03,.07,.125),hall),vec3(.012,.02,.026),bridge);
        return vec4(tone,1.-exp(-thick));
      }
      ` + shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {
        vec3 n=normalize((vec4(normal,0.)*viewMatrix).xyz),v=normalize(cameraPosition-roomAt),sum=vec3(0.),shine=vec3(0.);
        float gloss=mix(18.,120.,wet);
        for(int i=0;i<${lamps.length};i++){
          vec3 l=lampAt[i]-roomAt;float d=length(l),k=1.-d/(lampReach[i]*1.6);
          if(k<=0.)continue;
          l/=d;float fall=k*k/(1.+d*d*.16);
          sum+=lampTint[i]*fall*(.18+.82*max(dot(n,l),0.));
          float s=max(dot(n,normalize(l+v)),0.);
          shine+=lampTint[i]*fall*pow(s,gloss)*mix(.28,1.6,wet);
        }
        reflectedLight.directDiffuse+=diffuseColor.rgb*sum*.32;
        reflectedLight.directSpecular+=shine*mix(vec3(.25),diffuseColor.rgb*2.,.6)*(1.-wet)+shine*wet;
        totalEmissiveRadiance+=diffuseColor.rgb*own;
      }`).replace('#include <opaque_fragment>', `
      {vec4 h=roomHaze(cameraPosition,roomAt);outgoingLight=mix(outgoingLight,h.rgb,h.a);
        // This view has no tone curve of its own: bright spots roll off here instead of clipping.
        outgoingLight=1.-exp(-1.35*outgoingLight);}
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'clan-room';
  return m;
}
/** The light of the hunter in each room: sky, ground, key, near lamp and far lamp. */
export const clanMoods = {
  hangar: {sky: 0xc9dfff, ground: 0x737289, dome: 1.36, key: 0x9fe0ff, keyed: 2.7, fill: 0xffd0a6, filled: 1.7},
  trophies: {sky: 0xff9a55, ground: 0x4a1f0c, dome: .34, key: 0xffb257, keyed: .5, fill: 0xb08cff, filled: .2},
  bridge: {sky: 0x8fa9bb, ground: 0x20282c, dome: .3, key: 0xa9d2f4, keyed: .7, fill: 0xff5b45, filled: .15},
  hall: {sky: 0x6d9ecf, ground: 0x16283b, dome: .28, key: 0xcfe6ff, keyed: .5, fill: 0x5f8fc0, filled: .2},
};
