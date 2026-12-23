import * as T from 'three';
import {noise} from './ExoCampView';
import type {EventFrame} from './ExoEventView';
import {crestOf, eyeOf, floodLevel, gemsOf, jetOf, lavaAt, pulseOf, shakeOf, surgeHigh, swellOf, wrathTuning, type Wrath} from './exoWrath';
import type {WrathScene} from './exoWrathSession';
import {spatialHash, type ExoPoint} from './exoTerrain';

const {forms, crystal} = wrathTuning, {clamp, smoothstep, lerp} = T.MathUtils, {sin, cos, PI, max, min, exp} = Math;
const film = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;
const soft = {transparent: true, depthWrite: false} as const;
type Uniforms = Record<string, {value: unknown}>;
const shade = (vertexShader: string, fragmentShader: string, uniforms: Uniforms, more: T.ShaderMaterialParameters = {}) => new T.ShaderMaterial({...soft, side: T.DoubleSide, forceSinglePass: true, vertexShader, fragmentShader: noise + fragmentShader, uniforms, ...more});
/** Matter of each front: how it shines, how it foams, how much it smokes. */
const stuffs: Record<string, {shine: number; foam: number; smoke: number; rough: number; edge: number}> = {
  water: {shine: 1, foam: 1, smoke: .35, rough: .7, edge: 0xe8f4f2}, mud: {shine: .16, foam: .3, smoke: 0, rough: 1.1, edge: 0x5d432c}, snow: {shine: .15, foam: .5, smoke: 1, rough: 1.2, edge: 0xffffff},
  ash: {shine: 0, foam: .3, smoke: 1.5, rough: 1.5, edge: 0x8d8078}, sand: {shine: 0, foam: .35, smoke: .5, rough: .8, edge: 0xf0d6a6}, spore: {shine: .3, foam: .8, smoke: .8, rough: 1.1, edge: 0xffb8f2}, acid: {shine: 1, foam: .8, smoke: .3, rough: .7, edge: 0xf0ff9a},
};
const ACROSS = 72, ALONG = 20, RINGS = 30, SPOKES = 72, PUFFS = 420, ROCKS = 170, BOLTS = 6, JOINTS = 40;
/** Where the profile of a front is cut: tight at the crest, loose in the tail. */
const cut = Array.from({length: ALONG}, (_, i) => { const t = i / (ALONG - 1); return t < .3 ? lerp(-forms.surge.toeM * .45, 2, t / .3) : lerp(2, forms.surge.tailM, ((t - .3) / .7) ** 1.7); });
function sheet(columns: number, rows: number) {
  const g = new T.BufferGeometry(), n = columns * rows, index: number[] = [];
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('trait', new T.BufferAttribute(new Float32Array(n * 4), 4));
  for (let i = 0; i < columns - 1; i++) for (let j = 0; j < rows - 1; j++) { const a = i * rows + j; index.push(a, a + rows, a + 1, a + 1, a + rows, a + rows + 1); }
  g.setIndex(index); return g;
}
const pool = (g: T.BufferGeometry, m: T.Material, n: number) => { const mesh = new T.InstancedMesh(g, m, n); g.setAttribute('trait', new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('hue', new T.InstancedBufferAttribute(new Float32Array(n * 3), 3)); mesh.count = 0; mesh.frustumCulled = false; return mesh; };
function boulder() {
  const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(.8 + .35 * sin(v.x * 4.1 + 1) * sin(v.y * 3.7) + .12 * sin(v.z * 7)); p.setXYZ(i, v.x * 1.2, v.y * .8, v.z); }
  g.computeVertexNormals(); return g;
}
/** Six faces and an uneven point, foot at the origin. */
function gem() {
  const g = new T.CylinderGeometry(.13, .2, 1, 6, 1).toNonIndexed(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const top = p.getY(i) > 0; const r = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, top ? (r < .01 ? 1 : .74 + .06 * sin(Math.atan2(p.getZ(i), p.getX(i)) * 2 + 1)) : -.12); }
  g.computeVertexNormals(); return g;
}
/** A cone of cinders with a broken lip. */
function cone() {
  const g = new T.CylinderGeometry(.22, 1, 1, 36, 7, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + .5, a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i)) * (1 - .28 * sin(PI * y)) * (1 + .07 * sin(a * 7 + y * 4) + .04 * sin(a * 17)); p.setXYZ(i, cos(a) * r, y * (1 + (y > .9 ? .12 * sin(a * 3 + .5) + .06 * sin(a * 8) : 0)) - .04, sin(a) * r); }
  g.computeVertexNormals(); return g;
}

/** Everything a world does when it is angry. One camera, one clock: the rules say where, this says how it looks. */
export class ExoWrathView {
  readonly root = new T.Group();
  private readonly clock = {value: 0};
  private readonly light = {value: new T.Color(1, 1, 1)};
  /** Three nested skirts of a column that turns; the third one hides what flies inside. */
  private readonly funnel: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private readonly front: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private readonly water: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private readonly cracks: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private readonly lava: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private readonly arcs: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private readonly dome: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private readonly fall: T.Mesh<T.InstancedBufferGeometry, T.ShaderMaterial>;
  private readonly puffs: T.InstancedMesh;
  private readonly marks: T.InstancedMesh;
  private readonly rocks = new T.InstancedMesh(boulder(), new T.MeshLambertMaterial(), ROCKS);
  private readonly gems = new T.InstancedMesh(gem(), new T.MeshStandardMaterial({roughness: .12, metalness: .1, emissive: 0xffffff, emissiveIntensity: .0, transparent: true, opacity: .9, flatShading: true}), forms.bloom.count * 3);
  private readonly cinder = new T.Mesh(cone(), new T.MeshLambertMaterial({color: 0x2a2422, side: T.DoubleSide}));
  private readonly o = new T.Object3D();
  private readonly c = new T.Color();
  private readonly v = new T.Vector3();
  private readonly down = new Map<string, {p: T.Vector3; key: number}>();
  private frame = 0;
  /** Shaking of the ground under the hunter, 0 to 1, and how much a flash lights the scene. */
  tremor = 0;
  flash = 0;

