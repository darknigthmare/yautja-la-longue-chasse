import test from 'node:test';
import assert from 'node:assert/strict';
import {game as g,copy} from './helpers/spee-missions.mjs';
import {readFileSync} from 'node:fs';
import {completeDuty,land,qualification} from './helpers/spee-terre-duty.mjs';

test('Terre · les 144 fiches ont une orientation praticable sans déplacer leur repère',()=>{
  let clear=0;
  assert.equal(g.terrestrialRoutes.length,144);
  assert.equal(g.terrestrialRoutes.filter(c=>c.hunt).length,55);
  assert.equal(new Set(g.terrestrialRoutes.map(c=>g.areaOf(c).id)).size,21);
  for(const c of g.terrestrialRoutes){
    let ok=false;
    for(let i=0;i<16&&!ok;i++){
      const it=g.checkTraverse(c,i);
      let p;
      do{p=it.next();}while(!p.done);
      if(p.value!=='clear')continue;
      ok=true;clear++;
      const chart=g.groundChart(c,i);
      assert.ok(g.inverseGeo(chart.pad,g.areaOf(c)).metres<.0001);
      for(const q of g.openCells(c)){
        const at=g.dutyPoint(chart,q),back=g.localDuty(chart,at);
        assert.ok(g.cellGap(back,q)<.0002);
        for(const d of ['right','down']){
          const n=g.neighbour(c,q,d);
          if(n)assert.ok(Math.abs(g.inverseGeo(at,g.dutyPoint(chart,n)).metres-5)<.0001);
        }
      }
    }
    assert.ok(ok,c.id);
  }
  assert.equal(clear,144);
});

test('Terre · retour à la coque après la crue, de jour et de nuit, et lecture d’une copie',()=>{
  for(const window of ['dusk','night']){
    const s=g.createSpeeState(),r=qualification(['01A']);
    const {session,current,visit,input,back}=land(s,r,'T-CT-01B',window);
    assert.equal(current().c.tiles[1][3],window==='night'?'#':'.');
    const go=(x,lane=0)=>visit({x,lane});
    go(1);go(2);
    input('mode','analysis');input('interact');
    assert.ok(g.isSpeeState(s));assert.deepEqual(g.migrateSpeeState(copy(s)),copy(s));
    go(3);go(4);go(5);go(5,1);
    assert.equal(current().c.tiles[1][3],'#');
    input('interact');
    assert.equal(current().v.stage,'ready');
    go(5);
    for(let i=4;i>=0;i--)go(i);
    input('seal');back();
    assert.equal(session.record.lion.stage,'complete');
    assert.ok(session.plan(s,r,{kind:'begin',id:'T-CT-01B-chasse'}));
    assert.ok(g.isSpeeState(copy(s)));
  }
});

const proof=JSON.parse(readFileSync(new URL('./fixtures/spee-terre-v171.json',import.meta.url),'utf8'));
const visits=proof.orders.filter(key=>key.startsWith('+')).map(key=>key.slice(1).split('.')[0]);
const until=id=>{
  const d=copy(proof),i=d.orders.findIndex(k=>k.split('.')[0]==='+'+id);
  assert.notEqual(i,-1,id);
  d.orders.length=i;
  return {earthDuty:d};
};

