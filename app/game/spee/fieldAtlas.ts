import type {WorldBlueprint,WorldHazard} from '../systems/worldBlueprints';
import {WORLD_BLUEPRINTS_BY_MISSION} from '../systems/worldBlueprints';
import {planetaryDestinationV1,type PlanetaryTerrainV1} from '../systems/planetaryDestinationsV1';
import {planetaryRegionsV2,type PlanetaryRegionV2} from '../systems/planetaryRegionsV2';
import {buildPlanetaryExpeditionLevelV2} from '../systems/planetaryExpeditionV2';
import type {MissionId} from '../types';
import {add,dot,mul,sub,type StarNode} from './starCatalog';
import {surfaceFrame,surfacePoint,wrap,type ExoPoint} from './bodyFrame';
import data from './data/fieldSites.json';
import {headroom,lanesFor,shoreHeight} from './fieldLanes';

/** The native HuntCanvas plates use 60 world units per metre (see
 * reserveHuntArtPresentationV5). X and elevation come from the plate.
 * Depth, the two taxi aprons and the planetary attachment are authored
 * for SPEE. The same transform is used by landing, AI, visuals and saves. */
import {FIELD_SCALE,fieldX,CAMP_OFFSET,ease,riseAt} from './fieldLayout';
export {FIELD_SCALE,fieldX,fieldBand,CAMP_OFFSET} from './fieldLayout';
export type FieldXY={x:number;z:number};
export type FieldBox=FieldXY&{w:number;d:number;h:number;kind:'wall'|'rib'|'post'|'buttress'|'block'|'cover'|'ridge'|'trunk'|'stay'};
export type FieldDatum=ExoPoint&{level:number;heading:number};
const plots:Readonly<Record<string,FieldDatum>>=data.plots;
const biomes={jungle:'canopy',ice:'ice-shelf',volcano:'basalt',swamp:'marsh',desert:'dunes',
  ocean:'tidal',fungal:'fungal',ruins:'ruins'} as const;
const within=(b:FieldBox,x:number,z:number,r=0)=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r;
type Roof={x0:number;x1:number;half:number;bottom:number;top:number};
type SurveyPlate={
  region:Readonly<PlanetaryRegionV2>;ledge:number;fork:number;bridge:number;evidence:number;
  encounter:number;landmark:number;cache:number;trap:WorldHazard;roof?:Roof;
};
function plate(region:Readonly<PlanetaryRegionV2>):SurveyPlate{
  // Read the same layout generator as the campaign. Conditions and the
  // chosen route affect exposure, never the positions of these solids.
  const l=buildPlanetaryExpeditionLevelV2({
    bodyId:region.bodyId,regionId:region.id,routeId:'high',insertionSiteId:'landing',
    sequence:1,runId:region.id,checkpoint:null,allocatedCampKit:false,
    campEstablishedAtDeparture:false,cacheAvailableAtDeparture:true,environmentSecondsAtDeparture:0,
    elapsedGameMsAtDeparture:0,surfaceConditionsAtDeparture:null,
  })!;
  const w=l.world;
  const site=(suffix:string)=>l.authoredScene!.objectives.find(o=>o.id.endsWith('-'+suffix))!.sites[0];
  const evidence=site('evidence'),trap=w.hazards[0],ceiling=w.platforms.find(p=>p.id.endsWith('-roof'));
  const landmark=fieldX(site('landmark').x);
  const roof=ceiling&&{x0:fieldX(ceiling.x),x1:fieldX(ceiling.x+ceiling.width),half:9.55,
    top:(w.floorY-ceiling.y)*FIELD_SCALE,bottom:(w.floorY-ceiling.y-ceiling.height)*FIELD_SCALE};
  return {region,ledge:(w.floorY-evidence.y)*FIELD_SCALE,fork:fieldX(1100),evidence:fieldX(evidence.x),
    bridge:fieldX(trap.x+trap.width),encounter:landmark-2.5,landmark,cache:fieldX(site('cache').x),trap,roof};
}

/** Right-handed chart. +X follows the direction of the route, +Z is
 * to its right. Height (Y) is measured above the spheroid. */
