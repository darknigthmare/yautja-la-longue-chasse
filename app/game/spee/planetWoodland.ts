import * as T from 'three';
import {wrapLongitude} from './geo.ts';
import {groundECEF} from './earthDatum.ts';
import {cityIndexes,cityPaving,type CitySurvey} from './planetObstacles.ts';
import {earthHabitats} from './earthEcoregions.ts';
import {worldCover} from './worldCover.ts';
import {fieldAt,groundAt} from './streamedRegions.ts';
import type {Cover} from './osmStyles.ts';
import {cellOf,cellSide,chill,wild} from './earthForest.ts';
import type {Rooted} from './EarthWoods.ts';
import {treeKinds,type TreeKind} from './treeShapes.ts';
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
  eucalypt:{height:16,width:.29,color:0x597c61},
  orchard:{height:4.7,width:.54,color:0x63833d},
  scrub:{height:1.55,width:.86,color:0x827937},
};
type Form=keyof typeof profiles;
// The same kinds as in the woods of the open country, with their height in metres at size 1.
const grown:Partial<Record<Form,[TreeKind,number]>>={oak:['oak',10.2],pine:['pine',14.1],spruce:['pine',14.1],rainforest:['jungle',26],acacia:['acacia',7],palm:['palm',9],eucalypt:['eucalypt',19]};

// A visual assemblage, never a claim about a surveyed species. The treeline
// falls towards the poles and up the mountains. Wet shores use a lower canopy.
export function canopy(lat:number,lon:number,height:number,biome:ReturnType<typeof surfaceBiome>,mapped=false){
  const latitude=Math.abs(lat),cold=latitude+Math.max(0,height-300)*.012;
  if(biome==='ocean'||biome==='ice'||cold>70||latitude>69||height>2900)return;
  const wet=biome==='wetland',forest=biome==='forest';
  const tropical=cold<25;
  const mediterranean=lat>29&&lat<46&&lon> -11&&lon<40;
  const savanna=tropical&&(biome==='grass'||biome==='desert')&&!mapped;
  const australia=lat< -10.5&&lat> -44&&lon>112&&lon<154&&earthHabitats.at(lat,lon)?.realm==='Australasia';
  const form:Form=cold>53?'spruce':mediterranean?'pine':australia?'eucalypt':savanna?'acacia':
    tropical?(wet||mapped?'palm':'rainforest'):'oak';
  let chance=forest?.81:wet?.26:biome==='mountain'?.12:biome==='desert'?0:savanna?.09:.042;
  if(mapped)chance=.31;
  const edge=1-T.MathUtils.smoothstep(cold,57,70);
  return {form,chance:chance*edge,scale:(.45+.55*edge)*(mapped?.78:1)};
}

// Treat mapped land-use as a density mask. It is not a census of
// individual trees. A mapped trunk always takes precedence over a stand.
function stand(lat:number,lon:number,h:number,mapped:boolean,cover:Cover|undefined){
  const biome=surfaceBiome(lat,lon,h,false);
  const local=canopy(lat,lon,h,biome,mapped||cover==='park');
  if(!local||mapped||!cover)return local;
  if(cover==='grass')return;
  if(cover==='forest')return canopy(lat,lon,h,'forest');
  if(cover==='park')return local;
  const edge=1-T.MathUtils.smoothstep(Math.abs(lat)+Math.max(0,h-300)*.012,57,70);
  return {form:cover,chance:(cover==='orchard'?.95:.63)*edge,scale:local.scale};
}