test('Terre · relecture des 144 départs, sorties et décisions du registre de terrain',()=>{
  assert.equal(visits.length,144);
  assert.deepEqual(new Set(visits),new Set(g.terrestrialRoutes.map(c=>c.id)));
  const result=g.readDuty(proof);
  assert.equal(result.era,'E4');
  assert.equal(result.lion.stage,'complete');
  assert.equal(Object.keys(result.field.archives).length,143);
  assert.equal(result.field.indice,78);
  assert.equal(g.dutyTrophies(result).length,50);
  assert.ok(g.dutyTrophies(result).find(q=>q.id==='T-NY-SKINNER'));
  assert.equal(result.field.miraGift,'carver-flintlock');
  assert.equal(g.dutySite(result),undefined);
  assert.equal(result.sealed,false);
  const slot=g.createSpeeState();
  slot.earthDuty=copy(proof);
  assert.equal(g.isSpeeState(slot),true);
  assert.deepEqual(g.migrateSpeeState(copy(slot)),copy(slot));
  for(const change of [
    d=>d.orders.splice(0,1,'+T-CT-04A.dusk'),d=>d.orders.splice(1,1,'seal'),d=>d.orders.splice(1,1),
    d=>d.orders.splice(2,0,'arrive'),d=>d.orders.splice(2,0,'extract'),d=>d.orders.unshift('E4'),
    d=>d.orders.splice(4,0,'a.unbind'),d=>d.orders.splice(2,0,'m.thermal.faux'),d=>d.orders.splice(-2,1),
    d=>d.orders.push('g.carver-flintlock'),d=>d.orders.push('i'),d=>d.proof.records.length=0,
    d=>d.seconds=1,d=>d.anchor=1,d=>d.orders[0]={},d=>d.era='E4',d=>d.proof.peak=-1,
  ]){
    const d=copy(proof);
    change(d);
    assert.equal(g.readDuty(d),null,String(change));
    assert.equal(g.isSpeeState({...slot,earthDuty:d}),false,String(change));
  }
});

test('Terre · le cache de validation ne partage ni les décisions ni les droits de la partie',()=>{
  const d=copy(proof),last=d.orders.pop(),before=d.orders[0];
  assert.ok(g.validDuty(d));
  const live=g.readDuty(d);
  assert.ok(live.sealed);
  live.sealed=false;
  d.orders.push(last);
  assert.ok(g.validDuty(d));
  d.orders[0]='seal';
  assert.equal(g.validDuty(d),false);
  d.orders[0]=before;
  assert.ok(g.validDuty(d));
  const entries=d.proof.records;
  d.proof.records=[];
  assert.equal(g.validDuty(d),false);
  d.proof.records=entries;
  assert.ok(g.validDuty(d));
  d.seconds=.05;
  assert.equal(g.validDuty(d),false);
  d.seconds=0;
  d.orders.push('i');
  assert.equal(g.validDuty(d),false);
  d.orders.pop();
  assert.ok(g.validDuty(d));
});

const cautious=new Set(['T-CT-20C','T-CT-02B','T-CT-04C','T-CT-13B','T-CT-16A','T-CT-17A','T-CT-18A','T-CT-16C',
  'T-CT-17B','T-CT-17B-chasse','T-CT-15C-chasse','T-CT-13B-chasse','T-CT-02B-chasse','T-CT-19A','T-CT-16A-chasse',
  'T-CT-16B-chasse','T-CT-16C-chasse','T-CT-18B-chasse','T-CT-18A-chasse','T-CT-17A-chasse','T-CT-04A']);
test('Terre · marche effective, angles de contact, choix et remontée au vaisseau',()=>{
  const all=process.env.SPEE_EARTH_ALL==='1';
  const subset=['T-CT-04A','T-CT-01B-chasse','T-CT-P1','T-CT-19A','T-CT-C5'];
  const r=qualification(),slot=g.createSpeeState();
  let ticks=0;
  for(const id of all?visits:subset){
    if(!all)slot.earthDuty=until(id).earthDuty;
    const t=land(slot,r,id,id==='T-CT-01B'?'dusk':undefined);
    completeDuty(t,{avoid:cautious.has(id),pledge:id==='T-CT-19A'?'carver-flintlock':undefined});
    assert.ok(!t.session.active,id);
    if(id==='T-CT-04A'){
      for(const era of ['E3','E4'])assert.ok(t.session.plan(slot,r,{kind:'era',era}));
    }
    const start=proof.orders.findIndex(k=>k.split('.')[0]==='+'+id);
    const stop=proof.orders.indexOf('extract',start)+1+(id==='T-CT-04A'?2:0);
    assert.deepEqual(slot.earthDuty.orders.slice(start),proof.orders.slice(start,stop),id);
    ticks+=t.ticks();
  }
  if(all){
    assert.ok(ticks>35000&&ticks<50000,ticks+' pas de simulation');
    assert.deepEqual(slot.earthDuty,proof);
  }
  assert.ok(g.isSpeeState(copy(slot)));
});

