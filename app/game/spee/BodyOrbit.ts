import * as T from 'three';
import { type Site, type GeoPoint, wrapLongitude } from './geo';
import { BODY, J2000, position, rotation } from './solar';
import { SolarMaterials } from './solarMaterials';
import { SolarLabels, type Marker } from './solarLabels';
import { WORLD_SITES, SOLID_IDS, bodyId, profile, worldSun } from './worlds';
import { approachHeight } from './simulation';
import { BodySky } from './bodySky';
import {bodyCameraOffset,bodyHeight,demIterations,hasBodyDEM} from './bodyDEM';

const RAD = Math.PI / 180;
const FOV = Math.tan(43 * RAD / 2);
const INITIAL = 2.35;
const BALL = new T.Sphere(new T.Vector3(),1);
type Surface = ReturnType<SolarMaterials['create']>;

export function bodyNormal(point: Pick<GeoPoint,'lat'|'lon'>, out=new T.Vector3()){
  const lat=point.lat*RAD,lon=point.lon*RAD;
  return out.set(Math.cos(lat)*Math.cos(lon),Math.cos(lat)*Math.sin(lon),Math.sin(lat));
}

/** Inverse projection in the body-fixed unit sphere. East is positive. */
export function surfacePoint(ray:T.Ray,world?:string):GeoPoint|null {
  const hit=ray.intersectSphere(BALL,new T.Vector3());
  if(!hit) return null;
  if(world&&hasBodyDEM(world)){
    // Mirror demDepth() in solarMaterials, including the grazing-angle fade.
    const nearest=ray.at(-ray.origin.dot(ray.direction),new T.Vector3());
    const radial2=nearest.lengthSq();
    const weight=1-T.MathUtils.smoothstep(radial2,.93,.99);
    // When the eye lies below the nominal radius, intersectSphere
    // returns the far side. Start on the near side as in the shader.
    hit.copy(nearest).addScaledVector(ray.direction,-Math.sqrt(Math.max(0,1-radial2)));
    for(let i=0;i<demIterations(world);i++){
      const lat=Math.atan2(hit.z,Math.hypot(hit.x,hit.y))/RAD;
      const lon=Math.atan2(hit.y,hit.x)/RAD;
      const r=1+weight*bodyHeight(world,lat,lon)/BODY[world].radius;
      hit.copy(nearest).addScaledVector(ray.direction,-Math.sqrt(Math.max(0,r*r-radial2)));
    }
  }
  const rho=Math.hypot(hit.x,hit.y);
  return {lat:Math.atan2(hit.z,rho)/RAD,lon:rho<1e-10?0:wrapLongitude(Math.atan2(hit.y,hit.x)/RAD),altitude:0};
}

type Pin={point:GeoPoint;name:string;id:string;normal:T.Vector3};
function pin(point:GeoPoint,name:string,id:string):Pin {
  return {point,name,id,normal:bodyNormal(point)};
}

export class BodyOrbit {
  private scene=new T.Scene();
  private camera=new T.PerspectiveCamera(43,1,1e-5,1e6);
  private sky=new BodySky();
  private labels=new SolarLabels();
  private surfaces=new SolarMaterials(()=>{this.dirty=true;});
  private globe?:Surface;
  private host?:Surface;
  private world='';
  private radius=1;
  private selected?:Pin;
  private sites:Pin[]=[];
  private canvas:HTMLCanvasElement;
  private pending=new AbortController();
  private touches=new Map<number,T.Vector2>();
  private press:T.Vector2|null=null;
  private enabled=true;
  private locked=false;
  private dirty=true;
  private disposed=false;
  private lat=0;
  private lon=0;
  private targetLat=0;
  private targetLon=0;
  private height=0;
  private desired=0;
  private date=J2000;
  private size=new T.Vector2();
  private halfView=FOV;
  private inset=0;
  private normal=new T.Vector3();
  private north=new T.Vector3();
  private east=new T.Vector3();
  private axes=new T.Matrix4();
  private projected=new T.Vector3();
  private pointerRay=new T.Raycaster();
  private sun=new T.Vector3();