function field(b:StarNode,id:string,region?:Readonly<PlanetaryRegionV2>,mission?:MissionId){
  const origin=plots[id],radius=b.radius,frame=surfaceFrame(origin);
  const survey=region?plate(region):undefined;
  const blueprint:WorldBlueprint|undefined=mission?WORLD_BLUEPRINTS_BY_MISSION[mission]:undefined;
  const terrain:PlanetaryTerrainV1=region?.terrain??biomes[blueprint!.biome];
  const centre=mul(frame.up,radius),sin=Math.sin(origin.heading),cos=Math.cos(origin.heading);
  const along=add(mul(frame.north,cos),frame.east,sin),right=add(mul(frame.east,cos),frame.north,-sin);
  const end=blueprint?fieldX(blueprint.width)+26:survey!.cache+10;
  const half=blueprint?40:19;
  const boxes:FieldBox[]=[];
  const block=(kind:FieldBox['kind'],x:number,z:number,w:number,d:number,h:number)=>boxes.push({kind,x,z,w,d,h});
  const roof=survey?.roof;
  const lanes=blueprint?lanesFor(blueprint,boxes):undefined;
  if(survey){
    const p=survey;
    // The door is at the same abscissa in both directions. The high
    // ramp and the low road split only after the exterior threshold.
    if(roof){
      const {x0,x1,half,top}=roof;
      for(const s of [-1,1]){
        block('wall',(x0+x1)/2,s*(half+.64),x1-x0,1.28,top);
        block('wall',x0+.2,s*(half+2.92)/2,.97,half-2.92,top);
        for(let x=x0+3;x<x1-1;x+=8.2)block('rib',x,s*(half-.24),1.2,.53,top);
      }
      block('wall',x1,0,1.44,half*2,top);
    }
    for(const s of [-1,1]){
      block('post',fieldX(790)+1.62,s*2.52,.46,.54,3.8);
      block('post',p.landmark,s*2.75,.65,.82,4.82);
      block('buttress',p.evidence+4,s*8.46,2.4,.74,1.85);
    }
    block('block',p.cache,1.86,.94,.79,.78);
    // The edge of the survey is open. Canopy and outcrop silhouettes
    // have real footprints shared by feet, rays and camera.
    const organic=['canopy','savanna','marsh','fungal','tidal'].includes(terrain);
    const seed=id.split('').reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,77);
    for(const s of [-1,1])for(let i=0;i<8;i++){
      const n=(seed>>>i*3)&7;
      const x=14.75+i*(p.cache-12)/8+n*.36;
      if(s<0&&Math.abs(x-CAMP_OFFSET.x)<14)continue;
      const z=s*(12+n*.56);
      if(organic&&n%3!==0){
        const w=.76+n*.12;
        block('trunk',x,z,w,w,3.8+n*.76);
      }else block('ridge',x,z,2.1+n*.38,1.45+n*.24,1.37+n*.83);
    }
  }
  function point(x=0,z=0){
    // Orthographic inversion on the local tangent plane. Do not lose
    // the centimetres of a footprint in a planet-sized float.
    const radial=Math.sqrt(Math.max(0,radius*radius-x*x-z*z));
    return surfacePoint(add(add(mul(frame.up,radial),along,x),right,z));
  }
  function local(p:ExoPoint){
    const d=sub(mul(surfaceFrame(p).up,radius),centre);
    return {x:dot(d,along),z:dot(d,right),range:Math.hypot(d.x,d.y,d.z)};
  }
  function inside(x:number,z:number,pad=0){
    return x>=-25-pad&&x<=end+pad&&Math.abs(z)<=half+pad||
      !!survey&&Math.hypot(x-CAMP_OFFSET.x,z-CAMP_OFFSET.z)<19+pad;
  }
  function margin(x:number,z:number){
    const strip=Math.max(-25-x,x-end,Math.abs(z)-half);
    return !survey?strip:Math.min(strip,Math.hypot(x-CAMP_OFFSET.x,z-CAMP_OFFSET.z)-19);
  }
  const rise=(x:number,z:number):number=>lanes?shoreHeight(lanes,x,z):riseAt(survey,x,z);
  function height(x:number,z:number){
    return origin.level+rise(x,z);
  }
  function under(x:number,z:number,r=0){
    return roof&&x>roof.x0-r&&x<roof.x1+r&&Math.abs(z)<roof.half+r?roof:undefined;
  }
  function solid(x:number,z:number,r=0){
    return boxes.find(o=>within(o,x,z,r));
  }
  function blocked(from:FieldXY,to:FieldXY,r=.46,sole=-Infinity){
    // Allow walking clear of an old save inside a new structure.
    for(const b of boxes){
      if(!within(b,to.x,to.z,r)||b.kind==='stay'&&sole>=height(b.x,b.z)+b.h-.04)continue;
      if(!within(b,from.x,from.z,r))return true;
      if(Math.hypot(to.x-b.x,to.z-b.z)<Math.hypot(from.x-b.x,from.z-b.z))return true;
    }
    return false;
  }
  function berth(x:number,z:number){
    return Math.hypot(x,z)<=9||!!survey&&Math.hypot(x-CAMP_OFFSET.x,z-CAMP_OFFSET.z)<=9;
  }
  function clearance(x:number,z:number){
    // Leave room for the aft ramp. Rise continuously over nearby solid
    // structures, including the raised side of the covered passage.
    let top=lanes?headroom(lanes,x,z):0;
    for(const b of boxes){
      const d=Math.max(0,Math.abs(b.x-x)-b.w/2,Math.abs(b.z-z)-b.d/2);
      top=Math.max(top,(rise(b.x,b.z)+b.h+4)*(1-ease(7,15,d)));
    }
    if(roof){
      const d=Math.max(0,roof.x0-x,x-roof.x1,Math.abs(z)-roof.half);
      top=Math.max(top,(roof.top+4)*(1-ease(7,15,d)));
    }
    return Math.max(0,top-rise(x,z));
  }
  function parking(camp=false){
    const {x,z}=camp&&survey?CAMP_OFFSET:{x:0,z:0};
    // The stern ramp points towards the reception lane.
    return {...point(x,z),heading:wrap(origin.heading+(z?-Math.PI/2:Math.PI))};
  }
  return {body:b.id,id,radius,origin,centre,along,right,end,half,terrain,survey,mission,blueprint,boxes,roof,lanes,
    point,local,inside,margin,height,under,solid,blocked,berth,clearance,parking};
}
export type FieldSite=ReturnType<typeof field>;
export type FieldPosition=FieldXY&{site:FieldSite};

