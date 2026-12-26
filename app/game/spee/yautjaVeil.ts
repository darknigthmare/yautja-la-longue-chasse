import * as T from 'three';

/** The veil of a hunter: light bent around the body, never a ghost. The picture behind it is read back from the
 * frame, so what shows through is what really stands there.
 * rings: the first hunters, outlines of the background nested in one another. liquid: a clear skin that ripples, lit
 * by arcs when it turns. clear: almost nothing, except while it turns or is struck. ember: old and unsteady, red cells
 * that open and close like a cuttlefish's, and water does not stop it. */
export type VeilKind = 'rings' | 'liquid' | 'clear' | 'ember';
const kinds: readonly VeilKind[] = ['rings', 'liquid', 'clear', 'ember'];

/** Where the front stands on a body: it runs from the chest to the ends, broken by cells. Shared by the solid and the veil. */
const front = `
  uniform mat4 veilBody;uniform float veil,veilClock,veilKind,veilSpan;uniform vec3 veilMiddle;
  float vHash(vec3 p){p=fract(p*.3183+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float vNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(vHash(i),vHash(i+vec3(1,0,0)),f.x),mix(vHash(i+vec3(0,1,0)),vHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(vHash(i+vec3(0,0,1)),vHash(i+vec3(1,0,1)),f.x),mix(vHash(i+vec3(0,1,1)),vHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float veilFront(vec3 at){float far=clamp(length(at-veilMiddle)*veilSpan,0.,1.),grain=max(1.,veilSpan*.5),cell=vNoise(at*13.*grain)*.6+vNoise(at*37.*grain)*.4;return (far*.72+cell*.28);}
`;
type Uniforms = {veilBody: {value: T.Matrix4}; veil: {value: number}; veilClock: {value: number}; veilKind: {value: number}; veilMiddle: {value: T.Vector3}; veilSpan: {value: number}};
type Shared = Uniforms & {veilScene: {value: T.Texture | null}; veilSize: {value: T.Vector2}; veilHit: {value: number}; veilCentre: {value: T.Vector2}; veilStill: {value: number}};

/** One copy of the frame for every veil drawn in it. */
class Backdrop {
  private texture?: T.FramebufferTexture; private frame = -1; readonly size = new T.Vector2(1, 1);
  take(renderer: T.WebGLRenderer) {
    const now = renderer.info.render.frame;
    renderer.getDrawingBufferSize(this.size);
    if (!this.texture || this.texture.image.width !== this.size.x || this.texture.image.height !== this.size.y) { this.texture?.dispose(); this.texture = new T.FramebufferTexture(this.size.x, this.size.y); this.texture.minFilter = this.texture.magFilter = T.LinearFilter; this.frame = -1; }
    // While the world is drawn in a buffer with its own samples, those are joined first, then read without a copy.
    const frame = renderer.getRenderTarget();
    if (frame && (frame as T.WebGLRenderTarget & {isXRRenderTarget?: boolean}).isXRRenderTarget) {
      if (now !== this.frame) {
        this.frame = now; const gl = renderer.getContext() as WebGL2RenderingContext, own = renderer.properties.get(frame) as {__webglFramebuffer: WebGLFramebuffer; __webglMultisampledFramebuffer: WebGLFramebuffer};
        renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, own.__webglMultisampledFramebuffer); renderer.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, own.__webglFramebuffer);
        gl.blitFramebuffer(0, 0, frame.width, frame.height, 0, 0, frame.width, frame.height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null); renderer.state.bindFramebuffer(gl.FRAMEBUFFER, own.__webglMultisampledFramebuffer); renderer.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, own.__webglMultisampledFramebuffer);
      }
      return frame.texture;
    }
    if (now !== this.frame && !frame) { this.frame = now; renderer.copyFramebufferToTexture(this.texture); }
    return this.texture;
  }
  dispose() { this.texture?.dispose(); this.texture = undefined; }
}
const backdrop = new Backdrop();
export const dropBackdrop = () => backdrop.dispose();