  constructor(private renderer:T.WebGLRenderer,private onSelect:(point:GeoPoint)=>void){
    this.canvas=renderer.domElement;
    this.scene.background=new T.Color(0x020811);
    this.scene.add(this.sky.group,this.labels.mesh);
    const options={signal:this.pending.signal};
    this.canvas.addEventListener('pointerdown',this.down,options);
    this.canvas.addEventListener('pointermove',this.move,options);
    this.canvas.addEventListener('pointerup',this.up,options);
    this.canvas.addEventListener('pointercancel',this.cancel,options);
    this.canvas.addEventListener('lostpointercapture',this.cancel,options);
    this.canvas.addEventListener('wheel',this.wheel,{...options,passive:false});
  }

  get altitude(){return this.height;}

  setActive(enabled:boolean){
    if(enabled!==this.enabled) this.dirty=true;
    this.enabled=enabled;
    if(!enabled) this.release();
  }

  private removeWorld(){
    for(const obj of [this.globe,this.host]){
      if(!obj) continue;
      obj.sphere.removeFromParent();
      obj.dispose();
    }
    this.globe=this.host=undefined;
  }

  focus(site:Site){
    const id=bodyId(site);
    if(this.disposed||!SOLID_IDS.includes(id)) return;
    if(id!==this.world){
      this.release();
      this.removeWorld();
      const body=BODY[id], model=profile(id);
      this.world=id;
      this.radius=body.radius;
      this.lat=site.lat;
      this.lon=site.lon;
      this.desired=this.height=INITIAL*body.radius;
      this.globe=this.surfaces.create(body,model.vacuum?0:.32);
      this.globe.sphere.material.transparent=true;
      this.scene.add(this.globe.sphere);
      this.sky.bind(model);
      if(body.kind==='moon'&&body.parent){
        this.host=this.surfaces.create(BODY[body.parent]);
        this.scene.add(this.host.sphere);
      }
      this.sites=WORLD_SITES.filter(s=>bodyId(s)===id).map(s=>pin(s,s.name,s.id));
    }
    this.aim(site);
  }

  private aim(point:GeoPoint){
    const n=bodyNormal(point);
    const probe={lat:point.lat,lon:point.lon,altitude:0};
    this.selected=this.sites.find(p=>p.normal.distanceToSquared(n)<1e-18)??pin(probe,'Cible','@pin');
    this.targetLat=point.lat;
    this.targetLon=point.lon;
    this.dirty=true;
  }

  zoom(factor:number){
    if(!this.enabled||this.locked||!Number.isFinite(factor)||factor<=0||!this.world) return;
    this.desired=T.MathUtils.clamp(this.desired*factor,Math.max(100,.026*this.radius),6*this.radius);
  }

  rotate(dx:number,dy:number){
    if(!this.enabled||this.locked||!Number.isFinite(dx)||!Number.isFinite(dy)) return;
    this.targetLon=wrapLongitude(this.targetLon+dx/RAD);
    this.targetLat=T.MathUtils.clamp(this.targetLat+dy/RAD,-90,90);
  }

  private release(){
    for(const id of this.touches.keys()) if(this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id);
    this.touches.clear();
    this.press=null;
  }

  private down=(e:PointerEvent)=>{
    if(!this.enabled||!this.world||this.locked||e.button!==0||this.touches.size===2) return;
    const pos=new T.Vector2(e.clientX,e.clientY);
    this.touches.set(e.pointerId,pos);
    this.press=this.touches.size===1?pos.clone():null;
    this.canvas.setPointerCapture(e.pointerId);
  };

  private move=(e:PointerEvent)=>{
    const from=this.touches.get(e.pointerId);
    if(!from) return;
    const to=new T.Vector2(e.clientX,e.clientY);
    if(this.touches.size===2){
      const other=[...this.touches.values()].find(p=>p!==from)!;
      this.zoom(from.distanceTo(other)/Math.max(1,to.distanceTo(other)));
    }else{
      if(this.press&&this.press.distanceTo(to)>5) this.press=null;
      const rate=2*this.halfView*this.height/(this.radius*Math.max(1,this.canvas.clientHeight));
      this.rotate((from.x-to.x)*rate/Math.max(.24,Math.cos(this.lat*RAD)),(to.y-from.y)*rate);
    }
    from.copy(to);
  };

  private cancel=(e:PointerEvent)=>{
    this.touches.delete(e.pointerId);
    this.press=null;
  };

