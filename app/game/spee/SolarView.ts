import * as T from 'three';
import { earthAsset } from './Orbit';
import { AU, BODIES, BODY, orbitPath, position, rotation, type SolarBody } from './solar';
import { SolarLabels, type Marker } from './solarLabels';
import { SolarMaterials, tint } from './solarMaterials';
import { SolarFleet } from './solarFleet';

const RAD = Math.PI/180;
const FOV = 43;
const HOME_DISTANCE = 90*AU;
const HOME_AZIMUTH = 1.08, HOME_ELEVATION = .69;
const X = new T.Vector3(1,0,0);

function initialDistance(body:SolarBody) {
  return body.radius * (body.id==='saturn'?6.4:body.id==='uranus'||body.id==='neptune'?5.8:3.98);
}

// World positions stay in binary64 metres. Every frame the GPU gets a single
// similarity transform, centered at the tracked body, with camera distance 1.
export function relativePosition(point:T.Vector3Like, origin:T.Vector3Like, distance:number, out=new T.Vector3()) {
  return out.subVectors(point,origin).divideScalar(distance);
}

function trajectory(body:SolarBody){
  const orbit=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({
    color:tint(body.id),transparent:true,opacity:.32,depthWrite:false,
  }));
  let epoch=NaN;
  function refresh(jd:number) {
    if(!body.parent||Math.abs(jd-epoch)<(body.id==='moon'?.25:30)) return;
    epoch=jd;
    const center=position(body.parent,jd);
    // Keep satellite paths parent-relative so a change of epoch translates
    // them with their planet, including during time acceleration.
    const path=orbitPath(body.id,jd,body.kind==='moon'?128:384);
    const points=path.map(p=>relativePosition(p,center,body.distance));
    orbit.geometry.setFromPoints(points);
    orbit.geometry.computeBoundingSphere();
  }
  return {orbit,refresh};
}

function stellarField(){
  const stars=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
    uniforms:{ratio:{value:1}},
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute float mag;
      varying float light;
      uniform float ratio;
      void main(){
        vec4 projected=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=vec4(projected.xy,projected.w,projected.w);
        light=clamp((7.5-mag)/6.,.15,1.);
        gl_PointSize=(1.45+3.*light*light)*ratio;
      }`,
    fragmentShader:`
      varying float light;
      void main(){
        vec3 tone=mix(vec3(.48,.71,.99),vec3(1.,.92,.8),light);
        gl_FragColor=vec4(tone,light*(1.-smoothstep(.0,.5,length(gl_PointCoord-.5))));
      }`,
  }));
  stars.renderOrder=-10;
  stars.frustumCulled=stars.visible=false;
  return stars;
}

function corona(){
  return new T.Mesh(new T.PlaneGeometry(6,6),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 plane;
      void main(){
        plane=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 plane;
      void main(){
        float d=max(0.,length(plane)-1.);
        float rays=sin(atan(plane.y,plane.x)*78.)*.06;
        float brightness=exp(-d*13.)*.63+exp(-d*2.7)*(.42+rays);
        gl_FragColor=vec4(1.,.48,.13,brightness);
      }`,
  }));
}

// A faint illustrative belt. It has no catalog IDs or selectable objects.
function asteroidBelt() {
  let seed=127;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const coords=new Float32Array(12_000*3);
  for(let i=0;i<coords.length;i+=3){
    const phi=2*Math.PI*random();
    const r=2.06+1.24*random();
    coords[i]=r*Math.cos(phi);
    coords[i+1]=r*Math.sin(phi);
    coords[i+2]=.44*(random()-.5);
  }
  const geo=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(coords,3));
  return new T.Points(geo,new T.PointsMaterial({
    color:0xb1a28e,transparent:true,opacity:.38,size:.9,sizeAttenuation:false,depthWrite:false,
  }));
}

