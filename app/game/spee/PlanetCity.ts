import * as T from 'three';
import {shedGeometry,shedMaterial} from './ShedView.ts';
import {mouthGeometry,mouthMaterial} from './TunnelMouths.ts';
import {facadeSteps,geometrySteps} from './cityArchitecture.ts';
import {cityIndexes,deckHeight,approachRun,slabThickness,pierSpacing,pierRadius,parapetHeight,parapetWidth,platformHeight,tracks,type CityCell,type CitySurvey} from './planetObstacles.ts';
import type {GroundPoint} from './osm.ts';
import type {Visibility} from './Visibility.ts';
import type {PlanetFrame} from './planetFrame.ts';
import {tangent,type Chart} from './planetGrid.ts';
import {planetDemRevision} from './planetDEM.ts';
import {StreetTraffic} from './planetTraffic.ts';
import {localSun} from './physics.ts';

type Resident={probe:object;bounds:T.Box3;world:T.Box3;revision:number;group:T.Group;lod:number;bytes:number;buildings:number;pieces:number};
type District={chart:Chart;group:T.Group;cells:Map<CityCell,Resident>};
type Request={preview:boolean;data:CitySurvey;area:District;cell:CityCell;lod:number;distance:number;x:number;z:number};
// Bytes of geometry and number of cells of 224 m, by setting.
/** People on the pavements at once, by setting. */
const strollers={eco:6,auto:14,high:22} as const;
const extents={eco:[20,90],auto:[44,170],high:[80,280]} as const;
const maxSteps=64;
const frameBudget=4;

