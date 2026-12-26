import * as T from 'three';
import { earthAsset, type Orbit } from './Orbit';
import { BODIES, position } from './solar';
import { SolarMaterials } from './solarMaterials';
import { homeCentre, learnHomeSky } from './starfield';
import { STAR_SYSTEMS } from './starCatalog';
import { voyageFrame, type Voyage } from './voyage';

const rad=Math.PI/180;
const x=new T.Vector3(1,0,0),y=new T.Vector3(0,1,0),z=new T.Vector3(0,0,1);
const air:Record<string,[number,number]>={
  // Approximate scale height in metres and visible scattering tint.
  earth:[8500,0x528eff],mars:[11100,0xef9264],venus:[15900,0xffd890],
  titan:[20000,0xff9a44],jupiter:[27000,0xffd19a],saturn:[59500,0xffe6ba],
  uranus:[27700,0x7afffa],neptune:[19700,0x5ca7ff],triton:[14000,0x97afff],
};

function equatorial(ra:number,dec:number){
  return new T.Vector3(Math.cos(ra*rad)*Math.cos(dec*rad),Math.sin(ra*rad)*Math.cos(dec*rad),Math.sin(dec*rad))
    .applyAxisAngle(x,-23.43928*rad);
}

/** Body-fixed vehicle frame. The camera and the cockpit share a -Z bow. */
export function voyageBasis(v:Pick<Voyage,'forward'|'up'>){
  const back=new T.Vector3().copy(v.forward).normalize().negate();
  const right=new T.Vector3().crossVectors(v.up,back).normalize();
  const vertical=new T.Vector3().crossVectors(back,right);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,vertical,back));
}

