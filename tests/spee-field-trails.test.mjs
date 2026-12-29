import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game,idle,copy,orbit,approach} from './helpers/spee-missions.mjs';
import {worlds,sortie} from './helpers/spee-sortie.mjs';

const {createSpeeState,isSpeeState,travelBook,clanMarks,trailTotals,trailStanding,trailPlan,standDown,
  activeTrail,trailBerth,trailTurn,trailHand,ExoHuntSession,enlist,advance,intersectsDeck,hazardBand,
  skimmerProof,migrateSpeeState,missionJD,step}=game;
const full=process.env.SPEE_V34_ALL==='1';
const records=JSON.parse(readFileSync(new URL('fixtures/spee-chasses-v34.json',import.meta.url)));
function played(n=records.length){
  const s=createSpeeState();
  if(n)travelBook(s).trails={version:1,serial:n,active:null,result:'success',log:copy(records.slice(0,n))};
  return s;
}

test('SPEE · les huit journaux de chasse gardent le mérite du clan séparé de la faune libre',()=>{
  const s=played(),v=copy(s),b=s.provinces.trails;
  assert.ok(isSpeeState(v));assert.deepEqual(migrateSpeeState(v).provinces.trails,b);
  const a=trailTotals(b);
  assert.equal(a.completed.size,8);assert.equal(a.marks,clanMarks(s.provinces));
  const h=new ExoHuntSession(null),earned=trailStanding(),saved=copy(h.hunt.save);
  h.earnedAbroad=()=>earned(s.provinces.trails);
  for(let i=0;i<5;i++)assert.equal(h.standing.honor,saved.honor+a.honor);
  assert.deepEqual(h.hunt.save,saved);
  s.provinces.trails=played(4).provinces.trails;
  assert.equal(h.standing.honor,saved.honor+trailTotals(s.provinces.trails).honor);
  assert.equal(skimmerProof(s.provinces),null);
  s.provinces.trails=played(5).provinces.trails;
  assert.equal(skimmerProof(s.provinces).claimedAt,new Date((records[4].date-2440587.5)*864e5).toISOString());
  delete s.provinces.trails;
  assert.equal(h.standing.honor,saved.honor);
});

test('SPEE · aucun gain par oubli, double prise ou import de preuves incohérentes',()=>{
  let checked=0;
  for(const [i,t] of records.entries()){
    const forged=[
      r=>r.serial++,r=>r.visit++,r=>r.ticks++,r=>r.aboard=null,r=>r.landed=r.claim+2,
      r=>r.call++,r=>r.signal=r.landed-1,r=>r.ticks=r.death,r=>r.condition=0,
      r=>r.health=1.1,r=>r.date=0,r=>r.gestures[3]=r.gestures[2],r=>r.gestures.pop(),
      r=>r.claim--,r=>r.entry=0,r=>r.death=r.strike-1,r=>r.traces[2]=null,r=>r.proof.pop(),
      r=>r.proof[1].x+=20,r=>r.proof[1].y=30,r=>r.proof[0].id=r.proof[1].id,r=>r.proof[0].at++,
      r=>r.reward={honor:500},r=>r.broken=0,r=>r.mission='missing',
    ];
    if(t.kills.length>1)forged.push(r=>r.kills[1].index=r.kills[0].index);
    if(t.consoles.length)forged.push(r=>r.consoles[2]=null);
    if(t.relics.length)forged.push(r=>r.relics[0]=r.traces[1]);
    for(const tamper of forged){
      const s=played();tamper(s.provinces.trails.log[i]);
      assert.equal(isSpeeState(s),false,t.mission+' · '+String(tamper));checked++;
    }
  }
  assert.ok(checked>200);
  const s=played();s.provinces.trails.log.splice(3,1);assert.equal(isSpeeState(s),false);
  const bogus=played();bogus.provinces.trails.log.push(copy(records.at(-1)));
  assert.equal(isSpeeState(bogus),false);
});

