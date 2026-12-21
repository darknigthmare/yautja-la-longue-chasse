import * as T from 'three';
import { earthAsset } from './Orbit';
import { BODY, position } from './solar';
import { eclipticToBody, type WorldProfile } from './worlds';

const RAD=Math.PI/180;
const X=new T.Vector3(1,0,0), Y=new T.Vector3(0,1,0), Z=new T.Vector3(0,0,1);

function starField(){
  const stars=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{ratio:{value:1}},
    vertexShader:`
      attribute float mag;
      varying float light;
      uniform float ratio;
      void main(){
        vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);
        gl_Position=vec4(p.xy,p.w,p.w);
        light=clamp((7.5-mag)/6.,.15,1.);
        gl_PointSize=(1.45+3.*light*light)*ratio;
      }`,
    fragmentShader:`
      varying float light;
      void main(){
        vec3 color=mix(vec3(.48,.71,.99),vec3(1.,.92,.8),light);
        gl_FragColor=vec4(color,light*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));
      }`,
  }));
  stars.frustumCulled=stars.visible=false;
  stars.renderOrder=-10;
  return stars;
}

// The same perspective rays as the globe camera. A vacuum profile has no
// atmospheric pass at the limb. The Sun has a physical angular diameter.
function limb(){
  const layer=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{
      sunlight:{value:new T.Vector3()},tint:{value:new T.Color()},atmosphere:{value:0},
      view:{value:new T.Vector2()},shift:{value:0},range:{value:1},solarRadius:{value:0},
    },
    vertexShader:`
      varying vec2 plane;
      varying vec3 sun;
      uniform vec2 view;
      uniform float shift;
      uniform vec3 sunlight;
      void main(){
        plane=(position.xy-vec2(shift,0.))*view;
        sun=mat3(viewMatrix)*sunlight;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec2 plane;
      varying vec3 sun;
      uniform float atmosphere, range, solarRadius;
      uniform vec3 tint;
      void main(){
        vec3 ray=normalize(vec3(plane,-1.));
        float r=range*length(ray.xy);
        float sep=length(cross(ray,sun));
        float aa=max(.00001,fwidth(sep)*.60);
        if(r<1.) discard;
        if(dot(ray,sun)>.0 && sep<solarRadius*10.+aa){
          float core=1.-smoothstep(solarRadius-aa,solarRadius+aa,sep);
          float glow=exp(-sep/max(.0001,solarRadius)*.54);
          gl_FragColor=vec4(1.,.74+.26*core,.4+.58*core,min(1.,core+glow));
          return;
        }
        if(atmosphere<=.0||r>1.15) discard;
        vec3 normal=normalize(vec3(0.,0.,1.)-ray*ray.z);
        float day=smoothstep(-.24,.5,dot(normal,sun));
        float haze=exp(-(r-1.)*92.)*.66 + exp(-(r-1.)*37.)*.34;
        gl_FragColor=vec4(tint,atmosphere*haze*(.23+.77*day));
      }`,
  }));
  layer.frustumCulled=false;
  layer.renderOrder=2;
  return layer;
}

export class BodySky {
  readonly group=new T.Group();
  readonly frame=new T.Quaternion();
  private axes=new T.Matrix4();
  private axesInBody=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
  private stars=starField();
  private layer=limb();
  private pending?:AbortController;
  changed=false;

  constructor(){
    this.group.add(this.stars,this.layer);
  }

  bind(model:WorldProfile){
    if(!this.pending){
      this.pending=new AbortController();
      void this.loadStars(this.pending.signal);
    }
    const u=this.layer.material.uniforms;
    u.atmosphere.value=model.vacuum?0:T.MathUtils.clamp(.12+.1*Math.log10(model.pressure+1),.14,.86);
    u.tint.value.set(model.sky).convertLinearToSRGB().lerp(new T.Color(.7,.82,1),.28);
    this.changed=true;
  }

  private async loadStars(signal:AbortSignal){
    try{
      const response=await fetch(earthAsset('stars.json'),{signal});
      if(!response.ok) return;
      const {data}=await response.json() as {data:[number,number,number][]};
      if(signal.aborted) return;
      const coords=new Float32Array(data.length*3);
      const mags=new Float32Array(data.length);
      const v=new T.Vector3();
      data.forEach(([mag,ra,dec],i)=>{
        v.set(Math.cos(ra*RAD)*Math.cos(dec*RAD),Math.sin(ra*RAD)*Math.cos(dec*RAD),Math.sin(dec*RAD))
          .applyAxisAngle(X,-23.43928*RAD).toArray(coords,i*3);
        mags[i]=mag;
      });
      this.stars.geometry.setAttribute('position',new T.BufferAttribute(coords,3));
      this.stars.geometry.setAttribute('mag',new T.BufferAttribute(mags,1));
      this.stars.visible=this.changed=true;
    } catch { /* The atlas is usable without a background catalogue. */ }
  }

  update(id:string,jd:number,sun:T.Vector3,view:T.Vector2,inset:number,size:T.Vector2,dpr:number,range:number){
    const [x,y,z]=this.axesInBody;
    x.copy(eclipticToBody(id,jd,X));
    y.copy(eclipticToBody(id,jd,Y));
    z.copy(eclipticToBody(id,jd,Z));
    this.frame.setFromRotationMatrix(this.axes.makeBasis(x,y,z));
    this.stars.quaternion.copy(this.frame);
    this.stars.material.uniforms.ratio.value=dpr;
    const u=this.layer.material.uniforms;
    u.sunlight.value.copy(sun);
    u.view.value.copy(view);
    u.shift.value=2*inset/size.x;
    u.range.value=range;
    const p=position(id,jd);
    u.solarRadius.value=BODY.sun.radius/Math.hypot(p.x,p.y,p.z);
    // At low altitude the entire field lies inside the planet's limb.
    const edge=Math.hypot(view.x*(1+u.shift.value),view.y);
    this.layer.visible=range*edge/Math.hypot(1,edge)>1;
    this.changed=false;
  }

  dispose(){
    this.pending?.abort();
    for(const obj of [this.stars,this.layer]){
      obj.material.dispose();
      obj.geometry.dispose();
    }
    this.group.clear();
  }
}
