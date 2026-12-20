import * as T from 'three';
import {districtFacade,districtGeometry} from './cityArchitecture.ts';
import {citySurveys,type CityCell,type CitySurvey} from './planetObstacles.ts';
import type {PlanetFrame} from './planetFrame.ts';
import {tangent,type Chart} from './planetGrid.ts';
import {planetDemRevision} from './planetDEM.ts';
import {localSun} from './physics.ts';

type Resident={group:T.Group;lod:number;bytes:number;buildings:number;pieces:number};
type District={chart:Chart;group:T.Group;cells:Map<CityCell,Resident>};
type Request={data:CitySurvey;area:District;cell:CityCell;lod:number;distance:number;x:number;z:number};
const budget=20*1024*1024;
const maximum=90;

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
        } else {
          vec2 seam=abs(fract(street.xy*1.6)-.5);
          diffuseColor.rgb*=1.-.19*smoothstep(.43,.5,max(seam.x,seam.y))*nearRoad;
        }
      `);
  };
  return mat;
}

// Use a strip draped over the flight DEM. Each road keeps its own width
// and longitudinal paint phase across cell boundaries.
function streetGeometry(cell:CityCell,chart:Chart,lod:number) {
  const positions:number[]=[],colors:number[]=[],spans:number[]=[],uv:number[]=[],indices:number[]=[];
  const color=new T.Color(),step=lod===2?3:9;
  for(const piece of cell.roads){
    const {a,b,length,offset,width,kind,radius,left,right}=piece;
    const path=radius===width*.5;
    color.setHex(kind==='cycleway'?0x806253:path?0xb7af97:width<5?0x636365:0x505054);
    const along=Math.ceil(length/step),cross=Math.max(1,Math.ceil(radius*2/step));
    // A dense user file can fold back across a cell thousands of times.
    if(spans.length+(along+1)*(cross+1)>38000)continue;
    for(let i=0;i<=along;i++){
      const t=i/along,s=length*t;
      const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
      const nx=left.x+(right.x-left.x)*t,nz=left.z+(right.z-left.z)*t;
      for(let j=0;j<=cross;j++){
        const d=radius*(2*j/cross-1);
        const p=chart.project(x+nx*d,z+nz*d);
        const q=spans.length;
        positions.push(p.x,p.y+(lod===2?.055:.14)+(path?0:.012),p.z);
        colors.push(color.r,color.g,color.b);
        spans.push(path?-radius:width*.5);
        uv.push(d,offset+s);
        if(i<along&&j<cross){
          const next=q+cross+1;
          indices.push(q,q+1,next,q+1,next+1,next);
        }
      }
    }
  }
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
function bend(geo:T.BufferGeometry,chart:Chart) {
  const positions=geo.getAttribute('position');
  let previousX=NaN,previousZ=NaN;
  let p!:ReturnType<Chart['foot']>;
  for(let i=0;i<positions.count;i++){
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
  readonly stats={resident:0,queued:0,buildings:0,pieces:0,built:0,evicted:0,bytes:0,budget,maximum};
  private readonly districts=new Map<CitySurvey,District>();
  private readonly costs=new WeakMap<CityCell,number[]>();
  private readonly distant=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  private readonly roads=asphalt();
  private facade?:ReturnType<typeof districtFacade>;
  private revision=-1;

  constructor(){
    this.root.name='Terre · quartiers OSM';
  }

  private build(request:Request):Resident {
    const {data,area,cell,lod,x,z}=request;
    const group=new T.Group();
    let bytes=0;
    function add(name:string,geometry:T.BufferGeometry,material:T.Material){
      const mesh=new T.Mesh(geometry,material);
      mesh.name=name;group.add(mesh);
      bytes+=(geometry.index?.array.byteLength??0)+Object.values(geometry.attributes).reduce((n,a)=>n+a.array.byteLength,0);
    }
    if(cell.buildings.length){
      const mode=lod===2?'all':lod===1?'shell':'coarse';
      const geo=districtGeometry(data,cell.buildings.map(data.building),mode,x,z);
      bend(geo,area.chart);
      add('OSM · bâti',geo,lod?(this.facade??=districtFacade()):this.distant);
    }
    if(lod&&cell.roads.length)add('OSM · voirie',streetGeometry(cell,area.chart,lod),this.roads);
    return {group,bytes,lod,buildings:cell.buildings.length,pieces:lod?cell.roads.length:0};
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

  update(frame:PlanetFrame) {
    const {lat,lon,agl,thermal}=frame;
    const range=Math.min(3800,1370+.72*agl);
    const visible=agl<8500?citySurveys(lat,lon,range+100):[];
    const revision=planetDemRevision();
    for(const [data,area] of this.districts){
      if(!visible.includes(data))this.remove(data,area);
      else if(this.revision!==revision)for(const cell of area.cells.keys())this.drop(area,cell);
    }
    this.revision=revision;
    this.root.visible=!!visible.length;
    this.stats.queued=0;
    if(!visible.length)return;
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
      for(const cell of data.cells.values()){
        const dx=Math.max(0,cell.x0-x,x-cell.x1),dz=Math.max(0,cell.z0-z,z-cell.z1);
        const distance=Math.hypot(dx,dz);
        if(distance>range)continue;
        const old=area.cells.get(cell);
        const d=Math.hypot(agl,distance);
        const lod=d<(old?.lod===2?215:160)?2:d<(old?.lod?1050:900)?1:0;
        if(!lod&&!cell.buildings.length)continue;
        queue.push({data,area,cell,distance,lod,x,z});
      }
    }
    queue.sort((a,b)=>a.distance-b.distance);
    queue.length=Math.min(queue.length,maximum);
    // Reserve room in distance order from actual previous upload sizes.
    // Avoid re-tessellating rejected distant streets on every frame.
    let reserved=0;
    for(let i=0;i<queue.length;i++){
      const request=queue[i];
      const sizes=this.costs.get(request.cell);
      if(!sizes)continue;
      while(request.lod>0&&sizes[request.lod]>budget)request.lod--;
      reserved+=sizes[request.lod]??0;
      if(reserved>budget){queue.length=i;break;}
    }
    const keep=new Set(queue.map(q=>q.cell));
    for(const area of this.districts.values()){
      for(const cell of area.cells.keys())if(!keep.has(cell))this.drop(area,cell);
    }
    // A cold cell is built independently of rendering. No partial mesh is
    // exposed, and no collision depends on the upload order.
    const start=performance.now();
    let count=0;
    for(const request of queue){
      const {cell,area,lod}=request;
      const old=area.cells.get(cell);
      if(old?.lod===lod)continue;
      if(count>=3||(count&&performance.now()-start>4)){this.stats.queued++;continue;}
      const next=this.build(request);
      const sizes=this.costs.get(cell)??[];
      sizes[lod]=next.bytes;
      this.costs.set(cell,sizes);
      count++;
      if(this.stats.bytes+next.bytes-(old?.bytes??0)>budget) {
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
    }
    for(const mat of [this.distant,this.roads,this.facade]){
      if(!mat)continue;
      mat.color.setHex(thermal?0x42789c:0xffffff);
      mat.emissive.setHex(thermal?0x0b3247:mat===this.facade?0xffffff:0);
      mat.emissiveIntensity=thermal?1:1-T.MathUtils.smoothstep(localSun(frame.jd,lat,lon).y,-.12,.08);
    }
  }

  dispose() {
    for(const [data,area] of this.districts)this.remove(data,area);
    this.facade?.map?.dispose();this.facade?.emissiveMap?.dispose();
    this.facade?.dispose();this.distant.dispose();this.roads.dispose();
  }
}
