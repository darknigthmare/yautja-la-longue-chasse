import {homeworldSceneSsrV78} from '../../../tests/helpers/homeworld-scene-ssr-v78.mjs';
import {writeFileSync} from 'node:fs';
const l=homeworldSceneSsrV78(),H=l.load('app/game/systems/homeworldHuntsV242.ts'),I=l.load('app/game/systems/homeworldInstancesV241.ts'),E=l.load('app/game/systems/homeworldEliteZonesV242.ts'),Integration=l.load('app/game/systems/homeworldHuntIntegrationV242.ts');
const regions=l.load('app/game/systems/homeworldRegionsV68.ts').HOMEWORLD_REGION_IDS_V68;
const setup={rankId:'elite',expeditions:[...regions],completedContracts:[]};
const records=[];const failures=[];
for(const region of regions)for(const suffix of ['upper','lower','elite']){
 const zone=I.instanceZoneV241(suffix==='elite'?'elite-'+region:`cave-${region}-${suffix}`);
 const scene={zoneId:zone.id,region,kind:suffix==='elite'?'elite':'cave',level:zone.level,width:zone.width,height:zone.height,spawn:zone.spawn,
  ...(suffix==='elite'?{enemySpawns:Integration.eliteHuntSpawnsV242(zone.id)}:{}),collision:(p,r,f)=>I.instanceCollisionV241(zone,p,r,f)};
 const base=H.stepHuntsV242(H.createHuntsV242(setup),{...zone.spawn,heading:0,health:100,energy:100},scene,{},0);
 for(const source of base.hunts.zones[zone.id].enemies){
  let found=null;
  for(let k=0;k<32&&!found;k++){
   const a=k*Math.PI/16,p={x:source.x+Math.cos(a)*(source.radius+65),y:source.y+Math.sin(a)*(source.radius+65),heading:a+Math.PI,health:100,energy:100};
   if(scene.collision(p,10)||scene.collision(source,4,p)||H.huntBodyCollisionV242(base.hunts,zone.id,p,10))continue;
   let hunts=structuredClone(base.hunts);
   if(source.role==='world-boss'){
    for(const enemy of hunts.zones[zone.id].enemies)if(enemy.role==='boss'||enemy.role==='giant'){enemy.hp=0;enemy.phase='down';hunts.kills.push(enemy.id);}
    hunts=H.stepHuntsV242(hunts,p,scene,{},1).hunts;
   }
   const result=H.stepHuntsV242(hunts,p,scene,{melee:true},2),target=result.hunts.zones[zone.id].enemies.find(e=>e.id===source.id);
   if(target.hp<source.hp)found={x:p.x,y:p.y,damage:source.hp-target.hp};
  }
  if(!found)failures.push({id:source.id,region,role:source.role});
  records.push({id:source.id,region,role:source.role,reachableHit:!!found,...found});
 }
}
const result={description:'All production spawn points: clear player body, physical line of sight, actual melee damage. Dormant world bosses awakened using prerequisite defeat scenario before probing; no runtime source modification.',count:records.length,failures,records};
writeFileSync(new URL('./hit-access-probe.json', import.meta.url),JSON.stringify(result,null,2));
console.log(JSON.stringify({count:records.length,passed:records.filter(r=>r.reachableHit).length,failures}));
