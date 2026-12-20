import * as T from 'three';
import { Panels } from './models';
import type { PlanetFrame } from './planetFrame';

// Alternate material for the existing articulated model. Keep the original
// materials alive so switching vision never rebuilds or duplicates geometry.
export class PlanetOptics {
  private readonly originals=new Map<T.Mesh,T.Material>();
  private readonly lens:T.ShaderMaterial;
  private active=false;
  constructor(actor:T.Group,wearer:boolean) {
    actor.traverse(mesh=>{
      if(mesh instanceof T.Mesh && mesh.geometry.hasAttribute('color')) this.originals.set(mesh,mesh.material);
    });
    this.lens=new T.ShaderMaterial({
      vertexColors:true,transparent:true,
      uniforms:{heat:{value:wearer?.87:.43},thermal:{value:false},cloak:{value:0},clock:{value:0}},
      vertexShader:`
        varying vec3 tint;
        varying float facing;
        varying vec3 view;
        void main(){
          view=(modelViewMatrix*vec4(position,1.)).xyz;
          facing=clamp(dot(normalize(normalMatrix*normal),normalize(-view)),0.,1.);
          tint=color;
          gl_Position=projectionMatrix*vec4(view,1.);
        }`,
      fragmentShader:`
        varying vec3 tint;
        varying float facing;
        varying vec3 view;
        uniform float heat,cloak,clock;
        uniform bool thermal;
        void main(){
          float edge=pow(1.-facing,2.);
          float light=dot(tint,vec3(.3,.55,.15));
          if(thermal){
            float energy=clamp(heat*(.49+.43*facing)+light*.52,0.,1.);
            vec3 c=mix(vec3(.24,.008,.025),vec3(1.,.154,.019),smoothstep(.15,.55,energy));
            c=mix(c,vec3(1.,1.,.4),smoothstep(.56,1.,energy));
            gl_FragColor=vec4(c,1.);
          }else{
            // Lightweight cloak. A travelling edge glints on the actual
            // silhouette without sampling a second full-screen render.
            float band=fract(view.y*.55+clock*.82+sin(view.x*14.+clock)*.025);
            float glint=1.-smoothstep(.004,.045,abs(band-.46));
            float fringe=.042+.36*edge+.28*glint;
            vec3 c=mix(tint,vec3(.24,.75,.9)+glint*.25,cloak);
            gl_FragColor=vec4(c,mix(1.,fringe,cloak));
          }
          #include <colorspace_fragment>
        }`,
    });
  }

  update(thermal:boolean,cloak:number,time:number) {
    const active=thermal||cloak>0;
    if(active!==this.active){
      this.active=active;
      for(const [mesh,material] of this.originals) mesh.material=active?this.lens:material;
    }
    const u=this.lens.uniforms;
    u.thermal.value=thermal;
    u.cloak.value=cloak;
    u.clock.value=time%1000;
  }

  dispose() {
    this.update(false,0,0);
    this.originals.clear();
    this.lens.dispose();
  }
}

// The chart and numeric telemetry live in the global HUD. The physical
// instrument shows attitude, motion, clearance and gear travel without text.
export class PlanetConsole {
  readonly root=new T.Group();
  private readonly glass=new T.ShaderMaterial({
    uniforms:{pitch:{value:0},heading:{value:0},power:{value:0},clearance:{value:0},gear:{value:0},brake:{value:0}},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=(uv-.5)*vec2(8.,2.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform float pitch,heading,power,clearance,gear,brake;
      const vec3 mint=vec3(.28,.99,.76);
      const vec3 amber=vec3(1.,.36,.068);
      float line(float d,float width){return 1.-smoothstep(width,width+max(.012,fwidth(d)),abs(d));}
      void main(){
        vec2 p=coord;
        vec2 a=abs(p);
        vec3 c=vec3(.004,.014,.025);
        float r=length(p);
        float h=p.y+clamp(pitch*1.73,-.72,.72);
        if(r<.812){
          c=h>0.?vec3(.015,.139,.256):vec3(.18,.062,.025);
          c+=line(h,.012)*mint;
          c+=line(fract(h*3.2)-.5,.022)*.44*step(a.x,.24);
        }
        c+=line(r-.835,.014)*vec3(.3,.71,.76);
        c+=line(a.y,.018)*step(.18,a.x)*step(a.x,1.1)*amber;
        c+=line(r-.075,.017)*amber;
        if(a.x>1.3&&a.x<3.7){
          float t=(a.x-1.3)/2.4;
          float ticks=step(.24,fract(t*12.));
          float amount=p.x<0.?clearance:power;
          vec3 tone=p.x<0.?mix(mint,amber,smoothstep(.71,.95,clearance)):mix(mint,amber,brake);
          if(a.y<.34) c+=tone*ticks*mix(.066,1.,step(t,amount));
          if(p.y<-.56) c+=line(p.y+.66,.033)*mix(.09,1.,step(t,gear))*mint;
          float tick=fract((p.x-heading*2.)*3.);
          if(p.y>.46&&p.y<.75) c+=.38*line(tick-.5,.03)*mint;
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  constructor() {
    this.root.name='planet-console';
    const b=new Panels();
    b.box(0x10212e,0,0,-.046,1.64,.45,.082);
    b.box(0x556676,0,0,-.091,1.71,.31,.12);
    for(const s of [-1,1]){
      b.box(0xb87545,0,s*.22,-.027,1.52,.021,.023);
      b.box(0x67f2e7,s*.79,0,0,.013,.26,.011,true);
      for(let i=0;i<4;i++) b.box(0x8db6bc,s*(.634+.03*i),-.208,-.008,.016,.024,.021);
    }
    const screen=new T.Mesh(new T.PlaneGeometry(1.51,.376),this.glass);
    screen.name='planet-attitude';
    this.root.add(b.build('instrument-frame'),screen);
    this.root.position.set(0,2.214,-1.23);
    this.root.rotation.x=-.312;
  }
  update(f:PlanetFrame,aspect:number,power:number,gear:number,brake:number) {
    this.root.visible=!f.onFoot&&!f.third;
    if(!this.root.visible) return;
    this.root.scale.x=Math.min(1,aspect*.87);
    const u=this.glass.uniforms;
    u.pitch.value=f.pitch;
    u.heading.value=f.heading;
    u.power.value=power;
    u.clearance.value=1-T.MathUtils.smoothstep(f.agl,3,90);
    u.gear.value=gear;
    u.brake.value=brake;
  }
}