  constructor() {
    const time = this.clock, light = this.light;
    // ---- The column ----
    const g = new T.BufferGeometry(), at: number[] = [], index: number[] = [];
    for (let s = 0; s < 3; s++) for (let i = 0; i <= 40; i++) for (let j = 0; j <= 36; j++) at.push(j / 36, (i / 40) ** 1.5, s);
    for (let s = 2; s >= 0; s--) for (let i = 0; i < 40; i++) for (let j = 0; j < 36; j++) { const a = s * 41 * 37 + i * 37 + j; index.push(a, a + 37, a + 1, a + 1, a + 37, a + 38); }
    g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setIndex(index);
    this.funnel = new T.Mesh(g, shade(`uniform float time,wide,high,power,seed;varying vec3 way;varying float rim,shell;
      void main(){float y=position.y,a=position.x*6.2832,s=position.z;shell=s;
        // Narrow at the ground, a trumpet in the cloud; it leans and it writhes.
        float r=wide*(.55+.5*exp(-y*22.)+1.9*y+7.*pow(y,3.2))*(1.+.34*s)*(.35+.65*power);
        r*=1.+.09*sin(a*3.+time*2.4-y*17.+s)+.05*sin(a*5.-time*3.1+y*31.);
        vec2 bend=vec2(sin(y*4.2+time*.5+seed),cos(y*3.4-time*.42+seed*2.))*wide*2.6*y*(1.3-y);
        vec3 p=vec3(cos(a)*r+bend.x,y*high-1.2,sin(a)*r+bend.y);
        vec4 world=modelMatrix*vec4(p,1.);vec3 n=normalize(vec3(cos(a),.12,sin(a)));rim=abs(dot(n,normalize(cameraPosition-world.xyz)));
        way=vec3(position.x,y,s);gl_Position=projectionMatrix*viewMatrix*world;}`,
      `uniform float time,power,glow,high,wide;uniform vec3 tint,light;varying vec3 way;varying float rim,shell;
      void main(){float y=way.y,spin=way.x+time*(.62-.14*shell)+y*2.4;
        // Noise that closes on itself around the column.
        vec2 ring=vec2(cos(spin*6.2832),sin(spin*6.2832))*1.9;
        float n=soft(ring*1.4+vec2(y*7.-time*.6,y*4.)+shell*7.)*.5+soft(ring*3.2+vec2(y*16.,-y*11.)+3.)*.3+soft(ring*9.+vec2(y*22.,y*15.-time))*.2;
        float body=smoothstep(.12+.14*shell,.7,n)*smoothstep(0.,.6,rim),foot=smoothstep(0.,.02,y),top=1.-smoothstep(.5,1.,y);
        float a=min(1.,body*1.35)*foot*top*power*(shell<.5?1.:shell<1.5?.7:.45);
        vec3 lit=tint*(.12+1.35*n)*light*(.75+.25*rim);
        vec3 fire=mix(vec3(.75,.05,.0),vec3(1.9,.62,.06),smoothstep(.35,.8,n+.2*(1.-y)));
        gl_FragColor=vec4(mix(lit,fire*mix(vec3(1.),tint*1.4,.5),glow*(1.-.75*y)),a);${film}}`,
      {time, light, tint: {value: new T.Color()}, wide: {value: 6}, high: {value: 200}, power: {value: 0}, glow: {value: 0}, seed: {value: 0}}));
    // ---- The front ----
    const flowing = `attribute vec4 trait;varying vec4 mood;varying vec3 spot,facing;varying float far;
      void main(){mood=trait;vec4 w=modelMatrix*vec4(position,1.);spot=w.xyz;facing=normalize(cameraPosition-w.xyz);far=distance(cameraPosition,w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`;
    this.front = new T.Mesh(sheet(ACROSS, ALONG), shade(flowing,
      `uniform float time,shine,foam,rough,glow;uniform vec3 tint,edge,light,sky;varying vec4 mood;varying vec3 spot,facing;varying float far;
      void main(){if(mood.x<.03)discard;
        // mood: thickness, metres behind the crest, metres aside, share of the full height.
        vec2 q=vec2(mood.z,mood.y);
        float big=soft(q*.09+vec2(0.,time*.55)),mid=soft(q*.34+vec2(time*.3,time*1.1)),fine=soft(q*1.5+vec2(-time*.5,time*2.)),grain=soft(q*5.5+vec2(0.,time*2.6));
        vec3 n=normalize(cross(dFdx(spot),dFdy(spot)));if(dot(n,facing)<0.)n=-n;
        n=normalize(n+rough*(vec3(mid-.5,.0,big-.5)*1.1+vec3(fine-.5,0.,grain-.5)*.8));
        float face=smoothstep(3.,-1.,mood.y),veins=soft(vec2(mood.z*1.1,mood.w*3.5+time*1.6))*.6+soft(vec2(mood.z*3.1,mood.w*8.+time*2.6))*.4;
        float where=mix(.3,max(smoothstep(.72,1.02,mood.w),smoothstep(.34,.04,mood.w)*.95),face),lip=smoothstep(.62,.9,fine*.35+mid*.2+grain*.15+where*.5+veins*.22*face),sun=.5+.5*n.y;
        float fres=pow(1.-max(0.,dot(n,facing)),4.);
        vec3 c=tint*(.38+.55*sun+.35*(fine-.5))*light;
        c=mix(c,sky*.7,shine*(.08+.7*fres));
        c*=1.-.35*face*smoothstep(.95,.35,mood.w);
        c=mix(c,edge*(.4+.45*sun)*light,foam*lip);
        // Burning cloud: the heart shows through its folds.
        c+=glow*vec3(1.4,.24,.02)*smoothstep(.66,.88,fine*.6+big*.4)*smoothstep(1.,.2,mood.w);
        float a=smoothstep(.03,.5,mood.x);
        gl_FragColor=vec4(c,a);${film}}`,
      {time, light, sky: {value: new T.Color()}, tint: {value: new T.Color()}, edge: {value: new T.Color()}, shine: {value: 0}, foam: {value: 0}, rough: {value: 1}, glow: {value: 0}}, {depthWrite: true}));
    // ---- Standing water, or what looks like it ----
    this.water = new T.Mesh(sheet(SPOKES + 1, RINGS), shade(flowing,
      `uniform float time,bites;uniform vec3 tint,edge,light,sky;varying vec4 mood;varying vec3 spot,facing;varying float far;
      void main(){if(mood.x<.0)discard;
        vec2 q=mood.yz;float w1=soft(q*.35+vec2(time*.35,time*.2)),w2=soft(q*1.1-vec2(time*.5,-time*.3)),w3=soft(q*3.7+vec2(time*.6,0.))*.6+soft(q*11.-vec2(time*1.1,time*.7))*.4,drift=soft(q*.8+vec2(time*.9,0.));
        vec3 n=normalize(vec3((w1-.5)*.4+(w2-.5)*.4+(w3-.5)*.5,1.,(w2-w1)*.4+(w3-.5)*.5));
        float fres=.04+.9*pow(1.-max(0.,dot(n,facing)),4.);
        vec3 deep=tint*(.35+.3*w1)*light;vec3 c=mix(deep,sky*(.45+.35*w2),fres*.8);
        float shore=smoothstep(.75,.05,mood.x+(w2-.5)*.35),scum=smoothstep(.6,.74,drift*.6+w3*.4);
        c=mix(c,edge*light*(.6+.4*w3),max(shore*.75,scum*.45));
        c+=bites*tint*.35*smoothstep(.62,.8,w3*.5+w2*.5);
        float a=smoothstep(0.,.3,mood.x)*(.55+.4*smoothstep(.2,1.6,mood.x)+.05*fres)*mood.w;
        gl_FragColor=vec4(c,a);${film}}`,
      {time, light, sky: {value: new T.Color()}, tint: {value: new T.Color()}, edge: {value: new T.Color()}, bites: {value: 0}}));
    // ---- Open ground ----
    const lying = `attribute vec4 trait;varying vec4 mood;void main(){mood=trait;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, stuck = {polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4};
    this.cracks = new T.Mesh(sheet(18 * forms.quake.cracks, 5), shade(lying,
      `uniform float time;uniform vec3 tint,glowing;varying vec4 mood;
      void main(){// mood: across (-1..1), metres along, how far it is open, how much it warns.
        float edge=soft(vec2(mood.y*1.7,3.))*.5+soft(vec2(mood.y*6.,9.))*.3,x=abs(mood.x)*1.55+edge*.62-.25;
        float gap=(1.-smoothstep(.42,.6,x))*mood.z,lip=(1.-smoothstep(.6,1.,x))*mood.z;
        float warn=mood.w*(1.-smoothstep(.0,.3,abs(mood.x)+edge*.3-.1))*(.6+.4*sin(time*9.+mood.y));
        vec3 wall=mix(tint*.25,tint*1.5+glowing,smoothstep(.1,.5,x));
        vec3 c=mix(tint*1.6+.02,wall,gap)+glowing*gap*(1.-x*1.4)*1.4+warn*vec3(.75,.62,.42);
        gl_FragColor=vec4(c,max(max(gap,lip*.55),warn*.7));${film}}`, {time, tint: {value: new T.Color()}, glowing: {value: new T.Color()}}, stuck));
    this.lava = new T.Mesh(sheet(27, 7), shade(lying,
      `uniform float time,cold;varying vec4 mood;
      void main(){float x=abs(mood.x),run=mood.y-time*.55*(1.-cold);if(mood.z<.01)discard;
        float slab=soft(vec2(mood.x*2.6,run*.42))*.6+soft(vec2(mood.x*7.,run*1.3))*.4,vein=smoothstep(.52,.3,slab+x*.34-.08)*(1.-cold);
        float side=1.-smoothstep(.72,1.,x+(slab-.5)*.35);
        vec3 hot=mix(vec3(.9,.05,.0),vec3(2.1,.62,.05),smoothstep(.2,.95,vein)),crust=vec3(.028,.022,.02)*(1.+2.*slab);
        gl_FragColor=vec4(mix(crust,hot,vein),side*mood.z);${film}}`, {time, cold: {value: 0}}, stuck));
    // ---- Fire of the sky ----
    this.arcs = new T.Mesh(sheet(BOLTS * 3 * JOINTS, 2), shade(lying, `uniform vec3 tint;varying vec4 mood;void main(){float x=abs(mood.x),k=exp(-x*x*26.)*2.4+exp(-x*x*3.2)*.35;gl_FragColor=vec4(mix(tint,vec3(1.),smoothstep(.4,1.4,k))*k*mood.z*3.,1.);}`,
      {tint: {value: new T.Color()}}, {blending: T.AdditiveBlending}));
    this.dome = new T.Mesh(new T.SphereGeometry(1, 48, 20, 0, PI * 2, 0, PI * .56), shade(`varying vec3 way,facing;void main(){way=position;vec4 w=modelMatrix*vec4(position,1.);facing=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
      `uniform float time,power;uniform vec3 tint;varying vec3 way,facing;
      void main(){float rim=pow(1.-abs(dot(normalize(way),facing)),2.6),a=atan(way.z,way.x);
        float web=smoothstep(.56,.72,soft(vec2(a*6.+time*.6,way.y*9.-time*1.4))*.6+soft(vec2(a*17.,way.y*24.+time*2.))*.4);
        gl_FragColor=vec4(tint*(rim*.9+web*.55*smoothstep(0.,.5,rim))*power*smoothstep(-.05,.12,way.y),1.);}`, {time, power: {value: 0}, tint: {value: new T.Color()}}, {blending: T.AdditiveBlending}));
    // ---- What a sky drops ----
    const rain = new T.InstancedBufferGeometry(), drops = new Float32Array(2600 * 3);
    rain.setAttribute('position', new T.Float32BufferAttribute([-1, 1, 0, 1, 1, 0, -1, -1, 0, 1, -1, 0], 3)); rain.setIndex([0, 2, 1, 2, 3, 1]);
    for (let i = 0; i < drops.length; i++) drops[i] = spatialHash(i, 3, 1, 733);
    rain.setAttribute('offset', new T.InstancedBufferAttribute(drops, 3));
    this.fall = new T.Mesh(rain, shade(`attribute vec3 offset;uniform float time,floorY,gem;varying vec2 at;varying float strength,spark;
      void main(){vec3 speed=gem>.5?vec3(1.6,-9.,.8):vec3(2.2,-15.,1.);const float box=28.;
        vec3 p=mod(offset*box+speed*time-cameraPosition+box*.5,box)-box*.5;vec3 w=cameraPosition+p;vec4 e=viewMatrix*vec4(w,1.);vec3 v=mat3(viewMatrix)*speed;
        vec2 axis=normalize(v.xy+.0001),side=vec2(-axis.y,axis.x);float r=length(p);at=position.xy;spark=fract(offset.x*91.7);
        strength=(1.-smoothstep(9.,14.,r))*smoothstep(.6,2.4,r)*step(floorY-1.,w.y);
        float wide=gem>.5?.022+.02*spark:.02,span=gem>.5?.034+.03*spark:.26;
        e.xy+=axis*position.y*span+side*position.x*wide;gl_Position=projectionMatrix*e;}`,
      `uniform float time,gem,power;uniform vec3 tint,light;varying vec2 at;varying float strength,spark;
      void main(){float d=gem>.5?abs(at.x)+abs(at.y):dot(at,at),k=1.-smoothstep(gem>.5?.75:.05,1.,d);float twinkle=gem>.5?pow(.5+.5*sin(time*(7.+spark*9.)+spark*60.),6.)*2.2+.4:1.;
        gl_FragColor=vec4(tint*(light*.7+.3)*twinkle,k*strength*power*(gem>.5?.95:.8));${film}}`,
      {time, light, floorY: {value: 0}, gem: {value: 0}, power: {value: 0}, tint: {value: new T.Color()}}));
    // ---- Smoke, spray, steam, dust: one pool of soft billows ----
    this.puffs = pool(new T.PlaneGeometry(1, 1), shade(`attribute vec4 trait;attribute vec3 hue;varying vec2 at;varying vec4 mood;varying vec3 own;
      void main(){at=uv*2.-1.;mood=trait;own=hue;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec2 s=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));float a=trait.y;c.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*s);gl_Position=projectionMatrix*c;}`,
      `varying vec2 at;varying vec4 mood;varying vec3 own;uniform float time;uniform vec3 light;
      void main(){// mood: opacity, turn, seed, own light.
        float r=length(at),n=soft(at*1.6+mood.z*37.+time*.06)*.55+soft(at*3.8+mood.z*19.-time*.1)*.3+soft(at*9.+mood.z*7.)*.15;
        float k=smoothstep(1.,.12,r+(.5-n)*1.05);k*=k;
        vec3 c=own*(.55+.75*n+.12*at.y);gl_FragColor=vec4(mix(c*light,own*(.7+1.6*n),mood.w),k*mood.x);${film}}`, {time, light}), PUFFS);
    this.marks = pool(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), shade(`attribute vec4 trait;attribute vec3 hue;varying vec2 at;varying vec4 mood;varying vec3 own;void main(){at=uv*2.-1.;mood=trait;own=hue;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      `varying vec2 at;varying vec4 mood;varying vec3 own;uniform float time;
      void main(){// mood: power, how far it has closed, seed, filled or a ring.
        float r=length(at),a=atan(at.y,at.x),n=soft(vec2(a*3.+mood.z*20.,r*5.-time*2.));
        float ring=smoothstep(.12,0.,abs(r-mix(.95,.3,mood.y)))*(.7+.6*n),veins=smoothstep(.62,.78,soft(vec2(a*7.+mood.z*9.,r*3.)))*(1.-r)*1.4,full=pow(max(0.,1.-r),1.6);
        gl_FragColor=vec4(own*(ring*(1.-mood.w)+veins*.8+full*mood.w)*mood.x,1.);}`, {time}, {...stuck, blending: T.AdditiveBlending}), 150);
    for (const m of [this.rocks, this.gems]) { m.count = 0; m.frustumCulled = false; m.setColorAt(0, new T.Color(1, 1, 1)); m.castShadow = true; }
    this.cinder.castShadow = this.cinder.receiveShadow = this.rocks.receiveShadow = true;
    for (const m of [this.funnel, this.front, this.water, this.cracks, this.lava, this.arcs, this.dome, this.fall, this.cinder]) { m.frustumCulled = false; m.visible = false; }
    this.fall.renderOrder = 4; this.funnel.renderOrder = 2; this.puffs.renderOrder = 3;
    this.root.add(this.cracks, this.lava, this.cinder, this.water, this.front, this.marks, this.rocks, this.gems, this.funnel, this.dome, this.arcs, this.puffs, this.fall);
  }

  private put(mesh: T.InstancedMesh, trait: readonly [number, number, number, number] | null, hue: T.Color) {
    const i = mesh.count; if (i >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(i, this.o.matrix); mesh.count++;
    if (trait) { (mesh.geometry.attributes.trait as T.InstancedBufferAttribute).setXYZW(i, ...trait); (mesh.geometry.attributes.hue as T.InstancedBufferAttribute).setXYZ(i, hue.r, hue.g, hue.b); } else mesh.setColorAt(i, hue);
  }
  private puff(p: T.Vector3, wide: number, high: number, alpha: number, seed: number, hue: T.Color, own = 0, turn = seed * 6) {
    if (alpha < .01) return;
    this.o.position.copy(p); this.o.rotation.set(0, 0, 0); this.o.scale.set(wide, high, 1); this.o.updateMatrix(); this.put(this.puffs, [alpha, turn, seed, own], hue);
  }
  private mark(p: T.Vector3, wide: number, trait: [number, number, number, number], hue: T.Color) { this.o.position.copy(p).setY(p.y + .12); this.o.rotation.set(0, trait[2] * 6, 0); this.o.scale.setScalar(wide); this.o.updateMatrix(); this.put(this.marks, trait, hue); }
  private rock(p: T.Vector3, size: number, spin: number, hue: T.Color) { this.o.position.copy(p); this.o.rotation.set(spin, spin * .7, spin * 1.3); this.o.scale.setScalar(size); this.o.updateMatrix(); this.put(this.rocks, null, hue); }

  update(scene: WrathScene | null | undefined, f: (EventFrame & {lamp: T.PointLight; light: T.Color; sky: T.Color; wind: number; feet: T.Vector3; eco: boolean}) | null) {
    const pools = [this.puffs, this.marks, this.rocks, this.gems];
    for (const m of pools) m.count = 0;
    for (const m of [this.funnel, this.front, this.water, this.cracks, this.lava, this.arcs, this.dome, this.fall, this.cinder]) m.visible = false;
    this.tremor = this.flash = 0; this.root.visible = !!scene?.wraths.length && !!f;
    if (!scene || !f || !this.root.visible) return;
    this.frame++; this.clock.value = scene.time % 900; this.light.value.copy(f.light);
    if (this.down.size > 900) this.down.clear();
    const seen = new Set<string>();
    for (const d of scene.wraths) {
      // One of each form at a time: the nearest. Two tornadoes side by side do not happen.
      if (seen.has(d.nature.form) || scene.time > d.end + crystal.lastS) continue;
      seen.add(d.nature.form); this[d.nature.form](d, scene, f);
    }
    for (const m of pools) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; for (const k of ['trait', 'hue']) { const t = m.geometry.attributes[k] as T.InstancedBufferAttribute | undefined; if (t) t.needsUpdate = true; } }
  }
  private glow(f: {lamp: T.PointLight}, at: T.Vector3, power: number, hue: number | T.Color, up = 3) { if (power > f.lamp.intensity) { f.lamp.intensity = power; f.lamp.position.copy(at).setY(at.y + up); f.lamp.color.set(hue); } }

  // ---- A column that walks ----
  private vortex(d: Wrath, {time}: WrathScene, f: Parameters<ExoWrathView['update']>[1] & object) {
    const {nature} = d, power = swellOf(d, time), eye = eyeOf(d, time, f.chart.terrain.radius), p = f.at(eye).clone();
    if (power < .01 || p.distanceTo(f.camera.position) > 1500) return;
    const u = this.funnel.material.uniforms, core = forms.vortex.coreM * nature.wide!, tint = this.c.set(nature.tint).clone(), glow = nature.glow!;
    this.funnel.visible = true; this.funnel.position.copy(p); (u.tint.value as T.Color).copy(tint); u.wide.value = core; u.high.value = nature.high!; u.power.value = power; u.glow.value = glow; u.seed.value = d.seed % 7;
    const dust = glow > .8 ? new T.Color(1.5, .5, .1) : f.soil.clone().lerp(tint, .45);
    // The skirt: earth torn from the ground, thrown round and up.
    for (let i = 0; i < 64; i++) {
      const h = (n: number) => spatialHash(i, n, 3, 41), t = (time * (.35 + .3 * h(1)) + h(2)) % 1, a = h(3) * 6.28 + time * (2.6 - t) + t * 5, r = core * (1 + 2.6 * t * (.5 + h(4)));
      this.v.set(p.x + cos(a) * r, 0, p.z + sin(a) * r); this.v.y = f.chart.surface(this.v.x, this.v.z) + .6 + t * t * core * 2.4 * h(5);
      this.puff(this.v, core * (.7 + 1.1 * t), core * (.6 + .8 * t), .5 * power * sin(PI * t), h(6), dust, glow * .8);
    }
    // It hangs from a cloud of its own.
    for (let i = 0; i < 26; i++) { const h = (n: number) => spatialHash(i, n, 4, 53), a = h(1) * 6.28 + time * .16, r = core * 13 * h(2) ** .6; this.v.set(p.x + cos(a) * r, p.y + nature.high! * (.66 + .1 * h(3)), p.z + sin(a) * r); this.puff(this.v, core * 17, core * 8, .8 * power, h(4), tint.clone().multiplyScalar(.5 + .2 * h(5)), glow * .25); }
    for (let i = 0; i < 34; i++) {
      const h = (n: number) => spatialHash(i, n, 8, 97), y = (h(1) + time * .03 * (1 + h(2))) % 1, a = h(3) * 6.28 + time * (3.4 - 1.6 * y), r = core * (1.2 + 1.4 * h(4) + 3 * y);
      this.v.set(p.x + cos(a) * r, p.y + 1 + y * 38, p.z + sin(a) * r); this.rock(this.v, (.1 + .42 * h(5) ** 3) * power, time * 3 + i, glow > .8 ? this.c.setRGB(2.4, .8, .2) : this.c.copy(f.soil).multiplyScalar(.6));
    }
    if (glow > .3) this.glow(f, p, 260 * glow * power * (.9 + .1 * sin(time * 17)), this.c.set(nature.tint), 6);
    this.tremor = max(this.tremor, f.still ? 0 : power * .5 * exp(-p.distanceTo(f.feet) / 28));
  }

  // ---- A front that runs ----
  private surge(d: Wrath, {time}: WrathScene, f: Parameters<ExoWrathView['update']>[1] & object) {
    const {nature} = d, s = stuffs[nature.stuff!], half = nature.half!, crest = crestOf(d, time), k = swellOf(d, time);
    if (k < .01) return;
    const mesh = this.front, at = mesh.geometry.attributes.position as T.BufferAttribute, trait = mesh.geometry.attributes.trait as T.BufferAttribute, u = mesh.material.uniforms, tint = new T.Color(nature.tint), edge = new T.Color(s.edge);
    const origin = f.at(d.site).clone(), yaw = f.chart.yaw(d.site, d.bearing), ahead = new T.Vector3(sin(yaw), 0, -cos(yaw)), right = new T.Vector3(cos(yaw), 0, sin(yaw)), wide = half + 12, v = this.v;
    let nearest = Infinity;
    for (let i = 0; i < ACROSS; i++) {
      const aside = lerp(-wide, wide, i / (ACROSS - 1)), curl = 2.2 * sin(aside * .11 + time * .7) + 1.1 * sin(aside * .31 - time);
      for (let j = 0; j < ALONG; j++) {
        const back = cut[j], along = crest - back + curl * (back < 8 ? 1 : 0), high = surgeHigh(d, time, back, aside), wave = 1 + .13 * sin(aside * .21 + time * 1.6 + back * .3) + .08 * sin(aside * .73 - time * 2.2);
        v.copy(origin).addScaledVector(ahead, along + (back < 3 ? high * .16 * (back + 5) / 8 : 0)).addScaledVector(right, aside);
        const y = f.chart.surface(v.x, v.z), n = i * ALONG + j, lift = high * wave;
        at.setXYZ(n, v.x, y + lift - .25, v.z); trait.setXYZW(n, lift, back, aside, high / nature.high!);
        if (j === 5) nearest = min(nearest, Math.hypot(v.x - f.feet.x, v.z - f.feet.z));
      }
    }
    at.needsUpdate = trait.needsUpdate = true; mesh.visible = true;
    (u.tint.value as T.Color).copy(tint); (u.edge.value as T.Color).copy(edge); (u.sky.value as T.Color).copy(f.sky); u.shine.value = s.shine; u.foam.value = s.foam; u.rough.value = s.rough; u.glow.value = nature.stuff === 'ash' ? 1 : nature.stuff === 'spore' ? .12 : 0;
    // The breath in front of it and over its crest.
    const count = Math.round((nature.stuff === 'ash' ? 330 : 190) * min(1, s.smoke + .12) * (f.eco ? .5 : 1)), smoke = nature.stuff === 'ash' ? new T.Color(0x5b4f49) : edge.clone().lerp(tint, .3);
    if (s.smoke) for (let i = 0; i < count; i++) {
      const h = (n: number) => spatialHash(i, n, 5, 211), t = (time * (.22 + .2 * h(1)) + h(2)) % 1, aside = (h(3) * 2 - 1) * half, back = 2 + (nature.stuff === 'ash' ? 70 : 26) * h(4) * t - 4 * h(5), high = surgeHigh(d, time, max(0, back), aside);
      if (high < .4) continue;
      v.copy(origin).addScaledVector(ahead, crest - back).addScaledVector(right, aside + 5 * sin(t * 4 + i)); v.y = f.chart.surface(v.x, v.z) + high * (.72 + (nature.stuff === 'ash' ? 2.4 : 1.1) * t * s.smoke - .35);
      const big = nature.high! * (.5 + .9 * t) * (.6 + .7 * h(6)) * (.7 + .5 * s.smoke);
      this.puff(v, big * 1.25, big, min(.92, .62 * s.smoke) * sin(PI * min(1, t * 1.15)) * k, h(7), smoke, nature.stuff === 'spore' ? .3 : 0);
    }
    // What it carries.
    if (nature.stuff !== 'spore' && nature.stuff !== 'ash') for (let i = 0; i < 36; i++) {
      const h = (n: number) => spatialHash(i, n, 6, 307), aside = (h(1) * 2 - 1) * half * .92, back = 2 + 40 * h(2), high = surgeHigh(d, time, back, aside);
      if (high < .6) continue;
      v.copy(origin).addScaledVector(ahead, crest - back).addScaledVector(right, aside); v.y = f.chart.surface(v.x, v.z) + high * (.8 + .16 * sin(time * 2 + i)); this.rock(v, .3 + 1.1 * h(3) ** 2, time * (1 + h(4)) + i, nature.stuff === 'snow' ? this.c.setRGB(.8, .86, .92) : this.c.copy(f.soil).multiplyScalar(.5 + .3 * h(5)));
    }
    if (nature.stuff === 'ash') { v.copy(origin).addScaledVector(ahead, crest - 4); this.glow(f, v, 220 * k, 0xff6a20, 5); }
    if (!f.still) this.tremor = max(this.tremor, .75 * k * exp(-nearest / 45));
  }

  // ---- Water that rises ----
  private flood(d: Wrath, {time}: WrathScene, f: Parameters<ExoWrathView['update']>[1] & object) {
    const level = floodLevel(d, time) - d.floor;
    if (time < d.start || time > d.end || level < -.3) return;
    const mesh = this.water, at = mesh.geometry.attributes.position as T.BufferAttribute, trait = mesh.geometry.attributes.trait as T.BufferAttribute, u = mesh.material.uniforms, c = f.at(d.site).clone(), {ringM} = forms.flood, s = stuffs[d.nature.stuff!];
    const y = c.y + level;
    for (let i = 0; i <= SPOKES; i++) for (let j = 0; j < RINGS; j++) {
      const a = i / SPOKES * 2 * PI, r = ringM * j / (RINGS - 1), x = c.x + sin(a) * r, z = c.z + cos(a) * r, n = i * RINGS + j;
      at.setXYZ(n, x, y + .04 * sin(x * .4 + time * 1.3), z); trait.setXYZW(n, y - f.chart.surface(x, z), x - c.x, z - c.z, 1 - smoothstep(r, ringM * .86, ringM));
    }
    at.needsUpdate = trait.needsUpdate = true; mesh.visible = true;
    (u.tint.value as T.Color).set(d.nature.tint); (u.edge.value as T.Color).set(s.edge); (u.sky.value as T.Color).copy(f.sky); u.bites.value = d.nature.bites ? 1 : 0;
    if (d.nature.bites) for (let i = 0; i < 50; i++) { const h = (n: number) => spatialHash(i, n, 2, 401), t = (time * .16 + h(1)) % 1, a = h(2) * 6.28, r = ringM * .6 * h(3) ** .5; this.v.set(c.x + sin(a) * r, 0, c.z + cos(a) * r); if (f.chart.surface(this.v.x, this.v.z) > y) continue; this.v.y = y + .4 + 4 * t; this.puff(this.v, 3 + 4 * t, 2 + 3 * t, .22 * sin(PI * t), h(4), this.c.set(d.nature.tint).lerp(f.sky, .4), .15); }
  }

  // ---- Ground that opens ----
  private quake(d: Wrath, {time}: WrathScene, f: Parameters<ExoWrathView['update']>[1] & object) {
    const centre = f.at(d.site), far = centre.distanceTo(f.feet), shake = shakeOf(d, time, far), {telegraphS} = forms.quake;
    if (!f.still) this.tremor = max(this.tremor, shake * 1.25);
    const mesh = this.cracks, at = mesh.geometry.attributes.position as T.BufferAttribute, trait = mesh.geometry.attributes.trait as T.BufferAttribute, u = mesh.material.uniforms, v = this.v, side = new T.Vector3(), dust = f.soil.clone().lerp(new T.Color(0xb8a58c), .35);
    let any = false;
    d.cracks.forEach((c, k) => {
      const age = time - c.time, open = smoothstep(age, 0, .55), warn = age < 0 ? smoothstep(age, -telegraphS, -.2) : 0, ps = c.at.map(p => f.at(p).clone()), live = open > 0 || warn > 0;
      let run = 0;
      for (let i = 0; i < 18; i++) {
        const n = min(i, ps.length - 1), p = ps[n], a = ps[max(0, n - 1)], b = ps[min(ps.length - 1, n + 1)]; side.set(b.z - a.z, 0, a.x - b.x).normalize(); if (n) run += i < ps.length ? p.distanceTo(ps[n - 1]) : 0;
        const thin = live ? c.wide * 1.9 * (.45 + .55 * sin(PI * clamp((n + .4) / ps.length, 0, 1))) * (n === ps.length - 1 ? .1 : 1) : 0;
        for (let j = 0; j < 5; j++) { const x = j / 2 - 1, o = (k * 18 + i) * 5 + j; v.copy(p).addScaledVector(side, x * thin); at.setXYZ(o, v.x, f.chart.surface(v.x, v.z) + .05, v.z); trait.setXYZW(o, x, run + k * 31, i && i < ps.length ? open : 0, i && i < ps.length ? warn : 0); }
      }
      // Two neighbours in the sheet are two cracks: the strip that joins them stays shut.
      if (live) any = true;
      if (age > 0 && age < 3) for (let i = 0; i < 9; i++) { const p = ps[Math.floor(i / 9 * ps.length)], t = age / 3; this.puff(v.set(p.x + sin(i * 5) * 1.2, p.y + .6 + 3.4 * t * (1 + (i % 3) * .3), p.z + cos(i * 3) * 1.2), 1.4 + 3.6 * t, 1.2 + 3.2 * t, .42 * (1 - t) * smoothstep(age, 0, .2), (i * .37 + k * .13) % 1, dust); }
    });
    if (any) { at.needsUpdate = trait.needsUpdate = true; mesh.visible = true; (u.tint.value as T.Color).copy(f.soil).multiplyScalar(.5).lerp(this.c.set(d.nature.tint), .6); (u.glowing.value as T.Color).set(d.nature.tint).multiplyScalar(d.nature.glow! * 5); }
    // Loose stones jump, dust lifts from the ground.
    if (shake > .05) for (let i = 0; i < 46; i++) {
      const h = (n: number) => spatialHash(i, n, 7, 503), a = h(1) * 6.28, r = 3 + 26 * h(2), x = f.feet.x + sin(a) * r, z = f.feet.z + cos(a) * r, hop = Math.abs(sin(time * (7 + 5 * h(3)) + i)) * .5 * shake;
      v.set(x, f.chart.surface(x, z) + .06 + hop, z); this.rock(v, .05 + .13 * h(4) ** 2, time * 4 * shake + i, this.c.copy(f.soil).multiplyScalar(.75));
      if (i < 24) { const t = (time * .5 + h(5)) % 1; v.y = f.chart.surface(x, z) + .4 + 1.6 * t; this.puff(v, 3 + 4 * t, 1.4 + 2 * t, .2 * shake * sin(PI * t), h(6), dust); }
    }
  }

  // ---- A mountain that is born ----
  private vent(d: Wrath, {time}: WrathScene, f: Parameters<ExoWrathView['update']>[1] & object) {
    const age = time - d.start, on = time < d.end, power = swellOf(d, time), p = f.at(d.site).clone(), {coneM, bombS} = forms.vent, grow = smoothstep(age, -2, 26), v = this.v;
    if (age < -30) return;
    if (age < 0) { for (let i = 0; i < 14; i++) { const h = (n: number) => spatialHash(i, n, 1, 601), t = (time * .3 + h(1)) % 1; v.set(p.x + 9 * (h(2) - .5), p.y + 1 + 8 * t, p.z + 9 * (h(3) - .5)); this.puff(v, 2 + 4 * t, 2 + 4 * t, .3 * sin(PI * t) * smoothstep(age, -30, -12), h(4), this.c.setRGB(.7, .7, .68)); } return; }
    const high = 11 * grow;
    this.cinder.visible = true; this.cinder.position.copy(p).setY(p.y - 5 * grow); this.cinder.scale.set(coneM * (.5 + .5 * grow), high + 5, coneM * (.5 + .5 * grow)); this.cinder.material.color.copy(f.soil).multiplyScalar(.35);
    const mouth = v.set(p.x, p.y + high * .92, p.z).clone();
    if (on) {
      // The fountain: thrown out, slowed, falling back in an arc.
      for (let i = 0; i < 90; i++) { const h = (n: number) => spatialHash(i, n, 2, 607), life = 2.2 + h(1), t = ((time / life + h(2)) % 1) * life, a = h(3) * 6.28, out = (1.5 + 5 * h(4)) * t, up = (15 + 12 * h(5)) * power; v.set(mouth.x + sin(a) * out, mouth.y + up * t - 9 * t * t, mouth.z + cos(a) * out); if (v.y < p.y) continue; const hot = 1 - t / life; this.puff(v, .5 + .7 * h(6), .5 + .7 * h(6), .95 * power, h(7), this.c.setRGB(1.5, .12 + .5 * hot, .01 + .08 * hot * hot), 1); }
      // The column of ash: it climbs, then the wind takes it.
      for (let i = 0; i < 120; i++) { const h = (n: number) => spatialHash(i, n, 4, 613), t = (time * .045 + h(1)) % 1, rise = 200 * t, wide = 6 + 52 * t; v.set(mouth.x + (h(2) - .5) * wide + 60 * t * t, mouth.y + 2 + rise, mouth.z + (h(3) - .5) * wide); const lit = t < .06 ? 1 - t / .06 : 0, g = .09 + .08 * h(5); this.puff(v, wide * (.7 + .5 * h(4)), wide * (.6 + .5 * h(6)), .8 * power * smoothstep(t, 0, .03) * (1 - smoothstep(t, .7, 1)), h(7), lit ? this.c.setRGB(g + 1.3 * lit, g + .3 * lit, g) : this.c.setRGB(g, g * .95, g * .92), lit * .8); }
      this.glow(f, mouth, 420 * power * (.85 + .15 * sin(time * 9) * sin(time * 5.3)), 0xff6a24, 4);
      if (!f.still) this.tremor = max(this.tremor, .4 * power * exp(-p.distanceTo(f.feet) / 90));
    }
    for (const b of d.bombs) {
      const t = time - b.time; if (t < -bombS || t > 14) continue;
      const q = this.spot(b, f);
      if (t < 0) {
        const k = 1 + t / bombS; v.lerpVectors(mouth, q, k); v.y += 95 * sin(PI * k) * (.6 + .4 * b.seed); this.rock(v, b.size * .9, time * 5 + b.seed * 9, this.c.setRGB(2.6, .7, .16));
        for (let i = 1; i < 7; i++) { const m = k - i * .016; if (m > 0) { const w = mouth.clone().lerp(q, m); w.y += 95 * sin(PI * m) * (.6 + .4 * b.seed); this.puff(w, b.size * (1 + i * .4), b.size * (1 + i * .4), .5 / i, (b.seed + i * .1) % 1, i < 3 ? this.c.setRGB(2, .5, .1) : this.c.setRGB(.2, .18, .17), i < 3 ? 1 : 0); } }
        if (t > -1.6) this.mark(q, forms.vent.bombReachM * b.size, [1.1 * smoothstep(t, -1.6, -1), 1 + t / 1.6, b.seed, 0], this.c.setRGB(1, .3, .06));
      } else { this.rock(v.copy(q).setY(q.y + .3), b.size * .9, b.seed * 9, this.c.setRGB(.25 + 2 * exp(-t / 4), .12 + .4 * exp(-t / 3), .1)); if (t < 2.2) for (let i = 0; i < 7; i++) { const a = i * .9, r = b.size * (1 + 5 * t / 2.2); this.puff(v.set(q.x + sin(a) * r, q.y + 1 + 2.5 * t, q.z + cos(a) * r), 2 + 3 * t, 2 + 2.5 * t, .5 * (1 - t / 2.2), (b.seed + i * .13) % 1, t < .3 ? this.c.setRGB(2.2, .8, .2) : this.c.copy(f.soil), t < .3 ? 1 : 0); } }
    }
    const far = lavaAt(d, time);
    if (far > 1) {
      const mesh = this.lava, at = mesh.geometry.attributes.position as T.BufferAttribute, trait = mesh.geometry.attributes.trait as T.BufferAttribute, side = new T.Vector3(), ps = d.lava.map(q => this.spot(q, f)), last = ps.length - 1;
      for (let i = 0; i < 27; i++) { const n = min(i, last), run = min(n * 7, far), m = Math.floor(run / 7), q = ps[m].clone().lerp(ps[min(last, m + 1)], run / 7 - m), a = ps[max(0, m - 1)], b = ps[min(last, m + 2)]; side.set(b.z - a.z, 0, a.x - b.x).normalize(); const wide = forms.vent.lavaWideM * .62 * (1 + .3 * sin(i * 1.7)) * (run >= far ? .35 : 1);
        for (let j = 0; j < 7; j++) { const x = j / 3 - 1; v.copy(q).addScaledVector(side, x * wide); const o = i * 7 + j; at.setXYZ(o, v.x, f.chart.surface(v.x, v.z) + .22 + .4 * (1 - x * x), v.z); trait.setXYZW(o, x, run, 1, 0); } }
      at.needsUpdate = trait.needsUpdate = true; mesh.visible = true; mesh.material.uniforms.cold.value = smoothstep(time, d.end - 20, d.end + 40);
    }
  }
  /** Ground under a point that never moves; asked again now and then because the map slides. */
  private spot(p: ExoPoint, f: {at: (p: ExoPoint) => T.Vector3}) { return f.at(p).clone(); }

  // ---- Jets ----
  private geysers(d: Wrath, {time}: WrathScene, f: Parameters<ExoWrathView['update']>[1] & object) {
    const tint = new T.Color(d.nature.tint), cold = d.kind === 'cryovolcan', v = this.v;
    if (time < d.start - 12 || time > d.end) return;
    for (const j of d.jets) {
      const k = jetOf(j, d, time), p = this.spot(j, f), high = d.nature.high! * j.size;
      for (let i = 0; i < 9; i++) { const a = i * .7 + j.seed * 6, x = p.x + sin(a) * .95 * j.size, z = p.z + cos(a) * .95 * j.size; this.rock(v.set(x, f.chart.surface(x, z) + .02, z), (.34 + .16 * sin(i * 3.1 + j.seed * 20)) * j.size, a, cold ? this.c.setRGB(.6, .76, .86) : this.c.setRGB(.62, .53, .38)); }
      for (let i = 0; i < 4; i++) { const t = (time * .22 + i / 4 + j.seed) % 1; this.puff(v.set(p.x + .5 * sin(i * 2), p.y + .5 + 3 * t, p.z + .5 * cos(i * 3)), 1.2 + 2.2 * t, 1 + 2.2 * t, (k < 0 ? .5 * -k : .16) * sin(PI * t), (j.seed + i * .2) % 1, tint); }
      if (k < 0) this.mark(p, forms.geysers.wideM * j.size, [.8, 1 + k, j.seed, 0], tint);
      if (k > 0) for (let i = 0; i < 38; i++) { const h = (n: number) => spatialHash(i, n, 2, 701), t = (time * 1.15 + h(1)) % 1, y = high * k * (1 - (1 - t) ** 2), wide = (1.1 + 4.6 * t * t) * j.size; this.puff(v.set(p.x + (h(2) - .5) * wide, p.y + .4 + y, p.z + (h(3) - .5) * wide), wide * 1.5, (3.4 + 3.6 * t) * j.size, .8 * (1 - t * .7) * min(1, k * 2), h(4), tint); }
    }
  }

  // ---- Lightning that chooses its place ----
  private bolt(from: T.Vector3, to: T.Vector3, slot: number, power: number, seed: number, wide: number, eye: T.Vector3) {
    const at = this.arcs.geometry.attributes.position as T.BufferAttribute, trait = this.arcs.geometry.attributes.trait as T.BufferAttribute, side = to.clone().sub(from).cross(eye.clone().sub(to)).normalize(), q = new T.Vector3();
    for (let i = 0; i < JOINTS; i++) { const t = i / (JOINTS - 1), w = sin(PI * t) * from.distanceTo(to) * .034, n = Math.floor(i / 5), m = i / 5 - n, bend = (k: number) => (lerp(spatialHash(n, k, 3, seed), spatialHash(n + 1, k, 3, seed), m) - .5) * w * 2.6 + (spatialHash(i, k, 1, seed) - .5) * w; q.lerpVectors(from, to, t); q.x += bend(1); q.z += bend(2); for (let j = 0; j < 2; j++) { const x = j * 2 - 1, o = (slot * JOINTS + i) * 2 + j; at.setXYZ(o, q.x + side.x * x * wide, q.y, q.z + side.z * x * wide); trait.setXYZW(o, x, t, !i || i === JOINTS - 1 ? 0 : power, 0); } }
  }
  private clearBolts() { const t = this.arcs.geometry.attributes.trait as T.BufferAttribute; for (let i = 0; i < t.count; i++) t.setZ(i, 0); t.needsUpdate = true; (this.arcs.geometry.attributes.position as T.BufferAttribute).needsUpdate = true; }
  private strike(list: {p: T.Vector3; power: number; seed: number}[], tint: string, f: {camera: T.Camera}) {
    this.clearBolts(); list.slice(0, BOLTS).forEach((b, i) => {
      const seed = Math.floor(b.seed * 9973), top = b.p.clone().add(new T.Vector3(46 * (b.seed - .5), 170, 60 * (spatialHash(seed, 1, 1, 3) - .5))), eye = f.camera.position;
      this.bolt(top, b.p, i * 3, b.power, seed, .75, eye);
      // Two arms leave the trunk and die in the air.
      for (let k = 0; k < 2; k++) { const from = top.clone().lerp(b.p, .3 + .25 * k), a = b.seed * 40 + k * 2.6; this.bolt(from, from.clone().add(new T.Vector3(sin(a) * 38, -34, cos(a) * 38)), i * 3 + k + 1, b.power * .55, seed + k + 1, .4, eye); }
    });
    this.arcs.visible = list.length > 0; (this.arcs.material.uniforms.tint.value as T.Color).set(tint);
  }

  // ---- Alien angers ----
  private bloom(d: Wrath, {time, cut: taken}: WrathScene, f: Parameters<ExoWrathView['update']>[1] & object) {
    const tint = new T.Color(d.nature.tint), v = this.v, up = new T.Vector3(0, 1, 0), old = 1 - smoothstep(time, d.end + crystal.lastS - 60, d.end + crystal.lastS); let bright = 0, where: T.Vector3 | undefined;
    for (const s of d.spikes) {
      const age = time - s.time; if (age < -forms.bloom.telegraphS) continue;
      const p = this.spot(s, f); if (p.distanceTo(f.camera.position) > 260) continue;
      if (age < 0) { this.mark(p, .7 + s.high * .4, [1.5 * smoothstep(age, -forms.bloom.telegraphS, -.6), 1 + age / forms.bloom.telegraphS, s.seed, .25], tint); continue; }
      const grow = (1 - exp(-age * 7) * cos(age * 16)) * old * (taken.includes(s.id) ? .22 : 1), glow = .1 + 1.5 * exp(-age * .8) + (gemsOf(s) && !taken.includes(s.id) ? .12 + .1 * sin(time * 1.7 + s.seed * 9) : 0);
      for (let i = 0; i < 3; i++) { const a = s.seed * 40 + i * 2.2, lean = i ? .45 + .2 * s.seed : s.lean, size = s.high * (i ? .38 + .2 * (s.seed * 7 % 1) : 1) * grow; v.set(sin(a) * sin(lean), cos(lean), cos(a) * sin(lean)); this.o.position.set(p.x + (i ? sin(a) * s.high * .1 : 0), p.y, p.z + (i ? cos(a) * s.high * .1 : 0)); this.o.quaternion.setFromUnitVectors(up, v); this.o.scale.set(size * 1.15, size, size * 1.15); this.o.updateMatrix(); this.put(this.gems, null, this.c.copy(tint).multiplyScalar(.7 + glow)); }
      if (age < 1.2) { for (let i = 0; i < 4; i++) this.puff(v.set(p.x + sin(i * 2) * .8, p.y + .4 + age, p.z + cos(i * 2) * .8), .8 + 1.6 * age, .7 + 1.3 * age, .4 * (1 - age / 1.2), (s.seed + i * .2) % 1, f.soil); if (1 - age > bright) { bright = 1 - age; where = p; } }
    }
    if (where) this.glow(f, where, 60 * bright, tint, 2);
  }
  private ebb(d: Wrath, {time}: WrathScene, f: Parameters<ExoWrathView['update']>[1] & object) {
    const k = swellOf(d, time); if (k < .01) return;
    const c = f.at(d.site), {ringM} = forms.ebb, tint = new T.Color(d.nature.tint), v = this.v;
    // Stones hang in the air as far as the tide reaches.
    for (let i = 0; i < 150; i++) { const h = (n: number) => spatialHash(i, n, 5, 809), a = h(1) * 6.28, far = ringM * h(2) ** .5, x = c.x + sin(a) * far, z = c.z + cos(a) * far, in_ = 1 - smoothstep(Math.hypot(x - c.x, z - c.z), ringM * .85, ringM); if (in_ < .02) continue; v.set(x, f.chart.surface(x, z) + (.4 + 9 * h(3) ** 1.6 + .4 * sin(time * .5 + i)) * k * in_, z); this.rock(v, .16 + 2.1 * h(4) ** 3, time * .12 * (h(5) - .5) * 3 + i, this.c.copy(f.soil).multiplyScalar(.75 + .3 * h(6)));
      if (i < 60) { const t = (time * .08 + h(7)) % 1; v.y = f.chart.surface(x, z) + 14 * t; this.puff(v, .16, .16, .9 * k * in_ * sin(PI * t), h(8), tint.clone().multiplyScalar(1.4), 1); } }
    const u = this.dome.material.uniforms; this.dome.visible = true; this.dome.position.copy(c); this.dome.scale.setScalar(ringM); u.power.value = .3 * k; (u.tint.value as T.Color).copy(tint);
  }
  private pulse(d: Wrath, {time}: WrathScene, f: Parameters<ExoWrathView['update']>[1] & object) {
    if (time < d.start || time > d.end) return;
    const k = pulseOf(d, time), t = (time - d.start) % forms.pulse.cycleS, u = this.dome.material.uniforms, c = f.at(d.site);
    this.dome.visible = t < forms.pulse.burstS; this.dome.position.copy(c); this.dome.scale.setScalar(20 + forms.pulse.ringM * min(1, t / 2.6)); u.power.value = 1.1 * (1 - t / forms.pulse.burstS); (u.tint.value as T.Color).set(d.nature.tint);
    if (k > .2) { const list = Array.from({length: 4}, (_, i) => { const n = Math.floor(time * 7) + i * 31, a = spatialHash(n, i, 1, 907) * 6.28, r = 26 + 90 * spatialHash(n, i, 2, 907), x = f.feet.x + sin(a) * r, z = f.feet.z + cos(a) * r; return {p: new T.Vector3(x, f.chart.surface(x, z), z), power: .28 * k, seed: spatialHash(n, i, 3, 907)}; }); this.strike(list, d.nature.tint, f); this.flash = max(this.flash, f.still ? 0 : .12 * k); }
  }
  private rain(d: Wrath, {time}: WrathScene, f: Parameters<ExoWrathView['update']>[1] & object) {
    const k = swellOf(d, time) * (1 - smoothstep(f.at(d.site).distanceTo(f.feet), forms.rain.ringM * .75, forms.rain.ringM)), u = this.fall.material.uniforms, gems = d.nature.grain === 'gem', tint = new T.Color(d.nature.tint), v = this.v;
    if (k < .02) return;
    this.fall.visible = true; this.fall.geometry.instanceCount = Math.round(2600 * k * (f.eco ? .4 : gems ? .55 : 1)); u.gem.value = gems ? 1 : 0; u.power.value = k; u.floorY.value = f.feet.y; (u.tint.value as T.Color).copy(tint);
    // Where a drop lands the ground hisses, where a stone lands it rings.
    for (let i = 0; i < 70; i++) { const beat = time * (gems ? 1.6 : 1.1) + i * .137, n = Math.floor(beat), t = beat - n, h = (m: number) => spatialHash(n, i, m, 911), a = h(1) * 6.28, r = 1.5 + 17 * h(2) ** .7, x = f.feet.x + sin(a) * r, z = f.feet.z + cos(a) * r, y = f.chart.surface(x, z);
      if (gems) this.rock(v.set(x + t * (h(3) - .5), y + .05 + .5 * sin(PI * min(1, t * 1.6)) * (1 - t), z), .05 + .04 * h(4), t * 14, this.c.setRGB(1.6, 1.9, 2.1)); else this.puff(v.set(x, y + .15 + .9 * t, z), .35 + .9 * t, .3 + .9 * t, .32 * k * (1 - t), h(5), this.c.copy(tint).lerp(f.sky, .5), .1); }
  }
  private bolts(d: Wrath, {time}: WrathScene, f: Parameters<ExoWrathView['update']>[1] & object) {
    const {telegraphS, wideM} = forms.bolts, tint = new T.Color(d.nature.tint), live: {p: T.Vector3; power: number; seed: number}[] = [], v = this.v;
    for (const b of d.bombs) {
      const t = time - b.time; if (t < -telegraphS || t > 1.4) continue;
      const p = this.spot(b, f), wide = wideM * b.size;
      if (t < 0) { this.mark(p, wide, [.5 + 1.1 * (1 + t / telegraphS), 1 + t / telegraphS, b.seed, .15], tint); for (let i = 0; i < 5; i++) { const a = i * 1.3 + time * 6, r = wide * .7 * -t / telegraphS; this.puff(v.set(p.x + sin(a) * r, p.y + .3 + i * .25, p.z + cos(a) * r), .22, .22, .9, i * .2, tint.clone().multiplyScalar(2), 1); } continue; }
      if (t < .34) { const k = (1 - t / .34) * (sin(t * 70) > -.35 ? 1 : .3); live.push({p, power: 1.5 * k, seed: b.seed}); this.glow(f, p, 1500 * k, tint, 12); const near = exp(-p.distanceTo(f.feet) / 130); if (!f.still) { this.flash = max(this.flash, .55 * k * near); this.tremor = max(this.tremor, .8 * k * exp(-p.distanceTo(f.feet) / 26)); } this.mark(p, wide * 2.2, [2.5 * k, 0, b.seed, 1], tint); }
      for (let i = 0; i < 7; i++) this.puff(v.set(p.x + sin(i) * t * 2.4, p.y + .5 + 2.6 * t, p.z + cos(i * 2) * t * 2.4), 1 + 2.2 * t, 1 + 2.2 * t, .4 * (1 - t / 1.4), (b.seed + i * .17) % 1, f.soil);
    }
    this.strike(live, d.nature.tint, f);
  }
  dispose() { this.root.traverse(n => { const m = n as T.Mesh; m.geometry?.dispose(); (m.material as T.Material | undefined)?.dispose(); }); }
}
