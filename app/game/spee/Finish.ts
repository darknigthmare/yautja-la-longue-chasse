import * as T from 'three';

/** Last passes over a drawn world: shade in the hollows, beams of the key light through the air, the mirror of wet
 * ground, and the glow around what burns.
 *
 * The picture is drawn into a buffer with its depth. Its alpha carries what a colour cannot say: above one, the point
 * gives off light (blended flames add up there by themselves); below one, the ground is wet and mirrors. */
export type FinishTier = 'eco' | 'auto' | 'high';
export const finishTuning = {
  /** `shade`: rays per point for the hollows. `march`: steps through the lit air. `mirror`: steps of a reflection. */
  auto: {shade: 8, march: 12, mirror: 20}, high: {shade: 14, march: 22, mirror: 34},
  /** Reach of the hollows in metres, where they fade out, and how dark they get. */
  hollow: {radius: .85, untilM: 90, dark: .82},
  /** Share of the light that a metre of clear air sends back, and what mist adds. */
  air: {clear: .0006, mist: .011, reachM: 58},
  glow: {levels: 5, gain: .9},
} as const;
/** Alpha of a wet point: `wet` from 0 to 1. Alpha of a point that gives off `light`. */
export const ALPHA_GLSL = `float finishWet(float wet){return 1.-.8*clamp(wet,0.,1.);}
float finishLight(vec3 light){return 1.+clamp((max(light.r,max(light.g,light.b))-.55)*.9,0.,3.);}`;

const lit = new WeakSet<T.Material>();
/** Tells each opaque material of a room to say what it gives off, and how wet it is. */
export function kindle(root: T.Object3D) {
  root.traverse(o => {
    if (!(o instanceof T.Mesh)) return;
    for (const m of [o.material].flat() as T.Material[]) {
      if (lit.has(m) || m.transparent) continue; lit.add(m);
      const basic = m instanceof T.MeshBasicMaterial; if (!basic && !(m instanceof T.MeshLambertMaterial || m instanceof T.MeshPhongMaterial || m instanceof T.MeshStandardMaterial)) continue;
      const before = m.onBeforeCompile, key = m.customProgramCacheKey(), soak = Number(m.userData.soak ?? 0);
      m.onBeforeCompile = (shader, renderer) => { before.call(m, shader, renderer); shader.fragmentShader = `${ALPHA_GLSL}\n` + shader.fragmentShader.replace('#include <tonemapping_fragment>', `
        #ifdef OPAQUE
        gl_FragColor.a=${soak ? `finishWet(${soak.toFixed(2)})` : `finishLight(${basic ? 'gl_FragColor.rgb' : 'totalEmissiveRadiance'})`};
        #endif
        #include <tonemapping_fragment>`); };
      m.customProgramCacheKey = () => `${key}-lit-${soak}`; m.needsUpdate = true;
    }
  });
}

export type FinishFrame = {
  camera: T.PerspectiveCamera; tier: FinishTier; time: number;
  /** Nothing here mirrors: blended layers leave any alpha they like. */ dry?: boolean;
  /** Through a lens the world is a reading: only the glow stays. */ lens: boolean;
  /** The light that casts the shadows, its strength in the air (0: none) and how misty that air is. */
  /** Strength of the film curve, for worlds whose colours were made for the screen: deep toe, slow shoulder. */ film?: number;
  key?: T.DirectionalLight; beam?: number; mist?: number; exposure?: number; floor?: number;
};

const screen = 'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}';
const view = `
  uniform highp sampler2D depthMap;uniform mat4 unproject;
  // A half-resolution sample is often exactly between four depth texels.
  // Position and depth must come from the same full-resolution pixel or
  // the reconstructed normal oscillates even on a perfectly flat floor.
  vec3 seen(vec2 uv){
    ivec2 size=textureSize(depthMap,0);
    ivec2 cell=clamp(ivec2(floor(uv*vec2(size)+.0005)),ivec2(0),size-1);
    vec2 centre=(vec2(cell)+.5)/vec2(size);
    float z=texelFetch(depthMap,cell,0).r;
    vec4 p=unproject*vec4(vec3(centre,z)*2.-1.,1.);
    return p.xyz/p.w;
  }`;
const grainOf = 'fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))';