  private up=(e:PointerEvent)=>{
    if(!this.touches.has(e.pointerId)) return;
    const tap=this.press;
    this.cancel(e);
    if(!tap||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>5) return;
    const box=this.canvas.getBoundingClientRect();
    const u=(e.clientX-box.left)/box.width, v=(e.clientY-box.top)/box.height;
    const hit=this.labels.pick(u*this.size.x,v*this.size.y);
    const label=hit===this.selected?.id?this.selected:this.sites.find(s=>s.id===hit);
    this.pointerRay.setFromCamera(new T.Vector2(2*u-1,1-2*v),this.camera);
    const point=label?.point??surfacePoint(this.pointerRay.ray,this.world);
    if(point){this.aim(point);this.onSelect(point);}
  };

  private wheel=(e:WheelEvent)=>{
    if(!this.enabled||!this.world||this.locked) return;
    e.preventDefault();
    this.zoom(Math.exp(T.MathUtils.clamp(e.deltaY*(e.deltaMode?.035:.0012),-.55,.55)));
  };

  private orient(pursuit?:T.PerspectiveCamera){
    const {x:w,y:h}=this.size;
    const altitude=(this.height+bodyCameraOffset(this.world,this.lat,this.lon,this.height))/this.radius;
    const aspect=w/h;
    this.halfView=pursuit?Math.tan(pursuit.fov*RAD/2):FOV*Math.max(1,h/(w-2*this.inset));
    this.camera.fov=2*Math.atan(this.halfView)/RAD;
    this.camera.near=Math.max(.00001,.12*altitude);
    this.camera.setViewOffset(w,h,-this.inset,0,w,h);
    const up=bodyNormal({lat:this.lat,lon:this.lon},this.normal);
    const east=this.east.set(-Math.sin(this.lon*RAD),Math.cos(this.lon*RAD),0);
    this.north.crossVectors(up,east);
    this.camera.quaternion.setFromRotationMatrix(this.axes.makeBasis(east,this.north,up));
    if(pursuit){
      this.camera.rotateX(Math.PI/2);
      this.camera.quaternion.multiply(pursuit.quaternion);
    }
    this.camera.position.copy(up).multiplyScalar(1+altitude);
    this.camera.updateMatrixWorld();
    return new T.Vector2(this.halfView*aspect,this.halfView);
  }

  private markers(){
    const {x:w,y:h}=this.size;
    const markers:Marker[]=[];
    const visible=this.selected?.id==='@pin'?[this.selected,...this.sites]:this.sites;
    for(const {normal,id,name,point:location} of visible){
      this.projected.copy(normal);
      if(hasBodyDEM(this.world)){
        const eye=this.camera.position;
        const relief=bodyHeight(this.world,location.lat,location.lon)/this.radius;
        const radius=1+relief;
        this.projected.multiplyScalar(radius);
        const radial2=radius**2*(eye.lengthSq()-normal.dot(eye)**2)/Math.max(1e-12,this.projected.distanceToSquared(eye));
        const weight=1-T.MathUtils.smoothstep(radial2,.93,.99);
        this.projected.copy(normal).multiplyScalar(1+weight*relief);
      }
      if(normal.dot(this.camera.position)<=this.projected.length())continue;
      const point=this.projected.project(this.camera);
      if(Math.abs(point.x)>1||Math.abs(point.y)>1) continue;
      const color=id===this.selected?.id?'#96ffee':'#ffdd9e';
      markers.push({body:{id,name,color,kind:'site'},x:(point.x+1)*w/2,y:(1-point.y)*h/2,depth:point.z,radius:0});
    }
    this.labels.draw(markers,w,h,this.renderer.getPixelRatio(),this.selected?.id??null);
  }

  private place(site:Site,altitude:number,jd:number){
    this.height=altitude;
    this.lat=this.targetLat=site.lat;
    this.lon=this.targetLon=site.lon;
    this.inset=0;
    this.date=jd;
  }

  private resize(){
    const w=this.size.x,h=this.size.y;
    this.renderer.getSize(this.size);
    if(!this.size.x||!this.size.y) return false;
    if(w!==this.size.x||h!==this.size.y) this.dirty=true;
    return true;
  }