function prisoners(){
  const slot=until('T-CT-19A'),t=land(slot,qualification(),'T-CT-19A');
  completeDuty(t,{avoid:true,capture:true});
  assert.equal(t.current().op.kind,'escape');
  assert.equal(t.current().op.room,'cell');
  assert.ok(t.session.impounded);
  assert.equal(t.f.mask,false);
  const fixed={lat:t.f.lat,lon:t.f.lon};
  t.tick({forward:1,right:1,lift:0,yaw:0,pitch:0,sprint:true});
  assert.equal(g.inverseGeo(fixed,t.f).metres,0);
  assert.equal(t.session.reading(t.f).rooms.links.length,0);
  assert.equal(t.session.use(slot,t.f,{kind:'argos',action:{kind:'exit'}}),false);
  assert.deepEqual(g.readDuty(copy(slot.earthDuty)),t.session.record);
  return t;
}

function adjacent(t,room){
  const to=t.session.reading(t.f).rooms.links.find(k=>k.room===room);
  assert.ok(to,room);
  if(t.current().op.turn%3===0&&[room,t.current().op.room].includes('passage'))t.input('argos','hide');
  t.walk(to.at);
  assert.equal(t.current().op.room,room);
}

test('ARGOS · sortie libre par les six salles, les trois casiers et les deux enclos',()=>{
  const t=prisoners();
  t.input('argos','unbind');
  adjacent(t,'passage');adjacent(t,'lockers');
  for(let i=0;i<3;i++)t.input('argos','locker');
  assert.equal(t.session.impounded,false);
  adjacent(t,'lab');
  t.input('argos','free');t.input('argos','free');
  adjacent(t,'passage');adjacent(t,'control');
  assert.equal(t.session.reading(t.f).rooms.links.some(q=>q.room==='roof'),false);
  t.input('argos','door');adjacent(t,'roof');t.input('argos','exit');
  assert.equal(t.session.active,undefined);
  const a=g.readDuty(t.slot.earthDuty).field.argos;
  assert.equal(a.report.outcome,'escaped');
  assert.equal(a.honorLoss,0);
  assert.deepEqual(a.report.captives,['fauna','hunter']);
  assert.deepEqual(a.report.gear,['mask','gauntlet','arsenal']);
  assert.equal(t.session.plan(t.slot,qualification(),{kind:'recover'}),false);
});

test('ARGOS · 900 secondes réelles, dette, retour physique à la consigne et au toit',()=>{
  const t=prisoners(),{slot,f,session}=t;
  const ticks=Math.ceil((900-t.current().seconds)/.25);
  for(let i=1;i<ticks;i++)session.step(slot,f,true,.25);
  assert.ok(session.captive);
  session.step(slot,f,true,.25);
  const a=g.readDuty(copy(slot.earthDuty)).field.argos;
  assert.equal(a.report.outcome,'rescued');
  assert.equal(a.report.seconds,900);
  assert.equal(a.honorLoss,175);
  assert.deepEqual(g.earthArgosRemainingGear(a.report),['gauntlet','arsenal']);
  const p=land(slot,qualification(),'recover');
  adjacent(p,'control');adjacent(p,'passage');adjacent(p,'lockers');
  p.input('argos','locker');p.input('argos','locker');
  adjacent(p,'passage');adjacent(p,'control');adjacent(p,'roof');p.input('argos','exit');
  const b=g.readDuty(copy(slot.earthDuty)).field.argos;
  assert.deepEqual(g.earthArgosRemainingGear(b.report),[]);
  assert.equal(b.honorLoss,175);
});

