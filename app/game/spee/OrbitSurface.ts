import * as THREE from 'three';
import { enuToGeo, localFrame, OSM_SITES, WGS84, wrapLongitude, type GeoPoint } from './geo';
import { osmRegion, VIADUC_ID } from './osm';
import { isRiviera, rivieraFrame } from './RivieraAtlas';
import { bridgeFrame } from './BridgeAtlas';
import { BRIDGE_ROAD_ID } from './bridge';
import land from './data/land50m.json' with { type: 'json' };
import coast from './data/elevationRiviera.json' with { type: 'json' };
import vaduz from './data/elevationVaduz.json' with { type: 'json' };

type Region = NonNullable<ReturnType<typeof osmRegion>>;
type Survey = typeof coast | typeof vaduz;

// Decode once per survey. RGB stores east/north slopes and a square-root
// height ramp. Missing samples remain transparent. UV starts at north-west.
function reliefField(survey: Survey) {
  const {width, height, samplesPerDegree, north, int16BE} = survey;
  const dy = 111132/samplesPerDegree;
  const dx = dy*Math.cos((north-(height-1)/samplesPerDegree/2)*Math.PI/180);
  const binary = atob(int16BE);
  const h = new Int16Array(width * height);
  const bytes = new Uint8Array(h.length * 4);
  for (let i = 0; i < h.length; i++) h[i] = binary.charCodeAt(2*i) << 8 | binary.charCodeAt(2*i+1);
  for (let j = 1; j < height-1; j++) for (let i = 1; i < width-1; i++) {
    const p = i + j * width;
    if (Math.min(h[p],h[p-1],h[p+1],h[p-width],h[p+width]) === -32768) continue;
    const east = (h[p-1] - h[p+1]) / (2 * dx);
    const north = (h[p+width] - h[p-width]) / (2 * dy);
    const scale = 127 / Math.sqrt(1 + east*east + north*north);
    bytes[4*p] = Math.round(128 + east * scale);
    bytes[4*p+1] = Math.round(128 + north * scale);
    bytes[4*p+2] = Math.min(255,Math.round(255 * Math.sqrt(Math.max(0, h[p]) / 2600)));
    bytes[4*p+3] = 255;
  }
  const texture = new THREE.DataTexture(bytes, width, height);
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function layer(size:number) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d')!;
  const texture=new THREE.CanvasTexture(canvas);
  texture.flipY=false;
  return {ctx,texture};
}

// Rasterise the selection polygons into one moving georeferenced tile.
// Bbox pruning and reuse over several degrees keep this off the hot path.
function drawCoast(ctx:CanvasRenderingContext2D,lon:number,lat:number,span:number) {
  const size=ctx.canvas.width;
  ctx.fillStyle='black';
  ctx.fillRect(0,0,size,size);
  ctx.fillStyle='white';
  const scale=size/span/1e6;
  for(const copy of [lon,lon-360,lon+360]){
    const x=(copy-span/2)*1e6,y=(lat+span/2)*1e6;
    if(x>180e6||x+span*1e6< -180e6) continue;
    for(const {bbox,rings} of land.land) {
      if(bbox[0]>x+span*1e6||bbox[1]>y||bbox[2]<x||bbox[3]<y-span*1e6) continue;
      ctx.beginPath();
      for(const ring of rings) {
        let a=ring[0], b=ring[1];
        ctx.moveTo((a-x)*scale,(y-b)*scale);
        for(let i=2;i<ring.length;i+=2){
          a+=ring[i]; b+=ring[i+1];
          ctx.lineTo((a-x)*scale,(y-b)*scale);
        }
        ctx.closePath();
      }
      ctx.fill('evenodd');
    }
  }
}