export class SolarView {
  private scene=new T.Scene();
  private camera=new T.PerspectiveCamera(FOV,1,.001,1e11);
  private dirty=true;
  private previousJD=NaN;
  private materials=new SolarMaterials(()=>{this.dirty=true;});
  private labels=new SolarLabels();
  private fleet=new SolarFleet();
  private tracked:SolarFleet['entries'][number]|null=null;
  private pivot=new T.Vector3();
  private stars=stellarField();
  private halo=corona();
  private belt=asteroidBelt();
  private objects=BODIES.map(body=>({
    body,place:new T.Vector3(),...trajectory(body),...this.materials.create(body),
  }));
  private centers=new Map(this.objects.map(({body,place})=>[body.id,place]));
  private canvas: HTMLCanvasElement;
  private lifecycle=new AbortController();
  private pointers=new Map<number,T.Vector2>();
  private start:T.Vector2|null=null;
  private selected:string|null=null;
  private orient=false;
  private enabled=true;
  private disposed=false;
  private range=HOME_DISTANCE;
  private desired=HOME_DISTANCE;
  private yaw=HOME_AZIMUTH;
  private pitch=HOME_ELEVATION;
  private aspectScale=1;
  private focal=1;
  private size=new T.Vector2();
  private elapsed=0;
  private project=new T.Vector3();
  private dir=new T.Vector3();

  constructor(private renderer:T.WebGLRenderer, private onSelect:(id:string)=>void){
    this.canvas=renderer.domElement;
    this.camera.up.set(0,0,1);
    this.scene.background=new T.Color(0x020812);
    this.scene.add(this.stars,this.labels.mesh,this.halo,this.belt,this.fleet.root);
    for(const obj of this.objects) this.scene.add(obj.sphere,obj.orbit);
    const options={signal:this.lifecycle.signal};
    this.canvas.addEventListener('pointerdown',this.down,options);
    this.canvas.addEventListener('pointermove',this.move,options);
    this.canvas.addEventListener('pointerup',this.up,options);
    this.canvas.addEventListener('pointercancel',this.cancel,options);
    this.canvas.addEventListener('lostpointercapture',this.cancel,options);
    this.canvas.addEventListener('wheel',this.wheel,{...options,passive:false});
    void this.loadStars();
  }

  get target(){return this.selected;}
  get orbiter(){return this.tracked?.body.name??null;}
  get distance(){return this.range;}
  get scale(){return this.range/this.focal;}
  get inspecting(){return this.selected!==null && this.range < 24*BODY[this.selected].radius;}

  private async loadStars(){
    try{
      const data=await fetch(earthAsset('stars.json'),{signal:this.lifecycle.signal});
      if(!data.ok) return;
      const stars=(await data.json()).data as [number,number,number][];
      if(this.disposed) return;
      const xyz=new Float32Array(stars.length*3);
      const mag=new Float32Array(stars.length);
      const v=new T.Vector3();
      stars.forEach(([lum,ra,dec],i)=>{
        // Catalogue coordinates are equatorial. Convert into ecliptic J2000.
        v.set(Math.cos(ra*RAD)*Math.cos(dec*RAD),Math.sin(ra*RAD)*Math.cos(dec*RAD),Math.sin(dec*RAD))
          .applyAxisAngle(X,-23.43928*RAD).toArray(xyz,3*i);
        mag[i]=lum;
      });
      this.stars.geometry.setAttribute('position',new T.BufferAttribute(xyz,3));
      this.stars.geometry.setAttribute('mag',new T.BufferAttribute(mag,1));
      this.stars.visible=true;
      this.dirty=true;
    } catch { /* A missing star catalogue does not block the trajectories. */ }
  }

  setActive(enabled:boolean){
    if(enabled!==this.enabled) this.dirty=true;
    this.enabled=enabled;
    if(!enabled) this.release();
  }

