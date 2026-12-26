import * as T from 'three';
import {geoToECEF,wrapLongitude} from './geo.ts';
import {cityIndexes,cityPaving,type CitySurvey} from './planetObstacles.ts';
import type {PlanetFrame} from './planetFrame.ts';
import type {Chart} from './planetGrid.ts';
import {surfaceBiome,surfacePoint} from './planetSurface.ts';
import {detailBand,type Visibility} from './Visibility.ts';

const tau=2*Math.PI;
const profiles={
  spruce:{height:14,width:.21,color:0x355d49},
  oak:{height:11,width:.40,color:0x66833c},
  rainforest:{height:19,width:.34,color:0x346631},
  acacia:{height:6,width:.65,color:0x869340},
  pine:{height:12,width:.35,color:0x446638},
  palm:{height:10,width:.34,color:0x527433},
};
type Form=keyof typeof profiles;

// A visual assemblage, never a claim about a surveyed species. The treeline
// falls towards the poles and up the mountains. Wet shores use a lower canopy.
export function canopy(lat:number,lon:number,height:number,biome:ReturnType<typeof surfaceBiome>,mapped=false){
  const latitude=Math.abs(lat),cold=latitude+Math.max(0,height-300)*.012;
  if(biome==='ocean'||biome==='ice'||cold>70||latitude>69||height>2900)return;
  const wet=biome==='wetland',forest=biome==='forest';
  const tropical=cold<25;
  const mediterranean=lat>29&&lat<46&&lon> -11&&lon<40;
  const savanna=tropical&&(biome==='grass'||biome==='desert')&&!mapped;
  const form:Form=cold>53?'spruce':mediterranean?'pine':savanna?'acacia':
    tropical?(wet||mapped?'palm':'rainforest'):'oak';
  let chance=forest?.81:wet?.26:biome==='mountain'?.12:biome==='desert'?0:savanna?.09:.042;
  if(mapped)chance=.31;
  const edge=1-T.MathUtils.smoothstep(cold,57,70);
  return {form,chance:chance*edge,scale:(.45+.55*edge)*(mapped?.78:1)};
}