// Local planar cartography at the end of the atlas zoom. Keep the polygon
// holes and metre widths used by the 3D terrain. No third-party tile requests.
function drawTown(ctx:CanvasRenderingContext2D,region:Region,bounds=region.bounds) {
  const [w,s,e,n]=bounds;
  const size=ctx.canvas.width, kx=size/(e-w), ky=size/(n-s);
  ctx.fillStyle='#827e6c';
  ctx.fillRect(0,0,size,size);
  const path=(coords:number[][])=>{
    for(let i=0;i<coords.length;i++){
      const x=(coords[i][0]-w)*kx, y=(n-coords[i][1])*ky;
      if(i) ctx.lineTo(x,y); else ctx.moveTo(x,y);
    }
  };
  const paint=(polygons:Region['parks'],color:string)=>{
    ctx.fillStyle=color;
    for(const shape of polygons) {
      ctx.beginPath();
      path(shape.ring);
      shape.holes?.forEach(path);
      ctx.fill('evenodd');
    }
  };
  paint(region.parks,'#365839');
  paint(region.water,'#063956');
  ctx.lineCap=ctx.lineJoin='round';
  ctx.strokeStyle='#514c49';
  for(const {line,width} of region.roads) {
    ctx.beginPath();
    path(line);
    ctx.lineWidth=Math.max(.5,width*ky/111132);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(1.7,2.4);
  paint(region.buildings,'#383d42');
  ctx.restore();
  paint(region.buildings,'#c7bca9');
  if(bounds!==region.bounds){
    const road=region.roads.find(way=>way.id===BRIDGE_ROAD_ID);
    if(!road) return;
    ctx.beginPath();
    path(road.line);
    const thickness=road.width*size/bridgeFrame.span;
    ctx.lineWidth=thickness+4;
    ctx.strokeStyle='#7bf8d6';
    ctx.stroke();
    ctx.lineWidth=thickness;
    ctx.strokeStyle='#083542';
    ctx.stroke();
  }
}

export class OrbitSurface {
  private coastTile?:ReturnType<typeof layer>;
  private cityTile?:ReturnType<typeof layer>;
  private region?:Region;
  private cropped=false;
  private readonly origin=localFrame(bridgeFrame.crossing);
  private relief=new Map<Survey,THREE.DataTexture>();
  readonly uniforms={
    shoreline:{value:null as THREE.Texture|null}, coastFrame:{value:new THREE.Vector3()},
    cityMap:{value:null as THREE.Texture|null}, cityFrame:{value:new THREE.Vector4()},
    hillMap:{value:null as THREE.Texture|null}, hillFrame:{value:new THREE.Vector4()},
    riviera:{value:false}, crossing:{value:false},
    bridgeAxes:{value:new THREE.Matrix3()},bridgeOffset:{value:new THREE.Vector3()},eyeNorm:{value:0},
    stops:{value:rivieraFrame.stops.map(([x,y])=>new THREE.Vector2(x,y))},
    localCoast:{value:false}, regional:{value:false}, urban:{value:false},
  };

  update(distance:number,lat:number,lon:number,target:GeoPoint & {id?:string},eye?:THREE.Vector3){
    const u=this.uniforms;
    u.localCoast.value=distance<2_400_000;
    u.regional.value=u.urban.value=u.riviera.value=u.crossing.value=false;
    if(!u.localCoast.value) return;
    const frame=u.coastFrame.value;
    const span=distance<120_000?6:30;
    if(frame.z!==span || Math.abs(wrapLongitude(lon-frame.x))>span*.24 || Math.abs(lat-frame.y)>span*.24){
      const tile=this.coastTile??=layer(1024);
      drawCoast(tile.ctx,lon,lat,span);
      frame.set(lon,lat,span);
      u.shoreline.value=tile.texture;
      tile.texture.needsUpdate=true;
    }
    if(distance>350_000) return;
    const survey=[coast,vaduz].find(({west,north,width,height,samplesPerDegree})=>
      lon>west-1&&lon<west+width/samplesPerDegree+1&&lat<north+1&&lat>north-height/samplesPerDegree-1);
    if(survey){
      const {west,north,width,height,samplesPerDegree}=survey;
      if(!this.relief.has(survey)) this.relief.set(survey,reliefField(survey));
      u.hillMap.value=this.relief.get(survey)!;
      u.hillFrame.value.set(west,north,samplesPerDegree/(width-1),samplesPerDegree/(height-1));
      u.regional.value=true;
    }
    if(distance>80_000) return;
    const viaduct=target.id===VIADUC_ID;
    const explicit=viaduct||isRiviera(target)||target.id?.startsWith('map-');
    const nearest=OSM_SITES.find(site=>Math.abs(site.lat-lat)<.024&&Math.abs(site.lon-lon)<.024);
    const region=(explicit?osmRegion(target):undefined)??osmRegion({lat,lon})??
      (nearest?osmRegion(nearest):osmRegion(target));
    if(!region) return;
    const [w,s,e,n]=region.bounds;
    const pad=distance/55_000;
    if(lon<w-pad||lon>e+pad||lat<s-pad||lat>n+pad) return;
    const cropped=viaduct&&!!eye&&distance<1100&&Math.abs(lon-bridgeFrame.crossing.lon)<.009
      &&Math.abs(lat-bridgeFrame.crossing.lat)<.006;
    if(this.region!==region||this.cropped!==cropped){
      this.cropped=cropped;
      const tile=this.cityTile??=layer(1024);
      if(cropped){
        const half=bridgeFrame.span/2;
        const nw=enuToGeo({east:-half,north:half,up:0},bridgeFrame.crossing);
        const se=enuToGeo({east:half,north:-half,up:0},bridgeFrame.crossing);
        drawTown(tile.ctx,region,[nw.lon,se.lat,se.lon,nw.lat]);
        const lat=bridgeFrame.crossing.lat*Math.PI/180,lon=bridgeFrame.crossing.lon*Math.PI/180;
        // ECEF -> east, south, up. The horizontal axes are measured in tile widths.
        u.bridgeAxes.value.set(
          -Math.sin(lon),Math.cos(lon),0,
          Math.sin(lat)*Math.cos(lon),Math.sin(lat)*Math.sin(lon),-Math.cos(lat),
          0,0,0).multiplyScalar(WGS84.a/bridgeFrame.span);
      } else drawTown(tile.ctx,region);
      tile.texture.needsUpdate=true;
      u.cityMap.value=tile.texture;
      u.cityFrame.value.set(w,n,1/(e-w),1/(n-s));
      this.region=region;
    }
    if(cropped){
      const offset=this.origin.toENU(eye);
      u.bridgeOffset.value.set(offset.east,-offset.north,0).divideScalar(bridgeFrame.span);
      u.eyeNorm.value=(eye.x**2+eye.y**2)/WGS84.a**2+eye.z**2/WGS84.b**2-1;
      u.crossing.value=true;
    }
    u.urban.value=true;
    u.riviera.value=isRiviera(target)&&distance<55_000;
  }

  dispose() {
    this.coastTile?.texture.dispose();
    this.cityTile?.texture.dispose();
    this.relief.forEach(texture=>texture.dispose());
    this.relief.clear();
  }
}