  home(){
    this.dirty=true;
    this.tracked=null;
    this.selected=null;
    this.yaw=HOME_AZIMUTH;this.pitch=HOME_ELEVATION;
    this.desired=HOME_DISTANCE*this.aspectScale;
    // Do not fly the camera through the solar surface when changing origin.
    this.range=Math.max(this.range,BODY.sun.radius*5);
    this.orient=false;
  }

  focus(id:string){
    this.dirty=true;
    const craft=this.fleet.entries.find(obj=>obj.body.id===id);
    if(craft&&this.tracked!==craft){
      this.selected='earth';
      this.tracked=craft;
      this.desired=this.range=craft.body.width*2.35*this.aspectScale;
      this.yaw=-.48;
      this.pitch=.92;
      this.orient=false;
      return;
    }
    if(craft) id='earth';
    if(!this.centers.has(id)) return;
    this.tracked=null;
    this.selected=id;
    const body=BODY[id];
    this.desired=initialDistance(body)*this.aspectScale;
    this.range=Math.max(this.range,this.desired);
    this.orient=true;
  }

  zoom(factor:number){
    if(!this.enabled||!Number.isFinite(factor)||factor<=0) return;
    if(this.tracked){
      const width=this.tracked.body.width;
      if(this.desired*factor>width*65) this.focus('earth');
      else this.desired=Math.max(width*.9,this.desired*factor);
      return;
    }
    const body=BODY[this.selected??'sun'];
    this.desired=T.MathUtils.clamp(this.desired*factor,body.radius*1.5,440*AU);
  }

  rotate(dx:number,dy:number){
    if(!this.enabled||!Number.isFinite(dx)||!Number.isFinite(dy)||(!dx&&!dy)) return;
    this.dirty=true;
    this.orient=false;
    this.yaw+=dx;
    this.pitch=T.MathUtils.clamp(this.pitch+dy,-1.553,1.553);
  }

  private wheel=(e:WheelEvent)=>{
    if(!this.enabled) return;
    e.preventDefault();
    this.zoom(Math.exp(T.MathUtils.clamp(e.deltaY*(e.deltaMode?.059:.0019),-.75,.75)));
  };
  private down=(e:PointerEvent)=>{
    if(!this.enabled||e.button!==0||this.pointers.size>=2) return;
    const p=new T.Vector2(e.clientX,e.clientY);
    this.pointers.set(e.pointerId,p);
    this.start=this.pointers.size===1?p.clone():null;
    this.canvas.setPointerCapture(e.pointerId);
  };
  private move=(e:PointerEvent)=>{
    const from=this.pointers.get(e.pointerId);
    if(!from) return;
    const to=new T.Vector2(e.clientX,e.clientY);
    if(this.pointers.size===2){
      const other=[...this.pointers.values()].find(p=>p!==from)!;
      this.zoom(from.distanceTo(other)/Math.max(1,to.distanceTo(other)));
    } else {
      if(this.start&&this.start.distanceTo(to)>5) this.start=null;
      const rate=Math.PI/Math.max(300,Math.min(this.size.x,this.size.y));
      this.rotate((from.x-to.x)*rate,(to.y-from.y)*rate);
    }
    from.copy(to);
  };
  private cancel=(e:PointerEvent)=>{
    this.pointers.delete(e.pointerId);this.start=null;
  };
  private up=(e:PointerEvent)=>{
    if(!this.pointers.has(e.pointerId)) return;
    const tap=this.start;
    this.cancel(e);
    if(!tap||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>5) return;
    const rect=this.canvas.getBoundingClientRect();
    const id=this.labels.pick((e.clientX-rect.left)*this.size.x/rect.width,(e.clientY-rect.top)*this.size.y/rect.height);
    if(id){ this.focus(id);this.onSelect(this.selected!); }
  };
  private release(){
    for(const id of this.pointers.keys()) if(this.canvas.hasPointerCapture(id)) this.canvas.releasePointerCapture(id);
    this.pointers.clear();this.start=null;
  }

