import { homeworldSceneSsrV78 } from '../../../tests/helpers/homeworld-scene-ssr-v78.mjs';
import { writeFileSync } from 'node:fs';
const loader=homeworldSceneSsrV78();
const W=loader.load('app/game/systems/homeworldOpenWorldV225.ts');
const I=loader.load('app/game/systems/homeworldInstancesV241.ts');
const H=loader.load('app/game/systems/homeworldHuntsV242.ts');
const E=loader.load('app/game/systems/homeworldEliteZonesV242.ts');
const regions=loader.load('app/game/systems/homeworldRegionsV68.ts').HOMEWORLD_REGION_IDS_V68;
const versions={worldVersion:231,explorationVersion:232,roadNetworkVersion:237,traversalMobilityVersion:238,instancesVersion:241,huntsVersion:242};
const setup={rankId:'elite',expeditions:[...regions],completedContracts:regions.flatMap(r=>['survey','guardian'].map(k=>`cave-${r}-${k}`))};
const idle={throttle:0,steer:0,brake:false,boost:false,interact:false};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const results=[];
for(const kind of ['cave','elite']) for(const role of kind==='cave'?['guard','boss']:['guard','boss','giant','world-boss']) {
 const region=kind==='cave'?'first-city-ruins':'ash-marches';
 const zone=I.instanceZoneV241(kind==='cave'?`cave-${region}-lower`:`elite-${region}`);
 let state=W.createOpenWorldV225('foot',{...versions,huntsSetupV242:setup});
 const entry=I.instanceEntranceV241(zone.complexId);
 state={...state,x:zone.spawn.x,y:zone.spawn.y,instancesV241:{...state.instancesV241,activeZoneId:zone.id,returnPoint:{x:entry.x,y:entry.y,heading:0,elevation:0,entranceId:entry.id}}};
 state=W.stepOpenWorldV225(state,idle).state;
 const target=state.huntsV242.zones[zone.id].enemies.find(e=>e.role===role);
 if(role==='world-boss') for(const enemy of state.huntsV242.zones[zone.id].enemies) if(enemy.role==='boss'||enemy.role==='giant') {enemy.hp=0;enemy.phase='down';state.huntsV242.kills.push(enemy.id);}
 let start=null;
 for(let j=0;j<16&&!start;j++) {
  const angle=j*Math.PI/8,p={x:target.x+Math.cos(angle)*(target.radius+80),y:target.y+Math.sin(angle)*(target.radius+80)};
  if(!I.instanceCollisionV241(zone,p,10)) start={...p,heading:angle+Math.PI};
 }
 if(!start)throw new Error('no legitimate attack point '+target.id);
 Object.assign(state,start,{tick:1000,health:100,energy:100,speed:0});
 state.huntsV242.tick=999;state.huntsV242.zones[zone.id].enteredTick=0;
 let n=0,hits=0,dodges=0,minEnergy=100,shots=0,melees=0;
 for(;n<18000&&state.health>0;n++) {
  const current=state.huntsV242.zones[zone.id].enemies.find(e=>e.id===target.id);
  if(current.hp<=0)break;
  const foes=state.huntsV242.zones[zone.id].enemies.filter(e=>e.hp>0&&e.phase!=='sealed'&&distance(e,state)<750).sort((a,b)=>distance(a,state)-distance(b,state));
  const focus=foes[0]??current;
  const d=distance(state,focus),angle=Math.atan2(focus.y-state.y,focus.x-state.x),error=Math.atan2(Math.sin(angle-state.heading),Math.cos(angle-state.heading));
  const closing=d>focus.radius+75&&Math.abs(error)<.2,escaping=d<focus.radius+25;
  const threat=foes.find(e=>e.phase==='windup'&&e.phaseTicks<=6&&H.huntShapeContainsV242(H.huntAttackShapeV242(e),state));
  const input={...idle,throttle:escaping?-1:closing?1:0,steer:Math.abs(error)>.025?Math.sign(error):0,brake:!(closing||escaping),
    melee:Math.abs(error)<.35,ranged:Math.abs(error)<.2&&state.energy>=76,dodge:!!threat&&state.huntsV242.dodgeCooldown===0&&state.energy>=20};
  const before=state;const result=W.stepOpenWorldV225(state,input);state=result.state;
  hits+=Number(state.health<before.health);minEnergy=Math.min(minEnergy,state.energy);
  dodges+=result.events.filter(e=>e.type==='hunt'&&e.action==='dodge').length;
  if(state.huntsV242.rangedCooldown>before.huntsV242.rangedCooldown)shots++;
  if(state.huntsV242.meleeCooldown>before.huntsV242.meleeCooldown)melees++;
 }
 const ending=state.huntsV242.zones[zone.id].enemies.find(e=>e.id===target.id);
 const result={kind,role,region,enemyId:target.id,maxHp:target.maxHp,outcome:ending.hp===0?'victory':state.health===0?'player-down':'timeout',ticks:n,seconds:n/60,health:state.health,energy:state.energy,minEnergy,hits,dodges,shots,melees,enemyHp:ending.hp,enemyPhase:ending.phase};
 results.push(result);console.log(JSON.stringify(result));
}
writeFileSync(new URL('./balance-probe.json', import.meta.url),JSON.stringify({scope:'Isolated encounter starting positions; native movement, health=100, energy=100, native AI/geometry/inputs. World boss prerequisite kills preset before simulation, awakening is real. Not an uninterrupted full expedition.',results},null,2));
