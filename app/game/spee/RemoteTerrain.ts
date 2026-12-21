import {SolarExcavationView} from './SolarExcavationView';
import * as T from 'three';
import { BODY } from './solar';
import { bodyCameraOffset, bodyFineRelief, bodyHeight, bodyPatch } from './bodyDEM';
import { outcrops, deposits } from './geologicalView';
import { type Site } from './geo';
import { type TerrainModel } from './terrainModel';
import { type SpeeState } from './simulation';
import { profile, surfaceSun } from './worlds';

const {sin,cos,PI}=Math;
const {smoothstep}=T.MathUtils;
const slices=128,rows=124;
const directions=Array.from({length:slices},(_,j)=>{
  const angle=2*PI*j/slices;
  return {x:cos(angle),z:sin(angle)};
});
const radii=Array.from({length:rows+1},(_,i)=>.28*Math.expm1(i*.124));
export const NEAR_SURFACE=35000,FAR_SURFACE=85000;

// One indexed fan covers the eye's near field and extends beyond the
// horizon. No local tile boundary or T junction between successive rings.
function surfaceGeometry(){
  const geometry=new T.BufferGeometry(),indices:number[]=[];
  const point=(i:number,j:number)=>i===0?0:1+(i-1)*slices+j%slices;
  for(let i=1;i<=rows;i++)for(let j=0;j<slices;j++){
    const a=point(i-1,j),b=point(i,j),c=point(i,j+1),d=point(i-1,j+1);
    indices.push(a,c,b);
    if(i>1)indices.push(a,d,c);
  }
  geometry.setIndex(indices);
  const count=1+rows*slices;
  for(const [name,n] of [['position',3],['shade',1]] as const){
    const attr=new T.BufferAttribute(new Float32Array(count*n),n);
    geometry.setAttribute(name,attr.setUsage(T.DynamicDrawUsage));
  }
  return geometry;
}