export class Finish {
  private frame?: T.WebGLRenderTarget; private low?: T.WebGLRenderTarget; private readonly glow: T.WebGLRenderTarget[] = [];
  private readonly size = new T.Vector2(); private readonly quad = new T.Mesh<T.BufferGeometry, T.Material>(new T.PlaneGeometry(2, 2)); private readonly scene = new T.Scene(); private readonly eye = new T.Camera();
  private able?: boolean; private before = {auto: true, map: T.NoToneMapping as T.ToneMapping};
  private readonly u = {
    picture: {value: null as T.Texture | null}, depthMap: {value: null as T.Texture | null}, lowMap: {value: null as T.Texture | null}, glowMap: {value: null as T.Texture | null}, source: {value: null as T.Texture | null},
    texel: {value: new T.Vector2()}, lowTexel: {value: new T.Vector2()}, project: {value: new T.Matrix4()}, unproject: {value: new T.Matrix4()}, world: {value: new T.Matrix4()}, up: {value: new T.Vector3(0, 1, 0)},
    rays: {value: 8}, steps: {value: 12}, bounce: {value: 20}, plain: {value: 0}, clock: {value: 0}, film: {value: 0}, floorAt: {value: 0},
    shadowMap: {value: null as T.Texture | null}, shadowAt: {value: new T.Matrix4()}, beam: {value: new T.Vector3()}, beamFrom: {value: new T.Vector3(0, 1, 0)}, thick: {value: new T.Vector2()},
  };
  private readonly make = (fragmentShader: string, more: T.ShaderMaterialParameters = {}) => new T.ShaderMaterial({uniforms: this.u, vertexShader: screen, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...more});
  /** Half the size: what the hollows hide (alpha) and what the air sends back (colour). */
  private readonly airPass = (beams: boolean) => this.make(`
    varying vec2 at;${view}
    uniform mat4 project,world,shadowAt;uniform vec2 texel,thick;uniform float rays,steps,floorAt;uniform vec3 beam,beamFrom;
    ${beams ? 'uniform highp sampler2DShadow shadowMap;' : ''}
    void main(){
      vec3 p=seen(at);float away=-p.z,open=1.,noise=${grainOf};
      if(away<${finishTuning.hollow.untilM.toFixed(1)}){
        // The face of the surface, from the nearer neighbour on each side: edges stay sharp.
        vec3 l=p-seen(at-vec2(texel.x,0.)),r=seen(at+vec2(texel.x,0.))-p,b=p-seen(at-vec2(0.,texel.y)),t=seen(at+vec2(0.,texel.y))-p;
        vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
        float reach=${finishTuning.hollow.radius.toFixed(2)}*(1.+away*.035),turn=noise*6.2831853,hid=0.;
        vec2 span=reach*.5*vec2(project[0][0],project[1][1])/away;
        for(int i=0;i<16;i++){
          if(float(i)>=rays)break;
          float k=(float(i)+.5)/rays,a=turn+float(i)*2.3999632;
          vec3 v=seen(at+vec2(cos(a),sin(a))*sqrt(k)*span)-p;float d=dot(v,v);
          hid+=max(0.,dot(v,n)-.0015*away-.015)/(d+.02)*smoothstep(reach*reach*1.6,reach*reach*.3,d);
        }
        open=clamp(1.-hid*1.5*reach/rays,0.,1.);
        open=mix(open,1.,smoothstep(${(finishTuning.hollow.untilM * .45).toFixed(1)},${finishTuning.hollow.untilM.toFixed(1)},away));
      }
      vec3 lit=vec3(0.);
      ${beams ? `if(beam.x+beam.y+beam.z>0.){
        vec3 eye=(world*vec4(0.,0.,0.,1.)).xyz,way=(world*vec4(p,1.)).xyz-eye;float far=length(way),reach=min(far,${finishTuning.air.reachM.toFixed(1)});way/=max(far,.001);
        float mu=dot(way,beamFrom),g=.62,lobe=.55*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)+.25,sum=0.,one=reach/steps;
        for(int i=0;i<24;i++){
          if(float(i)>=steps)break;
          float s=(float(i)+noise)*one;vec3 q=eye+way*s;vec4 c=shadowAt*vec4(q,1.);
          float inside=step(0.,min(c.x,c.y))*step(max(c.x,c.y),1.),clear=inside>.5?texture(shadowMap,c.xyz):1.;
          float air=thick.x+thick.y*exp(-max(0.,q.y-floorAt)*.07);
          sum+=clear*air*exp(-s*air);
        }
        lit=beam*lobe*sum*one;
      }` : ''}
      gl_FragColor=vec4(lit,open);
    }`);
  private readonly plainAir = this.airPass(false); private readonly beamAir = this.airPass(true);
  /** What gives off light, alone, at half the size. */
  private readonly pick = this.make(`varying vec2 at;uniform sampler2D picture;uniform vec2 texel;
    vec3 one(vec2 o){vec4 c=texture2D(picture,at+o*texel);
      // A flame is added to what stands behind it: its own hue is what rises above the grey of the whole.
      vec3 h=min(c.rgb,vec3(1.5));return max(h-.62*min(h.r,min(h.g,h.b)),0.)*clamp(c.a-1.,0.,1.6);}
    void main(){vec3 c=one(vec2(-1.,-1.))+one(vec2(1.,-1.))+one(vec2(-1.,1.))+one(vec2(1.,1.));gl_FragColor=vec4(c*.25,1.);}`);
  private readonly shrink = this.make(`varying vec2 at;uniform sampler2D source;uniform vec2 texel;
    void main(){vec3 c=texture2D(source,at).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)*2.-1.);c+=texture2D(source,at+o*texel).rgb;}gl_FragColor=vec4(c/8.,1.);}`);
  private readonly spread = this.make(`varying vec2 at;uniform sampler2D source;uniform vec2 texel;
    vec3 one(float x,float y){return texture2D(source,at+vec2(x,y)*texel).rgb;}
    void main(){gl_FragColor=vec4((one(0.,0.)*4.+(one(1.,0.)+one(-1.,0.)+one(0.,1.)+one(0.,-1.))*2.+one(1.,1.)+one(-1.,1.)+one(1.,-1.)+one(-1.,-1.))/16.,1.);}`, {blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation});
  private readonly last = this.make(`
    varying vec2 at;${view}
    uniform sampler2D picture,lowMap,glowMap;uniform vec2 lowTexel;uniform mat4 project;uniform vec3 up;uniform float bounce,plain,clock,film;
    vec3 curve(vec3 x){return x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);}
    vec3 open(vec3 c){return pow(max(c,0.),vec3(2.2));}
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      vec4 here=texture2D(picture,at);vec3 c=open(here.rgb);
      if(plain<.5){
        float z=textureLod(depthMap,at,0.).r;vec3 p=seen(at);
        // The half picture is joined again by depth, so that a shade never leaks over an edge.
        vec4 sum=vec4(0.);float all=0.;
        for(int i=0;i<9;i++){vec2 q=at+(vec2(mod(float(i),3.),floor(float(i)/3.))-1.)*lowTexel*1.35;float w=1./(.02+abs(seen(q).z-p.z)/(1.-p.z*.06));sum+=texture2D(lowMap,q)*w;all+=w;}
        sum/=all;
        float own=clamp(here.a-1.,0.,1.);
        c*=mix(mix(1.-${finishTuning.hollow.dark.toFixed(2)},1.,sum.a),1.,own);
        // Wet ground gives back what stands behind it.
        float wet=z<1.?clamp((1.-here.a)/.8,0.,1.):0.;
        if(wet>.04&&-p.z<140.){
          vec3 look=normalize(p),n=normalize(up+.004*vec3(hash(gl_FragCoord.xy)-.5,0.,hash(gl_FragCoord.yx+7.)-.5)),r=reflect(look,n);
          float gaze=.04+.96*pow(1.-clamp(dot(n,-look),0.,1.),5.),hit=0.;vec3 found=vec3(0.);
          // Even steps on the glass, not in the room: the depth then runs as one over z. Each crossing is closed in on by halves.
          float reach=r.z>0.?min(160.,(-p.z-.1)/r.z*.98):160.;vec3 q=p+r*reach;vec4 a=project*vec4(p,1.),b=project*vec4(q,1.);
          vec2 from=a.xy/a.w*.5+.5,way=b.xy/b.w*.5+.5-from,room=mix(-from,1.-from,step(0.,way))/(way+vec2(way.x<0.?-1e-5:1e-5,way.y<0.?-1e-5:1e-5));
          float most=min(1.,min(room.x,room.y)),k=0.,past=0.;vec2 deep=1./vec2(p.z,q.z);
          for(int i=0;i<34;i++){
            if(float(i)>=bounce)break;
            past=k;k=most*(float(i)+.35+.65*${grainOf})/bounce;
            if(seen(from+way*k).z<=1./mix(deep.x,deep.y,k))continue;
            float lo=past,hi=k;for(int j=0;j<5;j++){float mid=(lo+hi)*.5;if(seen(from+way*mid).z>1./mix(deep.x,deep.y,mid))hi=mid;else lo=mid;}
            vec2 uv=from+way*hi;float at_=1./mix(deep.x,deep.y,hi),gap=seen(uv).z-at_;
            
            // Its own ground is no reflection: only what stands above it.
            if(gap>.35-at_*.03||dot(seen(uv)-p,up)<.2-.01*p.z)continue;
            vec2 e=smoothstep(vec2(0.),vec2(.1),uv)*smoothstep(vec2(1.),vec2(.9),uv),soft=vec2(.6,1.6)*lowTexel*min(1.6,(p.z-at_)*.08+.2);
            found=open(texture2D(picture,uv).rgb)*.4;for(int j=0;j<4;j++)found+=.15*open(texture2D(picture,uv+soft*(vec2(j<2?-1.:1.,mod(float(j),2.)*2.-1.))).rgb);
            hit=e.x*e.y*(1.-smoothstep(60.,150.,p.z-at_));break;
          }
          c=mix(c,found,hit*wet*min(1.,gaze*1.5+.1));
        }
        // Beams add to the picture without ever burning it.
        vec3 beam=1.-exp(-sum.rgb);c=c+beam*(1.-min(c,vec3(1.)));
      }
      vec3 glow=1.-exp(-texture2D(glowMap,at).rgb*${finishTuning.glow.gain.toFixed(2)});
      c=c+glow*(1.-min(c,vec3(1.))*.7);
      if(film>0.)c=mix(c,curve(c*.6)/.78,film);
      // What passes white keeps its hue a little longer, as film does.
      float top=max(c.r,max(c.g,c.b));if(top>1.)c=mix(c/top,vec3(1.),1.-exp(-.6*(top-1.)));
      c=pow(max(c,0.),vec3(1./2.2));
      // Half a level of noise hides the steps of eight bits in fog and dusk.
      gl_FragColor=vec4(c+(hash(gl_FragCoord.xy+fract(clock))-.5)/255.,1.);
    }`);

  constructor() { this.quad.frustumCulled = false; this.scene.add(this.quad); }
  /** From here on the world is drawn in the buffer. False: this machine draws straight to the screen, as before. */
  begin(renderer: T.WebGLRenderer, tier: FinishTier) {
    // Tiled chips resolve a multisampled buffer on their own terms: there the plain picture stays.
    this.able ??= renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('WEBGL_multisampled_render_to_texture');
    if (!this.able || tier === 'eco' || renderer.getRenderTarget()) return false;
    const {x, y} = renderer.getDrawingBufferSize(this.size), half = (n: number, k: number) => Math.max(2, Math.ceil(n / 2 ** k));
    if (!this.frame) {
      const depthTexture = new T.DepthTexture(x, y, T.UnsignedIntType);
      this.frame = new T.WebGLRenderTarget(x, y, {type: T.HalfFloatType, samples: 4, depthTexture, colorSpace: T.SRGBColorSpace, generateMipmaps: false});
      // Marked this way, three gives each material the same film curve and colours as on the screen.
      (this.frame as T.WebGLRenderTarget & {isXRRenderTarget?: boolean}).isXRRenderTarget = true;
      const soft = {type: T.HalfFloatType, depthBuffer: false}; this.low = new T.WebGLRenderTarget(half(x, 1), half(y, 1), soft);
      for (let i = 0; i < finishTuning.glow.levels; i++) this.glow.push(new T.WebGLRenderTarget(half(x, i + 1), half(y, i + 1), soft));
    } else if (this.frame.width !== x || this.frame.height !== y) { this.frame.setSize(x, y); this.low!.setSize(half(x, 1), half(y, 1)); this.glow.forEach((g, i) => g.setSize(half(x, i + 1), half(y, i + 1))); }
    renderer.setRenderTarget(this.frame); return true;
  }
  /** What was drawn so far stops giving off light: an air added in layers is no lamp. */
  still(renderer: T.WebGLRenderer) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    gl.colorMask(false, false, false, true); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 1]); gl.colorMask(true, true, true, true);
  }
  /** Puts the buffer on the screen with everything it lacked. */
  end(renderer: T.WebGLRenderer, f: FinishFrame) {
    const {frame, low, glow, u} = this; if (!frame || renderer.getRenderTarget() !== frame) return;
    const {camera} = f, q = finishTuning[f.tier === 'high' ? 'high' : 'auto'], shadow = f.key?.castShadow ? f.key.shadow : undefined, map = shadow?.map?.depthTexture, beams = !f.lens && !!map?.compareFunction && (f.beam ?? 0) > 0;
    this.before = {auto: renderer.autoClear, map: renderer.toneMapping}; renderer.autoClear = false; renderer.toneMapping = T.NoToneMapping;
    try {
      u.picture.value = frame.texture; u.depthMap.value = frame.depthTexture; u.lowMap.value = low!.texture; u.glowMap.value = glow[0].texture; u.project.value.copy(camera.projectionMatrix); u.unproject.value.copy(camera.projectionMatrixInverse); u.world.value.copy(camera.matrixWorld);
      u.up.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); u.rays.value = q.shade; u.steps.value = q.march; u.bounce.value = f.dry ? 0 : q.mirror; u.plain.value = f.lens ? 1 : 0; u.clock.value = f.time % 97; u.film.value = f.film ?? 0; u.floorAt.value = f.floor ?? 0; u.lowTexel.value.set(1 / low!.width, 1 / low!.height);
      if (!f.lens) {
        if (beams) { u.shadowMap.value = map!; u.shadowAt.value.copy(shadow!.matrix); u.beamFrom.value.copy(f.key!.position).sub(f.key!.target.position).normalize(); const k = f.key!.intensity * f.beam! * (f.exposure ?? 1); u.beam.value.set(f.key!.color.r, f.key!.color.g, f.key!.color.b).multiplyScalar(k); u.thick.value.set(finishTuning.air.clear, finishTuning.air.mist * (f.mist ?? 0)); }
        u.texel.value.set(1 / frame.width, 1 / frame.height); this.draw(renderer, beams ? this.beamAir : this.plainAir, low!);
      }
      u.texel.value.set(1 / frame.width, 1 / frame.height); this.draw(renderer, this.pick, glow[0]);
      const step = (material: T.Material, from: T.WebGLRenderTarget, to: T.WebGLRenderTarget) => { u.source.value = from.texture; u.texel.value.set(1 / from.width, 1 / from.height); this.draw(renderer, material, to); };
      for (let i = 1; i < glow.length; i++) step(this.shrink, glow[i - 1], glow[i]);
      for (let i = glow.length - 1; i > 0; i--) step(this.spread, glow[i], glow[i - 1]);
      this.draw(renderer, this.last, null);
    } finally { renderer.setRenderTarget(null); renderer.autoClear = this.before.auto; renderer.toneMapping = this.before.map; }
  }
  /** A frame that failed must not leave the buffer in place of the screen. */
  drop(renderer: T.WebGLRenderer) { if (this.frame && renderer.getRenderTarget() === this.frame) renderer.setRenderTarget(null); }
  private draw(renderer: T.WebGLRenderer, material: T.Material, to: T.WebGLRenderTarget | null) { this.quad.material = material; renderer.setRenderTarget(to); renderer.render(this.scene, this.eye); }
  dispose() { this.frame?.depthTexture?.dispose(); for (const t of [this.frame, this.low, ...this.glow]) t?.dispose(); this.glow.length = 0; this.frame = this.low = undefined; for (const m of [this.plainAir, this.beamAir, this.pick, this.shrink, this.spread, this.last]) m.dispose(); this.quad.geometry.dispose(); }
}