test('SPEE · prérequis, enrôlement, reprise au sol, retrait et perte de la sortie',()=>{
  assert.equal(enlist(orbit(worlds[4].bodyId),worlds[4].missionId).ok,false);
  const {missionId,bodyId}=worlds[0],s=orbit(bodyId);
  assert.equal(enlist(s,worlds[1].missionId).ok,false);
  assert.equal(enlist(s,missionId).ok,true);assert.equal(enlist(s,missionId).ok,false);
  const h=new ExoHuntSession(null),a=activeTrail(s).t;
  assert.ok(!standDown(s,'stale').ok);assert.ok(standDown(s,a.run).ok);
  assert.equal(s.provinces.trails.result,'abandoned');assert.ok(isSpeeState(s));
  assert.ok(enlist(s,missionId).ok);
  const {l}=approach(s),{t}=activeTrail(s);
  assert.notEqual(t.run,a.run);trailBerth(s,false,100);
  const input={health:100,hidden:false,safe:false,busy:false,guard:false,mask:true,high:0};
  step(s,idle);h.step(l,missionJD(s),1/60,false,false);trailTurn(s,h,input);
  assert.equal(t.ticks,1);
  assert.ok(!trailHand(s,h,'scan',input)||t.traces.every(v=>v===null));
  assert.deepEqual(migrateSpeeState(copy(s)).provinces.trails.active,t);
  for(const change of [r=>r.boss.z=14.01,r=>r.boss.hp=1,r=>r.boss.memory.phaseId='suspect',
    r=>r.party.pop(),r=>r.party[0].brain.mode='invalid',r=>r.bolts.push({}),r=>r.ferry=1,
    r=>r.proof=null,r=>r.gestures=[1],r=>r.study=1,r=>r.pace=99,r=>r.boss.pools.push(4)]){
    const v=copy(s);change(v.provinces.trails.active);
    assert.equal(isSpeeState(v),false,String(change));
  }
  assert.ok(trailTurn(s,h,{...input,health:0}).lost);
  assert.ok(isSpeeState(s));assert.equal(s.provinces.trails.result,'failed');
  assert.equal(clanMarks(s.provinces),0);
});

test('SPEE · les obstacles gardent la cible dans son arène même en glissement tangentiel',()=>{
  const b={x:83,z:14},arena={lo:82,hi:84};
  const pier={blocked:(_from,to)=>to.x>83};
  advance(pier,b,.8,84,14,.2,true,0,0,arena);
  assert.ok(b.z<14&&b.z>=-14);assert.equal(b.x,83);
  const p=trailPlan(records[3]),t={boss:{depth:6,aim:{z:12},pools:[-4,9]}};
  assert.equal(hazardBand(p,t,'bile:0').z,-4);
  assert.equal(hazardBand(p,t,'bile:1',1).z,9);
  for(const d of p.site.lanes.decks){
    assert.deepEqual(hazardBand(p,t,'lightning:'+d.source.id),{z:d.z,d:d.d});
    assert.deepEqual(hazardBand(p,t,'bloom:'+d.source.id),{z:d.z,d:d.d});
  }
});

test('SPEE · les vagues et les huit chefs apparaissent dans un espace libre, y compris les volants',()=>{
  let count=0;
  for(const {mission} of records)for(let visit=0;visit<(full?128:4);visit++){
    const p=trailPlan({mission,visit}),g=p.site;
    for(const a of [p.boss,...p.force]){
      const r=Math.max(.24,a.width*.36);
      assert.ok(!g.solid(a.x,a.z,r),a.species);
      assert.ok(!intersectsDeck(g,a.x,a.z,r,a.height,a.y),a.species);
      count++;
    }
  }
  assert.ok(count>=500);
});

test('SPEE · du premier scan au retour orbital, sans modifier la position ni la vie',()=>{
  let frames=0,n=0;
  for(const i of full?records.keys():[0]){
    const s=sortie(i,played(i).provinces,(key,{s,p,t})=>{
      const b=s.provinces.trails,back=key==='orbit';
      assert.equal(b.log.length,i+Number(back));
      if(!back)assert.equal(b.active,t);
      assert.ok(p.mission.id===records[i].mission);
    });
    const last=s.provinces.trails.log.at(-1),v=copy(last),expected=copy(records[i]);
    // Different libm implementations can affect the final nanometres.
    for(const r of [v,expected])for(const point of r.proof)for(const k of ['x','y','z'])point[k]=Number(point[k].toFixed(4));
    assert.deepEqual(v,expected);
    frames+=last.ticks;n++;
  }
  assert.equal(n,full?8:1);
  assert.equal(frames,full?46903:4176);
});

test('Pelagos · la traversée du Léviathan avance sur les deux axes après le signal',()=>{
  const leap=JSON.parse(readFileSync(new URL('../app/game/data/huntCourseV1.json',import.meta.url))).boss['ocean-leviathan'].leap;
  const action={kind:'leap',x:7300,toX:7800,age:0};
  const b={hp:40,z:11,depth:-14,memory:{signature:{action}}};
  let above=false,below=false;
  for(let i=0;i<100;i++){
    action.age=i/60;
    const frame=game.breach(b);
    if(i===52)Object.assign(b,copy(b));
    assert.ok(Math.abs(frame.z-b.z)<=25/(60*leap.flightSeconds)+1e-8);
    if(action.age<=leap.warnSeconds)assert.equal(frame.z,11);
    if(action.age>=leap.warnSeconds+leap.flightSeconds)assert.ok(Math.abs(frame.z+14)<.00001);
    if(frame.pitch>.2)above=true;
    if(frame.pitch<-.2)below=true;
    b.z=frame.z;
    b.memory.signature.action=action;
  }
  assert.ok(above&&below);
  b.hp=0;assert.equal(game.breach(b),undefined);
});