  render(dt:number,altitude:number|undefined,site:Site,jd:number,pursuit?:T.PerspectiveCamera,skipSurface=false){
    if(this.disposed||!this.resize()) return;
    if(bodyId(site)!==this.world) this.focus(site);
    if(!this.globe||bodyId(site)!==this.world) return;
    const free=altitude===undefined;
    this.globe.sphere.visible=!skipSurface;
    if(!free){
      if(!this.locked){ this.release();this.desired=this.radius*INITIAL; }
      this.place(site,altitude,jd);
    }else{
      const idle=Math.abs(this.targetLat-this.lat)<1e-6&&Math.abs(wrapLongitude(this.targetLon-this.lon))<1e-6&&
        Math.abs(this.desired-this.height)<.01;
      if(idle&&!this.dirty&&!this.locked&&jd===this.date&&!this.sky.changed) return;
      const ease=1-Math.exp(-9*T.MathUtils.clamp(dt,0,.1));
      this.lat+=(this.targetLat-this.lat)*ease;
      this.lon+=wrapLongitude(this.targetLon-this.lon)*ease;
      this.height+=(this.desired-this.height)*ease;
      this.inset=this.size.x>=970?158:this.size.x>=520&&this.size.x>this.size.y?108:0;
      this.date=jd;
    }
    this.dirty=false;
    this.locked=!free;
    const view=this.orient(pursuit);
    this.sun.copy(worldSun(this.world,jd));
    this.globe.update(this.sun,0,0,this.size.y/(2*this.halfView*this.height/this.radius));
    const cameraRange=this.camera.position.length();
    this.sky.update(this.world,jd,this.sun,view,this.inset,this.size,this.renderer.getPixelRatio(),cameraRange);
    if(this.host){
      const id=BODY[this.world].parent!;
      const planet=this.host.sphere;
      planet.position.copy(position(id,jd)).sub(position(this.world,jd)).applyQuaternion(this.sky.frame).divideScalar(this.radius);
      planet.scale.setScalar(BODY[id].radius/this.radius);
      const light=this.normal.copy(position(id,jd)).negate().normalize();
      const pixels=planet.scale.x/planet.position.length()*this.size.y/(2*this.halfView);
      this.host.update(light,rotation(id,jd),0,pixels);
      planet.quaternion.premultiply(this.sky.frame);
      planet.material.uniforms.pole.value.applyQuaternion(this.sky.frame);
      planet.material.uniforms.sunlight.value.applyQuaternion(this.sky.frame);
    }
    if(free) this.markers();
    else this.labels.mesh.visible=false;
    this.renderer.render(this.scene,this.camera);
    this.surfaces.finishFrame();
  }

  // Draw the same georeferenced surface over the first terrain frames, then
  // fade it out. No cloud layer is invented on a vacuum world.
  renderTransition(altitude:number,site:Site,jd=this.date,maxCoverage=1,pursuit?:T.PerspectiveCamera){
    if(this.disposed) return;
    const id=bodyId(site);
    const boundary=approachHeight(id);
    if(altitude<=boundary*.48||!this.resize()) return;
    if(id!==this.world) this.focus(site);
    if(!this.globe||id!==this.world) return;
    this.place(site,altitude,jd);
    this.orient(pursuit);
    const pixels=this.size.y*this.radius/(2*this.halfView*this.height);
    this.globe.update(this.sun.copy(worldSun(id,jd)),0,0,pixels);
    const {sphere}=this.globe, material=sphere.material;
    sphere.visible=true;
    const autoClear=this.renderer.autoClear;
    material.uniforms.coverage.value=Math.min(Math.max(0,maxCoverage),T.MathUtils.smoothstep(altitude,.48*boundary,.98*boundary));
    material.depthTest=material.depthWrite=false;
    try{
      this.renderer.autoClear=false;
      this.renderer.render(sphere,this.camera);
    }finally{
      this.renderer.autoClear=autoClear;
      material.uniforms.coverage.value=1;
      material.depthTest=material.depthWrite=true;
    }
    this.surfaces.finishFrame();
  }

  dispose(){
    if(this.disposed) return;
    this.disposed=true;
    this.pending.abort();
    this.release();
    this.removeWorld();
    this.sky.dispose();
    this.labels.dispose();
    this.surfaces.dispose();
    this.scene.clear();
  }
}
