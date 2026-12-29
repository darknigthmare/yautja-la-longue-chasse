import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import catalogue from '../app/game/systems/mobility/catalogue-source/01-10.json' with {type:'json'};
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export * from './marshPassage';
    export {flood,marshContact} from './marshBanks';
    export {localChart} from './ExoGround';
    export {SpeederView,propulsion} from './SpeederView';
    export {leanOnBars,releaseBars,speederBody,speederSize,sockets} from './HunterSpeederModel';
    export {HUNTERS,yautja} from './yautjaHunter';
    export {Vector3,Box3} from 'three';
    export * from '../systems/hunterSpeeder';
    export {homeGround,validTravels,blankTravel,stepVillage,clearRoom} from './regionalTravels';
    export {createHomeworldRegionV68} from '../systems/homeworldRegionsV68';
    export {targetFor} from './regionalGuide';
    export {U,waysideBlocked,spans} from './regionalLand';
    export {CivicSession} from './CivicSession';
    export {standing} from './civicInquiry';
    export {HOME,HOME_ID} from './exoHome';
    export {countryOf} from './exoReserve';
    export {homeLog,leaveHall,returnToHall} from './reserveDrop';
    export {makeTerrain,rangeTo} from './exoTerrain';
    export {starLanding} from './starflight';
    export {createSpeeStore} from './storage';
    export {createSpeeState,isSpeeState,step,neutral} from './simulation';
  `},bundle:true,format:'esm',platform:'node',write:false,
  footer:{js:'//# sourceURL=spee-marsh-passage.test.mjs'},
});
const w=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const {HOME,HOME_ID,MARSH,roadPoint:road,causeway:t,SPEEDER_QUAYS:docks,SPEEDER_FORDS:fords,U}=w;
const base=w.createSpeeState(),log=w.homeLog({lat:2,lon:2},2461398.5),k=w.countryOf(HOME.body);
w.leaveHall(base,log);
const land=w.makeTerrain(w.starLanding(log.interstellar),undefined,HOME_ID);
const metres=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=p=>k.point(p.x,p.z);
const close=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b);
function at(s,p=road(docks.city,70)){
  const e=s.space.exo;Object.assign(e,point(p));e.floor=land.footing(e);e.motion=0;
  e.heading=w.rangeTo(e,point(road(docks.city+170)),k.radius).bearing;
  e.pitch=-.06;
}
const runtime=new w.CivicSession(),context=w.standing(0,0);
const click=(s,cargo=false)=>runtime.order(s,{do:'speeder',cargo},context);
const car=s=>s.provinces.speeder;
const read=s=>runtime.read(s).street.machine;
function drive(s,n=1,forward=0,right=0){
  const c={...w.neutral(),forward,right};
  for(let i=0;i<n;i++)w.step(s,c);
}
function depart(cargo=true){
  const s=structuredClone(base);at(s);
  assert.ok(click(s));if(cargo)assert.ok(click(s,true));
  assert.ok(click(s));return s;
}
function train(s){
  drive(s,51,1);assert.ok(click(s));drive(s,9);
  assert.equal(car(s).trained,true);
}
function roll(s,direction,n=1){
  const a=car(s);
  for(let i=0;i<n;i++){
    const turn=a.x<5000?1:a.x>13300?-1:0;
    drive(s,1,direction,turn*a.facing);
  }
}
function check(s){
  const a=car(s);
  assert.ok(w.validSpeeder(a,t.r.route));
  assert.ok(w.isSpeeState(s),'save x='+a.x+' t='+a.ridingTicks);
  if(a.mounted){
    const p=w.homeGround(s.space);
    close(metres(p,t.along(a)),0);close(land.footing(s.space.exo),s.space.exo.floor);
  }
}
test('Chaussée · guidage au quai, selle à portée, les commandes n’agissent ni à distance ni dans une autre région',()=>{
  const s=structuredClone(base);
  const mark={region:MARSH,goal:'speeder'};
  assert.deepEqual(w.targetFor(mark).at,road(docks.city));
  at(s,road(docks.city-111));
  assert.equal(read(s),undefined);assert.equal(click(s),false);
  at(s,road(docks.city-109));
  assert.equal(read(s).action,'Formation au pilotage');
  assert.equal(click(s,true),false);
  assert.ok(click(s));assert.equal(read(s).cargo,'Charger le capteur');
  assert.equal(click(s,true),true);
  assert.equal(click(s,true),false);
  s.provinces.mark=mark;check(s);
  assert.ok(click(s));assert.equal(read(s).goods,'sensor');
  assert.equal(click(s,true),false);check(s);
});
test('Chaussée · vrai délai, accélération, freinage au mauvais puis au bon moment et reprise de l’essai',()=>{
  const s=depart(false);
  drive(s,30,1);
  assert.equal(car(s).speed,0);assert.equal(car(s).ignition,30);check(s);
  drive(s,6,1);assert.ok(click(s));drive(s,6);assert.ok(!car(s).trained);
  drive(s,19,1);assert.equal(car(s).speed,210);
  assert.ok(click(s));assert.ok(car(s).brakeTest);drive(s,2);
  const back=JSON.parse(JSON.stringify(s));check(back);drive(back,9);drive(s,9);
  assert.equal(car(s).speed,0);assert.ok(car(s).trained);
  assert.deepEqual(car(s),car(back));check(s);
});
test('Chaussée · la racine arrête le véhicule, la bonne ligne est libre, aucune descente au milieu de l’eau',()=>{
  const s=depart();train(s);drive(s,240,1);
  const a=car(s);assert.equal(a.speed,0);assert.ok(a.x<=1974&&a.x>1960);check(s);
  assert.equal(click(s),false);assert.equal(read(s).pass,1);
  drive(s,74,1,1);assert.ok(a.x>2100);check(s);
  drive(s,32,0);assert.ok(w.speederFord(a.x));assert.equal(click(s),false);
  const b=JSON.parse(JSON.stringify(s));drive(b,12,1,1);drive(s,12,1,1);
  assert.deepEqual(car(b),car(s));check(b);
  w.clearRoom(b);assert.equal(car(b).mounted,false);assert.equal(car(b).cargo,'sensor');
  assert.ok(!w.speederFord(car(b).x));check(b);
});
test('Chaussée · convoi aller et retour, reprise en plein gué et aucun crédit de marche, de trophée ou de contrat',()=>{
  const s=depart();train(s);
  let a=car(s);
  for(const sign of [1,-1]){
    for(let i=0;i<2200;i++){
      roll(s,sign);
      if(i%37===0)check(s);
      if(a.x===(sign===1?docks.village:docks.city))break;
    }
    assert.equal(a.x,sign>0?docks.village:docks.city);
    assert.ok(click(s));check(s);
    assert.equal(read(s).cargo,sign>0?'Livrer le capteur':'Remettre le relevé');
    assert.ok(click(s,true));
    if(sign>0){
      assert.ok(car(s).sensorDelivered);assert.equal(read(s).cargo,'Charger le relevé');
      assert.ok(click(s,true));assert.ok(click(s));
      a=car(s);
    }
  }
  assert.ok(car(s).recordReturned);assert.equal(click(s,true),false);
  assert.deepEqual(s.provinces.trips,{});
  assert.equal(s.provinces.house.rights.length,0);
  assert.ok(car(s).distance*U>=2*(docks.village-docks.city)*U);
  assert.ok(car(s).distance*U<840);check(s);
});
test('Chaussée · stationnement sur les deux ouvrages et côté de sortie à portée, à l’intérieur du garde-corps',()=>{
  for(const x of [5600,13400])for(const side of [-1,1]){
    const s=depart(false);train(s);
    while(car(s).x<x&&car(s).ridingTicks<1700)roll(s,1);
    assert.ok(car(s).x>=x);drive(s,60,0,side);check(s);
    const p=w.homeGround(s.space);
    assert.ok(click(s));const q=w.homeGround(s.space);
    assert.equal(w.waysideBlocked(p,q),false);assert.ok(metres(p,q)>1.1);assert.ok(metres(p,q)<110*U);
    assert.ok(click(s));check(s);
  }
});
test('Chaussée · fichiers anciens, machine unique et refus des états de conduite contradictoires',()=>{
  const s=structuredClone(base);at(s);s.provinces=w.blankTravel();
  s.provinces.trips[MARSH]={serial:1,run:w.createHomeworldRegionV68(MARSH,'spee:'+MARSH+':1',true)};
  assert.ok(w.isSpeeState(s));assert.ok(click(s));assert.ok(click(s));
  assert.equal(s.provinces.trips[MARSH].run.speeder,undefined);check(s);
  for(const mutate of [
    q=>{q.provinces.trips[MARSH].run.speeder=w.createSpeeder(t.r.route);},
    q=>{q.provinces.mark={region:'glass-desert',goal:'speeder'};},
    q=>{car(q).cargo='record';},q=>{car(q).y+=.03;},
    q=>{car(q).speed=450;},q=>{car(q).x=NaN;},q=>{car(q).yaw=0;},
    q=>{car(q).trained=true;},q=>{at(q,road(890));},
  ]){
    const copy=structuredClone(s);mutate(copy);assert.ok(!w.isSpeeState(copy),String(mutate));
  }
});
test('Chaussée · les dalles, l’eau et le bois rencontrés par les bottes partagent les abscisses des gués',()=>{
  for(const f of fords){
    for(const x of [f.start-1,f.start+1,f.snag,f.end-1,f.end+1]){
      const p=road(x);
      assert.equal(w.flood(p.x,p.z)<1,x>=f.start&&x<=f.end);
      close(land.footing(point(p)),HOME.level,.0001);
      const q=point(p),axis=land.country;
      close(axis.stream(p.x,p.z),w.flood(p.x,p.z));
      assert.ok(Number.isFinite(q.lat));
    }
    const a=road(f.snag-64,34*f.pass),b=road(f.snag,-14*f.pass),open=road(f.snag,48*f.pass);
    assert.ok(w.marshContact(a,b));assert.ok(!w.marshContact(a,open));
  }
  const s=depart();train(s);
  // A parked ship on the approach is a second solid object, even if a
  // player lands it after the first visit to the causeway.
  s.space.exo.ship={...point(road(1290)),heading:0};
  drive(s,180,1);
  const a=car(s);
  assert.ok(a.x<1050&&a.speed===0);check(s);
  assert.ok(click(s));check(s);
  const p=w.homeGround(s.space);
  assert.ok(w.marshContact(p,w.boardingPoint(s.provinces),car(s)));
});
test('Chaussée · coque V34 mesurée, quatre appuis du pilote sur les commandes et retour des articulations à pied',()=>{
  const rig=w.speederBody(),body=rig.root;
  const size=new w.Box3().setFromObject(body).getSize(new w.Vector3());
  const spec=catalogue.find(x=>x.id==='hunter_speeder');
  const [length,width,height]=spec.dimensions.split(' × ').map(v=>parseFloat(v.replace(',','.')));
  assert.deepEqual(w.speederSize,{length,width,height});
  close(size.z,length,.0001);close(size.x,width);close(size.y,height);
  assert.ok(size.x/2+56*U<w.spans.deck/2);
  const blade=body.getObjectByName('gravity-arm1'),point=new w.Vector3(0,0,-.8);
  const closed=blade.localToWorld(point.clone());
  for(let i=0;i<=30;i++){
    rig.deploy(i/30);
    const sweep=new w.Box3().setFromObject(body,true).getSize(new w.Vector3());
    for(const axis of ['x','y','z'])close(sweep[axis],size[axis],.0001);
  }
  assert.ok(blade.localToWorld(point.clone()).x>closed.x+.4);
  assert.equal(body.children.length,4);
  assert.ok(body.children.reduce((n,g)=>n+g.geometry.attributes.position.count/3,0)<11000);
  const ordered=[...w.HUNTERS].sort((a,b)=>a.height-b.height);
  body.rotation.set(-.11,2.1,.12);body.position.set(1,2,-3);body.updateMatrixWorld();
  for(const look of [ordered[0],ordered[18],ordered.at(-1)]){
    const h=w.yautja(look.id);
    for(const power of [0,1])for(const turn of [-1,0,1]){
      w.leanOnBars(h,{body,power,braking:!power,turn});h.updateMatrixWorld(true);
      assert.ok(-h.children[0].rotation.x>1);
      for(const side of [-1,1]){
        const elbow=h.getObjectByName('elbow'+side),foot=h.getObjectByName('ankle'+side);
        const a=body.worldToLocal(elbow.localToWorld(new w.Vector3(0,-.411,0)));
        const b=body.worldToLocal(foot.localToWorld(new w.Vector3()));
        close(a.distanceTo(new w.Vector3(side*.438,.921,-.882)),0,.0001);
        close(b.distanceTo(new w.Vector3(side*.687,.475,.693)),0,.0001);
        assert.equal(elbow.getObjectByName('hand-grip').visible,true);
      }
    }
    w.releaseBars(h);
    for(const side of [-1,1])assert.equal(h.getObjectByName('elbow'+side).getObjectByName('hand-grip').visible,false);
  }
});
test('Chaussée · deux sens du propulseur, allumage séparé, freinage sans poussée arrière et libération de la mémoire',()=>{
  const s=depart(),a=car(s),scene=new w.SpeederView();
  const pose=()=>{
    const c=w.localChart(s.space.exo,land);
    const seat=scene.update({country:k,roads:s.provinces,time:s.time},c,c.position(s.space.exo),1/60,true);
    assert.ok(seat);return seat;
  };
  assert.equal(w.propulsion(a).warm,0);pose();drive(s,53,1);
  const first=pose().body;
  assert.ok(w.propulsion(a).thrust>0);
  assert.equal(first.getObjectByName('Capteur de crue').visible,true);
  assert.equal(first.getObjectByName('Relevé scellé').visible,false);
  const aft=first.getWorldDirection(new w.Vector3());assert.ok(click(s));
  assert.equal(w.propulsion(car(s)).thrust,0);
  assert.equal(w.propulsion(car(s)).brake,1);
  drive(s,8);drive(s,12,-1);
  const reverse=pose().body.getWorldDirection(new w.Vector3());
  assert.ok(aft.dot(reverse)<-.99);check(s);
  scene.update(null,null,null,6,true);assert.equal(scene.root.children.length,0);
});
