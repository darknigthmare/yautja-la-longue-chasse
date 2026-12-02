import fs from 'node:fs/promises';
import {homeworldQaModelV64} from './homeworld-qa-model-v64.mjs';
const a=homeworldQaModelV64(process.cwd(),['homeworldWorldV77.ts','homeworldAuthoredLotsV81.ts','homeworldUrbanPopulationV78.ts','homeworldDressingMountV113.ts','homeworldResidentVisibilityV100.ts','homeworldCivicWorldV80.ts','homeworldGeometryV64.ts','homeworldNavigationV77.ts','homeworldCity.ts','homeworldUrbanLayoutV78.ts','homeworldStreetModulesV78.ts','homeworldCourtArtV80.ts','homeworldPublicLifeV112.ts']);
const ignore=new Set(['urban-v84:stable-supplies','urban-v84:stable-harness','urban-v84:kennel-return','urban-v84:kennel-care']);
const residents=[...a.HOMEWORLD_RESIDENTS_V77,...a.HOMEWORLD_URBAN_EXTRAS_V78.filter(x=>!ignore.has(x.id)),...a.HOMEWORLD_PUBLIC_LIFE_V112];
const facade=[...a.HOMEWORLD_BUILDINGS_V77,...a.HOMEWORLD_DRESSING_FACADES_BUILT_V113];
const pointDist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
function segmentDistance(p,u,v){const dx=v.x-u.x,dy=v.y-u.y,t=Math.max(0,Math.min(1,((p.x-u.x)*dx+(p.y-u.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p.x-u.x-t*dx,p.y-u.y-t*dy);}
function routeDistance(level,p){let d=Infinity;for(const r of residents){if(r.levelId!==level)continue;for(let i=1;i<r.path.length;i++)d=Math.min(d,segmentDistance(p,r.path[i-1],r.path[i]));}return d;}
const protectedPoints=[...a.HOMEWORLD_POINTS_V77.map(x=>({level:x.levelId,p:x})),...a.HOMEWORLD_CONNECTORS_V77.flatMap(x=>[x.from,x.to].map(q=>({level:q.levelId,p:q.point}))),...a.HOMEWORLD_BUILDINGS_V77.map(b=>({level:b.levelId,p:a.homeworldBuildingDoorwayV64(b).threshold}))];
function protectedDistance(level,p){return Math.min(...protectedPoints.filter(q=>q.level===level).map(q=>pointDist(p,q.p)));}
function postAdmission(level,p){const rect=a.homeworldUrbanRectV78(p.x-36,p.y-26,p.x+36,p.y+26);return !a.HOMEWORLD_URBAN_RESERVES_V78.some(r=>r.levelId===level&&!r.id.includes(':clear:')&&a.homeworldUrbanOverlapV78(rect,r.polygon))&&!a.HOMEWORLD_URBAN_PROPS_V78.some(q=>q.levelId===level&&a.homeworldUrbanOverlapV78(rect,a.homeworldCourtPolygonV80(q)));}
function bodyClear(level,p){return postAdmission(level,p)&&a.homeworldCivicWalkableV80(level,p,{halfWidth:36,halfDepth:26})&&!a.homeworldResidentOccludedV100(level,p)&&!facade.some(b=>b.levelId===level&&a.shouldFadeHomeworldBuilding(b,p));}
function connection(level,p,q){const count=Math.ceil(pointDist(p,q)/2);for(let i=0;i<=count;i++){const f=count?i/count:0;if(!a.homeworldCivicWalkableV80(level,{x:p.x+(q.x-p.x)*f,y:p.y+(q.y-p.y)*f}))return false;}return true;}
function candidates(target){const found=[];for(let dx=-target.radius;dx<=target.radius;dx+=20)for(let dy=-target.radius;dy<=target.radius;dy+=20){const p={x:target.center.x+dx,y:target.center.y+dy};if(!bodyClear(target.level,p)||routeDistance(target.level,p)<90||protectedDistance(target.level,p)<130)continue;let approach=null;for(const [ax,ay]of [[0,70],[70,0],[-70,0],[0,-70]]){const q={x:p.x+ax,y:p.y+ay};if(bodyClear(target.level,q)&&protectedDistance(target.level,q)>90&&connection(target.level,p,q)){approach=q;break;}}if(approach)found.push({point:p,approach,routeDistance:routeDistance(target.level,p),protectedDistance:protectedDistance(target.level,p),targetDistance:pointDist(p,target.center)});}return found.sort((x,y)=>x.targetDistance-y.targetDistance).slice(0,32);}
const targets=[
{id:'stable-supplies',level:'0',center:{x:3490,y:4985},radius:160},
{id:'stable-harness',level:'0',center:{x:4240,y:5250},radius:180},
{id:'kennel-return',level:'0',center:{x:7380,y:5500},radius:160},
{id:'kennel-care',level:'0',center:{x:7545,y:5500},radius:160},
...a.HOMEWORLD_AUTHORED_COURTS_V81.filter(x=>x.levelId!=='0').map(x=>({id:x.id,label:x.label,level:x.levelId,center:{x:x.x,y:x.y},radius:240})),
...a.HOMEWORLD_BUILDINGS_V77.filter(x=>['clan-lodge','convoy-workshop','convoy-store','undercity-refuge'].includes(x.id)).map(x=>({id:x.id,label:x.label,level:x.levelId,center:a.homeworldBuildingDoorwayV64(x).approach,radius:300}))
];
const report={source:'ff7db2a16bccde1ac51fb1f90ec80a1eaeed2574 plus occlusion deda',extras:a.HOMEWORLD_URBAN_EXTRAS_V78.map(x=>({id:x.id,level:x.levelId,path:x.path})),rejections:a.HOMEWORLD_URBAN_EXTRA_REJECTIONS_V78,buildings:a.HOMEWORLD_BUILDINGS_V77.map(b=>({id:b.id,label:b.label,level:b.levelId,x:b.x,y:b.y,door:a.homeworldBuildingDoorwayV64(b)})),courts:a.HOMEWORLD_AUTHORED_COURTS_V81.map(x=>({id:x.id,label:x.label,level:x.levelId,district:x.districtId,focus:x.focus,x:x.x,y:x.y,pedestrian:x.pedestrian})),targets:targets.map(t=>({...t,candidates:candidates(t)}))};
await fs.mkdir('outputs/npc-capital-probes-20261202',{recursive:true});await fs.writeFile('outputs/npc-capital-probes-20261202/result.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({targets:report.targets.map(x=>({id:x.id,found:x.candidates.length})),rejections:report.rejections}));

console.log('NATIVE_ADMISSION '+JSON.stringify({rejections:report.rejections,targets:report.targets.map(t=>({id:t.id,level:t.level,candidates:t.candidates.slice(0,5)}))}));