function milkyWay(noise:T.Texture){
  // The Milky Way is artistic. Its plane and centre are fixed in J2000,
  // independent of the ship heading, field of view and apparent roll.
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{pole:{value:equatorial(192.85948,27.12825)},core:{value:equatorial(266.4051,-28.9362)},noiseMap:{value:noise}},
    depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec3 sky;
      void main(){
        vec2 halfView=1./vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
        sky=vec3(position.xy*halfView,-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec3 sky;
      uniform vec3 core,pole;
      uniform sampler2D noiseMap;
      float dust(vec3 p){
        vec2 st=(p.xy+vec2(57.,23.)*floor(p.z))/256.;
        return mix(texture2D(noiseMap,st).r,texture2D(noiseMap,st+vec2(57.,23.)/256.).r,smoothstep(0.,1.,fract(p.z)));
      }
      void main(){
        vec3 n=normalize(sky);
        float bulge=pow(max(0.,dot(n,core)),6.);
        float cloud=.46*dust(n*9.)+.27*dust(n*32.)+.17*dust(n*86.)+.10*dust(n*360.);
        float b=abs(dot(n,pole)+(cloud-.5)*.11);
        float band=exp(-b*(9.-5.*bulge))*(.62+1.24*bulge);
        float veil=1.-.86*exp(-b*35.)*smoothstep(.2,.62,cloud);
        vec3 milk=mix(vec3(.065,.108,.17),vec3(.30,.206,.16),bulge);
        vec3 color=vec3(.004,.009,.023)+milk*band*veil*pow(cloud,2.)*2.;
        gl_FragColor=vec4(color,1.);
      }`,
  }));
  quad.frustumCulled=false;
  return quad;
}

function catalogue(){
  const points=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
    uniforms:{ratio:{value:1}},blending:T.AdditiveBlending,transparent:true,depthWrite:false,depthTest:false,
    vertexShader:`
      attribute float mag;
      varying float light;
      uniform float ratio;
      void main(){
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=vec4(p.xy,p.w,p.w);
        light=clamp((7.7-mag)*.165,.12,1.);
        gl_PointSize=(1.68+4.4*light*light)*ratio;
      }`,
    fragmentShader:`
      varying float light;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        vec3 hue=mix(vec3(.54,.77,1.),vec3(1.,.92,.8),light);
        gl_FragColor=vec4(hue,light*(exp(-r*r*5.)+.22*(1.-r)));
      }`,
  }));
  points.frustumCulled=points.visible=false;
  return points;
}

export class VoyageSky {
  private readonly camera=new T.PerspectiveCamera();
  private readonly catalogue=catalogue();
  private readonly background=new T.Scene();
  private readonly dust:ReturnType<typeof milkyWay>;
  private readonly materials=new SolarMaterials(()=>{});
  private readonly clip=new T.Matrix4();
  private readonly bodies;
  private readonly lifecycle=new AbortController();
  private readonly size=new T.Vector2();
  readonly sunlight=new T.Vector3();
  readonly destination=new T.Vector3();
  shadow=1;

  constructor(maps:Orbit['bayMaps']){
    this.dust=milkyWay(maps.noise);
    this.background.add(this.dust,this.catalogue);
    this.bodies=BODIES.map(body=>{
      const [height,airTint]=air[body.id]??[0,0];
      const model=this.materials.create(body,undefined,{clip:this.clip,...maps,scaleHeight:height/body.radius,airTint});
      return {body,model,point:new T.Vector3(),distance:0,pixels:0};
    });
    void this.loadStars();
  }

  private async loadStars(){
    const {signal}=this.lifecycle;
    try{
      const data=await fetch(earthAsset('stars.json'),{signal});
      if(!data.ok)return;
      const stars=(await data.json()).data as [number,number,number][];
      if(signal.aborted)return;
      // The charted systems are drawn with the measured stars: each of them can be reached.
      const total=stars.length+STAR_SYSTEMS.length,xyz=new Float32Array(total*3),mag=new Float32Array(total).fill(2.2);
      stars.forEach(([lum,ra,dec],i)=>{
        equatorial(ra,dec).toArray(xyz,3*i);
        mag[i]=lum;
      });
      learnHomeSky(xyz,mag.subarray(0,stars.length));
      STAR_SYSTEMS.forEach((s,i)=>new T.Vector3().copy(s.centreM!).sub(homeCentre).normalize().toArray(xyz,3*(stars.length+i)));
      this.catalogue.geometry.setAttribute('position',new T.BufferAttribute(xyz,3));
      this.catalogue.geometry.setAttribute('mag',new T.BufferAttribute(mag,1));
      this.catalogue.visible=true;
    }catch{ /* A missing local catalogue does not interrupt flight. */ }
  }

  render(renderer:T.WebGLRenderer,c:T.PerspectiveCamera,v:Voyage,jd:number,time:number){
    const basis=voyageBasis(v),cam=this.camera;
    cam.quaternion.copy(basis).multiply(c.quaternion);
    cam.fov=c.fov;cam.aspect=c.aspect;
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const eye=c.position.clone().applyQuaternion(basis).add(v.position);
    const forward=cam.getWorldDirection(new T.Vector3());
    const tan=Math.tan(c.fov*rad/2);
    const halfView=Math.atan(tan*Math.hypot(c.aspect,1));
    const focal=renderer.getDrawingBufferSize(this.size).y/(2*tan);
    this.catalogue.material.uniforms.ratio.value=renderer.getPixelRatio();
    renderer.autoClear=true;
    renderer.render(this.background,cam);
    renderer.autoClear=false;

    // Subtract the eye in double precision before going to the GPU.
    // Each draw uses its own body radius as the unit of length. This
    // preserves perspective from a metre-scale cockpit out to Pluto.
    const toSun=this.sunlight.copy(eye).negate().normalize();
    const sunDistance=eye.length();
    this.shadow=1;
    const visible=this.bodies.filter(entry=>{
      const {body,point,model}=entry;
      point.copy(position(body.id,jd));
      const delta=model.sphere.position.subVectors(point,eye);
      if(body.id===v.target)this.destination.copy(delta).normalize().transformDirection(cam.matrixWorldInverse);
      const d=entry.distance=delta.length();
      const depth=delta.dot(toSun);
      if(body.id!=='sun'&&depth>0&&depth<sunDistance){
        const impact=Math.sqrt(Math.max(0,d*d-depth*depth))/body.radius;
        this.shadow=Math.min(this.shadow,T.MathUtils.smoothstep(impact,.98,1.02));
      }
      if(d<=body.radius)return false;
      const extent=body.id==='sun'?5:model.sphere.children.length?2.45:1.28;
      entry.pixels=focal*body.radius/d;
      if(entry.pixels<.25&&body.id!=='sun')return false;
      const angular=Math.asin(Math.min(1,extent*body.radius/d));
      if(delta.dot(forward)<d*Math.cos(Math.min(Math.PI,halfView+angular)))return false;
      delta.divideScalar(body.radius);
      return true;
    }).sort((a,b)=>b.distance-a.distance);
    this.sunlight.applyQuaternion(basis.invert());
    for(const {body,model,point,distance,pixels} of visible){
      const d=distance/body.radius;
      cam.near=Math.max(1e-7,(d-1)*.025);
      cam.far=d+7;
      cam.updateProjectionMatrix();
      this.clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
      const {toWorld}=voyageFrame(body.id,jd);
      const orientation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
        new T.Vector3().copy(toWorld(x)),new T.Vector3().copy(toWorld(y)),new T.Vector3().copy(toWorld(z))));
      model.update(point.negate().normalize(),0,time,pixels,undefined,orientation);
      renderer.clearDepth();
      renderer.render(model.sphere,cam);
    }
    this.materials.finishFrame();
  }

  dispose(){
    this.lifecycle.abort();
    for(const node of [this.catalogue,this.dust]){
      node.geometry.dispose();node.material.dispose();
    }
    for(const {model} of this.bodies)model.dispose();
    this.materials.dispose();
    this.background.clear();
  }
}
