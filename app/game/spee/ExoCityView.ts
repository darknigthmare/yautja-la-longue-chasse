import * as T from 'three';
import {Morph, COAT} from './exoMorph';
import {dress, shots, type LivingPools} from './ExoLife';
import {alignFrame, type ExoChart} from './ExoGround';
import {cityTuning, roofAt, type City} from './exoCityPlan';
import {residents} from './cityLife';
import {cityMesh,civicMesh, hoverCar, pavement, BLOCK, PITCH, plazaM} from './exoCityMesh';
import {kindOf, type Foe} from './exoCityRules';
import {spatialHash} from './exoRelief';
import {lineages, type People} from './exoLineages';
import type {CityScene} from './exoCitySession';
import type {Visibility} from './Visibility';

const {traffic, styles} = cityTuning, o = new T.Object3D(), spot = new T.Vector3(), other = new T.Vector3(), tone = new T.Color(), place = new T.Matrix4(), back = new T.Matrix4(), part = new T.Matrix4();
const HEAD = `
varying vec2 vFace;flat varying vec2 vKind;varying float vRise;
uniform vec3 cWall,cTrim,cGround,cTurf,cSky,cLight[3];uniform float cNight,cTime,cRadius,cGrid;uniform vec4 cPlan,cStatus;
float cHash(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*57.31);}
float cNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cHash(i),cHash(i+vec2(1.,0.)),f.x),mix(cHash(i+vec2(0.,1.)),cHash(i+1.),f.x),f.y);}
// A band of width w around c, softened by one pixel and never brighter than its share.
float cBand(float v,float c,float w,float px){return clamp((w-abs(v-c))/max(px,1e-4)+.5,0.,1.)*min(1.,2.*w/max(px,1e-4));}
vec3 cBlend(float t){return mix(mix(cLight[0],cLight[1],smoothstep(.3,.5,t)),cLight[2],smoothstep(.62,.78,t));}
vec3 cHue(float s){return s<.4?cLight[0]:s<.75?cLight[1]:cLight[2];}
`;
/** One material for the whole city. Windows, signs and streets are drawn by the metre, at any distance. */
function cityMaterial(uniforms: Record<string, T.IUniform>) {
  const m = new T.MeshLambertMaterial();
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = 'attribute vec4 face;varying vec2 vFace;flat varying vec2 vKind;varying float vRise;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFace=face.xy;vKind=face.zw;vRise=position.y;');
    shader.fragmentShader = HEAD + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 cGlow=vec3(0.);float cGloss=0.;
      {
        vec2 p=vFace,w=fwidth(p);int k=int(vKind.x+.5);float s=vKind.y;vec3 base=diffuseColor.rgb;
        if(k==0||k==3){
          // Panels first, then the windows of each storey.
          vec2 cell=cPlan.xy,g=p/cell,id=floor(g),f=fract(g),e=w/cell;
          float far=smoothstep(.25,.9,max(e.x,e.y)),tile=cHash(floor(p/vec2(cell.x*2.,cell.y*3.))+s*71.);
          float win=cBand(f.x,.5,cPlan.z*.5,e.x)*cBand(f.y,.55,cPlan.w*.5,e.y),mean=cPlan.z*cPlan.w;
          win=mix(win,mean,far);
          float busy=.34+.3*cHash(vec2(s*31.,floor(id.y/5.))),on=mix(step(1.-busy,cHash(id+s*131.)),busy,far),warm=cHash(id.yx+s*17.);
          vec3 lamp=mix(mix(vec3(1.,.78,.5),vec3(.72,.88,1.),step(.6,warm)),cHue(warm),step(.86,warm));
          diffuseColor.rgb=base*mix(cWall*(.72+.5*tile),vec3(.035,.05,.07)+cWall*.16,win);
          cGloss=.12+.88*win;
          cGlow+=lamp*win*on*(.06+.74*cNight)*(.55+.45*cHash(id*3.1+s));
          // A line of light closes every tenth storey.
          float tier=cell.y*10.;cGlow+=cHue(s)*cBand(fract(p.y/tier),.02,.006,w.y/tier)*(.35+2.4*cNight);
          if(k==3&&p.y<4.4){
            // Street level: tall lit fronts, a door in the middle.
            float bay=fract((p.x+2.)/4.),px=w.x/4.,glass=cBand(bay,.5,.44,px)*cBand(p.y,1.9,1.55,w.y),door=cBand(p.x,0.,1.25,w.x)*cBand(p.y,1.45,1.45,w.y);
            vec2 rack=vec2(p.x*2.2+s*40.,p.y*1.55),item=floor(rack),in1=fract(rack);
            // Behind the glass: boards, wares and the dark of the back shop.
            float ware=step(.38,cHash(item+s*9.))*cBand(in1.x,.5,.36,w.x*2.2)*cBand(in1.y,.36,.3,w.y*1.55),board=cBand(in1.y,.03,.05,w.y*1.55),near2=1.-smoothstep(.12,.5,max(w.x,w.y));
            float shelf=mix(.55,(.34+.4*smoothstep(3.6,1.2,p.y))*(1.-.6*board)*(1.-.62*ware*cHash(item+3.1)),near2)*(.8+.4*cNoise(vec2(p.x*.5,p.y*.7)+s*30.)),open=step(.3,cHash(vec2(floor((p.x+2.)/4.),s*97.)));
            diffuseColor.rgb=base*mix(cTrim*.6,vec3(.05,.06,.08),max(glass,door));cGloss=max(glass,door);
            cGlow=mix(cHue(fract(s*7.+.31*floor((p.x+2.)/4.))),vec3(1.,.82,.6),.45)*glass*open*shelf*(.1+.5*cNight);
            cGlow=mix(cGlow,mix(vec3(1.,.9,.74),cHue(s),.3)*(.2+.6*cNight)*(1.-.75*cBand(p.x,0.,.03,w.x)),door);
          }
        }else if(k==1){
          float seam=max(cBand(fract(p.x/2.4),.5,.02,w.x/2.4),cBand(fract(p.y/2.4),.5,.02,w.y/2.4));
          diffuseColor.rgb=base*cTrim*(.62+.3*cHash(floor(p/2.4+.5)+s))*(1.-.45*seam);
        }else if(k==2){
          float blink=s>.985?.5+.5*step(.0,sin(cTime*2.2+vRise)):s>.955?1.:.86+.14*sin(cTime*1.7+s*40.);
          vec3 hue=s>.955?vec3(1.,.09,.05):s>.29&&s<.36?vec3(1.,.86,.62):cHue(fract(s*3.7));
          diffuseColor.rgb=hue*.5;cGlow+=hue*blink*(.5+1.9*cNight);
        }else if(k==4){
          vec2 uv=fract(p*vec2(4.,8.));
          float brushed=1.-.6*smoothstep(.003,.019,w.y);
          float seam=cBand(uv.x,.06,.021,w.x*4.)+cBand(uv.y,.32,.032,w.y*8.);
          float grain=cNoise(p*vec2(5.,230.));
          diffuseColor.rgb=base*cTrim*(.83+.24*grain*brushed)*(1.-.28*seam);
          cGloss=.28+.38*grain;
        }else if(k==8){
          // An independent cell powers the street map in a blackout. Three
          // physical services feed the three columns on the right.
          vec2 t=vec2(p.x,p.y-1.744),q=t+vec2(.115,0.);
          float px=max(max(w.x,w.y),.0004),r=length(q),a=atan(q.y,q.x+.00001)/6.2831853;
          float dest=1.-step(.3,abs(s-cStatus.w));
          vec3 beam=mix(mix(vec3(.08,.72,.74),cLight[0],.18),vec3(1.,.51,.13),dest);
          vec3 text=vec3(.62,.95,.94);
          float tick=cBand(fract(a*64.),.5,.072,fwidth(a)*64.);
          float rim=cBand(r,.282,.0024,px)+.6*cBand(r,.319,.002,px)+tick*cBand(r,.302,.008,px);
          float scan=pow(1.-fract(a+cTime*.145),4.)*(1.-smoothstep(.26,.281,r));
          vec2 g=fract(q*15.3);
          float grid=cBand(g.x,.5,.018,w.x*15.3)+cBand(g.y,.5,.018,w.y*15.3);
          float contours=cNoise(q*12.+s)*.65+cNoise(q*22.)*.28+cNoise(q*48.)*.07;
          float map=cBand(fract(contours*7.),.5,.06,fwidth(contours)*7.)*(1.-smoothstep(.265,.28,r));
          float dots=cBand(length(fract(q*11.3)-.5),0.,.068,px*11.3)*step(.69,cHash(floor(q*11.3)+s))*step(r,.25);
          float ping=cBand(r,.044+.205*fract(cTime*.83),.003,px)*(1.-fract(cTime*.83));
          float pointer=cBand(max(abs(q.x)*1.75+q.y*.63,-q.y),.022,.004,px);
          vec2 edge=abs(t);
          float panel=cBand(edge.y,.384,.002,px)+cBand(edge.x,.498,.002,px);
          float header=step(.24,edge.x)*cBand(edge.y,.354,.009,px)*step(.36,cHash(vec2(floor(t.x*94.),sign(t.y)*s)));
          vec2 sl=t-vec2(.335,0.);
          float col=clamp(floor((sl.x+.09)/.06),0.,2.);
          float lit=col<1.?cStatus.x:col<2.?cStatus.y:cStatus.z;
          float bar=cBand(sl.x,(col-1.)*.06,.018,px)*cBand(sl.y,.015,.176,px)*cBand(fract(sl.y*30.),.5,.32,px*30.);
          float level=step(sl.y,-.038+.029*col+.156*lit+.011*sin(cTime*1.8+col));
          float diodes=cBand(length(vec2(sl.x-(col-1.)*.06,sl.y+.236)),0.,.012,px);
          float blip=cBand(sl.x,0.,.084,px)*cBand(sl.y,.247,.015,px)*step(.32,cHash(vec2(floor(sl.x*89.),s)));
          diffuseColor.rgb=vec3(.005,.015,.018);cGloss=.29;
          cGlow=beam*(.025+.055*grid+.4*rim+.22*scan+(.32+.45*scan)*map+.2*panel+.44*header+.42*blip+.14*bar)
            +text*(dots+pointer+.42*ping)+mix(beam,vec3(.5,1.,.32),lit)*(bar*level*.72+diodes);
          cGlow*=.96+.04*cos((p.y+.006*cTime)*800.);
          cGlow=mix(cGlow,.18*beam,smoothstep(.006,.036,px));
        }else if(k==5){
          vec2 a=abs(mod(p+${(PITCH / 2).toFixed(1)},${PITCH.toFixed(1)})-${(PITCH / 2).toFixed(1)});float lane=min(a.x,a.y),along=a.x<a.y?p.y:p.x,px=max(w.x,w.y),r=length(p);
          float square=1.-smoothstep(${plazaM.toFixed(1)}-.5,${plazaM.toFixed(1)}+.5,r),road=(1.-smoothstep(5.1-px*.5,5.1+px*.5,lane))*(1.-square),both=1.-smoothstep(6.9,7.1,max(a.x,a.y));
          vec2 slab=fract(p/1.6);float grout=max(cBand(slab.x,.5,.012,w.x/1.6),cBand(slab.y,.5,.012,w.y/1.6))*(1.-road);
          float wear=cNoise(p*.35)*.6+cNoise(p*2.3)*.4,wetness=smoothstep(.52,.72,cNoise(p*.13+4.)*.7+wear*.3);
          diffuseColor.rgb=base*mix(cGround*1.5*(.8+.3*cHash(floor(p/1.6+.5))),cGround*.72,road)*(.72+.5*wear)*(1.-.4*grout);
          float mark=cBand(lane,0.,.09,px)*step(.45,fract(along/6.))*(1.-both);
          float walkway=road*(1.-both)*step(.5,fract(lane/1.1))*cBand(max(a.x,a.y),9.,1.3,px);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62),.55*max(mark*(1.-square),walkway*(1.-square)));
          cGlow+=cHue(.2)*cBand(lane,5.25,.06,px)*(1.-both)*(1.-square)*(.25+1.5*cNight);
          float star=cBand(r,14.,.12,px)+cBand(r,27.,.12,px)+cBand(fract(atan(p.x,p.y)*2.5465),.5,.012*14./max(r,1.),fwidth(atan(p.x,p.y)*2.5465))*step(14.,r)*step(r,27.);
          cGlow+=cHue(.6)*star*square*(.25+1.4*cNight)+cHue(.1)*cBand(r,cRadius-1.5,.22,px)*(.3+2.*cNight);
          cGloss=wetness*(.35+.5*road);
          // Neon in the wet of the street, long and soft.
          cGlow+=mix(cBlend(cNoise(p*.045+7.)),vec3(1.,.8,.6),.35)*cGloss*cNight*.3*(.35+.65*cNoise(p*vec2(.6,.12)));
        }else if(k==6){
          // Invented letters: a grid of strokes, one column or many.
          float unit=clamp(min(1.1,.09+abs(s-.77)*9.),.13,1.1);vec2 g=p/unit,id=floor(g),f=fract(g),e=w/unit;float far=smoothstep(.2,.7,max(e.x,e.y));
          vec2 q=floor(f*vec2(5.,5.));float on=step(.5,cHash(vec2(min(q.x,4.-q.x)*7.+id.x*13.+s*91.,q.y+id.y*31.)))*step(.5,q.x)*step(q.x,3.5)*step(.5,q.y);
          float row=cHash(vec2(floor(id.y/2.),s*53.)),flick=.88+.12*step(.02,fract(sin(floor(cTime*9.)+s*200.)*43.));
          vec3 hue=cHue(fract(s*5.3)),paper=cHue(fract(s*9.1+.4));
          diffuseColor.rgb=vec3(.02);cGlow+=mix(paper*.1,mix(hue,vec3(1.),.25),mix(on,.32,far))*flick*(.35+1.25*cNight)*(.7+.5*row);
        }else if(k==7){diffuseColor.rgb=base*cTurf*(.55+.6*cNoise(p*1.3))*(.8+.4*cNoise(p*7.));}
        if(k!=8)cGlow*=cGrid;
        // The street lights what stands near it.
        float low=exp(-max(0.,vRise)/17.);
        cGlow+=diffuseColor.rgb*mix(vec3(1.,.8,.6),cHue(fract(s*2.3)),.4)*low*cNight*(k==5||k==7?.55:.8);
        diffuseColor.rgb*=.55+.45*smoothstep(0.,2.2,k==5||k==1||k==2?3.:vRise);
      }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=cGlow;')
      .replace('#include <opaque_fragment>', `
        {
          vec3 eye=normalize(vViewPosition),up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),r=reflect(-eye,normal);
          float rim=pow(1.-max(0.,dot(eye,normal)),4.),high=smoothstep(-.12,.5,dot(r,up));
          outgoingLight+=mix(cGround*.12,cSky,high)*cGloss*(.07+.6*rim);
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'exo-city';
  return m;
}
/** The dress of each part of the crowd: what the people of the hamlets became in their towers. */
export function citizens(c: Pick<City, 'seed' | 'style'>): Record<string, People> {
  const all = lineages().people, base = all[Math.floor(spatialHash(1, 2, 3, c.seed) * all.length)], look = styles[c.style], [a, b, d] = look.lights;
  const as = (id: string, garment: number, tool: number, cloth: string, light: string, size = 1): People => ({...base, id: base.id + '/' + c.style + '/' + id, garment, tool, digitigrade: garment === 7 ? false : base.digitigrade, arms: garment === 7 ? 2 : base.arms, hues: [base.hues[0], cloth, light], size: base.size * size});
  return {c0: as('suit', 6, 3, look.trim, b), c1: as('coat', 2, 3, look.wall, a), c2: as('drape', 5, 3, d, a), garde: as('garde', 7, 6, look.trim, '#ffb060', 1.02), lame: as('lame', 7, 7, '#2a1f24', '#ff3b30', 1.1), tireur: as('tireur', 7, 6, '#232a24', '#ff3b30', 1.06), cuirasse: as('cuirasse', 7, 7, '#5a4a3a', '#ff5a28', 1.34)};
}
const DARK = new T.Color(0x23262e), PALE = new T.Color(0x8d939f), RED = new T.Color(0xff3a22);
const drone = (detail: number) => {
  const m = new Morph(detail);
  m.ball([0, 0, 0], [.34, .22, .4], {sides: 18, steps: 12, paint: PALE, coat: COAT.shell}); m.ball([0, -.02, -.34], [.13, .1, .1], {sides: 12, steps: 8, paint: RED, coat: COAT.flesh, glow: 1.6});
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { m.tube([[x * .2, .02, z * .2], [x * .62, .1, z * .55]], [[0, .05], [1, .035]], {sides: 6, steps: 3, paint: DARK, coat: COAT.shell}); m.turned([x * .62, .06, z * .55], [[.26, 0], [.28, .05], [.26, .1], [.2, .1], [.2, 0]], {sides: 16, paint: DARK, coat: COAT.shell}); }
  return m.done();
};
/** The walker: trunk and legs are drawn apart, so that it truly walks. */
const trunk = (detail: number) => {
  const m = new Morph(detail);
  m.ball([0, 3.1, 0], [1.05, .85, 1.2], {sides: 22, steps: 14, paint: DARK, coat: COAT.shell, shape: d => 1 + .08 * Math.sign(d.x) * Math.sin(d.y * 9)}); m.ball([0, 3.35, -.7], [.8, .55, .75], {sides: 18, steps: 10, paint: PALE, coat: COAT.shell});
  m.tube([[-.5, 3.4, -1.36], [0, 3.38, -1.47], [.5, 3.4, -1.36]], [[0, .06], [.5, .09], [1, .06]], {sides: 8, steps: 8, paint: RED, coat: COAT.flesh, glow: 1.7});
  for (const e of [-1, 1]) { m.ball([e * 1.3, 3.35, .05], [.42, .5, .6], {sides: 14, steps: 9, paint: PALE, coat: COAT.shell}); m.tube([[e * 1.42, 3.1, .2], [e * 1.48, 2.75, -.7], [e * 1.46, 2.8, -1.9]], [[0, .24], [.6, .2], [1, .13]], {sides: 10, steps: 9, paint: DARK, coat: COAT.shell}); }
  for (let i = 0; i < 3; i++) m.spike([(i - 1) * .4, 3.8, .5], [(i - 1) * .5, 4.45 + .2 * (i % 2), .9], .07, {paint: DARK, coat: COAT.shell});
  return m.done();
};
const shank = (detail: number) => {
  const m = new Morph(detail);
  m.ball([0, 0, 0], [.4, .42, .42], {sides: 12, steps: 8, paint: PALE, coat: COAT.shell}); m.tube([[0, 0, 0], [.08, -1.15, -.55], [.05, -1.5, -.5]], [[0, .3], [.8, .22], [1, .24]], {sides: 10, steps: 8, paint: DARK, coat: COAT.shell});
  m.tube([[.05, -1.45, -.5], [.03, -2.3, .2], [0, -2.68, 0]], [[0, .22], [.7, .15], [1, .16]], {sides: 10, steps: 8, paint: PALE, coat: COAT.shell}); m.ball([0, -2.72, -.12], [.42, .13, .6], {sides: 12, steps: 6, paint: DARK, coat: COAT.shell});
  return m.done();
};
/** The machines of the law, whole, for whoever looks at them alone. */
export const machines = {drone, trunk, shank};
const MAST = [2.8, 3.05] as const;

/** Draws the nearest city: its stones at any distance, then its traffic, its people and its law. */
export class CityView {
  readonly root = new T.Group();
  private readonly uniforms = {cWall: {value: new T.Color()}, cTrim: {value: new T.Color()}, cGround: {value: new T.Color()}, cTurf: {value: new T.Color()}, cSky: {value: new T.Color()}, cLight: {value: [new T.Color(), new T.Color(), new T.Color()]}, cNight: {value: 0}, cTime: {value: 0}, cRadius: {value: 300}, cGrid:{value:1},cStatus:{value:new T.Vector4()},cPlan: {value: new T.Vector4(2.6, 3.4, .6, .6)}};
  private readonly skin = cityMaterial(this.uniforms);
  private readonly floor = cityMaterial(this.uniforms);
  private readonly town = new T.Group();
  private readonly cars = shots(hoverCar(), this.skin, traffic.count);
  private readonly ghost = new T.Group();
  private readonly beams = shots(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false, fog: false}), 64);
  private readonly marks = shots(new T.OctahedronGeometry(.16), new T.MeshBasicMaterial({fog: false}), 6);
  private readonly lamp = new T.PointLight(0xffd6a8, 0, 34, 1.4);
  private city?: City;
  private works=0;
  private service?:T.Mesh;
  private folk?: Record<string, People>;
  constructor() {
    this.floor.polygonOffset = true; this.floor.polygonOffsetFactor = -6; this.floor.polygonOffsetUnits = -60;
    const line = new T.MeshBasicMaterial({transparent: true, opacity: .22, blending: T.AdditiveBlending, depthWrite: false, wireframe: true, fog: false}), plain = new T.MeshBasicMaterial({transparent: true, opacity: .3, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false});
    this.ghost.add(new T.Mesh(new T.IcosahedronGeometry(5.4, 2), line), new T.Mesh(new T.RingGeometry(7.2, 7.9, 64).rotateX(-1.25), plain), new T.Mesh(new T.ConeGeometry(3.1, 12, 32, 1, true).rotateX(Math.PI).translate(0, -8.4, 0), new T.MeshBasicMaterial({transparent: true, opacity: .07, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false})));
    this.town.matrixAutoUpdate = false; this.root.add(this.town, this.beams, this.marks, this.lamp); this.root.visible = false;
  }
  /** Height of a roof over the ground at a point of the chart. */
  roof(x: number, z: number) {
    if (!this.city || !this.root.visible) return 0;
    spot.set(x, 0, z).applyMatrix4(back);
    return Math.hypot(spot.x, spot.z) < this.city.radius ? roofAt(this.city, spot.x, -spot.z) : 0;
  }
  private raise(c: City) {
    if (this.city?.id === c.id) return;
    this.city = c; this.folk = citizens(c);
    for (const m of this.town.children) if (m instanceof T.Mesh && !(m instanceof T.InstancedMesh)) m.geometry.dispose();
    this.town.clear();this.works=0;this.service=undefined;
    const look = styles[c.style], u = this.uniforms;
    u.cWall.value.set(look.wall); u.cTrim.value.set(look.trim); u.cGround.value.set(look.ground); look.lights.forEach((l, i) => u.cLight.value[i].set(l)); u.cRadius.value = c.radius;
    u.cPlan.value.set(...({neon: [2.2, 3.3, .72, .5], ivoire: [3.4, 4.2, .34, .7], forge: [4.6, 4.4, .42, .4], corail: [2.8, 3.8, .5, .62], prisme: [1.9, 3.5, .9, .86], monolithe: [5.2, 4.6, .16, .6]}[c.style] as [number, number, number, number]));
    const stones = new T.Mesh(cityMesh(c), this.skin), ground = new T.Mesh(pavement(c), this.floor);
    ground.userData.lawn = true; this.town.add(ground, stones, this.cars, this.ghost);
    this.ghost.position.set(0, 14.6, 0);
    for (const m of this.ghost.children) ((m as T.Mesh).material as T.MeshBasicMaterial).color.set(look.lights[1]);
  }
  update(scene: CityScene | null | undefined, chart: ExoChart, f: {time: number; night: number; sky: T.Color; turf: number; feet: T.Vector3; still: boolean; high: number}) {
    this.root.visible = !!scene;
    if (!scene) { this.lamp.intensity = 0; return; }
    const {city: c} = scene; this.raise(c);
    alignFrame(c, chart, place); part.makeRotationY(-c.heading); place.multiply(part).multiply(part.makeTranslation(0, c.level, 0)); back.copy(place).invert();
    this.town.matrix.copy(place); this.town.matrixWorldNeedsUpdate = true;
    const u = this.uniforms; u.cNight.value = f.night; u.cTime.value = f.time; u.cSky.value.copy(f.sky); u.cTurf.value.setHex(f.turf);
    this.ghost.rotation.y = f.time * .22; this.ghost.children[1].rotation.z = f.time * .1;
    const facilities=scene.life?.works??0;
    u.cGrid.value=scene.life&&!scene.life.stores.cell?.21:1;
    u.cStatus.value.set(facilities&1,(facilities>>1)&1,(facilities>>2)&1,scene.life?.parcel?.to??-1);
    if(this.works!==facilities){
      if(this.service){this.town.remove(this.service);this.service.geometry.dispose();this.service=undefined;}
      if(facilities){this.service=new T.Mesh(civicMesh(c,facilities),this.skin);this.town.add(this.service);}
      this.works=facilities;
    }
    this.traffic(c,f.time,scene.life?residents(c,scene.life).traffic:1);
    for (const m of [this.beams, this.marks]) m.count = 0;
    if (scene.state) this.arms(scene, f.time);
    for (const m of [this.beams, this.marks]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
    // At night the street lights whoever walks in it.
    spot.copy(f.feet).applyMatrix4(back); const inside = Math.hypot(spot.x, spot.z) < c.radius + 20;
    this.lamp.position.set(f.feet.x + 2, f.feet.y + 5.6, f.feet.z + 2); this.lamp.color.set(styles[c.style].lights[0]).lerp(tone.set(0xffe2c0), .6); this.lamp.intensity = inside && f.high < 5 ? 62 * f.night * u.cGrid.value : 0;
  }
  private traffic(c: City, time: number, share:number) {
    const n = Math.floor(c.radius / PITCH) - 1; let i = 0; this.cars.count = 0;
    for (; i < Math.round(share*traffic.count); i++) {
      const r = (k: number) => spatialHash(i, k, 23, c.seed), street = Math.round((2 * r(1) - 1) * n) * PITCH, long = Math.sqrt(c.radius ** 2 - street ** 2) + 90, way = r(2) < .5 ? -1 : 1, speed = traffic.speedMps[0] + (traffic.speedMps[1] - traffic.speedMps[0]) * r(3), lane = Math.floor(r(4) * traffic.lanes.length);
      const s = (r(5) * 2 * long + time * speed) % (2 * long) - long, y = traffic.lanes[lane] + 1.6 * r(6) + .25 * Math.sin(time + i), fade = Math.min(1, (long - Math.abs(s)) / 26), x = way * 2.4 + street, turned = r(7) < .5;
      // Keep right, on each level; the bridges pass above.
      if (turned) { o.position.set(way * s, y, street + way * 2.4); o.rotation.set(0, -way * Math.PI / 2, 0); } else { o.position.set(x, y, -way * s); o.rotation.set(0, way > 0 ? 0 : Math.PI, 0); }
      o.scale.setScalar(Math.max(.001, fade * (1 + .5 * r(8)))); o.updateMatrix(); this.cars.setMatrixAt(i, o.matrix); this.cars.setColorAt(i, tone.setHSL(r(9), .35, .55 + .3 * r(10)));
    }
    this.cars.count = i; this.cars.instanceMatrix.needsUpdate = true; this.cars.instanceColor!.needsUpdate = true;
  }
  private beam(a: T.Vector3, b: T.Vector3, wide: number, color: T.Color) {
    const m = this.beams, d = a.distanceTo(b);
    if (m.count >= m.instanceMatrix.count || d < .01) return;
    o.position.lerpVectors(a, b, .5); o.scale.set(wide, wide, d); o.lookAt(b); o.updateMatrix(); m.setMatrixAt(m.count, o.matrix); m.setColorAt(m.count++, color);
  }
  /** Shots in flight, lines of aim before they leave, and the mark over the one in the axis. */
  private arms({state: s, tick, aimed}: CityScene, time: number) {
    for (const b of s!.bolts) {
      const k = Math.min(1, (tick - b.since) / Math.max(1, b.until - b.since)), at = (t: number, v: T.Vector3) => v.set(b.from.x + (b.to.x - b.from.x) * t, b.from.y + (b.to.y - b.from.y) * t, -(b.from.z + (b.to.z - b.from.z) * t)).applyMatrix4(place), long = Math.min(.35, 2.6 / Math.max(1, Math.hypot(b.to.x - b.from.x, b.to.z - b.from.z)));
      if (k < 1) this.beam(at(Math.max(0, k - long), spot), at(k, other), b.heavy ? .17 : .09, tone.setRGB(3, 1.1, .5));
    }
    for (const f of s!.foes) {
      if (f.mode === 'dead') continue;
      const tall = kindOf(f).tall;
      if (f.mode === 'tell' && f.aim && kindOf(f).bolt) { spot.set(f.x, f.y + tall * .62, -f.z).applyMatrix4(place); other.set(f.aim.x, f.aim.y, -f.aim.z).applyMatrix4(place); this.beam(spot, other, f.until - tick < 8 ? .05 : .018, tone.setRGB(1.6, .22, .12)); }
      if (f.id === aimed || f.id === 'banni' && s!.told) {
        o.position.set(f.x, f.y + tall + .45 + .06 * Math.sin(time * 4), -f.z).applyMatrix4(place); o.rotation.set(0, time * 2, 0); o.scale.setScalar(1); o.updateMatrix();
        if (this.marks.count < 6) { this.marks.setMatrixAt(this.marks.count, o.matrix); this.marks.setColorAt(this.marks.count++, f.id === 'banni' ? tone.setRGB(1, .2, .12) : tone.setRGB(.5, 1, .9)); }
      }
    }
  }
  /** Bodies, drawn with the living things of the world: same light, same mask. */
  people(scene: CityScene | null | undefined, pools: LivingPools, f: {visibility: Visibility; time: number; reach: readonly number[]}) {
    if (!scene || !this.folk) return;
    const {visibility, time, reach} = f, eye = visibility.camera.position, put = (x: number, y: number, z: number, yaw: number, sx: number, sy = sx, tilt = 0) => { o.position.set(x, y, -z); o.rotation.set(tilt, -yaw, 0, 'YXZ'); o.scale.set(sx, sy, sx); o.updateMatrix(); return part.multiplyMatrices(place, o.matrix); };
    const band = (d: number) => d < reach[0] * .6 ? 0 : d < reach[1] ? 1 : 2;
    scene.folk.forEach((p, i) => {
      if (p.inside >= .98) return;
      spot.set(p.x, 0, -p.z).applyMatrix4(place);
      if (!visibility.sphereVisible(spot.x, spot.y + 1, spot.z, 1.4)) return;
      const l = this.folk!['c' + Math.floor(p.seed*3)%3], {me, tint} = dress(l, p.seed), s = l.size * me.size, d = spot.distanceTo(eye);
      pools.add(l, band(d), put(p.x, 0, p.z, p.yaw, s * me.girth, s * (1 - p.inside)), tint, {stride: p.stride, walk: p.walk, pitch: .05 * Math.sin(time * .7 + i), seed: p.seed, warn: .5}, me.mark, s, 0xff9a4a);
    });
    for (const n of scene.state?.foes ?? []) this.foe(n, scene.tick, pools, put, band, visibility);
  }
  private foe(n: Foe, tick: number, pools: LivingPools, put: (x: number, y: number, z: number, yaw: number, sx: number, sy?: number, tilt?: number) => T.Matrix4, band: (d: number) => number, visibility: Visibility) {
    const k = kindOf(n), eye = visibility.camera.position; spot.set(n.x, n.y, -n.z).applyMatrix4(place);
    const d = spot.distanceTo(eye), age = tick - n.since, dead = n.mode === 'dead' ? Math.min(1, age / 22) ** 2 : 0, hurt = tick - n.hurt < 5 && n.mode !== 'dead';
    if (d > 320 || !visibility.sphereVisible(spot.x, spot.y + k.tall / 2, spot.z, k.tall)) return;
    if (n.kind === 'drone') { pools.thing('drone', band(d * .6), 16, drone, put(n.x, n.y, n.z, n.yaw, 1.5, 1.5, .16 * n.walk + 2.4 * dead), tone.setRGB(hurt ? 3 : 1, 1, 1), '#30343c', .3, .5); return; }
    if (n.kind === 'executeur') {
      const lod = band(d * .4), sink = 1.9 * dead, c = tone.setRGB(hurt ? 2.4 : 1, 1, 1).clone(), sway = .07 * Math.abs(Math.sin(n.stride * .28));
      pools.thing('executeur', lod, 3, trunk, put(n.x, n.y - sink + sway, n.z, n.yaw, 1, 1, .5 * dead + (n.mode === 'tell' ? .07 : 0)), c, '#6d7078', .4, .5);
      for (const e of [-1, 1]) {
        const a = e * .85, x = n.x + Math.cos(n.yaw) * a, z = n.z - Math.sin(n.yaw) * a, swing = Math.sin(n.stride * .28 + (e > 0 ? Math.PI : 0));
        pools.thing('jambe', lod, 6, shank, put(x, n.y + MAST[0] - sink * .6, z, n.yaw, 1, 1, .42 * swing * Math.min(1, n.walk * 2) + .9 * dead), c, '#6d7078', .4, .5);
      }
      return;
    }
    const l = this.folk![n.kind], {me, tint} = dress(l, n.seed, hurt), s = l.size, tell = n.mode === 'tell', strike = n.mode === 'strike';
    if (dead) tint.lerp(tone.setRGB(.5, .45, .42), .5 * dead);
    pools.add(l, band(d), put(n.x, n.y + .16 * dead, n.z, n.yaw, s, s, -1.5 * dead + (strike ? .16 : tell ? -.06 : 0)), tint, {stride: n.stride, walk: strike && n.kind === 'lame' ? .8 : n.walk, pitch: tell ? .12 : 0, crouch: tell ? .12 : 0, stir: tell ? .3 : 0, seed: n.seed, warn: tell ? 2.4 : 1}, me.mark, s, hurt ? 0xffffff : 0xffb04a);
  }
  dispose() { for (const m of [this.skin, this.floor]) m.dispose(); }
}
export {BLOCK};
