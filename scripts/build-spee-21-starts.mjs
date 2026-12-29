/** Create independent practice missions with the production save codec.
 * No global progress, other slots, camera shortcuts or private profiles. */
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const out=resolve(process.argv[2]||'out/spee/Departs');
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export {createSpeeStore} from './storage';
    export {createSpeeState,isSpeeState,pilotSpace,leaveHelm} from './simulation';
    export {newLife} from './shipLife';
    export {newWatch,stops} from './clanWatch';
    export {survivor,trauma} from './exoClinic';
    export {wholeShip,CLAN_SHIP} from './starDamage';
    export {tending,bayOf,residentPet,ageBay} from './wildCargo';
    export {exoProtection,exoNiche} from './exoBestiary';
    export {regionOf} from './habitatCells';
    export {surfaceFrame,makeTerrain} from './exoTerrain';
    export {STAR_SYSTEMS,mul,starSystem,V} from './starCatalog';
    export {banishedIn,foeShip,canChallenge} from './starDuel';
    export {departSystem} from './navigation';
    export {starCommand,starTarget,stepStarflight,starLanding} from './starflight';
    export {newSpace,separate} from './space';
    export {triangulate,approach} from './wreckOrbit';
    export {homeLog,leaveHall} from './reserveDrop';
    export {HOME,HOME_ID} from './exoHome';
    export {countryOf} from './exoReserve';
    export {byDoor,doorHere} from './civicDoors';
    export {stations} from './regionalStations';
    export {cockpit,roadPoint} from './marshPassage';
    export {homeGround} from './regionalTravels';
  `},bundle:true,format:'esm',platform:'node',write:false,
  footer:{js:'//# sourceURL=spee-departs.mjs'},
});
const w=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const store=w.createSpeeStore('local');
await mkdir(out,{recursive:true});
const guide=['MÉRIDIENS   /   DÉPARTS FACULTATIFS',
  'Depuis la pause, sélectionne « Importer un fichier », choisis un JSON, puis « Créer et charger la copie ». Chaque mission possède son propre état. Les anciennes parties restent à leur place. Ces exercices sont indépendants de la campagne.',
  'Les commandes changent selon ta position. Les boutons affichés permettent aussi de jouer au clavier sans mémoriser les raccourcis.'];
async function ready(name,state,tip){
  assert.ok(w.isSpeeState(state),name);
  const data=await store.exportSave(state);
  const path=join(out,name+'.json');
  await writeFile(path,data);
  const {state:restored}=await store.previewImport(await readFile(path,'utf8'));
  assert.ok(w.isSpeeState(restored),name);
  assert.deepEqual(JSON.parse(JSON.stringify(state)),JSON.parse(JSON.stringify(restored)),name);
  store.cancelImport();
  guide.push(name+'\n'+tip);
  console.log(name,data.length);
}
// These three original training saves exercise migration from chapter 20.
{
  const old=process.argv[3]?resolve(process.argv[3]):
    fileURLToPath(new URL('../tests/fixtures/spee-20/',import.meta.url));
  for(const [name,tip] of [
    ['01-Babord','Rejoins le harnais de bâbord sur la coque et aide le secouriste.'],
    ['02-Tribord','Suis le rail tribord et ramène le deuxième membre de l’équipage.'],
    ['03-Faucon','Ouvre le bracelet et dirige le faucon en reconnaissance.'],
  ]){
    const text=await readFile(join(old,name+'.json'),'utf8');
    const {state}=await store.previewImport(text);
    store.cancelImport();
    await ready(name,state,tip);
  }
}

function home(point,look,pitch=-.12){
  const state=w.createSpeeState(),log=w.homeLog({lat:2,lon:2},2461398.5);
  w.leaveHall(state,log);
  const land=w.makeTerrain(w.starLanding(log.interstellar),undefined,w.HOME_ID);
  const e=log.exo;
  Object.assign(e,w.countryOf(w.HOME.body).point(point.x,point.z));
  e.floor=land.footing(e);e.motion=0;
  e.heading=Math.atan2(look.x-point.x,point.z-look.z);e.pitch=pitch;state.third=false;
  return state;
}
{
  const s=home(w.roadPoint(605,102),w.roadPoint(620),-.34);
  assert.ok(w.cockpit(s.provinces,w.homeGround(s.space)));
  await ready('04-Speeder',s,'Au quai de la cité, E ouvre la formation. Charge le capteur avant de monter, teste le freinage et passe les deux gués. Rapporte le relevé scellé au même quai.');
  const door=w.byDoor.get('deep-forge'),forge=home(door,door.front,-.042);
  assert.equal(w.doorHere(forge.space)?.id,door.id);
  await ready('05-Capitale',forge,'E franchit la porte des forges. Parle à un artisan, ressors et utilise P pour retrouver les autres bâtiments de la capitale.');
  const post=w.stations[0],watch=home(post.at,post.center,-.112);
  await ready('06-Relais',watch,'À la halte, consulte le lieu avec E. Sur le plan P, repère les autres haltes, les vigies, les caches et les archives.');
}
function onboard(stop){
  const state=w.createSpeeState();
  assert.ok(w.pilotSpace(state,'carrier',{lat:32,lon:12}));
  state.space.carrier.east=160;assert.ok(w.leaveHelm(state));
  state.watch=w.newWatch();state.shipLife={...w.newLife(),patches:3,seal:true,recovered:3,panels:1};
  state.shipDamage={version:1,ships:{
    [state.manifest.hull]:{...w.wholeShip(),eyes:23},
    [w.CLAN_SHIP]:{...w.wholeShip(),keel:15,port:69},
  }};
  state.third=false;state.yaw=0;state.pitch=-.22;
  Object.assign(state.player,w.stops[stop]);
  return state;
}
{
  const state=onboard('medical');
  const at='2026-03-04T00:00:00.000Z',p=state.survivor=w.survivor(at);
  for(const target of ['leftEye','rightLeg'])w.trauma(p,{id:'charge'+p.revision,at,world:'sys-c0de2a7b104f',
    damage:42,health:19,tick:210,protected:false,target});
  p.mask.unit.condition=39;
  p.gear.bag.crystal=1;p.gear.bag.metal=1;
  await ready('07-Infirmerie',state,'Deux blessures demandent un choix de soins. Examine les conséquences avant de confirmer. Va ensuite à la forge essayer une autre tenue et remettre le masque en état.');
}
{
  const state=onboard('vivarium'),bay=state.bay=w.bayOf();
  const system='sys-c0de2a7b104f',body=w.starSystem(system).bodies.find(n=>n.kind==='planet');
  const site={system,body:body.id},at={lat:43.72,lon:7.42};
  const cell=w.regionOf(w.mul(w.surfaceFrame(at).up,body.radius));
  let index=0;
  for(const niche of ['runner','runner','stalker','grazer']){
    const a={...at,home:at,age:80,rest:0,energy:.71,hunter:niche==='stalker'};
    do{assert.ok(++index<4007);a.seed=index/4007;}
    while(w.exoNiche(site,a)!==niche||!['helpless','worthy'].includes(w.exoProtection(site,a)));
    const m=w.residentPet(bay,{...site,...cell},a);
    assert.ok(m);bay.residents.push(m);bay.serial++;m.bed='pen';
    const care=niche==='runner'?['tend','tend','feed']:['feed'];
    for(const order of care){
      const result=w.tending(state,m.id,order);
      assert.ok(result.ok,result.message);
    }
  }
  for(let n=0;n<2;n++){
    for(const m of bay.residents.slice(0,2))assert.ok(w.tending(state,m.id,'lesson').ok);
    w.ageBay(bay,16);
  }
  const egg=w.tending(state,bay.residents[0].id,'clutch',bay.residents[1].id);
  assert.ok(egg.ok,egg.message);
  state.time+=40;state.yaw=Math.PI/2;state.pitch=-.065;
  await ready('08-Vivarium',state,'Ouvre le registre. Quatre pensionnaires sont en enclos et un œuf est en incubation. Examine leurs besoins et prépare une épreuve.');
}
function sector(){
  const idle={forward:0,right:0,lift:0,pitch:0,yaw:0,roll:0,sprint:true,duel:true};
  for(const system of w.STAR_SYSTEMS)for(const foe of w.banishedIn(system.id)){
    if(w.foeShip(foe)!=='conque')continue;
    const log=w.newSpace({lat:43.72,lon:7.42});
    log.reserve=100;w.separate(log);log.target=null;
    if(!w.departSystem(log,system.id,2461098))continue;
    const f=log.interstellar;w.stepStarflight(f,idle,f.leg.duration);
    if(f.anchor!==foe.body){
      f.charge=100;
      if(!w.starTarget(f,foe.body)||!w.starCommand(f,'jump'))continue;
      w.stepStarflight(f,idle,f.leg.duration);
    }
    f.velocity=w.V();f.mode='coast';f.warning='';
    if(!w.canChallenge(f))continue;
    return {...w.createSpeeState(),space:log,phase:'space',insertion:'ship',third:true};
  }
  throw Error('Aucun secteur compatible.');
}
{
  const state=sector(),log=state.space;
  const ship=w.triangulate(log);
  assert.ok(ship&&w.approach(ship,log.interstellar).range>1300);
  await ready('09-Appel',state,'Un SOS est localisé. Avance vers le transport, commence à freiner vers 180 m et attends que M propose l’amarrage. Explore le pont avant de repartir.');
}
await writeFile(join(out,'Lire-avant-de-jouer.txt'),guide.join('\n\n')+'\n');