function geometry(form:Form,detailed:boolean){
  const pos:number[]=[],colors:number[]=[],indices:number[]=[],leaves:number[]=[];
  let leaf=0;
  const sides=detailed?8:5;
  const point=(x:number,y:number,z:number,r:number,g:number,b:number)=>{
    pos.push(x,y,z);colors.push(r,g,b);leaves.push(leaf);
  };
  function join(a:number,b:number,n:number){
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      indices.push(a+i,b+i,a+j,a+j,b+i,b+j);
    }
  }
  const conifer=form==='spruce',palm=form==='palm',umbrella=form==='acacia'||form==='pine';
  const shrub=form==='scrub',gum=form==='eucalypt';
  const top=palm?.91:conifer?.82:umbrella?.76:shrub?.34:.6;
  const lean=palm?.24:gum?.14:.045;
  const width=palm?.044:conifer?.064:.043;
  const n=detailed?7:4;
  for(let i=0;i<3;i++)for(let j=0;j<n;j++){
    const a=tau*j/n,r=width*[2.1,1,.65][i];
    const c=.16+i*.081;
    point(lean*i*i/4+r*Math.sin(a),[-.065,.13,top][i],r*Math.cos(a),gum?c*2:c,gum?c*1.94:c*.65,gum?c*1.82:c*.4);
  }
  join(0,n,n);join(n,n*2,n);
  leaf=1;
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
        for(let k=1;k<sides-1;k++){
          if(!j)indices.push(first,first+k,first+k+1);
          else if(j===layers.length-1)indices.push(first,first+k+1,first+k);
        }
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
      const h=umbrella?.16:gum?.225:shrub?.47:.33,y=1-h;
      crown(lean,y,0,detailed?(gum?.58:.73):1,h,.4);
      if(detailed)for(let i=0;i<5;i++){
        const a=i*2.4,s=Math.sin(a),c=Math.cos(a);
        const length=gum?.63:.51;
        const level=y-(gum?.1:.046)*(1+s);
        if(!shrub){
          // Tapered branches, connected to the trunk and to each outer
          // cluster of leaves. Part of the same near instanced geometry.
          const j=pos.length/3;
          leaf=0;
          for(let k=0;k<2;k++)for(let v=0;v<4;v++){
            const angle=tau*v/4,r=k?.012:.031;
            const lateral=r*Math.cos(angle),along=k?length:0;
            point(lean*(k?1:.71)+s*along+c*lateral,(k?level:top*.77)+r*Math.sin(angle),
              c*along-s*lateral,gum?.42:.22,gum?.41:.16,gum?.38:.095);
          }
          join(j,j+4,4);leaf=1;
        }
        crown(lean+length*s,level,length*c,gum?.38:.52,h*(.64+.1*c),i);
        // Small irregular, opaque leaf sprays break up the close silhouette.
        // No alpha sorting or new draw call, also in thermal view.
        for(let k=0;k<6;k++){
          const q=a+1.24*(k-2.5)/2.5,dx=Math.sin(q),dz=Math.cos(q);
          const extension=(gum?.28:.39)+.055*Math.cos(23*q);
          const x=lean+length*s+extension*dx,z=length*c+extension*dz;
          const y=level+h*.29*Math.sin(11*q);
          const j=pos.length/3,b=.09+.03*Math.sin(k*17);
          point(x-b*dz,y,z+b*dx,.61,.72,.54);
          point(x+b*dz,y-.08*h,z-b*dx,.63,.77,.53);
          point(x+.16*dx,y+h*.32,z+.16*dz,1.14,1.22,.91);
          point(x+.21*dx,y-h*.13,z+.21*dz,.81,.97,.68);
          indices.push(j,j+1,j+2,j+2,j+1,j+3);
        }
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('leaf',new T.Uint8BufferAttribute(leaves,1));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

// Latitude rows share a fixed origin on WGS84. Quantising longitude per
// row keeps sectors roughly 55 m wide without a discontinuity at ±180°.
const scale=2000;
const autumn=new T.Color(1.7,.86,.36);
const columns=(row:number)=>Math.round(360*scale*Math.cos((row+.5)/scale*Math.PI/180));
type Sector={key:number;row:number;column:number;cols:number;distance:number;lat:number;lon:number};
function neighbourhood(f:PlanetFrame,radius:number){
  const n=Math.ceil(radius);
  const list:Sector[]=[];
  const row=Math.floor(f.lat*scale);
  for(let i=row-n;i<=row+n;i++){
    const cols=columns(i),u=(wrapLongitude(f.lon)+180)*cols/360;
    for(let j=Math.floor(u)-n;j<=Math.floor(u)+n;j++){
      const distance=(i+.5-f.lat*scale)**2+(j+.5-u)**2;
      if(distance>(radius+.3)**2)continue;
      const column=(j+cols)%cols;
      list.push({key:i*1e6+column,row:i,column,cols,distance,lat:(i+.5)/scale,lon:(column+.5)*360/cols-180});
    }
  }
  return list.sort((a,b)=>a.distance-b.distance);
}

type Stem={form:Form;matrix:T.Matrix4;color:T.Color;height:number;lod?:number;mapped:boolean;/** Stands for the woods of the open country, beyond their reach. */distant?:boolean;rooted?:Rooted;leaves?:T.Color};
function populate(cell:Sector,chart:Chart,districts:CitySurvey[],urban:boolean){
  const stems:Stem[]=[];
  const {row,column,cols}=cell;
  const west=column*360/cols-180;
  const south=row/scale;
  const plant=(lat:number,lon:number,seed:number,mapped:boolean,row=false)=>{
    if(stems.length>=48)return;
    const random=()=>{
      seed=(Math.imul(seed,1664525)+1013904223)|0;
      return (seed>>>0)/4294967296;
    };
    // Outside the surveys, the woods of `earthForest` take over at the same border.
    if(urban&&!districts.some(d=>d.contains(lat,lon,cellSide)))return;
    let cover:Cover|undefined;
    for(const district of districts)if(district.contains(lat,lon)){
      if(!district.ready)return;
      const p=district.locate(lat,lon);
      if(mapped){
        if(district.roof(p.x,p.z,row?1.6:.12)!==null)return;
      }else{
        const mask=district.greenAt(p.x,p.z);
        if(mask)cover??=mask;
        else if(!district.streamed&&(district.trees.length||district.hasParks))return;
      }
    }
    if(!cover&&!mapped){
      const surveyed=groundAt(lat,lon)?.kind;
      if(surveyed==='forest'||surveyed==='grass'||surveyed==='park'||surveyed==='orchard'||surveyed==='scrub')cover=surveyed;
      else if(surveyed&&surveyed!=='wetland')return;
    }
    const sample=surfacePoint(lat,lon);
    if(sample.wet||sample.shore<1.6||((row||!mapped)&&cityPaving(lat,lon,districts)))return;
    const cell=cellOf(lat,lon),distant=!mapped&&cover!=='orchard'&&wild(cell.row,cell.col);
    if(distant&&cover!=='forest'||!mapped&&fieldAt(lat,lon))return;
    const style=stand(lat,lon,sample.height,mapped,cover);
    if(!style||(!mapped&&random()>style.chance))return;
    // Far off, the same trees as those that stand near, a few crowns merged into one.
    const form=distant?style.form==='eucalypt'?'eucalypt':Math.abs(lat)<17?'rainforest':chill(lat,sample.height)>53?'spruce':'oak':style.form;
    const shape=profiles[form];
    const height=shape.height*style.scale*(row||form==='orchard'?.88+random()*.2:.61+random()*.57);
    const radius=shape.width*height*(.86+.25*random())*(distant?form==='spruce'?1.7:1.45:1);
    const p=groundECEF({lat,lon,altitude:sample.height});
    const foot=new T.Vector3(p.x,p.y,p.z).applyMatrix4(chart.inverse);
    const matrix=new T.Matrix4().makeRotationY(tau*random()).scale(new T.Vector3(radius,height,radius)).setPosition(foot);
    const color=new T.Color(shape.color).multiplyScalar((.69+random()*.54)*(distant&&form!=='spruce'?.55:1));
    const kind=grown[form],shade=.82+.3*random();
    const leaves=new T.Color(shade,shade,shade*.95);
    stems.push({form,matrix,color,height,mapped,distant,leaves,rooted:distant?undefined:kind&&{x:foot.x,y:foot.y-.05,z:foot.z,kind:treeKinds.indexOf(kind[0]),twist:random(),size:height/kind[1],tint:leaves.clone()}});
  };
  const existing=new Set<string>();
  for(const district of districts)for(const [lon,lat] of district.treesAt(cell.lat,cell.lon)){
    if(stems.length>=48)break;
    if(Math.floor(lat*scale)!==row||Math.floor((wrapLongitude(lon)+180)*cols/360)!==column)continue;
    const key=lat.toFixed(7)+'/'+lon.toFixed(7);
    if(existing.has(key))continue;
    existing.add(key);
    plant(lat,lon,Math.floor(lat*1e7)^Math.floor(lon*1e7),true);
  }
  for(const district of districts)for(const [lon,lat] of district.rowsAt(cell.lat,cell.lon)){
    if(Math.floor(lat*scale)===row&&Math.floor((wrapLongitude(lon)+180)*cols/360)===column)plant(lat,lon,Math.floor(lat*1e7)^Math.floor(lon*1e7),true,true);
  }
  const orchards=districts.filter(d=>d.hasOrchards);
  for(let j=0;j<5;j++)for(let i=0;i<5;i++){
    let seed=Math.imul(row*5+j,0x6c078965)^Math.imul(column*5+i,0x5f356495);
    const jitter=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return .15+(seed>>>0)*.7/4294967296;};
    const lat=south+(j+.5)/(scale*5),lon=west+(i+.5)*72/cols;
    const planted=orchards.some(d=>{
      const p=d.locate(lat,lon);
      return d.greenAt(p.x,p.z)==='orchard';
    });
    if(planted)plant(lat,lon,seed,false);
    else plant(south+(j+jitter())/(scale*5),west+(i+jitter())*72/cols,seed,false);
  }
  return stems;
}