/** Only three small local frames per surveyed planet, one per hunt.
 * The catalogue has no terrain authority on the 44 orbital entries. */
function atlas(b:StarNode){
  const d=planetaryDestinationV1(b.id);
  if(!d||d.access==='orbital-only'||b.kind!=='planet')return;
  const sites=d.missionId?[field(b,d.missionId,undefined,d.missionId)]:
    planetaryRegionsV2(b.id).map(r=>field(b,r.id,r));
  function at(x:number,y:number,z:number,margin=0):FieldPosition|undefined{
    const reach=254+margin;
    for(const site of sites){
      const dx=x-site.centre.x;
      if(dx>reach||dx< -reach)continue;
      const dy=y-site.centre.y;
      if(dy>reach||dy< -reach)continue;
      const dz=z-site.centre.z;
      if(dz>reach||dz< -reach)continue;
      const delta={x:dx,y:dy,z:dz},sx=dot(delta,site.along),sz=dot(delta,site.right);
      if(site.inside(sx,sz,margin))return {site,x:sx,z:sz};
    }
  }
  function locate(p:ExoPoint,margin=0){
    const {x,y,z}=mul(surfaceFrame(p).up,b.radius);
    return at(x,y,z,margin);
  }
  function blend(x:number,y:number,z:number,natural:number){
    const q=at(x,y,z,45);
    if(!q)return natural;
    const m=q.site.margin(q.x,q.z);
    const h=q.site.height(q.x,q.z);
    return h+(natural-h)*ease(0,45,m);
  }
  return {sites,at,locate,blend};
}
const fixed=new WeakMap<StarNode,ReturnType<typeof atlas>>();
export function fieldAtlas(b:StarNode){
  if(!fixed.has(b))fixed.set(b,atlas(b));
  return fixed.get(b);
}