function lens(shared: Shared) {
  const m = new T.ShaderMaterial({uniforms: shared as never, transparent: true, side: T.FrontSide,
    vertexShader: `
      varying vec3 vView,vNorm;
      #include <common>
      #include <skinning_pars_vertex>
      void main(){
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        #include <project_vertex>
        vNorm=normalize(transformedNormal);vView=mvPosition.xyz;
      }`,
    fragmentShader: `${front}
      varying vec3 vView,vNorm;
      uniform sampler2D veilScene;uniform vec2 veilSize,veilCentre;uniform float veilHit,veilStill;
      vec3 back(vec2 uv){return texture2D(veilScene,clamp(uv,.001,.999)).rgb;}
      void main(){
        vec3 at=(veilBody*vec4(vView,1.)).xyz;float edge=veilFront(at),turn=veil*1.08-edge;
        if(turn<0.)discard;
        vec3 n=normalize(vNorm),eye=normalize(-vView);float facing=clamp(dot(n,eye),0.,1.),rim=1.-facing;
        vec2 uv=gl_FragCoord.xy/veilSize;float near=1./max(1.,-vView.z),beat=veilStill>.5?0.:veilClock;
        float moving=1.-smoothstep(0.,.16,turn),stir=max(moving,veilHit);
        vec2 wave=(vec2(vNoise(at*7.+vec3(0.,beat*.9,0.)),vNoise(at*7.+vec3(5.,0.,beat*.8)))-.5);
        vec3 c;
        if(veilKind<.5){
          // Nested outlines: each ring shows the same picture, a little smaller than the last.
          float ring=floor(rim*5.+wave.x*.7);vec2 from=uv-veilCentre;
          c=back(veilCentre+from*(1.+.05*ring+.02)+n.xy*near*.045+wave*near*(.05+.5*stir));
          float line=abs(fract(rim*5.+wave.x*.7)-.5);c*=.97+.13*smoothstep(.4,.5,line);c+=vec3(.02,.03,.035)*pow(rim,3.);
        }else if(veilKind<1.5){
          // A clear skin: strong at the edge, liquid inside.
          vec2 bend=n.xy*near*(.06+.24*rim*rim)+wave*near*(.12+.6*stir);
          c=vec3(back(uv-bend*.94).r,back(uv-bend).g,back(uv-bend*1.06).b);
          c+=vec3(.03,.045,.055)*pow(rim,3.5)+vec3(.35,.5,.6)*pow(max(0.,dot(reflect(-eye,n),normalize(vec3(.3,.8,.5)))),26.)*.22;
        }else if(veilKind<2.5){
          vec2 bend=n.xy*near*(.018+.09*rim*rim+.5*stir)+wave*near*(.015+.6*stir);
          c=back(uv-bend)+vec3(.02,.025,.03)*pow(rim,5.);
        }else{
          // Small cells that open and close, each with its own delay; the line between them stays warm.
          vec3 cell=floor(at*vec3(34.,30.,34.));float pulse=.5+.5*sin(beat*2.3+vHash(cell)*6.283),slip=step(.93,vHash(vec3(floor(beat*7.),cell.y*.2,3.)));
          vec2 bend=n.xy*near*(.03+.2*rim*rim)+vec2(slip*.03,0.)*near*3.+wave*near*(.03+.5*stir);
          c=back(uv-bend);float seam=smoothstep(.36,.5,max(abs(fract(at.y*30.)-.5),abs(fract(at.x*34.)-.5)));
          c=mix(c,c*vec3(1.35,.62,.5)+vec3(.09,.012,.004),(.05+.17*pulse*seam)*(.45+.55*rim)+.3*slip*rim);c+=vec3(.16,.03,.01)*pow(rim,4.)*(.6+.4*pulse);
        }
        // The front itself: thin arcs, blue-white, red for the old one.
        float arc=pow(max(0.,1.-abs(vNoise(at*19.+vec3(0.,-beat*6.,beat*3.))-.5)*9.),3.),spark=stir*arc+smoothstep(.05,0.,turn)*.8*(1.-step(.999,veil));
        c+=(veilKind>2.5?vec3(1.,.24,.08):veilKind<.5?vec3(.45,.78,1.):vec3(.36,.62,1.))*spark*(veilKind>1.5&&veilKind<2.5?.35:.8);
        gl_FragColor=vec4(c,1.);
      }`});
  return m;
}