  private resize(){
    const w=this.size.x,h=this.size.y;
    this.renderer.getSize(this.size);
    if(!this.size.x||!this.size.y) return false;
    if(w!==this.size.x||h!==this.size.y){
      this.dirty=true;
      const {x:width,y:height}=this.size;
      const inset=width>=970?158:0;
      const fit=Math.max(1,height/(width-2*inset));
      this.desired*=fit/this.aspectScale;
      this.range*=fit/this.aspectScale;
      this.aspectScale=fit;
      this.focal=height/(2*Math.tan(FOV*RAD/2));
      this.camera.setViewOffset(width,height,-inset,-12,width,height);
    }
    return true;
  }

  render(dt:number,jd:number){
    if(this.disposed||!Number.isFinite(jd)||!this.resize()) return;
    // At fixed simulation time the view is static except for the solar
    // photosphere. Invalidate on every input, texture arrival and re-entry.
    if(!this.dirty&&jd===this.previousJD&&this.range===this.desired&&this.selected!=='sun') return;
    this.dirty=false;
    this.previousJD=jd;
    const elapsed=T.MathUtils.clamp(dt,0,.1);
    this.elapsed+=elapsed;
    for(const {body,place} of this.objects) place.copy(position(body.id,jd));
    const earth=this.centers.get('earth')!;
    this.fleet.root.visible=this.selected==='earth'&&this.range<100*BODY.earth.radius;
    if(this.selected==='earth') this.fleet.update(jd,earth);
    const origin=this.pivot.copy(this.centers.get(this.selected??'sun')!);
    if(this.tracked) origin.add(this.tracked.offset);
    if(this.orient){
      this.yaw=origin.lengthSq()?Math.atan2(-origin.y,-origin.x)+.69:HOME_AZIMUTH;
      this.pitch=.31;
      if(this.selected==='earth'){
        // The initial viewpoint shows the station on the near side or at
        // the limb, without altering its orbital position or the Sun.
        const radial=this.project.copy(this.fleet.entries[0].offset).normalize();
        this.dir.set(Math.cos(this.yaw)*Math.cos(this.pitch),Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch));
        const dot=this.dir.dot(radial);
        if(dot<.15){
          this.dir.addScaledVector(radial,.15-dot).normalize();
          this.yaw=Math.atan2(this.dir.y,this.dir.x);
          this.pitch=Math.asin(this.dir.z);
        }
      }
      if(this.selected==='moon'){
        const face=rotation('moon',jd);
        const angle=Math.atan2(Math.sin(this.yaw-face),Math.cos(this.yaw-face));
        this.yaw=face+T.MathUtils.clamp(angle,-.48,.48);
        this.pitch=.06;
      }
      this.orient=false;
    }
    const error=Math.log(this.desired/this.range);
    this.range=Math.abs(error)<.0001?this.desired:this.range*Math.exp(error*(1-Math.exp(-elapsed*7.6)));
    const distance=this.range;
    const {x:w,y:h}=this.size;
    this.camera.position.set(Math.cos(this.yaw)*Math.cos(this.pitch),Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch));
    this.camera.up.set(0,0,1);
    if(this.tracked){
      this.camera.position.applyQuaternion(this.tracked.frame);
      this.camera.up.copy(X).applyQuaternion(this.tracked.frame);
    }
    this.camera.lookAt(0,0,0);
    this.camera.updateMatrixWorld();
    this.stars.material.uniforms.ratio.value=this.renderer.getPixelRatio();
    const markers:Marker[]=[];
    const inspected=this.inspecting;
    this.belt.visible=!inspected && distance>AU*.35 && distance<AU*48;
    if(this.belt.visible){
      this.belt.position.copy(origin).multiplyScalar(-1/distance);
      this.belt.scale.setScalar(AU/distance);
      this.belt.material.opacity=.33*T.MathUtils.smoothstep(AU/distance,.008,.04);
    }
    for(const object of this.objects){
      const {body,place,sphere,orbit}=object;
      const parent=body.parent?this.centers.get(body.parent)!:null;
      const moon=body.kind==='moon';
      const projectedOrbit=body.distance/this.scale;
      orbit.visible=!!parent&&!inspected&&projectedOrbit>5&&projectedOrbit<Math.max(w,h)*90;
      if(orbit.visible&&parent){
        object.refresh(jd);
        relativePosition(parent,origin,distance,orbit.position);
        orbit.scale.setScalar(body.distance/distance);
        orbit.material.opacity=(body.kind==='dwarf'?.24:moon?.32:.5)*T.MathUtils.smoothstep(projectedOrbit,5,24);
      }
      relativePosition(place,origin,distance,sphere.position);
      const projected=this.project.copy(sphere.position).applyMatrix4(this.camera.matrixWorldInverse);
      const depth=-projected.z;
      const r=body.radius/distance;
      const radius=this.focal*r/Math.sqrt(Math.max(1e-18,depth*depth-r*r));
      projected.applyMatrix4(this.camera.projectionMatrix);
      const x=(projected.x+1)*w/2,y=(1-projected.y)*h/2;
      const visible=depth>.001&&x>-radius*3&&x<w+radius*3&&y>-radius*3&&y<h+radius*3;
      sphere.visible=visible&&radius>.65||!!this.tracked&&body.id==='earth';
      if(body.id==='sun'){
        this.halo.visible=sphere.visible;
        this.halo.position.copy(sphere.position);
        this.halo.scale.setScalar(r);
        this.halo.quaternion.copy(this.camera.quaternion);
      }
      if(sphere.visible){
        sphere.scale.setScalar(r);
        object.update(this.dir.copy(place).negate().normalize(),rotation(body.id,jd),this.elapsed,radius);
      }
      if(this.tracked||!visible||moon&&projectedOrbit<11&&body.id!==this.selected) continue;
      if(inspected&&radius<1.5&&body.parent!==this.selected) continue;
      markers.push({body,x,y,radius,depth});
    }
    if(this.fleet.root.visible){
      for(const entry of this.fleet.entries){
        const {orbit,group,body}=entry;
        orbit.visible=!this.tracked;
        orbit.scale.setScalar(entry.radius/distance);
        group.visible=entry===this.tracked;
        group.quaternion.copy(entry.frame);
        group.scale.setScalar(1/distance);
        if(this.tracked&&this.tracked!==entry) continue;
        group.position.copy(entry.offset).divideScalar(distance);
        if(this.tracked) group.position.set(0,0,0);
        const point=this.project.copy(group.position).applyMatrix4(this.camera.matrixWorldInverse);
        const depth=-point.z;
        if(depth<.001) continue;
        point.applyMatrix4(this.camera.projectionMatrix);
        if(Math.abs(point.x)>1||Math.abs(point.y)>1) continue;
        markers.push({body:{...body,kind:'craft'},depth,x:(point.x+1)*w/2,y:(1-point.y)*h/2,
          radius:this.tracked?body.width/(2*this.scale):0});
      }
    }
    this.labels.draw(markers,w,h,this.renderer.getPixelRatio(),this.selected);
    this.renderer.render(this.scene,this.camera);
    this.materials.finishFrame();
  }

  dispose(){
    if(this.disposed) return;
    this.disposed=true;
    this.lifecycle.abort();
    this.release();
    for(const obj of this.objects){
      obj.orbit.geometry.dispose();
      obj.orbit.material.dispose();
      obj.dispose();
    }
    for(const obj of [this.halo,this.belt,this.stars]){obj.geometry.dispose();obj.material.dispose();}
    this.materials.dispose();
    this.labels.dispose();
    this.fleet.dispose();
    this.scene.clear();
  }
}