function geometry(form:Form,detailed:boolean){
  const pos:number[]=[],colors:number[]=[],indices:number[]=[];
  const sides=detailed?8:5;
  const point=(x:number,y:number,z:number,r:number,g:number,b:number)=>{
    pos.push(x,y,z);colors.push(r,g,b);
  };
  function join(a:number,b:number,n:number){
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      indices.push(a+i,b+i,a+j,a+j,b+i,b+j);
    }
  }
  const conifer=form==='spruce',palm=form==='palm',umbrella=form==='acacia'||form==='pine';
  const top=palm?.91:conifer?.82:umbrella?.76:.6;
  const lean=palm?.24:.045;
  const width=palm?.044:conifer?.064:.043;
  const n=detailed?7:4;
  for(let i=0;i<3;i++)for(let j=0;j<n;j++){
    const a=tau*j/n,r=width*[2.1,1,.65][i];
    const c=.16+i*.081;
    point(lean*i*i/4+r*Math.sin(a),[-.065,.13,top][i],r*Math.cos(a),c,c*.65,c*.4);
  }
  join(0,n,n);join(n,n*2,n);
  if(palm){
    const steps=detailed?5:2;
    for(let i=0;i<(detailed?12:8);i++){
      const a=i*2.4,c=Math.cos(a),s=Math.sin(a);
      const base=pos.length/3,reach=.6+.4*Math.sin(i+1)**2;
      for(let j=0;j<=steps;j++){
        const t=j/steps,l=t*reach,w=.028+.112*Math.sin(Math.PI*t);
        const y=top+.34*t-(.26+(i%5)*.084)*t*t;
        for(const lateral of [-w,w])point(lean+l*c-s*lateral,y,l*s+c*lateral,.77,1.15,.84);
        if(j){const k=base+(j-1)*2;indices.push(k,k+1,k+3,k+3,k+2,k);}
      }
    }
  }else{
    // Irregular rings keep the crown solid even on distant silhouettes.
    const crown=(x:number,y:number,z:number,r:number,h:number,seed:number)=>{
      const layers=conifer?[[-1,.32],[-.83,1],[1,.015]]:detailed?
        [[-1,.16],[-.53,.81],[.14,1],[.81,.68],[1,.12]]:[[-1,.35],[.15,1],[1,.34]];
      let previous=0;
      for(const [j,[v,size]] of layers.entries()){
        const first=pos.length/3;
        for(let i=0;i<sides;i++){
          const a=tau*i/sides+.13*j+seed;
          const bump=Math.sin(i*37.81+j*8.34+seed);
          const radius=r*size*(1+.12*bump);
          const t=.97+.35*v+.12*bump;
          point(x+Math.sin(a)*radius,y+h*(v+bump*.063),z+Math.cos(a)*radius,t,t*1.04,t*.81);
        }
        if(j)join(previous,first,sides);
        if(j===0||j===layers.length-1)
          for(let k=1;k<sides-1;k++)indices.push(first,first+k,first+k+1);
        previous=first;
      }
    };
    if(conifer){
      const layers=detailed?4:2;
      for(let i=0;i<layers;i++){
        const f=i/(layers-1);
        crown(0,.4+.4*f,0,1-f*.63,(detailed?.23:.3)-.033*f,i);
      }
    }else{
      const h=umbrella?.16:.33,y=1-h;
      crown(lean,y,0,detailed?.73:1,h,.4);
      if(detailed)for(let i=0;i<5;i++){
        const a=i*2.4;
        crown(lean+.51*Math.sin(a),y-.046*(1+Math.sin(a)),.51*Math.cos(a),.52,h*(.64+.1*Math.cos(a)),i);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

// Latitude rows share a fixed origin on WGS84. Quantising longitude per
// row keeps sectors roughly 55 m wide without a discontinuity at ±180°.
const scale=2000;
const columns=(row:number)=>Math.round(360*scale*Math.cos((row+.5)/scale*Math.PI/180));
type Sector={key:number;row:number;column:number;cols:number;distance:number;lat:number;lon:number};
function neighbourhood(f:PlanetFrame){
  const list:Sector[]=[];
  const row=Math.floor(f.lat*scale);
  for(let i=row-5;i<=row+5;i++){
    const cols=columns(i),u=(wrapLongitude(f.lon)+180)*cols/360;
    for(let j=Math.floor(u)-5;j<=Math.floor(u)+5;j++){
      const distance=(i+.5-f.lat*scale)**2+(j+.5-u)**2;
      if(distance>5.3**2)continue;
      const column=(j+cols)%cols;
      list.push({key:i*1e6+column,row:i,column,cols,distance,lat:(i+.5)/scale,lon:(column+.5)*360/cols-180});
    }
  }
  return list.sort((a,b)=>a.distance-b.distance);
}

type Stem={form:Form;matrix:T.Matrix4;color:T.Color;height:number;lod?:number;mapped:boolean};
function populate(cell:Sector,chart:Chart,districts:CitySurvey[]){
  const stems:Stem[]=[];
  const {row,column,cols}=cell;
  const west=column*360/cols-180;
  const south=row/scale;
  const plant=(lat:number,lon:number,seed:number,mapped:boolean)=>{
    if(stems.length>=48)return;
    const random=()=>{
      seed=(Math.imul(seed,1664525)+1013904223)|0;
      return (seed>>>0)/4294967296;
    };
    let park=false;
    for(const district of districts)if(district.contains(lat,lon)){
      if(!district.ready)return;
      const p=district.locate(lat,lon);
      if(mapped){
        if(district.roof(p.x,p.z,.12)!==null)return;
      }else if(district.park(p.x,p.z))park=true;
      else if(district.trees.length||district.hasParks)return;
    }
    const sample=surfacePoint(lat,lon);
    if(sample.wet||sample.shore<1.6||(!mapped&&cityPaving(lat,lon,districts)))return;
    const style=canopy(lat,lon,sample.height,surfaceBiome(lat,lon,sample.height),mapped||park);
    if(!style||(!mapped&&random()>style.chance))return;
    const {form}=style;
    const shape=profiles[form];
    const height=shape.height*style.scale*(.61+random()*.57);
    const radius=shape.width*height*(.86+.25*random());
    const p=geoToECEF({lat,lon,altitude:sample.height});
    const foot=new T.Vector3(p.x,p.y,p.z).applyMatrix4(chart.inverse);
    const matrix=new T.Matrix4().makeRotationY(tau*random()).scale(new T.Vector3(radius,height,radius)).setPosition(foot);
    const color=new T.Color(shape.color).multiplyScalar(.69+random()*.54);
    stems.push({form,matrix,color,height,mapped});
  };
  for(const district of districts)for(const [lon,lat] of district.treesAt(cell.lat,cell.lon)){
    if(Math.floor(lat*scale)===row&&Math.floor((wrapLongitude(lon)+180)*cols/360)===column)
      plant(lat,lon,Math.floor(lat*1e7)^Math.floor(lon*1e7),true);
  }
  for(let j=0;j<5;j++)for(let i=0;i<5;i++){
    let seed=Math.imul(row*5+j,0x6c078965)^Math.imul(column*5+i,0x5f356495);
    const jitter=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return .15+(seed>>>0)*.7/4294967296;};
    plant(south+(j+jitter())/(scale*5),west+(i+jitter())*72/cols,seed,false);
  }
  return stems;
}

function treeMaterial(time:{value:number}){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.treeTime=time;
    shader.vertexShader='uniform float treeTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 base=(modelMatrix*instanceMatrix[3]).xyz;
      float reach=distance(cameraPosition,base);
      float gust=sin(dot(instanceMatrix[3].xz,vec2(.17,.13))+treeTime*1.31);
      transformed.x+=.028*position.y*position.y*gust;
      transformed*=1.-smoothstep(171.,224.,reach);
    `);
  };
  return material;
}

export class Woodland {
  readonly root=new T.Group();
  readonly stats={sectors:0,prepared:0,trees:0,mapped:0,drawn:0,detailed:0};
  private readonly time={value:0};
  private readonly material=treeMaterial(this.time);
  private readonly cells=new Map<number,Stem[]>();
  private readonly dirty=new Set<number>();
  private readonly meshes=new Map<string,T.InstancedMesh>();
  private readonly eye=new T.Vector3();
  private readonly tinted=new T.Color();
  private readonly foliage=new T.Color(0xc27736);
  private chart?:Chart;
  private districts:CitySurvey[]=[];
  private queue:Sector[]=[];
  private lastLat=Infinity;
  private lastLon=Infinity;
  private batch(form:Form,near:boolean){
    const key=form+(near?'-proche':'-loin');
    let mesh=this.meshes.get(key);
    if(!mesh){
      mesh=new T.InstancedMesh(geometry(form,near),this.material,near?288:1600);
      mesh.name='Arbre · '+key;
      mesh.frustumCulled=false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count*3),3).setUsage(T.DynamicDrawUsage);
      mesh.count=0;
      this.meshes.set(key,mesh);
      this.root.add(mesh);
    }
    return mesh;
  }
  reset(){
    this.cells.clear();this.dirty.clear();this.queue=[];this.districts=[];this.chart=undefined;
    this.root.visible=false;
    for(const mesh of this.meshes.values())mesh.count=0;
    Object.assign(this.stats,{sectors:0,prepared:0,trees:0,mapped:0,drawn:0,detailed:0});
  }
  update(f:PlanetFrame,chart:Chart,visibility?:Visibility){
    const stats=this.stats;
    if(f.agl>380||Math.abs(f.lat)>69.1){
      if(this.chart)this.reset();
      return;
    }
    this.root.visible=true;
    const districts=cityIndexes(f.lat,f.lon,370);
    const changed=this.chart!==chart||districts.length!==this.districts.length||districts.some((d,i)=>d!==this.districts[i]);
    if(changed){
      if(this.chart!==chart){
        this.cells.clear();this.dirty.clear();
        this.chart=chart;
      }else{
        // A streamed street tile affects only its own neighbourhood. Keep
        // the previous trees until their replacement sector is ready.
        const delta=districts.filter(d=>!this.districts.includes(d))
          .concat(this.districts.filter(d=>!districts.includes(d)));
        for(const c of this.queue)if(delta.some(d=>d.contains(c.lat,c.lon,64)))this.dirty.add(c.key);
      }
      this.districts=districts;
    }
    if(changed||Math.abs(f.lat-this.lastLat)+Math.abs(f.lon-this.lastLon)>.00014){
      this.lastLat=f.lat;this.lastLon=f.lon;
      this.queue=neighbourhood(f);
      const wanted=new Set(this.queue.map(c=>c.key));
      for(const key of this.cells.keys())if(!wanted.has(key))this.cells.delete(key);
      for(const key of this.dirty)if(!wanted.has(key))this.dirty.delete(key);
    }
    const deadline=performance.now()+.8;
    stats.prepared=0;
    for(const sector of this.queue){
      if(this.cells.has(sector.key)&&!this.dirty.has(sector.key))continue;
      const nearby=districts.filter(d=>d.contains(sector.lat,sector.lon,64));
      if(nearby.some(d=>!d.ready))continue;
      this.cells.set(sector.key,populate(sector,chart,nearby));
      this.dirty.delete(sector.key);
      if(++stats.prepared>=3||performance.now()>=deadline)break;
    }
    stats.sectors=this.cells.size;
    stats.trees=stats.drawn=stats.detailed=stats.mapped=0;
    for(const mesh of this.meshes.values())mesh.count=0;
    this.material.emissive.setHex(f.thermal?0x052a46:0);
    this.time.value=f.time;
    const offset=(f.jd-2451545)/365.2425+(f.lat<0?.5:0);
    const season=Number.isFinite(offset)?Math.max(0,Math.cos((offset-.8)*tau))**5:0;
    this.root.updateWorldMatrix(true,false);
    const camera=visibility?.camera.position;
    for(const stems of this.cells.values())for(const tree of stems){
      stats.trees++;
      if(tree.mapped)stats.mapped++;
      const h=tree.height;
      const p=this.eye.setFromMatrixPosition(tree.matrix).applyMatrix4(this.root.matrixWorld);
      const distance=camera?p.distanceTo(camera):Math.hypot(p.x,p.y-f.altitude,p.z);
      if(distance>=224||distance<1.25)continue;
      // Preserve the ramp, landing area and pilot's silhouette. These
      // decorative trees never change the landing controller's clearance.
      if(p.x*p.x+p.z*p.z<(f.onFoot?1.6:10)**2)continue;
      if(visibility&&!visibility.sphereVisible(p.x,p.y+h*.5,p.z,h*.96))continue;
      const close=(tree.lod=detailBand(distance,[62],tree.lod))===0;
      const mesh=this.batch(tree.form,close);
      if(mesh.count>=mesh.instanceMatrix.count)continue;
      const c=this.tinted.copy(tree.color);
      if(tree.form==='oak'&&season)c.lerp(this.foliage,season*.78);
      mesh.setMatrixAt(mesh.count,tree.matrix);
      mesh.setColorAt(mesh.count++,c);
      stats.drawn++;if(close)stats.detailed++;
    }
    for(const mesh of this.meshes.values()){
      mesh.visible=mesh.count>0;
      if(mesh.visible)for(const attr of [mesh.instanceMatrix,mesh.instanceColor!]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,attr.itemSize*mesh.count);attr.needsUpdate=true;
      }
    }
  }
  dispose(){
    this.reset();
    for(const mesh of this.meshes.values()){mesh.dispose();mesh.geometry.dispose();}
    this.material.dispose();
    this.meshes.clear();this.root.clear();
  }
}