function regolith(){
  return new T.ShaderMaterial({
    uniforms:{
      sunlight:{value:new T.Vector3()},base:{value:new T.Color()},anchor:{value:new T.Vector3()},
      strata:{value:new T.Vector3()},basis:{value:new T.Matrix3()},haze:{value:new T.Color()},air:{value:0},thermal:{value:false},opacity:{value:1},
      hull:{value:new T.Vector3()},lamp:{value:new T.Vector3()},beam:{value:new T.Vector3()},
    },
    transparent:true,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute float shade;
      varying vec3 local;
      varying float stone;
      void main(){
        local=position; stone=shade;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader:`
      varying vec3 local;
      varying float stone;
      uniform vec3 sunlight,base,haze,anchor,strata,hull,lamp,beam;
      uniform mat3 basis;
      uniform float air,opacity;
      uniform bool thermal;
      // Periodic in body-fixed metres. The CPU removes the large absolute
      // coordinates so grains do not slide at a pole or a change of origin.
      float random(vec3 p){
        p=fract(mod(p,256.)*vec3(.1031,.11369,.13787));
        p+=dot(p,p.yzx+19.19);
        return fract((p.x+p.y)*p.z);
      }
      float grain(vec3 p) {
        vec3 a=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        vec4 n=vec4(random(a),random(a+vec3(1,0,0)),random(a+vec3(0,1,0)),random(a+vec3(1,1,0)));
        a.z+=1.;
        n=mix(n,vec4(random(a),random(a+vec3(1,0,0)),random(a+vec3(0,1,0)),random(a+vec3(1,1,0))),u.z);
        vec2 v=mix(n.xz,n.yw,u.x);
        return mix(v.x,v.y,u.y);
      }
      void main(){
        vec3 ray=local-cameraPosition;
        float range=length(ray);
        vec3 normal=normalize(cross(dFdx(local),dFdy(local)));
        vec3 p=anchor+basis*local;
        float light=dot(normal,sunlight);
        float day=smoothstep(-.17,.23,sunlight.y);
        vec3 geology=strata+basis*local;
        float roughness=1.+.42*(grain(geology/512.)-.5)*(1.-smoothstep(60000.,240000.,range));
        if(range<27000.)roughness+=.44*(grain(geology/64.)-.5)*(1.-smoothstep(7000.,27000.,range));
        if(range<3000.)roughness+=.48*(grain(p*.125)-.5)*(1.-smoothstep(600.,3000.,range));
        if(range<350.)roughness+=.54*(grain(p*2.)-.5)*(1.-smoothstep(60.,350.,range));
        if(range<38.)roughness+=.84*(grain(p*32.)-.5)*(1.-smoothstep(5.,38.,range));
        float indirect=.067+.15*day+.095*air;
        float lit=indirect+1.24*max(0.,light)*day;
        vec3 d=local-lamp;
        lit+=smoothstep(.72,.93,dot(normalize(d),beam))*7./(1.+.13*dot(d,d));
        vec3 occlusion=(local-hull)/vec3(6.,10.,8.);
        lit*=1.-.83*exp(-dot(occlusion,occlusion));
        vec3 albedo=base*roughness*stone;
        vec3 color=albedo*lit*mix(vec3(1.),vec3(1.05,.94,.87),day);
        float dust=air*(1.-exp(-range*.000057));
        color=mix(color,haze*(.035+.8*day),dust);
        if(thermal)color=mix(vec3(.035,.058,.19),vec3(.98,.44,.17),clamp(lit*.61*stone*roughness,0.,1.));
        gl_FragColor=vec4(color,opacity);
        #include <colorspace_fragment>
      }
    `
  });
}

function twilight(){
  return new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{air:{value:0},haze:{value:new T.Color()},sunlight:{value:new T.Vector3()}},
    transparent:true,depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec3 look;
      void main(){
        look=transpose(mat3(viewMatrix))*vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
        gl_Position=vec4(position.xy,.99,1.);
      }
    `,
    fragmentShader:`
      varying vec3 look;
      uniform float air;
      uniform vec3 sunlight,haze;
      void main(){
        vec3 ray=normalize(look);
        float day=smoothstep(-.15,.22,sunlight.y);
        float rim=exp(-abs(ray.y)*5.);
        float glare=pow(max(0.,dot(ray,sunlight)),24.);
        vec3 sky=mix(haze*vec3(.38,.27,.27),haze,rim);
        sky=mix(sky,vec3(.64,.74,.96),.79*glare);
        gl_FragColor=vec4(sky*(.035+.8*day),air*(.38+.62*day));
        #include <colorspace_fragment>
      }
    `
  }));
}

function release(group:T.Group){
  const assets=new Set<T.BufferGeometry|T.Material>();
  group.traverse(o=>{
    if(o instanceof T.Mesh){
      assets.add(o.geometry);
      for(const m of [o.material].flat())assets.add(m);
      if(o instanceof T.InstancedMesh)o.dispose();
    }
  });
  for(const asset of assets)asset.dispose();
  group.clear();
}

export class RemoteTerrain {
  private surface=new T.Mesh(surfaceGeometry(),regolith());
  private cuts=new SolarExcavationView(this.surface.material);
  private revision=-1;
  private sky=twilight();
  private scene=new T.Scene();
  private rocks=new T.Group();
  private sample?:ReturnType<typeof deposits>;
  private site='';
  private lights=new T.Group();
  private sun=new T.DirectionalLight(0xfff9ed,3.2);
  private rim=new T.DirectionalLight(0x9fe0ff,2.7);
  private fill=new T.HemisphereLight(0xc9dfff,0x737289,1.36);
  private last={skip:0,lat:NaN,lon:NaN,x:NaN,z:NaN,id:'',detail:false};
  constructor(){
    this.surface.frustumCulled=this.sky.frustumCulled=false;
    this.sky.renderOrder=-2;
    this.surface.renderOrder=-1;
    this.scene.add(this.sky,this.surface);
    this.lights.add(this.sun,this.rim,this.fill);
    this.rim.position.set(6,9,-8);
  }

  hide(){
    this.cuts.detach();
    this.lights.removeFromParent();
    this.rocks.removeFromParent();
  }

  foreground(scene:T.Scene,s:SpeeState,m:TerrainModel,sun:T.Vector3){
    const agl=s.ship.y-m.height(s.ship.x,s.ship.z);
    const high=smoothstep(agl,30,510);
    if(!this.lights.parent)scene.add(this.lights,this.rocks,this.cuts.root);
    this.sun.position.copy(sun).lerp(new T.Vector3(-5,4,9).normalize(),high);
    this.sun.color.setHex(0xfff9ed).lerp(new T.Color(0xffdcc0),high);
    this.sun.intensity=T.MathUtils.lerp(3.2*smoothstep(sun.y,-.02,.16),2.1,high);
    this.rim.intensity=.12+2.58*high;
    this.fill.intensity=s.thermal?2.1:T.MathUtils.lerp(.65+smoothstep(sun.y,-.12,.18)*.4,1.36,high);
    this.rocks.visible=agl<91;
    if(!this.rocks.visible)return;
    if(this.site!==s.siteId||this.revision!==m.excavation!.revision){
      this.revision=m.excavation!.revision;
      release(this.rocks);
      outcrops(this.rocks,m,m.offworld!);
      this.sample=deposits(this.rocks,m);
      this.site=s.siteId;
    }
    this.sample?.(s.time,s.samples,s.thermal);
  }

  private field(site:Site,x:number,z:number,altitude:number,m?:TerrainModel){
    const id=site.bodyId!,{lat,lon}=site;
    // Collapse the innermost rings below one percent of eye height.
    // The full 360° fan, its outer extent and index buffer stay resident.
    const skip=Math.min(rows-1,Math.floor(Math.log1p(Math.max(0,altitude-40)/30)/.124));
    const prev=this.last;
    if(prev.skip===skip&&prev.lat===lat&&prev.lon===lon&&prev.id===id&&prev.detail===!!m&&Math.abs(prev.x-x)<.4&&Math.abs(prev.z-z)<.4)return;
    this.last={skip,lat,lon,id,x,z,detail:!!m};
    const radius=BODY[id].radius,base=bodyHeight(id,lat,lon);
    const patch=bodyPatch(id,site),fine=bodyFineRelief(id,site)!;
    const u=this.surface.material.uniforms;
    const p=lat*PI/180,l=lon*PI/180;
    u.basis.value.set(-sin(l),cos(p)*cos(l),sin(p)*cos(l),
      cos(l),cos(p)*sin(l),sin(p)*sin(l),0,sin(p),-cos(p));
    const anchor=u.anchor.value.set(0,radius+base,0).applyMatrix3(u.basis.value);
    u.strata.value.set(anchor.x%131072,anchor.y%131072,anchor.z%131072);
    anchor.set(anchor.x%2048,anchor.y%2048,anchor.z%2048);
    const {position,shade}=this.surface.geometry.attributes;
    let index=0;
    for(let i=0;i<=rows-skip;i++){
      const r=i===0?0:radii[i+skip];
      const detail=m?1-smoothstep(r,95,220):0,micro=1-smoothstep(r,1200,4200);
      for(let j=0;j<(i?slices:1);j++){
        const dx=x+r*directions[j].x,dz=z+r*directions[j].z;
        const point=patch(dx,dz);
        const elevation=point.height+(micro?micro*fine(dx,dz):0);
        const height=detail&&m?T.MathUtils.lerp(elevation,m.nativeHeight(dx,dz),detail):elevation;
        const scale=1+smoothstep(r,320,1500)*(base+point.height)/radius;
        position.setXYZ(index,dx*scale,height,dz*scale);
        shade.setX(index++,point.shade);
      }
    }
    this.surface.geometry.setDrawRange(0,3*slices*(2*(rows-skip)-1));
    for(const attr of [position,shade]){
      if(attr instanceof T.BufferAttribute){
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,index*attr.itemSize);
      }
      attr.needsUpdate=true;
    }
  }

  render(renderer:T.WebGLRenderer,c:T.PerspectiveCamera,site:Site,jd:number,height:number,s:SpeeState,m?:TerrainModel){
    const local=!!m;
    this.cuts.update(height<110?m:undefined,s.time);
    this.field(site,c.position.x,c.position.z,height,height<500?m:undefined);
    const id=site.bodyId!,u=this.surface.material.uniforms;
    const air=id==='venus'?1-smoothstep(height,45000,FAR_SURFACE)
      :id==='mars'?(1-smoothstep(height,0,30000))**2:0;
    u.haze.value.set(profile(id).sky);
    const sun=surfaceSun(site,jd);
    u.sunlight.value.copy(sun);
    u.base.value.set(profile(id).ground);
    u.opacity.value=1-smoothstep(height,NEAR_SURFACE,FAR_SURFACE);
    u.air.value=air;
    u.thermal.value=s.thermal;
    u.beam.value.setScalar(0);
    if(local){
      u.hull.value.copy(s.ship);
      if(s.phase==='foot'&&!s.cloak) {
        u.lamp.value.copy(s.player);u.lamp.value.y+=1.2;
        c.getWorldDirection(u.beam.value);
      }
    }else u.hull.value.set(0,height,0);
    this.sky.visible=air>0;
    this.sky.material.uniforms.air.value=air;
    this.sky.material.uniforms.haze.value.copy(u.haze.value);
    this.sky.material.uniforms.sunlight.value.copy(sun);
    const {autoClear}=renderer,{near,far}=c,y=c.position.y;
    try{
      renderer.autoClear=false;
      renderer.clearDepth();
      if(!local)c.position.y+=height+bodyCameraOffset(id,site.lat,site.lon,height)-bodyHeight(id,site.lat,site.lon);
      c.far=2_000_000;
      c.near=local&&height<120?.04:T.MathUtils.clamp(height/400,.04,100);
      c.updateProjectionMatrix();
      // SpaceView parents its camera to the cabin scene, not this pass.
      c.updateMatrixWorld();
      renderer.render(this.scene,c);
    }finally{
      renderer.autoClear=autoClear;
      c.position.y=y;c.near=near;c.far=far;
      c.updateProjectionMatrix();
      c.updateMatrixWorld();
    }
  }

  dispose(){
    this.hide();
    this.cuts.dispose();
    release(this.rocks);
    this.surface.geometry.dispose();this.surface.material.dispose();
    this.sky.geometry.dispose();this.sky.material.dispose();
  }
}