function asphalt() {
  const mat=new T.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float span; varying vec3 street;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n street=vec3(uv,span);');
    shader.fragmentShader='varying vec3 street;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float edge=abs(street.x);
        float px=max(0.003,fwidth(street.x));
        float nearRoad=1.-smoothstep(.15,.55,px);
        float grit=fract(sin(dot(floor(street.xy*8.),vec2(12.9898,78.233)))*43758.5453);
        diffuseColor.rgb*=1.+nearRoad*.14*(grit-.5);
        if(street.z>0.) {
          float border=abs(street.z-edge-.23);
          float paint=1.-smoothstep(.04,.04+px,border);
          if(street.z>=2.8){
            float dash=step(.51,fract(street.y/5.6));
            paint=max(paint,(1.-smoothstep(.05,.05+px,edge))*dash);
          }
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.66,.55),paint*nearRoad);
          float curb=smoothstep(-.4*px,.4*px,edge-street.z);
          float joint=step(.93,fract(street.y*1.35));
          vec3 sidewalk=vec3(.34,.32,.28)*(.94+grit*.12-.17*joint*nearRoad);
          diffuseColor.rgb=mix(diffuseColor.rgb,sidewalk,curb);
        } else if(street.z<-250.) {
          // The running face is bright, the web is rust.
          diffuseColor.rgb*=.9+.2*grit;
        } else if(street.z<-50.) {
          float bed=step(street.z,-150.),near=1.-smoothstep(.08,.3,px);
          float grain=fract(sin(dot(floor(street.xy*22.),vec2(12.9898,78.233)))*43758.5453);
          vec3 stones=diffuseColor.rgb*(1.+(.55*grain-.3)*near*(1.-bed));
          float sleeper=(1.-smoothstep(1.28,1.28+px,edge))*step(fract(street.y/.6),.43);
          stones=mix(stones,vec3(.21,.195,.175)*(.9+.2*grain),mix(.35*step(edge,1.28),sleeper,near)*(1.-bed));
          float rail=1.-smoothstep(.036,.036+px,abs(edge-.754));
          // In the street a groove runs along each rail.
          float groove=1.-smoothstep(.024,.024+px,abs(edge-.685));
          stones=mix(stones,vec3(.05),groove*bed*near);
          diffuseColor.rgb=mix(stones,vec3(.45,.44,.42),rail*mix(.35,1.,near));
        } else {
          vec2 seam=abs(fract(street.xy*1.6)-.5);
          diffuseColor.rgb*=1.-.19*smoothstep(.43,.5,max(seam.x,seam.y))*nearRoad;
        }
      `);
  };
  return mat;
}

/** The two rails of a track, 1.435 m apart, standing 15 cm over the stones. */
function* rails(cell:CityCell,chart:Chart,survey:CitySurvey,positions:number[],colors:number[],spans:number[],uv:number[],indices:number[]){
  let batch=0;
  const profile=[[-.036,0,.24],[-.036,.15,.3],[-.036,.15,1.25],[.036,.15,1.25],[.036,.15,.3],[.036,0,.24]] as const;
  for(const {a,b,length,offset,left,right,deck,kind} of cell.roads){
    if(!tracks.has(kind)||kind==='tram')continue;
    if(deck)survey.refreshDeck(deck);
    const along=Math.ceil(length/4);
    if(spans.length+(along+1)*12>60000)return;
    for(const hand of [-1,1])for(let i=0;i<=along;i++){
      if((batch+=6)>=160){yield;batch=0;}
      const t=i/along,s=length*t,nx=left.x+(right.x-left.x)*t,nz=left.z+(right.z-left.z)*t;
      const x=a.x+(b.x-a.x)*t+nx*.754*hand,z=a.z+(b.z-a.z)*t+nz*.754*hand;
      const flat=deck?.length?undefined:chart.project(x,z),foot=flat?undefined:chart.foot(x,z);
      const y=flat?flat.y+.055:deckHeight(deck!,offset+s)+foot!.y,n=spans.length;
      for(const [d,h,tint] of profile){
        positions.push((flat?.x??x)+nx*d,y+h,(flat?.z??z)+nz*d);colors.push(.36*tint,.33*tint,.3*tint);spans.push(-300);uv.push(d,offset+s);
      }
      if(i)for(const k of [0,2,4])indices.push(n-6+k,n-5+k,n+k,n-5+k,n+1+k,n+k);
    }
  }
}

/** Squares and platforms, cut along a grid so that they lie on the relief. */
function* paving(cell:CityCell,chart:Chart,lod:number,positions:number[],colors:number[],spans:number[],uv:number[],indices:number[]){
  const step=lod===2?4:16,sun=new T.Color(0xaaa391),grey=new T.Color(0x8d8b85),white=new T.Color(0xd6d3c8);let batch=0;
  const put=(x:number,z:number,h:number,c:T.Color,u=x,v=z)=>{const p=chart.project(x,z);positions.push(p.x,p.y+(lod===2?.03:.12)+h,p.z);colors.push(c.r,c.g,c.b);spans.push(-1);uv.push(u,v);return spans.length-1;};
  /** Keeps the side of a convex outline where `at` is above 0. */
  const cut=(ring:GroundPoint[],at:(p:GroundPoint)=>number)=>{
    const kept:GroundPoint[]=[];
    ring.forEach((a,i)=>{const b=ring[(i+1)%ring.length],u=at(a),v=at(b);if(u>=0)kept.push(a);if(u>=0!==v>=0){const t=u/(u-v);kept.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});}});
    return kept;
  };
  for(const {kind,ring,holes} of cell.squares){
    const high=kind==='platform',lift=high?platformHeight:0,outline=[ring,...holes],points=outline.flat(),v2=(r:GroundPoint[])=>r.map(p=>new T.Vector2(p.x,p.z));
    for(const face of T.ShapeUtils.triangulateShape(v2(ring),holes.map(v2))){
      const tri=face.map(i=>points[i]),x0=Math.min(...tri.map(p=>p.x)),x1=Math.max(...tri.map(p=>p.x)),z0=Math.min(...tri.map(p=>p.z)),z1=Math.max(...tri.map(p=>p.z));
      const turn=(tri[1].x-tri[0].x)*(tri[2].z-tri[0].z)-(tri[1].z-tri[0].z)*(tri[2].x-tri[0].x)>0;
      for(let i=Math.floor(x0/step);i*step<x1;i++){
        const column=cut(cut(tri,p=>p.x-i*step),p=>(i+1)*step-p.x);if(column.length<3)continue;
        for(let j=Math.floor(z0/step);j*step<z1;j++){
          const piece=cut(cut(column,p=>p.z-j*step),p=>(j+1)*step-p.z);if(piece.length<3)continue;
          if(spans.length+piece.length>60000)return;
          if((batch+=piece.length)>=160){yield;batch=0;}
          const at=piece.map(p=>put(p.x,p.z,lift,high?grey:sun));
          for(let k=2;k<at.length;k++)indices.push(at[0],turn?at[k]:at[k-1],turn?at[k-1]:at[k]);
        }
      }
    }
    if(!high)continue;
    // The wall of the platform, and the white line along its edge.
    for(const r of outline){
      const clock=T.ShapeUtils.isClockWise(v2(r));
      for(let i=0;i<r.length;i++){
        const a=r[i],b=r[(i+1)%r.length],length=Math.hypot(b.x-a.x,b.z-a.z);if(length<.1)continue;
        const parts=Math.ceil(length/step),side=(r===ring?1:-1)*(clock?-1:1),nx=-(b.z-a.z)/length*side,nz=(b.x-a.x)/length*side;
        for(let k=0;k<parts;k++){
          if(spans.length+8>60000)return;
          if((batch+=8)>=160){yield;batch=0;}
          const p={x:a.x+(b.x-a.x)*k/parts,z:a.z+(b.z-a.z)*k/parts},q={x:a.x+(b.x-a.x)*(k+1)/parts,z:a.z+(b.z-a.z)*(k+1)/parts};
          // One face each way, with its own corners: shared ones would cancel their light.
          const w=[put(p.x,p.z,-.1,grey,0,0),put(q.x,q.z,-.1,grey,length/parts,0),put(q.x,q.z,lift,grey,length/parts,lift),put(p.x,p.z,lift,grey,0,lift)];
          if(side<0)indices.push(w[0],w[1],w[2],w[0],w[2],w[3]);else indices.push(w[0],w[2],w[1],w[0],w[3],w[2]);
          if(lod<2)continue;
          const l=([[p,.45],[q,.45],[q,.6],[p,.6]] as [GroundPoint,number][]).map(([s,d])=>put(s.x+nx*d,s.z+nz*d,lift+.012,white));
          if(side<0)indices.push(l[0],l[1],l[2],l[0],l[2],l[3]);else indices.push(l[0],l[2],l[1],l[0],l[3],l[2]);
        }
      }
    }
  }
}

// Use a strip draped over the flight DEM. Each road keeps its own width
// and longitudinal paint phase across cell boundaries.
function* streetGeometry(cell:CityCell,chart:Chart,lod:number,survey:CitySurvey) {
  let batch=0;
  const submerged:boolean[]=[];
  const positions:number[]=[],colors:number[]=[],spans:number[]=[],uv:number[]=[],indices:number[]=[];
  const color=new T.Color(),step=lod===2?3:9;
  for(const piece of cell.roads){
    const {a,b,length,offset,width,kind,radius,left,right,deck}=piece;
    const path=radius===width*.5,bed=tracks.has(kind)?kind==='tram'?-200:-100:0;
    // Away from houses, a path is trodden earth.
    color.setHex(bed===-200?0x55555a:bed?0x6d6459:kind==='cycleway'?0x806253:kind==='track'||path&&!cell.buildings.length?0x7f7258:path?0xb7af97:width<5?0x636365:0x505054);
    if(deck&&deck.length){
      survey.refreshDeck(deck);
      // A closed strip gives the deck an underside visible from below.
      // Insert both slope changes at every LOD so the walk surface and the
      // mesh agree even when the centreline has no node at the crest.
      const along=Math.ceil(length/(lod===2?5:12));
      const samples=Array.from({length:along+1},(_,i)=>length*i/along);
      for(const k of [approachRun(deck),deck.length-approachRun(deck)]){
        if(k>offset&&k<offset+length)samples.push(k-offset);
      }
      const guarded=radius>=.9,stride=guarded?20:8;
      if(spans.length+samples.length*stride>38000)continue;
      samples.sort((a,b)=>a-b);
      let previous=-Infinity;
      for(const s of samples){
        if(s-previous<1e-6)continue;
        if((batch+=8)>=160){yield;batch=0;}
        const t=s/length,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
        const nx=left.x+(right.x-left.x)*t,nz=left.z+(right.z-left.z)*t;
        const y=deckHeight(deck,offset+s);
        const edge=(d:number,sink:number,tint:number)=>{
          const u=x+nx*d,v=z+nz*d,p=chart.foot(u,v),scale=1+(y-sink)/p.length;
          positions.push(u*scale,y+p.y-sink,v*scale);
          colors.push(color.r*tint,color.g*tint,color.b*tint);
          spans.push(bed&&!sink?bed:path?-radius:width*.5);
          submerged.push(false);uv.push(d,offset+s);
        };
        const i=spans.length;
        edge(-radius,0,1);edge(radius,0,1);
        edge(radius,0,.81);edge(radius,slabThickness,.63);
        edge(radius,slabThickness,.47);edge(-radius,slabThickness,.47);
        edge(-radius,slabThickness,.63);edge(-radius,0,.81);
        if(guarded)for(const side of [-1,1]){
          const start=side===1?radius-parapetWidth:-radius;
          const end=start+parapetWidth;
          edge(start,0,.62);edge(start,-parapetHeight,.73);
          edge(start,-parapetHeight,1.43);edge(end,-parapetHeight,1.43);
          edge(end,-parapetHeight,.78);edge(end,0,.61);
        }
        if(previous!==-Infinity)for(let k=i;k<i+stride;k+=2)
          indices.push(k-stride,k+1-stride,k,k+1-stride,k+1,k);
        previous=s;
      }
      if(deck.length>=54){
        const interval=pierSpacing(deck);
        for(let k=Math.max(1,Math.ceil(offset/interval));k*interval<offset+length;k++){
          const d=k*interval;
          if(d>=deck.length-.001||spans.length+24>38000)break;
          if((batch+=24)>=160){yield;batch=0;}
          const t=(d-offset)/length,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
          const p=chart.project(x,z),y=deckHeight(deck,d)+chart.foot(x,z).y-slabThickness+.08;
          const bottom=p.y-(p.wet?5:.3);
          if(y<=bottom)continue;
          const first=spans.length;
          for(let j=0;j<12;j++){
            const angle=Math.PI*j/6,u=p.x+pierRadius*Math.sin(angle),v=p.z+pierRadius*Math.cos(angle);
            for(const h of [bottom,y]){
              const tint=h===bottom?.37:.64;
              positions.push(u,h,v);colors.push(tint*.78,tint*.74,tint*.68);
              submerged.push(false);spans.push(-radius);uv.push(angle*pierRadius,h);
            }
            const n=first+2*j,m=first+2*((j+1)%12);
            indices.push(n,m,n+1,n+1,m,m+1);
          }
        }
      }
      continue;
    }
    // The pavement dips a little under every carriageway, and a side street under the avenue it meets.
    const curbs=!path&&!bed,inner=curbs?width*.5:radius,strips=Math.max(1,Math.ceil(inner*2/step));
    const columns=Array.from({length:strips+1},(_,j)=>inner*(2*j/strips-1));
    if(curbs){columns.unshift(-radius);columns.push(radius);}
    const along=Math.ceil(length/step),cross=columns.length-1,crown=bed===-200?.024:path?0:bed?.012:.012+Math.min(width,16)*.0012;
    // A dense user file can fold back across a cell thousands of times.
    if(spans.length+(along+1)*(cross+1)>38000)continue;
    for(let i=0;i<=along;i++){
      if((batch+=cross+1)>=160){yield;batch=0;}
      const t=i/along,s=length*t;
      const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
      const nx=left.x+(right.x-left.x)*t,nz=left.z+(right.z-left.z)*t;
      for(let j=0;j<=cross;j++){
        const d=columns[j];
        const p=chart.project(x+nx*d,z+nz*d);
        const q=spans.length;
        positions.push(p.x,p.y+(lod===2?.055:.14)+(curbs&&(!j||j===cross)?-.01:crown),p.z);
        colors.push(color.r,color.g,color.b);
        spans.push(bed||(path?-radius:width*.5));
        submerged.push(p.wet&&(p.harbour??0)>.5);
        uv.push(d,offset+s);
        if(i&&j&&!submerged[q-cross-1]&&!submerged[q-1]){
          const start=q-cross-2;
          if(!submerged[start])indices.push(start,start+1,q-1);
          if(!submerged[q])indices.push(start+1,q,q-1);
        }
      }
    }
  }
  if(cell.squares.length)yield* paving(cell,chart,lod,positions,colors,spans,uv,indices);
  if(lod===2)yield* rails(cell,chart,survey,positions,colors,spans,uv,indices);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('span',new T.Float32BufferAttribute(spans,1));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

// Geometry is authored on the tangent plane at MSL. Offset its vertices
// by the ellipsoid sag and the altitude-induced radial stretch before upload.
function* bend(geo:T.BufferGeometry,chart:Chart) {
  const positions=geo.getAttribute('position');
  let previousX=NaN,previousZ=NaN;
  let p!:ReturnType<Chart['foot']>;
  for(let i=0;i<positions.count;i++){
    if(i>0&&i%1024===0)yield;
    const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
    if(x!==previousX||z!==previousZ){
      p=chart.foot(x,z);
      previousX=x;previousZ=z;
    }
    const scale=1+y/p.length;
    positions.setXYZ(i,x*scale,y+p.y,z*scale);
  }
  geo.computeBoundingSphere();
}

function release(cell:Resident) {
  cell.group.removeFromParent();
  for(const mesh of cell.group.children)if(mesh instanceof T.Mesh)mesh.geometry.dispose();
}

export class PlanetCity {
  readonly root=new T.Group();
  private readonly traffic=new StreetTraffic();
  readonly stats={traffic:this.traffic.stats,previews:0,resident:0,drawn:0,preloaded:0,queued:0,buildings:0,pieces:0,built:0,evicted:0,bytes:0,budget:extents.eco[0]*1048576,maximum:extents.eco[1] as number,
    steps:0,maxSteps,indexing:0,painting:false,frameBudget};
  private readonly districts=new Map<CitySurvey,District>();
  private readonly costs=new WeakMap<CityCell,number[]>();
  private readonly distant=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  private readonly roads=asphalt();
  private readonly mouths=mouthMaterial();
  private readonly iron=shedMaterial(false);
  private readonly glass=shedMaterial(true);
  private facade?:T.MeshLambertMaterial;
  private painting?:ReturnType<typeof facadeSteps>;
  private pending?:{cell:CityCell;lod:number;job:Generator<void,Resident>};
  private revision=-1;

  constructor(){
    this.root.name='Terre · quartiers OSM';
  }
  /** How much of the city may stand around the eye. */
  extent(tier:keyof typeof extents){const [size,cells]=extents[tier];this.stats.budget=size*1048576;this.stats.maximum=cells;this.traffic.people.most=strollers[tier];}

  private *build(request:Request):Generator<void,Resident> {
    const {data,area,cell,lod,x,z}=request;
    const group=new T.Group(),bounds=new T.Box3();
    let bytes=0;
    function add(name:string,geometry:T.BufferGeometry,material:T.Material){
      geometry.computeBoundingBox();
      bounds.union(geometry.boundingBox!);
      const mesh=new T.Mesh(geometry,material);
      mesh.name=name;group.add(mesh);
      bytes+=(geometry.index?.array.byteLength??0)+Object.values(geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0);
    }
    function* buildings(){
      for(const item of cell.buildings)yield data.building(item);
    }
    // A partial cell lives only in this coroutine. Cancellation drops CPU
    // arrays, without allocating any GPU buffer or hiding the previous LOD.
    let blocks:T.BufferGeometry|undefined;
    if(cell.buildings.length){
      const mode=lod===2?'all':lod===1?'shell':'coarse';
      blocks=yield* geometrySteps(data,buildings(),mode,x,z);
      yield* bend(blocks,area.chart);
    }
    const streets=lod&&(cell.roads.length||cell.squares.length)?yield* streetGeometry(cell,area.chart,lod,data):null;
    if(cell.buildings.some(b=>b.record.shed)){
      const {iron,glass}=shedGeometry(cell,data,lod);
      if(iron){yield* bend(iron,area.chart);add('OSM · halles',iron,this.iron);}
      if(glass){yield* bend(glass,area.chart);add('OSM · verrières',glass,this.glass);}
    }
    const mouths=lod?mouthGeometry(cell,data):undefined;
    if(mouths){yield* bend(mouths,area.chart);add('OSM · tunnels',mouths,this.mouths);}
    if(blocks)add('OSM · bâti',blocks,lod&&this.facade?this.facade:this.distant);
    if(streets)add('OSM · voirie',streets,this.roads);
    return {probe:{},bounds,world:new T.Box3(),revision:this.revision,group,bytes,lod,buildings:cell.buildings.length,pieces:lod?cell.roads.length:0};
  }

  private drop(area:District,cell:CityCell) {
    const old=area.cells.get(cell)!;
    this.stats.bytes-=old.bytes;
    this.stats.resident--;
    this.stats.evicted++;
    this.stats.pieces-=old.pieces;
    this.stats.buildings-=old.buildings;
    area.cells.delete(cell);
    release(old);
  }

  private remove(data:CitySurvey,area:District){
    for(const cell of area.cells.keys())this.drop(area,cell);
    area.group.removeFromParent();
    this.districts.delete(data);
    data.release();
  }

  private paint(deadline:number) {
    // All textured shells can draw immediately with their vertex colours.
    // Replace the single shared material once both full maps are ready.
    this.painting??=facadeSteps();
    while(this.stats.steps<maxSteps&&(!this.stats.steps||performance.now()<deadline)){
      this.stats.steps++;
      const step=this.painting.next();
      if(!step.done)continue;
      this.facade=step.value;
      this.painting=undefined;
      for(const area of this.districts.values()){
        for(const cell of area.cells.values()){
          if(!cell.lod)continue;
          for(const mesh of cell.group.children){
            if(mesh instanceof T.Mesh&&mesh.material===this.distant)mesh.material=this.facade;
          }
        }
      }
      break;
    }
  }

  update(frame:PlanetFrame,visibility?:Visibility) {
    const start=performance.now(),deadline=start+frameBudget;
    this.stats.steps=this.stats.indexing=this.stats.drawn=this.stats.preloaded=0;
    this.stats.painting=false;
    const {lat,lon,agl,thermal}=frame;
    const range=Math.min(3800,1370+.72*agl);
    const lead=Math.min(2200,Math.max(0,frame.speed||0)*2.5);
    // The full 360° neighbourhood has priority over the warm outer
    // ring. A change of viewing direction never invalidates the queue.
    const radius=range+Math.max(240,lead);
    const visible=agl<8500?cityIndexes(lat,lon,radius+100):[];
    const revision=planetDemRevision();
    for(const [data,area] of this.districts){
      if(!visible.includes(data))this.remove(data,area);
    }
    if(this.revision!==revision)this.pending=undefined;
    this.revision=revision;
    this.root.visible=!!visible.length;
    this.stats.queued=0;
    if(!visible.length){
      this.traffic.clear();
      this.pending=undefined;
      this.painting=undefined;
      return;
    }
    const here=tangent(lat,lon);
    const queue:Request[]=[];
    for(const data of visible){
      let area=this.districts.get(data);
      if(!area){
        const group=new T.Group();
        group.matrixAutoUpdate=false;
        group.name=data.id;
        area={group,chart:tangent(data.lat,data.lon),cells:new Map()};
        this.root.add(group);this.districts.set(data,area);
      }
      const {x,z}=data.locate(lat,lon);
      area.group.matrix.multiplyMatrices(here.inverse,area.chart.matrix);
      area.group.matrixWorldNeedsUpdate=true;
      // The approach can prepare the complete index while physics probes
      // the immediate footprint directly from these same contours.
      while(!data.ready&&this.stats.steps<maxSteps&&
          (!this.stats.steps||performance.now()<start+2.6)){
        this.stats.steps++;
        data.advance();
      }
      if(!data.ready){this.stats.indexing++;continue;}
      for(const cell of data.cells.values()){
        const dx=Math.max(0,cell.x0-x,x-cell.x1),dz=Math.max(0,cell.z0-z,z-cell.z1);
        const distance=Math.hypot(dx,dz);
        if(distance>radius)continue;
        const old=area.cells.get(cell);
        const d=Math.hypot(agl,distance)*(visibility?.detailScale??1);
        const desired=d<(old?.lod===2?215:160)?2:d<(old?.lod?1050:900)?1:0;
        if(!desired&&!cell.buildings.length)continue;
        // Put a cheap silhouette in every direction before refining the
        // second belt. Close streets and the landing area take priority.
        const preview=!!visibility&&!old&&desired===1&&distance>240&&cell.buildings.length>0;
        queue.push({data,area,cell,distance,lod:preview?0:desired,x,z,preview});
      }
    }
    queue.sort((a,b)=>a.distance-b.distance);
    queue.length=Math.min(queue.length,this.stats.maximum);
    // Reserve room in distance order from actual previous upload sizes.
    // Avoid re-tessellating rejected distant streets on every frame.
    let reserved=0;
    for(let i=0;i<queue.length;i++){
      const request=queue[i];
      const sizes=this.costs.get(request.cell);
      if(!sizes)continue;
      while(request.lod>0&&sizes[request.lod]>this.stats.budget)request.lod--;
      reserved+=sizes[request.lod]??0;
      if(reserved>this.stats.budget){queue.length=i;break;}
    }
    const keep=new Set(queue.map(q=>q.cell));
    for(const area of this.districts.values()){
      for(const cell of area.cells.keys())if(!keep.has(cell))this.drop(area,cell);
    }
    if(!this.facade&&agl<6000){
      this.paint(Math.min(deadline,performance.now()+1.6));
      this.stats.painting=!this.facade;
    }
    // Keep at most one unfinished mesh, and only while its cell and LOD
    // still appear in the fresh priority list. A jump never waits on it.
    const pending=this.pending;
    if(pending&&!queue.some(q=>q.cell===pending.cell&&q.lod===pending.lod))this.pending=undefined;
    let count=0;
    // A DEM refresh replaces each complete shell in place. Dropping every
    // resident at once would make the town vanish during a tile handoff.
    const todo=queue.filter(q=>{
      const resident=q.area.cells.get(q.cell);
      return resident?.lod!==q.lod||resident.revision!==revision;
    });
    if(visibility){
      const refining=(q:Request)=>Number(q.distance>240&&q.area.cells.has(q.cell));
      todo.sort((a,b)=>refining(a)-refining(b));
    }
    this.stats.queued=todo.length+this.stats.indexing+Number(this.stats.painting);
    while(todo.length&&count<3&&this.stats.steps<maxSteps){
      if(this.stats.steps&&performance.now()>=deadline)break;
      const task=this.pending;
      const request=todo.splice(task?todo.findIndex(q=>q.cell===task.cell):0,1)[0];
      const {cell,area,lod}=request;
      const old=area.cells.get(cell);
      const job=task?.job??this.build(request);
      let result:IteratorResult<void,Resident>;
      do {
        result=job.next();
        this.stats.steps++;
      }while(!result.done&&this.stats.steps<maxSteps&&performance.now()<deadline);
      if(!result.done){this.pending={cell,lod,job};break;}
      this.pending=undefined;
      const next=result.value;
      const sizes=this.costs.get(cell)??[];
      sizes[lod]=next.bytes;
      this.costs.set(cell,sizes);
      count++;
      if(this.stats.bytes+next.bytes-(old?.bytes??0)>this.stats.budget) {
        release(next);
        break;
      }
      if(old)this.drop(area,cell);
      area.group.add(next.group);
      area.cells.set(cell,next);
      this.stats.resident++;
      this.stats.bytes+=next.bytes;
      this.stats.buildings+=next.buildings;
      this.stats.pieces+=next.pieces;
      this.stats.built++;
      if(request.preview)this.stats.previews++;
      else this.stats.queued--;
    }
    // Apply visibility even when no build was needed this frame. Keep
    // current geometry in memory for instant turns and LOD handovers.
    for(const {cell,area,distance} of queue){
      const resident=area.cells.get(cell);
      if(!resident)continue;
      if(distance>range)this.stats.preloaded++;
      const {group,bounds,world}=resident;
      group.visible=distance<=range&&!bounds.isEmpty()&&
        (!visibility||visibility.staticBox(resident.probe,world.copy(bounds).applyMatrix4(area.group.matrix)));
      if(group.visible)this.stats.drawn++;
      if(visibility)for(const child of group.children){
        if(child instanceof T.Mesh){
          visibility.buffer(child.geometry,group.visible);
          if(group.visible&&resident.lod===0&&child.material===this.distant&&!thermal)
            visibility.surface?.buildings.push(child);
        }
      }
    }
    // Drive only along actual resident streets, independent of camera yaw.
    const roads:CityCell[]=[];
    let active:Request|undefined;
    if(agl<360&&Number.isFinite(frame.time))for(const item of queue){
      if(item.distance>335||roads.length===12)break;
      if(!item.cell.roads.length||!item.area.cells.get(item.cell)?.lod)continue;
      active??=item;
      if(item.area===active.area)roads.push(item.cell);
    }
    if(active){
      const cars=this.traffic.update(frame,active.data,active.area.chart,active.area.group,roads);
      visibility?.buffer(cars.geometry,cars.visible);
      // At street height, a moving car must always use the current pose.
      if(agl>45&&!thermal&&cars.visible)visibility?.surface?.traffic?.push(cars);
      const signs=this.traffic.signs;
      if(signs)visibility?.buffer(signs.geometry,signs.visible);
    }else this.traffic.clear();
    for(const mat of [this.distant,this.roads,this.mouths,this.iron,this.glass,this.facade]){
      if(!mat)continue;
      mat.color.setHex(thermal?0x42789c:0xffffff);
      mat.emissive.setHex(thermal?0x0b3247:mat===this.facade||mat===this.mouths||mat===this.glass?0xffffff:0);
      mat.emissiveIntensity=thermal?1:1-T.MathUtils.smoothstep(localSun(frame.jd,lat,lon).y,-.12,.08);
    }
  }

  dispose() {
    this.pending=this.painting=undefined;
    this.stats.indexing=this.stats.queued=this.stats.steps=this.stats.drawn=this.stats.preloaded=0;
    this.stats.painting=false;
    for(const [data,area] of this.districts)this.remove(data,area);
    this.traffic.dispose();
    this.facade?.map?.dispose();this.facade?.emissiveMap?.dispose();
    this.facade?.dispose();this.distant.dispose();this.roads.dispose();this.mouths.dispose();this.iron.dispose();this.glass.dispose();
  }
}
