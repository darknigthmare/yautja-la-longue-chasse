import test from 'node:test';
import assert from 'node:assert/strict';
import {game,idle,copy,missions,orbit,approach} from './helpers/spee-missions.mjs';

const {courseX,grasp,validPerch,findGrip,stepExo,ExoLeapSession,validExo,isSpeeState,migrateSpeeState,
  deckBelow,shoreHeight,exoCommand}=game;
const full=process.env.SPEE_V34_ALL==='1';
function load(site){
  return approach(orbit(site.bodyId));
}
test('Chasses · même échelle sur tous les axes hérités des 8 cartes',()=>{
  let decks=0,grips=0,hazards=0;
  assert.equal(missions.length,8);
  for(const m of missions){
    const {site}=load(m),l=site.lanes,w=site.blueprint;
    assert.equal(w.missionId,m.missionId);
    assert.equal(site.mission,w.missionId);
    assert.equal(w.width/60,140);
    for(const [a,b] of [[l.decks,w.platforms],[l.grips,w.climbables],[l.hazards,w.hazards]]){
      const ids=a.map(v=>v.source.id);
      assert.deepEqual(ids,b.map(v=>v.id));
      for(const q of a){
        assert.ok(Math.abs(courseX(q.x-q.w/2)-q.source.x)<1e-8,q.source.id);
        assert.ok(Math.abs(w.floorY-q.y*60-q.source.y)<1e-8);
        assert.ok(Math.abs(q.source.height-q.h*60)<1e-8);
        assert.ok(site.clearance(q.x,q.z)+shoreHeight(l,q.x,q.z)>=q.y+3.99||a===l.hazards);
      }
    }
    assert.equal(new Set(l.decks.map(p=>p.z)).size,4);
    assert.equal(site.boxes.filter(p=>p.kind==='cover').length,w.covers.length);
    assert.equal(shoreHeight(l,0,0),0);
    // The pilot's 15 m anticipation can rise slightly here. Nothing
    // solid touches the nine-metre pad or overrides the low overflight.
    assert.ok(site.clearance(0,0)<1.5,m.missionId+' · '+site.clearance(0,0));
    assert.equal(site.solid(0,0,9),undefined);
    decks+=l.decks.length;grips+=l.grips.length;hazards+=l.hazards.length;
  }
  assert.deepEqual([decks,grips,hazards],[256,199,35]);
});
test('Ligne · stabilité à l’arrêt, traction, relâchement, élan et réception réelle',()=>{
  const {s,l,site,b,e,at}=load(missions[5]);
  const lane=site.lanes,g=lane.grips.filter(g=>g.source.routeId==='canopy-transfer')[1];
  at(g.x,g.z);
  const d=deckBelow(lane,g.x,g.z,g.y);
  assert.ok(d);
  assert.equal(deckBelow(lane,g.x,g.z,d.y-.3),undefined);
  e.perch={mode:'deck',lift:d.y+site.origin.level-e.floor,v:0,support:d.source.id,swing:null};
  assert.ok(grasp(e,b));
  stepExo(l,idle,.8);
  assert.equal(e.perch.mode,'swing');
  assert.equal(e.perch.swing.supportId,g.source.id);
  for(let i=0;i<16;i++)stepExo(l,{...idle,forward:1,right:1},1/60);
  assert.equal(e.perch.mode,'swing');
  assert.ok(Math.abs(e.perch.swing.angularVelocity)>.1);
  assert.ok(e.perch.lift>d.y+.1);
  assert.ok(isSpeeState(copy(s)));
  assert.deepEqual(migrateSpeeState(copy(s)).space.exo.perch,e.perch);
  for(const change of [
    p=>p.support='inconnu',p=>p.swing.length=3433,p=>p.swing.angle+=.46,p=>p.lift+=4,
    p=>p.swing.angularVelocity=990,p=>p.charge=1,p=>p.mode='swim',p=>p.mode='deck',
    p=>p.swing=null,p=>p.swing.garbage=2,
  ]){
    const bad=copy(s);change(bad.space.exo.perch);assert.equal(isSpeeState(bad),false);
  }
  assert.equal(exoCommand(l,'dig'),false);
  const leap=new ExoLeapSession();
  leap.controls(idle);assert.ok(leap.begin(l,null));assert.ok(!e.perch);
  assert.ok(leap.scene(l).pace>.05);assert.ok(leap.scene(l).high>d.y);
  for(let i=0;i<330&&leap.busy;i++){
    stepExo(l,leap.controls(idle),1/60);
    leap.step(l,1/60,false,null);
  }
  assert.ok(!leap.busy);
  assert.ok(leap.landing);
  assert.ok(isSpeeState(copy(s)));
});
test('Canopée · approches depuis le sol, ligne et montée jusqu’à la branche',()=>{
  let fixed=0,lines=0,rests=0;
  for(const m of full?missions:[missions[0],missions[5]]){
    const {l,site,b,e,at}=load(m);
    for(const g of site.lanes.grips){
      at(g.x,g.z);
      if(g.y-g.h>.1)continue;
      if(site.origin.level-e.floor>1.18)stepExo(l,idle,6);
      assert.ok(findGrip(e,b),g.source.id);
      assert.ok(grasp(e,b),g.source.id);
      if(e.perch.mode==='swing')lines++;else fixed++;
      assert.ok(validPerch(e,b),g.source.id);
      for(let n=0;n<200;n++){
        const c={...idle,forward:1,right:n>=60?.8:0};stepExo(l,c,1/60);
        if(!e.perch)break;
        assert.ok(validPerch(e,b),g.source.id);
        if(e.perch.mode==='deck')break;
      }
      if(e.perch?.mode==='deck')rests++;
      assert.ok(validExo(l));
    }
  }
  assert.ok(rests>0);
  if(full)assert.equal(fixed+lines,115);
});
test('Pelagos · plonger dans le chenal, suivre le fond et retrouver l’air',()=>{
  const {s,l,b,e,at,site}=load(missions.find(m=>m.missionId==='ocean-leviathan'));
  at(109,20);
  assert.ok(site.origin.level-e.floor>5);
  stepExo(l,idle,8);
  assert.equal(e.perch.mode,'swim');
  const depth=()=>site.origin.level-e.floor-e.perch.lift;
  assert.ok(Math.abs(depth()-1.18)<.001);
  e.pitch=-1;stepExo(l,{...idle,forward:1},1.6);
  assert.ok(depth()>3);
  assert.ok(validPerch(e,b));
  assert.ok(isSpeeState(copy(s)));
  const bad=copy(s);bad.space.exo.perch.lift=depth()+e.perch.lift+1;
  assert.ok(!isSpeeState(bad));
  e.pitch=.61;stepExo(l,{...idle,forward:1},2.9);
  assert.ok(depth()<1.2);
  assert.ok(isSpeeState(copy(s)));
});
