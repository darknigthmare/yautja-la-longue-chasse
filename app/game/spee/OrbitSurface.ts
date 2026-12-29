import * as THREE from 'three';
import { enuToGeo, localFrame, OSM_SITES, WGS84, wrapLongitude, type GeoPoint } from './geo';
import {surfaceWater} from './earthWater';
import {estimatedRegions,streamedRegions} from './streamedRegions.ts';
import {earthBudget} from './earthBudget.ts';
import { localRegions, osmRegion, VIADUC_ID } from './osm';
import { isRiviera, rivieraFrame } from './RivieraAtlas';
import { bridgeFrame } from './BridgeAtlas';
import { BRIDGE_ROAD_ID } from './bridge';
import {atlasRelief,atlasWidth,surveyFrame} from './atlasRelief';
import {PolarSheet} from './antarcticMask.ts';
import {globeTopography,paintGeography,topographySize} from './globeGeography';
import {marble} from './blueMarble';
import {satelliteUniforms,setGlobeDetailOnline,releaseGlobeDetail,globeDetailStatus,updateGlobeDetail} from './globeDetail';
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

// Local planar cartography at the end of the atlas zoom. Keep the polygon
// holes and metre widths used by the 3D terrain. No third-party tile requests.
function* inkTown(ctx:CanvasRenderingContext2D,region:Region,bounds=region.bounds,mode:'full'|'bridge'|'overlay'|'local'|'estimate'='full'){
  let work=0;
  const [w,s,e,n]=bounds;
  const size=ctx.canvas.width, kx=size/(e-w), ky=size/(n-s);
  const detail=mode==='overlay'||mode==='local'||mode==='estimate';
  if(mode!=='overlay'&&mode!=='estimate'){
    ctx.fillStyle='#827e6c';
    ctx.fillRect(0,0,size,size);
  }
  // Reject features before constructing Canvas paths, especially when
  // zooming in on one street of a dense neighbouring tile.
  const visible=(coords:number[][])=>{
    if(!detail)return true;
    const dx=40/kx,dy=40/ky;
    let left=true,right=true,above=true,below=true;
    for(const point of coords) {
      if(point[0]>=w-dx)left=false;
      if(point[0]<=e+dx)right=false;
      if(point[1]>=s-dy)below=false;
      if(point[1]<=n+dy)above=false;
      if(!(left||right||above||below))return true;
    }
    return false;
  };
  const path=(coords:number[][])=>{
    for(let i=0;i<coords.length;i++){
      const x=(coords[i][0]-w)*kx, y=(n-coords[i][1])*ky;
      if(i) ctx.lineTo(x,y); else ctx.moveTo(x,y);
    }
  };
  function* paint(polygons:Region['parks'],color:string){
    ctx.fillStyle=color;
    for(const shape of polygons) {
      if(++work===96){yield;work=0;}
      if(!visible(shape.ring))continue;
      ctx.beginPath();
      path(shape.ring);
      shape.holes?.forEach(path);
      ctx.fill('evenodd');
    }
  };
  yield* paint(region.parks,'#365839');
  yield* paint(region.water,'#063956');
  ctx.lineCap=ctx.lineJoin='round';
  const roads:Region['roads']=detail?[]:region.roads;
  if(detail)for(const road of region.roads){
    if(++work===96){yield;work=0;}
    if(visible(road.line))roads.push(road);
  }
  for(const border of detail?[true,false]:[false]){
    for(const {line,width} of roads) {
      if(++work===96){yield;work=0;}
      ctx.beginPath();
      path(line);
      const px=width*ky/111132;
      ctx.lineWidth=Math.max(.65,px)+(border?Math.max(1,Math.min(4,px*.32)):0);
      ctx.strokeStyle=border?'#403c38':detail?width>=8?'#d9b685':'#bab5a7':'#514c49';
      ctx.stroke();
    }
  }
  ctx.save();
  ctx.translate(1.7,2.4);
  yield* paint(region.buildings,'#383d42');
  ctx.restore();
  yield* paint(region.buildings,mode==='estimate'?'#ad997e':'#c7bca9');
  if(mode==='bridge'){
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

function drawTown(...args:Parameters<typeof inkTown>){
  const task=inkTown(...args);
  while(!task.next().done){/* Fixed local districts are pre-authored. */}
}

const towns=OSM_SITES.map(site=>osmRegion(site)!);
type WindowMap={
  lat:number;lon:number;span:number;bounds:number[];origin:ReturnType<typeof localFrame>;
  estimates:Region[];overlays:Region[];surveys:Region[];
};

function townWindow(lat:number,lon:number,span:number,old?:WindowMap){
  const radians=Math.PI/180,phi=lat*radians;
  const den=1-WGS84.e2*Math.sin(phi)**2;
  const halfLon=span*.5*Math.sqrt(den)/(WGS84.a*Math.cos(phi)*radians);
  const halfLat=span*.5*den**1.5/(WGS84.a*(1-WGS84.e2)*radians);
  const reuse=old&&span===old.span&&Math.abs(wrapLongitude(lon-old.lon))<halfLon*.24&&
    Math.abs(lat-old.lat)<halfLat*.24;
  if(reuse){lat=old.lat;lon=old.lon;}
  const bounds=reuse?old.bounds:[lon-halfLon,lat-halfLat,lon+halfLon,lat+halfLat];
  const overlaps=(r:Region)=>{
    const [w,s,e,n]=r.bounds;
    const shift=360*Math.round((lon-(w+e)*.5)/360);
    return w+shift<bounds[2]&&e+shift>bounds[0]&&s<bounds[3]&&n>bounds[1];
  };
  const photos=globeDetailStatus();
  const estimates=photos.loaded>=4&&photos.zoom>=15?[]:Array.from(estimatedRegions.values()).filter(overlaps);
  const overlays=Array.from(streamedRegions.values()).filter(overlaps);
  const surveys=[...towns,...localRegions.values()].filter(overlaps);
  if(!overlays.length&&!surveys.length&&!estimates.length)return;
  const same=(a:Region[],b:Region[])=>a.length===b.length&&a.every((r,i)=>r===b[i]);
  if(reuse&&same(old.estimates,estimates)&&same(old.overlays,overlays)&&same(old.surveys,surveys))return old;
  return {lat,lon,span,bounds,origin:localFrame({lat,lon,altitude:0}),estimates,overlays,surveys};
}

function* drawWindow(ctx:CanvasRenderingContext2D,frame:WindowMap){
  const size=ctx.canvas.width;
  ctx.clearRect(0,0,size,size);
  const [west,s,east,n]=frame.bounds;
  const kx=size/(east-west),ky=size/(n-s);
  function* paint(region:Region,mode:'local'|'overlay'|'estimate'){
    const [w,b,e,t]=region.bounds;
    // Unwrap each tile around the camera, including both sides of 180°.
    const shift=360*Math.round((frame.lon-(w+e)*.5)/360);
    const x=(w+shift-west)*kx,y=(n-t)*ky;
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.floor(x),Math.floor(y),Math.ceil((e-w)*kx)+1,Math.ceil((t-b)*ky)+1);
    ctx.clip();
    if(mode==='estimate')ctx.globalAlpha=.6;
    yield* inkTown(ctx,region,[west-shift,s,east-shift,n],mode);
    ctx.restore();
  }
  for(const region of frame.estimates)yield* paint(region,'estimate');
  for(const region of frame.overlays)yield* paint(region,'overlay');
  // Permanent and player-installed maps cover only their own footprints.
  for(const region of frame.surveys)yield* paint(region,'local');
}

export class OrbitSurface {
  private topography?:THREE.DataTexture;
  private readonly surveys=atlasRelief();
  private surveyTexture?:THREE.DataTexture;
  private baseFrame=new THREE.Vector4();
  get reliefStatus(){return this.surveys.status();}
  private waterVersion=-1;
  get onlyEstimates(){
    const m=this.windowMap;
    return !!m?.estimates.length&&!m.overlays.length&&!m.surveys.length;
  }
  private readonly polar=new PolarSheet();
  private coastTile?:ReturnType<typeof layer>;
  private cityTile?:ReturnType<typeof layer>;
  private region?:Region;
  private windowMap?:WindowMap;
  private pending?:{map:WindowMap;task:ReturnType<typeof drawWindow>};
  private cropped=false;
  private readonly origin=localFrame(bridgeFrame.crossing);
  private relief=new Map<Survey,THREE.DataTexture>();
  readonly uniforms={
    ...satelliteUniforms,
    elevationMap:{value:null as THREE.Texture|null},elevationFrame:{value:new THREE.Vector4()},fineRelief:{value:false},
    surveyAxes:{value:new THREE.Matrix3()},surveyEye:{value:new THREE.Vector3()},surveyGrid:{value:new THREE.Vector4()},
    shoreline:{value:null as THREE.Texture|null}, coastFrame:{value:new THREE.Vector4()},
    cityMap:{value:null as THREE.Texture|null}, cityFrame:{value:new THREE.Vector4()},
    hillMap:{value:null as THREE.Texture|null}, hillFrame:{value:new THREE.Vector4()},
    riviera:{value:false}, crossing:{value:false},
    bridgeAxes:{value:new THREE.Matrix3()},bridgeOffset:{value:new THREE.Vector3()},eyeNorm:{value:0},
    stops:{value:rivieraFrame.stops.map(([x,y])=>new THREE.Vector2(x,y))},
    localCoast:{value:false}, regional:{value:false}, urban:{value:false},
  };

  private cancelMap(){
    if(!this.pending)return;
    this.pending=undefined;
    const ctx=this.cityTile?.ctx;
    if(ctx){
      if(typeof ctx.reset==='function')ctx.reset();
      else ctx.canvas.width=ctx.canvas.width;
    }
  }

  private paint(target:WindowMap,resolution:number){
    const u=this.uniforms;
    if(this.cityTile&&this.cityTile.ctx.canvas.width!==resolution){
      this.cancelMap();this.cityTile.texture.dispose();
      this.cityTile=this.windowMap=this.region=undefined;
    }
    const tile=this.cityTile??=layer(resolution);
    const old=this.windowMap;
    if(this.pending&&this.pending.map.bounds!==target.bounds)this.cancelMap();
    if(!this.pending){
      if(old===target)return old;
      this.pending={map:target,task:drawWindow(tile.ctx,target)};
    }
    // A CanvasTexture already on the GPU stays untouched until the
    // drawing has finished. Never show a half-cleared or mislocated map.
    const until=performance.now()+(earthBudget.limited?1.7:3.1);
    for(let i=0;i<64;i++){
      if(this.pending.task.next().done){
        const map=this.pending.map;
        this.pending=undefined;
        tile.texture.needsUpdate=true;
        u.cityMap.value=tile.texture;
        const [w,s,e,n]=map.bounds;
        u.cityFrame.value.set(w,n,1/(e-w),1/(n-s));
        this.windowMap=map;
        this.region=undefined;
        return map;
      }
      if(performance.now()>=until)break;
    }
    if(!old||Math.abs(old.lat-target.lat)>(old.bounds[3]-old.bounds[1])*.35||
      Math.abs(wrapLongitude(old.lon-target.lon))>(old.bounds[2]-old.bounds[0])*.35)return;
    return old;
  }

  get sheet(){
    return {pixels:this.cityTile?.ctx.canvas.width??0,busy:!!this.pending,
      estimates:this.windowMap?.estimates.length??0,surveys:this.windowMap?.overlays.length??0};
  }

  update(distance:number,lat:number,lon:number,target:GeoPoint & {id?:string},eye?:THREE.Vector3,viewRatio=1.5,maxSize=4096,screen=0){
    const u=this.uniforms;
    if(eye)u.eyeNorm.value=(eye.x**2+eye.y**2)/WGS84.a**2+eye.z**2/WGS84.b**2-1;
    updateGlobeDetail(lat,lon,distance*viewRatio,maxSize);
    u.localCoast.value=distance<2_400_000;
    u.regional.value=u.urban.value=u.riviera.value=u.crossing.value=false;
    if(distance>18000){this.cancelMap();this.windowMap=undefined;}
    if(!u.localCoast.value){
      if(this.polar.pending||this.polar.background)u.coastFrame.value.z=0;
      this.polar.cancel();
      if(this.surveys.status().bytes)this.releaseSurvey();
      return;
    }
    const frame=u.coastFrame.value;
    const map=this.baseFrame;
    if(!map.z||Math.abs(wrapLongitude(lon-map.x))>5||Math.abs(lat-map.y)>5){
      if(!this.topography){
        this.topography=new THREE.DataTexture(new Uint8Array(topographySize**2*4),topographySize,topographySize);
        this.topography.magFilter=this.topography.minFilter=THREE.LinearFilter;
      }
      const area=globeTopography(this.topography.image.data as Uint8Array,lat,lon);
      map.set(area.lon,area.lat,area.span,area.span);
      this.topography.needsUpdate=true;
    }
    const local=this.surveys.update({lat,lon,span:distance*viewRatio});
    u.fineRelief.value=!!local;
    if(local){
      if(!this.surveyTexture){
        const tile=this.surveyTexture=new THREE.DataTexture(local.pixels,atlasWidth,atlasWidth);
        tile.magFilter=tile.minFilter=THREE.LinearFilter;
        tile.needsUpdate=true;
      }else if(this.surveyTexture.image.data!==local.pixels){
        this.surveyTexture.image.data=local.pixels;
        this.surveyTexture.needsUpdate=true;
      }
      u.elevationMap.value=this.surveyTexture;
      u.elevationFrame.value.set(local.lon,local.lat,local.dx*atlasWidth,local.dy*atlasWidth);
      if(eye){
        const {axes,eye:origin,c,s}=surveyFrame(local,eye);
        u.surveyAxes.value.set(...axes);
        u.surveyEye.value.set(...origin);
        u.surveyGrid.value.set(c,s,local.sample,atlasWidth);
      }else u.surveyGrid.value.set(0,0,0,0);
    }else{
      if(distance*viewRatio>460000&&this.surveyTexture)this.releaseSurvey();
      u.elevationMap.value=this.topography!;
      u.elevationFrame.value.copy(map);
    }
    const footprint=distance*viewRatio/(111132*Math.max(.08,Math.cos(lat*Math.PI/180)));
    const span=Math.min(64,Math.max(1/64,2**Math.ceil(Math.log2(footprint*2.35))));
    // Equal ground sampling in both directions. A square in degrees
    // would stretch a texel by almost five times at the Ross Ice Shelf.
    const metric=span<=4&&lat+span*.5< -60&&lat-span*.5> -90;
    const dy=metric?span*Math.max(.08,Math.cos(lat*Math.PI/180)):span;
    const water=!metric&&span<=1?surfaceWater.revision():-1;
    if(this.waterVersion!==water || frame.z!==span || metric!==(frame.w<0) ||
        Math.abs(wrapLongitude(lon-frame.x))>span*.24 || Math.abs(lat-frame.y)>dy*.24){
      const tile=this.coastTile??=layer(1024);
      if(!metric)paintGeography(tile.ctx,lon,lat,span);
      this.polar.start(tile.ctx,lat,lon,span,metric?dy:undefined);
      this.waterVersion=water;
      frame.set(lon,lat,span,metric?-dy:dy);
      u.shoreline.value=tile.texture;
      tile.texture.needsUpdate=true;
    }
    if(this.polar.update()&&this.coastTile)this.coastTile.texture.needsUpdate=true;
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
    const useWindow=!viaduct&&!isRiviera(target)&&Math.abs(lat)<85.1&&distance<=18000;
    const spanMetres=2**Math.ceil(Math.log2(Math.max(256,distance*viewRatio*1.7)));
    const request=useWindow?townWindow(lat,lon,spanMetres,this.pending?.map??this.windowMap):undefined;
    if(request){
      const large=screen>=1500&&maxSize>=4096&&!earthBudget.limited&&distance<=9000;
      const detail=this.paint(request,large?4096:2048);
      if(!detail)return;
      if(eye){
        // Reuse the viaduct's camera-relative UV projection at street
        // scale. Subtracting longitudes on the GPU loses sub-metre detail.
        const phi=detail.lat*Math.PI/180,lambda=detail.lon*Math.PI/180;
        u.bridgeAxes.value.set(
          -Math.sin(lambda),Math.cos(lambda),0,
          Math.sin(phi)*Math.cos(lambda),Math.sin(phi)*Math.sin(lambda),-Math.cos(phi),
          0,0,0).multiplyScalar(WGS84.a/detail.span);
        const offset=detail.origin.toENU(eye);
        u.bridgeOffset.value.set(offset.east,-offset.north,0).divideScalar(detail.span);
        u.crossing.value=true;
      }
      u.urban.value=true;
      return;
    }
    this.cancelMap();this.windowMap=undefined;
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
      const tile=this.cityTile??=layer(2048);
      if(cropped){
        const half=bridgeFrame.span/2;
        const nw=enuToGeo({east:-half,north:half,up:0},bridgeFrame.crossing);
        const se=enuToGeo({east:half,north:-half,up:0},bridgeFrame.crossing);
        drawTown(tile.ctx,region,[nw.lon,se.lat,se.lon,nw.lat],'bridge');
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
      u.crossing.value=true;
    }
    u.urban.value=true;
    u.riviera.value=isRiviera(target)&&distance<55_000;
  }

  private releaseSurvey(){
    this.surveys.close();
    this.surveyTexture?.dispose();
    this.surveyTexture=undefined;
    this.uniforms.elevationMap.value=this.topography??null;
    this.uniforms.fineRelief.value=false;
  }

  dispose() {
    this.releaseSurvey();
    setGlobeDetailOnline(false);releaseGlobeDetail();
    marble.close();
    this.topography?.dispose();
    this.polar.cancel();this.coastTile?.texture.dispose();
    this.cancelMap();
    this.cityTile?.texture.dispose();
    this.windowMap=undefined;
    this.relief.forEach(texture=>texture.dispose());
    this.relief.clear();
  }
}