test('Terre · les équipements des 361 objectifs et les 55 protagonistes sont matérialisables',()=>{
  let goals=0,protagonists=0,apprentices=0;
  const props=new Map(),initial=g.initialDuty();
  for(const c of g.terrestrialRoutes){
    const v=g.createEarthFieldView(c,c.id==='T-CT-19A');
    const chart=g.groundChart(c);
    const scene={g:chart,c,v,seconds:0,op:null};
    const items=g.equipment(scene,initial);
    goals+=c.goals.length;
    for(const goal of c.goals){
      const shape=g.motif(c,goal);
      assert.ok(items.some(x=>x.kind===shape),c.id+' '+goal.id);
      assert.equal(g.fieldClearance(items,g.dutyPoint(chart,goal.at)),undefined,c.id);
      props.set(shape,goal.id);
    }
    const actors=g.castAt(scene,initial);
    if(c.hunt){
      const who=actors.find(a=>a.id===c.hunt.sourceId);
      assert.equal(who?.name,c.hunt.target);
      assert.ok(who.skin||g.fieldWardrobe(who).height>1.5);
      if(c.id==='T-NY-SKINNER')assert.equal(who.role,'rival');
      protagonists++;
    }
    if(v.pack){
      const party=actors.filter(a=>a.role==='companion');
      assert.equal(party.length,c.pack.size);
      assert.ok(actors.some(a=>a.skin));
      assert.ok(actors.some(a=>a.role==='person'));
      apprentices+=party.length;
    }
  }
  assert.equal(goals,361);
  assert.equal(protagonists,55);assert.equal(apprentices,30);
  assert.ok(props.size>=20,props.size);
  for(const [kind,id] of props){
    const art=g.makeArticle(kind,id);
    assert.ok(art.children.length>=1&&art.children.length<=2,kind);
    for(const m of art.children){
      m.geometry.computeBoundingSphere();
      assert.ok(m.geometry.boundingSphere.radius>.004&&m.geometry.boundingSphere.radius<10,kind);
      assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
      m.material.dispose();m.geometry.dispose();
    }
  }
});

test('Terre · le gué est local, la visée reste libre et la réponse tardive ne frappe jamais à la place du joueur',()=>{
  const id='T-CT-04B-chasse',r=qualification(),slot=until(id);
  const t=land(slot,r,id);
  const {f,session}=t;
  completeDuty(t,{until:()=>!!t.current().v.hunt});
  const site=t.current(),marsh=g.marshOf(site);
  const level=g.waterline(marsh,site);
  assert.ok(g.localDepth(marsh,f,level)>.066);
  assert.equal(g.localDepth(marsh,site.g.pad,level),0);
  assert.equal(session.challenging,true);
  const input={forward:1,right:0,lift:0,pitch:0,yaw:0,sprint:true};
  assert.ok(session.controls(f,input).forward<1);
  const copyBook=copy(slot.earthDuty);
  copyBook.seconds=g.dutyInterval(session.record);
  assert.ok(copyBook.seconds>0&&copyBook.seconds<3);
  assert.equal(g.validDuty(copyBook),false);
  copyBook.seconds-=1e-6;
  assert.ok(g.validDuty(copyBook));
  const turn=f.heading;
  f.heading+=Math.PI;
  assert.ok(session.options(f).find(a=>a.order.action==='strike').block);
  f.heading=turn;
  const hp=site.v.hunt.playerHealth,hits=site.v.hunt.targetHealth;
  for(let i=0;i<25;i++)t.tick();
  const after=t.current().v.hunt;
  assert.equal(after.playerHealth,hp-1);
  assert.equal(after.targetHealth,hits);
  assert.equal(g.readDuty(copy(slot.earthDuty)).field.active.view.hunt.playerHealth,hp-1);
});

test('Terre · aucune démarche hors portée, aucun débrief avant retour, aucun chargement à distance',()=>{
  const slot=g.createSpeeState(),r=qualification(),t=land(slot,r,'T-CT-04A');
  const {session,f}=t;
  const view=new g.EarthPursuit();
  const frame=g.flightFrame(f,.016);
  view.update({...frame,agl:210000},session.ground(),session.record);
  assert.equal(view.root.visible,false);assert.equal(view.root.children.length,0);
  const before=copy(slot.earthDuty);
  assert.equal(session.use(slot,f,{kind:'interact'}),false);
  assert.equal(session.use(slot,f,{kind:'extract'}),false);
  assert.deepEqual(slot.earthDuty,before);
  view.update(frame,session.ground(),session.record);
  assert.ok(view.root.visible);assert.ok(view.root.children.length>=2);
  assert.ok(view.root.matrix.elements.every(Number.isFinite));
  view.update({...frame,agl:10000},session.ground(),session.record);
  assert.equal(view.root.children.length,0);
  view.dispose();
});
