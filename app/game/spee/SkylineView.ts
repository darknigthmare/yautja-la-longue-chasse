import * as T from 'three';
import {fabric} from './earthFabric.ts';
import {groundECEF} from './earthDatum.ts';
import {terrainRevision} from './planetDEM.ts';
import {tangent} from './planetGrid.ts';
import {distantLots,limits,maximumLots,skylinePlan,type Band,type DistantLot,type SkylineSource,type SkylineTier} from './skyline.ts';
import type {PlanetFrame} from './planetFrame.ts';
import type {Visibility} from './Visibility.ts';

const side=256,step=40,extent=step*side;
const template=new T.BoxGeometry();

/** Each active street shell claims a patch in the same east-up-south
 * frame as the distant silhouettes. The depth buffers of the two LODs
 * never compete for the same facade. A cached, invisible street still
 * claims its ground, so a turn needs no additional geometry reads. */
export class StreetCoverage {
  private readonly data=new Uint8Array(side*side);
  readonly texture=new T.DataTexture(this.data,side,side,T.RedFormat);
  private box=new T.Box3();
  private marked=false;
  constructor(){
    this.texture.minFilter=this.texture.magFilter=T.LinearFilter;
    this.texture.needsUpdate=true;
  }
  begin(){
    if(!this.marked)return;
    this.data.fill(0);
    this.texture.needsUpdate=true;
    this.marked=false;
  }
  mark=(bounds:T.Box3,local:T.Matrix4)=>{
    const {min,max}=this.box.copy(bounds).applyMatrix4(local);
    const x0=Math.max(0,Math.floor(min.x/step+side/2)-1),x1=Math.min(side,Math.ceil(max.x/step+side/2)+1);
    const z0=Math.max(0,Math.floor(min.z/step+side/2)-1),z1=Math.min(side,Math.ceil(max.z/step+side/2)+1);
    if(x1<=x0||z1<=z0)return;
    for(let i=z0;i<z1;i++)this.data.fill(255,i*side+x0,i*side+x1);
    if(!this.marked)this.texture.needsUpdate=true;
    this.marked=true;
  };
  dispose(){this.texture.dispose();}
}