function treeMaterial(time:{value:number},far:{value:number}){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.treeTime=time;shader.uniforms.treeFar=far;
    const shared='varying vec3 treeLocal; varying float treeLeaf;\n';
    shader.vertexShader=shared+'attribute float leaf;uniform float treeTime,treeFar;\n'+shader.vertexShader
      .replace('#include <color_vertex>',`
        #include <color_vertex>
        treeLeaf=leaf;
        if(leaf<.5)vColor.rgb=color;
      `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 base=(modelMatrix*instanceMatrix[3]).xyz;
      float reach=distance(cameraPosition,base);
      treeLocal=mat3(instanceMatrix)*position;
      float gust=sin(dot(instanceMatrix[3].xz,vec2(.17,.13))+treeTime*1.31);
      transformed.x+=.028*position.y*position.y*gust;
      transformed*=1.-smoothstep(.763*treeFar,treeFar,reach);
    `);
    shader.fragmentShader=shared+`
      float treeGrain(vec3 v){
        v=fract(v*vec3(.11369,.13787,.10987));
        v+=dot(v,v.yzx+19.19);
        return fract((v.x+v.y)*v.z);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      // Metre-scale detail follows the stem through recentering. Fade each
      // frequency before it reaches subpixel coverage during an approach.
      float footprint=length(fwidth(treeLocal));
      float fine=1.-smoothstep(.021,.08,footprint);
      float coarse=1.-smoothstep(.09,.36,footprint);
      if(treeLeaf>.5){
        float clump=treeGrain(floor(treeLocal*vec3(3.1,5.3,3.8)));
        float speck=treeGrain(floor(treeLocal*vec3(17.,34.,20.)));
        diffuseColor.rgb*=1.+coarse*(clump-.5)*.49+fine*(speck-.5)*.63;
        diffuseColor.r+=fine*.041*smoothstep(.71,.95,speck);
      }else{
        float grain=treeGrain(floor(treeLocal*vec3(58.,1.61,58.)));
        float groove=treeGrain(floor(treeLocal*vec3(15.,.41,15.)));
        diffuseColor.rgb*=(.62+.38*smoothstep(0.,2.2,treeLocal.y))*
          (1.+fine*(grain-.5)*.61+coarse*(groove-.5)*.39);
      }
    `);
  };
  return material;
}

export class Woodland {
  readonly root=new T.Group();
  readonly stats={sectors:0,prepared:0,trees:0,mapped:0,drawn:0,detailed:0};
  /** `urban`: only the trees of the surveyed towns. */
  private coverRevision=-1;
  private readonly urban:boolean;
  constructor(urban=false){this.urban=urban;}
  private readonly time={value:0};
  private readonly far={value:224};
  private readonly material=treeMaterial(this.time,this.far);
  /** Metres at which the last trees of the towns are drawn. */
  get reach(){return this.far.value;}
  set reach(metres:number){
    if(this.far.value===metres)return;
    this.far.value=metres;this.lastLat=Infinity;
    for(const [key,mesh] of this.meshes){mesh.removeFromParent();mesh.dispose();mesh.geometry.dispose();this.meshes.delete(key);}
  }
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
  /** Trees near enough for the full shapes of the woods, which draw them. */
  readonly guests:Rooted[]=[];
  /** Metres up to which they are handed over. */
  handover=0;
  private batch(form:Form,near:boolean){
    const key=form+(near?'-proche':'-loin');
    let mesh=this.meshes.get(key);
    if(!mesh){
      mesh=new T.InstancedMesh(geometry(form,near),this.material,near?288:this.far.value>224?9000:1600);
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
    this.guests.length=0;
    this.cells.clear();this.dirty.clear();this.queue=[];this.districts=[];this.chart=undefined;
    this.root.visible=false;
    for(const mesh of this.meshes.values())mesh.count=0;
    Object.assign(this.stats,{sectors:0,prepared:0,trees:0,mapped:0,drawn:0,detailed:0});
  }
  update(f:PlanetFrame,chart:Chart,visibility?:Visibility){
    const stats=this.stats;
    if(f.agl>this.far.value*1.7||Math.abs(f.lat)>69.1){
      if(this.chart)this.reset();
      return;
    }
    this.root.visible=true;
    const source=worldCover.revision()+earthHabitats.revision();
    if(this.coverRevision!==source){
      this.coverRevision=source;
      for(const c of this.queue)this.dirty.add(c.key);
    }
    const districts=cityIndexes(f.lat,f.lon,this.far.value+146);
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
      this.queue=neighbourhood(f,this.far.value<=224?5:this.far.value/55);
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
      this.cells.set(sector.key,populate(sector,chart,nearby,this.urban));
      this.dirty.delete(sector.key);
      if(++stats.prepared>=3||performance.now()>=deadline)break;
    }
    stats.sectors=this.cells.size;
    stats.trees=stats.drawn=stats.detailed=stats.mapped=this.guests.length=0;
    for(const mesh of this.meshes.values())mesh.count=0;
    this.material.emissive.setHex(f.thermal?0x052a46:0);
    this.time.value=f.time;
    const offset=(f.jd-2451545)/365.2425+(f.lat<0?.5:0);
    // Between the tropics and a little beyond, the woods stay green all year.
    const season=Number.isFinite(offset)?Math.max(0,Math.cos((offset-.8)*tau))**5*T.MathUtils.smoothstep(Math.abs(f.lat),25,36):0;
    this.root.updateWorldMatrix(true,false);
    const camera=visibility?.camera.position;
    for(const stems of this.cells.values())for(const tree of stems){
      stats.trees++;
      if(tree.mapped)stats.mapped++;
      const h=tree.height;
      const p=this.eye.setFromMatrixPosition(tree.matrix).applyMatrix4(this.root.matrixWorld);
      const distance=camera?p.distanceTo(camera):Math.hypot(p.x,p.y-f.altitude,p.z);
      if(distance>=this.far.value||distance<1.25)continue;
      // Preserve the ramp, landing area and pilot's silhouette. These
      // decorative trees never change the landing controller's clearance.
      if(p.x*p.x+p.z*p.z<(f.onFoot?1.6:10)**2)continue;
      if(tree.distant&&distance<this.handover)continue;
      if(tree.rooted&&distance<this.handover){
        if(tree.form==='oak')tree.rooted.tint.copy(tree.leaves!).lerp(autumn,season*.7);
        this.guests.push(tree.rooted);stats.drawn++;stats.detailed++;continue;
      }
      if(visibility&&!visibility.sphereVisible(p.x,p.y+h*.5,p.z,h*.96))continue;
      const close=(tree.lod=detailBand(distance*(visibility?.detailScale??1),[62],tree.lod))===0;
      const mesh=this.batch(tree.form,close);
      if(mesh.count>=mesh.instanceMatrix.count)continue;
      const c=this.tinted.copy(tree.color);
      if((tree.form==='oak'||tree.form==='orchard')&&season)c.lerp(this.foliage,season*.78);
      mesh.setMatrixAt(mesh.count,tree.matrix);
      mesh.setColorAt(mesh.count++,c);
      stats.drawn++;if(close)stats.detailed++;
    }
    for(const mesh of this.meshes.values()){
      mesh.visible=mesh.count>0;
      if(mesh.visible&&!f.thermal&&mesh.name.endsWith('-loin'))visibility?.surface?.trees.push(mesh);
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
