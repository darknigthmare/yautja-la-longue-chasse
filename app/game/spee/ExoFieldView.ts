import * as T from 'three';
import {techTuning, type TechState, type FieldKind} from './exoTech';
import type {ExoPoint} from './exoTerrain';

function device(kind: FieldKind) {
  const root = new T.Group();
  const color = {pod:0xff9f54, cuffs:0xfb4921, jammer:0xc587ff, ember:0xff7425,
    relay:0x5affea, mist:0x84e7ef, kit:0x84feb0}[kind];
  const air = kind === 'mist' || kind === 'kit';
  const flash = new T.MeshBasicMaterial({color, transparent:true, depthWrite:false,
    side:T.DoubleSide, blending:T.AdditiveBlending, toneMapped:false});
  const effect = new T.Group();
  root.add(effect);
  const ring = (r:number, y:number, width:number) => {
    const m = new T.Mesh(new T.TorusGeometry(r,width,5,32),flash);
    m.rotation.x = Math.PI/2; m.position.y = y; effect.add(m);
  };
  if (kind === 'mist') {
    // Radial falloff avoids an opaque wall around the camera when crossing the cloud.
    const g = new T.PlaneGeometry(2,2);
    const vapour = new T.ShaderMaterial({
      uniforms:{fogTint:{value:new T.Color(color)},opacity:{value:0}},
      vertexShader:`varying vec2 v;void main(){v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;uniform vec3 fogTint;uniform float opacity;
        void main(){vec2 p=v*2.-1.;float a=max(0.,1.-dot(p,p));
        gl_FragColor=vec4(fogTint,a*a*opacity);
        #include <colorspace_fragment>
        }`,
      transparent:true,depthWrite:false,side:T.DoubleSide
    });
    for (let i=0;i<5;i++) {
      const m = new T.Mesh(g,vapour);
      m.rotation.y = Math.PI*i/5; m.scale.y=.25; m.position.y=.12; effect.add(m);
    }
    effect.userData.opacity = vapour.uniforms.opacity;
    flash.dispose();
  } else if (kind === 'kit') {
    ring(1,.05,.01); ring(.94,.1,.004);
  } else if (kind === 'cuffs') {
    ring(.47,.35,.025); ring(.45,.46,.016);
  } else if (kind === 'pod') {
    ring(.35,.25,.012);
    const thorn = new T.ConeGeometry(.055,.36,5).rotateX(.72).translate(0,.27,.39);
    for(let i=0;i<6;i++) {
      const spike = new T.Mesh(thorn,flash);
      spike.rotation.y=i*Math.PI/3; effect.add(spike);
    }
  } else {
    const base = new T.Mesh(new T.CylinderGeometry(.13,.25,.18,8),
      new T.MeshStandardMaterial({color:0x504139,metalness:.65,roughness:.48}));
    base.position.y=.09; root.add(base);
    ring(.15,.16,.011);
    if(kind==='ember') {
      const flame=new T.ConeGeometry(.095,.41,5).translate(0,.36,0);
      for(let i=-1;i<=1;i++) {
        const tongue=new T.Mesh(flame,flash);
        tongue.rotation.z=i*.32; tongue.scale.y=i?.72:1; effect.add(tongue);
      }
    } else if(kind==='relay') {
      const bar = new T.CylinderGeometry(.035,.025,.32,5).translate(0,.35,.09);
      for(let i=0;i<4;i++){
        const cell = new T.Mesh(bar,flash);
        cell.rotation.y=i*Math.PI/2; effect.add(cell);
      }
    } else {
      for(let i=1;i<4;i++) ring(.07*i,.14+.085*i,.009);
    }
  }
  return {root,effect,flash,air};
}

/** One reusable assembly per type, allocated only on first deployment. */
export class ExoFieldView {
  readonly root = new T.Group();
  private pool = new Map<FieldKind,ReturnType<typeof device>>();
  update(tech:TechState, now:number, at:(p:ExoPoint)=>T.Vector3,
    places:ReadonlyMap<string,T.Vector3>, still:boolean) {
    for(const m of this.pool.values()) m.root.visible=false;
    for(const key in tech.field) {
      const kind=key as FieldKind, q=tech.field[kind]!;
      let m=this.pool.get(kind);
      if(!m){ m=device(kind); this.pool.set(kind,m); this.root.add(m.root); }
      const {root,effect,flash}=m;
      root.visible=true;
      root.position.copy((q.id && places.get(q.id)) || at(q));
      const age=Math.max(0,now-q.from), p=T.MathUtils.clamp(age/(q.until-q.from),0,1);
      const pulse=still?0:Math.sin(age*(kind==='ember'?.46:.13));
      if(kind==='mist'){
        effect.scale.setScalar(techTuning.field.fogRadius*(still?1:.4+.6*Math.min(1,p*4)));
        effect.userData.opacity.value=.37*(1-p);
        effect.rotation.y=still?0:p*.58;
      } else if(m.air) {
        effect.scale.setScalar(still?1:1+3*p); flash.opacity=1-p;
      } else {
        effect.scale.y=kind==='relay'?.32+.68*(q.energy??0)/48:kind==='ember'?1+.17*pulse:1;
        if(kind==='jammer')effect.position.y=.04*pulse;
        flash.opacity=.82+.17*pulse;
      }
    }
  }
}