function buildings(mask:T.Texture){
  const reach={value:0},protection={value:0},night={value:0},thermal={value:0};
  const material=new T.MeshLambertMaterial({color:0xffffff});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{occupied:{value:mask},reach,protection,night,thermal});
    shader.vertexShader=`
      attribute vec4 originAngle, dimensions;
      uniform sampler2D occupied;
      uniform float reach, protection;
      varying vec4 building;
      varying vec3 facade;
    `+shader.vertexShader
      .replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        float ca=cos(originAngle.w),sa=sin(originAngle.w);
        mat2 turn=mat2(ca,sa,-sa,ca);
        objectNormal.xz=turn*objectNormal.xz;
      `)
      .replace('#include <begin_vertex>',`
        vec2 centre=(modelMatrix*vec4(originAngle.xyz,1.)).xz;
        vec2 tex=.5+centre/${extent.toFixed(1)};
        float cover=max(abs(tex.x-.5),abs(tex.y-.5))<.5?texture2D(occupied,tex).r:0.;
        float dist=length(centre);
        float outsideFade=1.-smoothstep(reach*.84,reach,dist);
        float rise=smoothstep(protection,protection+180.,dist)*(1.-smoothstep(.15,.55,cover));
        vec3 size=dimensions.xyz;
        vec3 transformed=position*size;
        transformed.xz=turn*transformed.xz;
        transformed.y=(transformed.y+.5*size.y)*rise;
        transformed+=originAngle.xyz;
        if(rise<.005||outsideFade<.005)transformed=originAngle.xyz;
        building=vec4(dimensions.w,normal.y,outsideFade,size.y);
        facade=position*size;
      `);
    shader.fragmentShader=`
      varying vec4 building;
      varying vec3 facade;
      uniform float night, thermal;
    `+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float pattern=fract(52.982*.01+52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(pattern>=building.z)discard;
        float cap=max(0.,building.y);
        vec3 stucco=mix(vec3(.29,.25,.19),vec3(.62,.60,.53),building.x);
        vec3 tile=mix(vec3(.17,.13,.115),vec3(.36,.34,.31),fract(building.x*17.));
        vec3 alloy=mix(vec3(.13,.185,.21),vec3(.36,.39,.39),building.x);
        vec3 wall=mix(stucco,alloy,smoothstep(29.,74.,building.w));
        vec3 surface=mix(wall,tile,cap);
        diffuseColor.rgb=mix(surface,vec3(.05,.105,.17),thermal);
      `)
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        vec2 window=vec2((facade.x+facade.z)/3.2,(facade.y-building.w*.5)/3.15);
        float coverage=clamp(1.3-max(fwidth(window.x),fwidth(window.y)),0.,1.);
        float room=step(.24,fract(window.x))*step(.50,fract(window.y));
        float light=step(.63,fract(dot(floor(window),vec2(.4789,.657))*building.x));
        float windows=mix(.13,room*light,coverage);
        totalEmissiveRadiance+=(1.-thermal)*night*(1.-cap)*(.23+.65*building.x)*vec3(1.,.61,.3)*windows;
      `);
  };
  return {material,reach,protection,night,thermal};
}

type District={root:T.Mesh<T.InstancedBufferGeometry>;frame:T.Matrix4;bounds:T.Box3;count:number;bytes:number};
type Entry={id:string;stride:number;version:number;district?:District};
type Pending={band:Band;work:Generator<void,District|undefined>;version:number};

function* blockGeometry(b:Band,material:T.Material,source?:SkylineSource):Generator<void,District|undefined>{
  const chart=tangent(b.lat,b.lon),pos=new T.Vector3(),low=new T.Vector3(),high=new T.Vector3();
  const bounds=new T.Box3();
  const base:number[]=[],dimensions:number[]=[];
  function add(p:DistantLot){
    const v=groundECEF({lat:p.lat,lon:p.lon,altitude:p.base});
    pos.set(v.x,v.y,v.z).applyMatrix4(chart.inverse);
    const skirt=Math.min(10,Math.max(3,.08*Math.max(p.width,p.depth)));
    base.push(pos.x,pos.y-skirt,pos.z,p.angle);
    dimensions.push(p.width,p.height+skirt,p.depth,p.paint);
    const radius=.5*Math.hypot(p.width,p.depth);
    bounds.expandByPoint(low.set(pos.x-radius,pos.y-skirt,pos.z-radius));
    bounds.expandByPoint(high.set(pos.x+radius,pos.y+p.height,pos.z+radius));
  }
  yield* distantLots(b,add,source);
  if(!base.length)return;
  // Unique attributes allow hidden buffers to use the normal upload
  // scheduler. No material or draw call is allocated per building.
  const geometry=new T.InstancedBufferGeometry();
  geometry.setIndex(template.index!.clone());
  for(const name of ['position','normal','uv'])geometry.setAttribute(name,template.attributes[name].clone());
  geometry.setAttribute('originAngle',new T.InstancedBufferAttribute(new Float32Array(base),4));
  geometry.setAttribute('dimensions',new T.InstancedBufferAttribute(new Float32Array(dimensions),4));
  geometry.boundingBox=bounds;
  geometry.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
  const count=geometry.instanceCount=base.length/4;
  const bytes=Object.values(geometry.attributes).reduce((s,q)=>s+q.array.byteLength,geometry.index!.array.byteLength);
  const root=new T.Mesh(geometry,material);
  root.name='WSF · silhouette '+b.id;
  root.matrixAutoUpdate=false;root.frustumCulled=false;
  return {root,frame:chart.matrix,bounds,count,bytes};
}

/** Bounded work in all directions. A promotion is prepared off-scene and
 * the previous complete geometry remains visible until the replacement.
 * No pending job owns a decoded page after it leaves the flight window. */
export class SkylineView {
  readonly root=new T.Group();
  readonly streets=new StreetCoverage();
  private style=buildings(this.streets.texture);
  private known=new Map<string,Entry>();
  private pending?:Pending;
  private box=new T.Box3();
  private schedule:Band[]=[];
  private centre?:{lat:number;lon:number;tier:SkylineTier;lead:number};
  readonly stats={resident:0,tiles:0,queued:0,visible:0,drawn:0,steps:0,built:0,evicted:0,
    instances:0,limit:0,bytes:0,range:0,work:0};
  private readonly source?:SkylineSource;
  constructor(source?:SkylineSource){
    this.source=source;
    this.root.name='Terre · horizon bâti';
  }
  private remove(e:Entry){
    this.known.delete(e.id);
    const value=e.district;
    if(!value)return;
    const s=this.stats;
    s.bytes-=value.bytes;s.instances-=value.count;s.evicted++;s.resident--;
    this.root.remove(value.root);value.root.geometry.dispose();
  }
  private clear(){
    this.pending=this.centre=undefined;
    this.schedule=[];
    for(const entry of this.known.values())this.remove(entry);
    this.root.visible=false;
  }
  update(frame:PlanetFrame,tier:SkylineTier,sun:number,visibility?:Visibility){
    const t=performance.now();
    const s=this.stats;
    s.work=s.steps=s.drawn=s.visible=s.queued=s.tiles=0;
    const pressure=visibility?.stats.pressure??0;
    const mode=pressure>=2?'eco':pressure===1&&tier==='high'?'auto':tier;
    const limit=limits[mode],{lat,lon,agl}=frame;
    s.limit=limit.count;s.range=limit.radius;
    const show=this.source||fabric.hasData();
    if(!show||(!Number.isFinite(agl)||agl>limit.high)||frame.deck==='tunnel'||!Number.isFinite(lat+lon)){
      this.clear();return;
    }
    const lead=Math.min(3600,Math.floor(Math.abs(frame.speed)/225)*450);
    const origin=this.centre;
    if(!origin||origin.tier!==mode||Math.abs(lead-origin.lead)>450||
        Math.abs(lat-origin.lat)>.001||Math.abs(lon-origin.lon)>.001){
      // A leading collar is still circular to permit sudden reversals.
      this.centre={lat,lon,tier:mode,lead};
      const bands=skylinePlan(frame,mode,lead,id=>this.known.get(id)?.stride);
      const keys=new Map(bands.map(b=>[b.id,b.stride]));
      for(const entry of this.known.values())if(!keys.has(entry.id))this.remove(entry);
      if(this.pending&&keys.get(this.pending.band.id)!==this.pending.band.stride)this.pending=undefined;
      for(let i=bands.length-1;i>=0&&s.instances>limit.count;i--){
        const entry=this.known.get(bands[i].id);if(entry)this.remove(entry);
      }
      this.schedule=bands;
    }
    const bands=this.schedule,stamp=terrainRevision()+fabric.revision();
    this.root.visible=true;
    s.tiles=bands.length;
    this.style.reach.value=limit.radius*(1-.63*T.MathUtils.smoothstep(agl,limit.high*.67,limit.high));
    this.style.protection.value=330*(1-T.MathUtils.smoothstep(agl,120,670))-250*T.MathUtils.smoothstep(agl,1600,3700);
    this.style.night.value=1-T.MathUtils.smoothstep(sun,-.16,.09);
    this.style.thermal.value=frame.thermal?1:0;
    const want:Band[]=[];
    for(const b of bands){
      const entry=this.known.get(b.id);
      if(entry?.version===stamp&&b.stride===entry.stride)continue;
      if(entry?.district&&entry.district.count>maximumLots(b))want.unshift(b);
      else want.push(b);
    }
    s.queued=want.length;
    let at=0,done=0;
    while((this.pending||at<want.length)&&done<3&&s.steps<limit.steps&&(!s.steps||performance.now()<t+limit.ms)){
      const running=this.pending;
      if(running&&running.version!==stamp){this.pending=undefined;continue;}
      if(!running){
        const band=want[at++];
        const old=this.known.get(band.id);
        if(old?.version===stamp&&old.stride===band.stride)continue;
        if(s.instances-(old?.district?.count??0)+maximumLots(band)>limit.count)break;
        this.pending={band,version:stamp,work:blockGeometry(band,this.style.material,this.source)};
      }
      const job=this.pending!,result=job.work.next();
      s.steps++;
      if(!result.done)continue;
      this.pending=undefined;
      const {id,stride}=job.band,previous=this.known.get(id),district=result.value;
      if(s.instances-(previous?.district?.count??0)+(district?.count??0)>limit.count){
        district?.root.geometry.dispose();
        break;
      }
      if(previous)this.remove(previous);
      this.known.set(id,{id,stride,version:stamp,district});
      done++;s.queued=Math.max(0,s.queued-1);
      if(district){
        this.root.add(district.root);s.built++;s.resident++;
        s.bytes+=district.bytes;s.instances+=district.count;
      }
    }
    if(this.known.size){
      const here=tangent(lat,lon);
      for(const entry of this.known.values()){
        const d=entry.district;
        if(!d)continue;
        d.root.matrix.multiplyMatrices(here.inverse,d.frame);
        d.root.matrixWorldNeedsUpdate=true;
        const box=this.box.copy(d.bounds).applyMatrix4(d.root.matrix);
        const inside=Math.max(0,box.min.x,-box.max.x)**2+Math.max(0,box.min.z,-box.max.z)**2<=this.style.reach.value**2;
        d.root.visible=inside&&(!visibility||visibility.staticBox(d,box));
        if(d.root.visible){s.drawn++;s.visible+=d.count;}
        visibility?.buffer(d.root.geometry,d.root.visible);
      }
    }
    s.work=performance.now()-t;
  }
  dispose(){
    this.clear();this.streets.dispose();this.style.material.dispose();
  }
}