/** Puts a front into a material that is lit: what the veil has reached is no longer drawn. Once per material. */
export function yields(m: T.Material, u: Uniforms) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey(); m.userData.yields = true;
  m.onBeforeCompile = (shader, renderer) => {
    before.call(m, shader, renderer); Object.assign(shader.uniforms, u);
    shader.fragmentShader = front + shader.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if(veil>0.){vec3 vAt=(veilBody*vec4(-vViewPosition,1.)).xyz;if(veil*1.08-veilFront(vAt)>=0.)discard;}`);
  };
  m.customProgramCacheKey = () => key + '-veil';
}

/** Materials that already carry the air of the world: a copy that keeps their shader must not take it twice. */
export const aired = new WeakSet<T.Material>();
const SKIN = 'veil-skin';
/** A copy of something veiled, without its veil. */
export function bareOf(copy: T.Object3D) { const skins: T.Object3D[] = []; copy.traverse(o => { if (o.name === SKIN) skins.push(o); o.layers.enable(0); }); for (const s of skins) s.removeFromParent(); return copy; }
const inverse = new T.Matrix4(), spot = new T.Vector3();
/** A veil over one body and everything hung on it. */
export class Veil {
  private readonly shared: Shared = {veilBody: {value: new T.Matrix4()}, veil: {value: 0}, veilClock: {value: 0}, veilKind: {value: 0}, veilMiddle: {value: new T.Vector3()}, veilSpan: {value: .78}, veilScene: {value: null}, veilSize: {value: backdrop.size}, veilHit: {value: 0}, veilCentre: {value: new T.Vector2(.5, .5)}, veilStill: {value: 0}};
  private readonly lens = lens(this.shared);
  private readonly skins = new Map<T.Mesh, T.Mesh>();
  private k = 0; private hit = 0;
  constructor(private readonly body: T.Object3D, /** Middle of the body, in its own space. */ private readonly middle = new T.Vector3(0, .35, 0), /** From there to its ends, in metres. */ reach = 1.28) { this.shared.veilMiddle.value = middle; this.shared.veilSpan.value = 1 / reach; }
  /** 0 in full light, 1 hidden. */
  get amount() { return this.k; }
  /** The uniforms a material of this body must share to give way to the front. */
  get uniforms(): Uniforms { return this.shared; }
  /** A blow, or a shot that leaves the shoulder: the picture tears for a moment. */
  strike(power = 1) { this.hit = Math.max(this.hit, power); }
  /** Puts the front at once where it must be. */
  set(k: number) { this.k = k; }
  /** `target` 0 or 1, reached in `seconds`. Returns true while the front travels. */
  update(target: number, dt: number, time: number, kind: VeilKind, seconds = 1.1, still = false) {
    const step = dt / Math.max(.05, seconds), was = this.k;
    this.k = this.k < target ? Math.min(target, this.k + step) : Math.max(target, this.k - step);
    this.hit = Math.max(0, this.hit - dt * 2.4);
    const s = this.shared; s.veil.value = this.k; s.veilClock.value = time; s.veilKind.value = kinds.indexOf(kind); s.veilHit.value = this.k ? Math.min(1, this.hit) : 0; s.veilStill.value = Number(still);
    this.dress(this.k > 0, this.k >= .999);
    return was !== this.k;
  }
  private dress(on: boolean, whole: boolean) {
    if (!on && !this.skins.size) return;
    const found = new Set<T.Mesh>();
    if (on) this.body.traverse(o => { if (o instanceof T.Mesh && o.name !== SKIN && !(o instanceof T.InstancedMesh) && !o.userData.bare) found.add(o); });
    for (const [mesh, skin] of this.skins) if (!found.has(mesh)) { mesh.layers.enable(0); skin.removeFromParent(); this.skins.delete(mesh); }
    for (const mesh of found) {
      let skin = this.skins.get(mesh);
      if (!skin || skin.geometry !== mesh.geometry) {
        skin?.removeFromParent();
        if (mesh instanceof T.SkinnedMesh) { const s = new T.SkinnedMesh(mesh.geometry, this.lens); s.bind(mesh.skeleton, mesh.bindMatrix); s.frustumCulled = false; s.boundingSphere = mesh.boundingSphere; skin = s; } else skin = new T.Mesh(mesh.geometry, this.lens);
        skin.name = SKIN; skin.renderOrder = 6; skin.onBeforeRender = this.before; mesh.add(skin); this.skins.set(mesh, skin);
      }
      // A material that cannot be cut by the front leaves at once, half way.
      const cut = !Array.isArray(mesh.material) && (mesh.material as T.Material).userData.yields === true, solid = cut ? !whole : this.k < .5;
      if (solid) mesh.layers.enable(0); else mesh.layers.disable(0);
      skin.visible = cut || this.k >= .5;
    }
  }
  private readonly before = (renderer: T.WebGLRenderer, _scene: T.Object3D, camera: T.Camera) => {
    const s = this.shared; s.veilScene.value = backdrop.take(renderer);
    s.veilBody.value.multiplyMatrices(inverse.copy(this.body.matrixWorld).invert(), camera.matrixWorld);
    spot.copy(this.middle).applyMatrix4(this.body.matrixWorld).project(camera); s.veilCentre.value.set(spot.x * .5 + .5, spot.y * .5 + .5);
  };
  dispose() { this.dress(false, false); this.lens.dispose(); }
}

/** What a hidden hunter throws leaves the hand unseen, then takes shape on its way. */
export class Reveal {
  private readonly running = new Map<T.Object3D, {veil: Veil; age: number; seconds: number}>();
  start(body: T.Object3D, seconds: number) {
    let veil = body.userData.reveal as Veil | undefined;
    if (!veil) {
      body.updateWorldMatrix(true, true); const box = new T.Box3().setFromObject(body), middle = body.worldToLocal(box.getCenter(new T.Vector3()));
      veil = body.userData.reveal = new Veil(body, middle, Math.max(.08, box.getSize(new T.Vector3()).length() / 2 / Math.max(.01, body.getWorldScale(new T.Vector3()).x)));
      // Several of them share one metal: this one needs its own to be cut by the front.
      const own = new Map<T.Material, T.Material>();
      body.traverse(o => { if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return; const m: T.Material = o.material; let copy = own.get(m); if (!copy) { copy = m.clone(); copy.onBeforeCompile = m.onBeforeCompile; copy.customProgramCacheKey = m.customProgramCacheKey; if (aired.has(m)) aired.add(copy); yields(copy, veil!.uniforms); own.set(m, copy); } o.material = copy; });
    }
    veil.set(1); this.running.set(body, {veil, age: 0, seconds});
  }
  /** True while something is still taking shape: it crackles. */
  showing(body: T.Object3D) { return this.running.has(body); }
  update(dt: number, time: number, kind: VeilKind, still = false) {
    for (const [body, r] of this.running) { r.age += dt; r.veil.set(Math.max(0, 1 - r.age / r.seconds)); r.veil.update(r.veil.amount, 0, time, kind, 1, still); if (!r.veil.amount) this.running.delete(body); }
  }
}
