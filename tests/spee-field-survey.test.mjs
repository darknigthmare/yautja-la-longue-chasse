import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export {createSpeeState,pilotSpace,step,isSpeeState,missionJD,neutral} from './simulation';
    export {starTarget,starCommand,zenithJump} from './starflight';
    export {STAR_SYSTEMS} from './starCatalog';
    export {departSystem,navigate} from './navigation';
    export {exoCommand,exoLook} from './exoSurface';
    export {makeTerrain} from './exoTerrain';
    export {migrateSpeeState,createSpeeStore} from './storage';
    export * from './fieldSurvey';
    export {observeContact,lineClear,newContact,stepContacts,inReach} from './fieldActors';
    export {fieldAtlas,fieldX,fieldBand} from './fieldAtlas';
    export {rangeTo} from './bodyFrame';
    export {planetaryRegionsV2} from '../systems/planetaryRegionsV2';
    export {planetaryLogisticsV4} from '../systems/planetaryJournalV4';
    export {PLANETARY_DESTINATIONS_V1,planetaryDestinationV1} from '../systems/planetaryDestinationsV1';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {createSpeeState,pilotSpace,step,isSpeeState,missionJD,neutral,starTarget,starCommand,zenithJump,STAR_SYSTEMS,
  migrateSpeeState,createSpeeStore,departSystem,navigate,exoCommand,exoLook,makeTerrain,openSurvey,activeSurvey,
  tickSurvey,recordSurveyAction,surveyOrbit,surveyBerth,surveyStatus,leaveSurvey,fieldAtlas,fieldX,fieldBand,rangeTo,
  observeContact,lineClear,newContact,stepContacts,inReach,planetaryRegionsV2,planetaryLogisticsV4,PLANETARY_DESTINATIONS_V1,
  planetaryDestinationV1}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

const id='planet-oseris-ii';
const calm={health:100,hidden:false,safe:false,busy:false,guard:false,mask:true,high:0};
const idle=neutral(),copy=v=>JSON.parse(JSON.stringify(v));
const order=(index=0,routeId='low')=>({bodyId:id,regionId:planetaryRegionsV2(id)[index].id,routeId});
function validate(s,reason){
  const read=copy(s);
  assert.ok(isSpeeState(read),reason);
  assert.deepEqual(migrateSpeeState(read).surveys,read.surveys);
}

function orbit(body=id){
  const d=planetaryDestinationV1(body),s=createSpeeState();
  assert.ok(pilotSpace(s,'carrier',{lat:23,lon:123}));
  const l=s.space;
  assert.ok(departSystem(l,d.systemId,missionJD(s),s.physical));
  const f=l.interstellar;
  navigate(l,idle,f.leg.duration,missionJD(s));
  if(f.target!==d.bodyId){
    assert.ok(starTarget(f,d.bodyId));assert.ok(starCommand(f,'jump'),f.warning);
    navigate(l,idle,f.leg.duration,missionJD(s));
  }
  validate(s,'arrivée');return s;
}
function depart(s,command=order()){
  const l=s.space,f=l.interstellar;
  const before=copy(f),r=openSurvey(s,command);
  assert.ok(r.ok,r.message);assert.deepEqual(copy(f),before);
  validate(s,'départ');
  const {plan}=activeSurvey(s);
  assert.ok(zenithJump(f,plan.parking,plan.parking.heading),f.warning);
  navigate(l,idle,f.leg.duration+.3,missionJD(s));validate(s,'synchrone');
  assert.ok(exoCommand(l,'land'));
  const e=l.exo;
  assert.ok(rangeTo(e,plan.parking,plan.site.radius).distance<.001);
  for(let i=0;i<1000&&e.phase==='approach';i++)step(s,idle);
  assert.ok(exoCommand(l,'interact'),f.warning);assert.ok(exoCommand(l,'interact'));
  surveyBerth(s,false);
  validate(s,'sol');return activeSurvey(s);
}
// Steer only on the current bearing. No coordinate writes, no scripted
// bypass through the door and no direct calls to the settlement routine.
function walk(s,until){
  const e=s.space.exo;
  for(let i=0;i<2900;i++){
    const k=surveyStatus(s),g=k.goal;
    if(!g&&rangeTo(e,e.ship,k.site.radius).distance<10.5)return;
    if(k.reached&&g.role===until)return;
    if(k.reached&&g.action!=='reach'&&g.action!=='hold'&&recordSurveyAction(s,g.action,calm)){
      validate(s,'geste '+g.role);
      continue;
    }
    exoLook(e,k.turn,0);
    step(s,k.reached?idle:{...idle,forward:1,sprint:true});
    const v=tickSurvey(s,calm);
    if(v?.save)validate(s,'étape');
    if(!k.reached&&i%13===0)recordSurveyAction(s,'scan',calm);
  }
  assert.fail('Marche bloquée · '+surveyStatus(s).line);
}
function report(s){
  const c=activeSurvey(s),l=s.space;
  assert.equal(c.goal,undefined);
  surveyOrbit(s);assert.ok(activeSurvey(s));
  assert.ok(exoCommand(l,'interact'));surveyBerth(s,true);
  assert.ok(c.w.aboard);validate(s,'embarqué');
  assert.ok(exoCommand(l,'land'));
  for(let i=0;i<955&&l.exo;i++)step(s,idle);
  assert.ok(!l.exo);
  assert.ok(!activeSurvey(s),l.interstellar.warning);
  assert.equal(s.surveys.log.lastReturn.outcome,'success');
  validate(s,'orbite');
}
test('V34 · Les 128 ancrages et les 240 voies correspondent au relief solide, dans les deux sens',()=>{
  let indoor=0,probes=0,total=0;
  const found=new Set();
  for(const s of STAR_SYSTEMS)for(const b of s.bodies){
    const f=fieldAtlas(b),d=planetaryDestinationV1(b.id);
    if(!f){assert.ok(!d||d.access==='orbital-only');continue;}
    const land=makeTerrain(b);
    for(const q of f.sites){
      assert.ok(!found.has(q.id));found.add(q.id);total++;
      assert.equal(f.locate(q.parking()).site,q);
      assert.ok(q.berth(0,0)&&!q.berth(10,0));
      assert.ok(Math.abs(land.sample(q.parking())-q.origin.level)<.001);
      const u=q.survey;
      if(!u)continue;
      if(u.roof){
        indoor++;
        assert.ok(!q.under(u.fork,0));
        assert.ok(q.under(u.evidence,-fieldBand));
        assert.ok(u.roof.bottom>u.ledge+2.2);
      }
      const camp=q.local(q.parking(true));
      assert.ok(Math.hypot(camp.x-fieldX(790),camp.z+24)<.001);
      for(const z of [-fieldBand,fieldBand]){
        let current=q.point(5,0);
        for(const [x,y]of [[fieldX(1100),0],[u.evidence,z],[u.bridge,z],[u.landmark,0],[u.cache,0],
          [u.landmark,0],[u.bridge,z],[u.evidence,z],[fieldX(1100),0],[fieldX(790),0]]){
          const from=q.local(current),d=Math.hypot(x-from.x,y-from.z),n=Math.ceil(d*5);
          for(let i=1;i<=n;i++){
            const to=q.point(from.x+(x-from.x)*i/n,from.z+(y-from.z)*i/n);
            const r=land.step(current,to),pos=q.local(to);
            assert.ok(r.allowed,q.id);
            assert.ok(Math.abs(r.height-land.sample(current))/(d/n)<1,q.id);
            assert.ok(Math.abs(r.height-q.height(pos.x,pos.z))<.001,q.id);
            probes++;current=to;
          }
        }
      }
    }
  }
  assert.equal(indoor,40);assert.equal(total,128);assert.equal(probes,152616);
});

test('Le carnet exige la bonne orbite, une région accessible et un kit acquis',()=>{
  const s=orbit(),pre=copy(s);
  for(const a of [{...order(),bodyId:'planet-acheron-tau'},order(2),{...order(),allocateCampKit:true},
    {...order(),insertionSiteId:'camp'},{...order(),routeId:'unmapped'}]){
    assert.equal(openSurvey(s,a).ok,false);
    assert.deepEqual(copy(s),pre);
  }
  assert.ok(openSurvey(s,order()).ok);
  assert.equal(openSurvey(s,order()).ok,false);
  const c=activeSurvey(s);
  assert.equal(leaveSurvey(s,'autre').ok,false);
  assert.equal(recordSurveyAction(s,'scan',calm),undefined);
  assert.equal(tickSurvey(s,calm),undefined);assert.equal(c.w.tick,0);
  assert.ok(leaveSurvey(s,c.w.run).ok);
  assert.equal(leaveSurvey(s,c.w.run).ok,false);
  assert.equal(s.surveys.log.lastReturn.outcome,'abandoned');
  validate(s,'repli');
});

test('Le temps de camp est continu, X exige un masque et E ne remplace jamais X',async()=>{
  const s=orbit(),store=createSpeeStore('test-v34');
  const c=depart(s);
  walk(s,'camp');
  for(let n=0;n<37;n++){step(s,idle);tickSurvey(s,calm);}
  assert.equal(c.w.held,37);
  tickSurvey(s,{...calm,busy:true});assert.equal(c.w.held,0);
  tickSurvey(s,{...calm,high:1});assert.equal(c.w.held,0);
  walk(s,'evidence');
  const snapshot=copy(s.surveys);
  assert.equal(recordSurveyAction(s,'interact',calm),undefined);
  for(const invalid of [{mask:false},{high:1},{busy:true},{health:0}])
    assert.equal(recordSurveyAction(s,'scan',{...calm,...invalid}),undefined);
  assert.deepEqual(copy(s.surveys),snapshot);
  const raw=await store.exportSave(s),copyOfSave=await store.previewImport(raw);
  assert.deepEqual(copy(copyOfSave.state.surveys),snapshot);
  assert.ok(recordSurveyAction(s,'scan',calm));
  assert.equal(activeSurvey(s).goal.role,'landmark');
  assert.equal(c.w.stamps.length,3);
  assert.ok(leaveSurvey(s,c.w.run,true).ok);
  assert.equal(s.surveys.log.lastReturn.outcome,'failed');
  assert.equal(planetaryLogisticsV4(s.surveys.log,id).earned,0);
  validate(s,'perte');
});

test('Un fichier altéré ne fabrique ni étape, ni scan, ni cache',()=>{
  const s=orbit();
  depart(s);
  const no=fn=>{
    const f=copy(s);
    fn(f.surveys,f.surveys.walk);
    assert.equal(isSpeeState(f),false);
    assert.throws(()=>migrateSpeeState(f));
  };
  no((b,w)=>w.aboard=true);
  no((b,w)=>w.tick=-1);
  no((b,w)=>w.held=1);
  no((b,w)=>w.run='autre');
  no((b,w)=>w.contacts[0].hp=0);
  no((b,w)=>w.contacts[0].scanned=0);
  no((b,w)=>w.contacts[0].x+=.001);
  no((b,w)=>w.contacts.push(w.contacts[0]));
  no(b=>b.log.active.allocatedCampKit=true);
  no(b=>b.log.nextSequence=7);
  no(b=>b.log.ownerCreatedAt='campagne');
  no(b=>b.log.active.checkpoint={payload:'étranger'});
  walk(s,'cache');
  no((b,w)=>w.stamps[1].tick=w.stamps[0].tick+2);
  no((b,w)=>w.stamps[2].z=-fieldBand);
  no((b,w)=>w.stamps[0].x=0);
  no((b,w)=>w.contacts[0].scanned=w.tick+1);
  no((b,w)=>w.contacts[0].target.y=12);
  no((b,w)=>w.contacts[0].z=139);
  no(b=>b.log.settledRunIds.push(b.walk.run));
  walk(s);report(s);
  no(b=>b.log.settledRunIds=[]);
  no(b=>b.log.bodies[id].claimedCacheRegionIds.push(order(2).regionId));
  no(b=>b.log.bodies[id].regions[order().regionId].visits=200);
  const pre=copy(s);
  surveyOrbit(s);assert.deepEqual(copy(s),pre);
});

test('Observation en vue directe, cible vivante, frappe unique, esquive et rupture de la ligne de vue',()=>{
  const s=orbit(),{plan}=depart(s);
  const g=plan.site,p=plan.contacts[0],x=fieldX(790)+1.62,z=2.52;
  const eye={x:x-1,z,face:0,pitch:0,high:0,speed:0};
  const a={...newContact(p),x:x+1,z};
  const blow={weapon:'blade',reachM:3,arc:1,damage:12,struck:false,quiet:true};
  assert.ok(!lineClear(g,eye,1.61,a,1.13));
  assert.ok(!observeContact(g,eye,100,a,p));assert.ok(!inReach(g,eye,a,p.height,p.width,blow));
  eye.z=a.z=0;
  assert.ok(observeContact(g,eye,100,a,p));assert.ok(inReach(g,eye,a,p.height,p.width,blow));
  assert.ok(!observeContact(g,{...eye,face:Math.PI},100,a,p));
  assert.ok(!observeContact(g,eye,100,{...a,hp:0},p));
  assert.ok(!observeContact(g,eye,100,{...a,x:eye.x+231/60},p));
  const local={...p,x:a.x,z:a.z,enabled:1},damages=[];
  const hp=a.hp;
  stepContacts(g,eye,{...calm,blow:{...blow,struck:true}},[a],[local],1,2,damages);
  assert.equal(a.hp,hp);
  stepContacts(g,eye,{...calm,blow},[a],[local],1,3,damages);assert.equal(a.hp,hp-blow.damage);
  const aimed={...a,x:eye.x+1,state:'warn',timer:1,target:{x:eye.x,z:eye.z}};
  for(const dodge of [true,false]){
    stepContacts(g,eye,{...calm,safe:dodge},[copy(aimed)],[local],1,4,damages);
    assert.equal(damages.length,Number(!dodge));
  }
  assert.equal(damages[0].damage,p.damage);
});

test('Le camp survit au repli. La cache et la région suivante demandent un retour réel',()=>{
  const s=orbit();depart(s);walk(s);report(s);
  assert.equal(planetaryLogisticsV4(s.surveys.log,id).available,1);
  const c=depart(s,{...order(1,'high'),allocateCampKit:true});
  assert.equal(c.plan.goals[1].hold,480);
  walk(s,'cache');
  assert.equal(planetaryLogisticsV4(s.surveys.log,id).reserved,1);
  const e=s.space.exo;assert.ok(recordSurveyAction(s,'interact',calm));
  assert.ok(e.onFoot);
  const w=c.w.run;
  assert.ok(leaveSurvey(s,w).ok);
  assert.equal(s.surveys.log.lastReturn.outcome,'abandoned');
  const q=planetaryLogisticsV4(s.surveys.log,id);
  assert.equal(q.established,1);assert.equal(q.earned,1);assert.equal(q.reserved,0);
  assert.equal(s.surveys.log.bodies[id].regions[order(1).regionId].extractions,0);
  validate(s,'camp');
});

test('V34 · Les deux voies de chaque région à pied, des aires et des camps jusqu’à l’orbite',()=>{
  const full=process.env.SPEE_V34_ALL==='1';
  const contacts=new Set();
  let journal,finished=0;
  for(const d of PLANETARY_DESTINATIONS_V1){
    if(d.access!=='survey-expedition'||!full&&d.bodyId!==id)continue;
    const bodyId=d.bodyId,s=orbit(bodyId);
    if(journal)s.surveys=copy(journal);
    for(const routeId of ['low','high'])for(let i=0;i<3;i++){
      const camp=routeId==='high'&&i;
      const c=depart(s,{bodyId,regionId:planetaryRegionsV2(bodyId)[i].id,routeId,
        insertionSiteId:camp?'camp':'landing',allocateCampKit:routeId==='low'?i>0:i===0});
      walk(s);
      for(const [j,a] of c.w.contacts.entries())if(a.scanned!==null)contacts.add(c.plan.contacts[j].id);
      report(s);finished++;
    }
    const stock=planetaryLogisticsV4(s.surveys.log,bodyId);
    assert.deepEqual(stock,{earned:3,established:3,reserved:0,available:0,capacity:3});
    journal=s.surveys;
    assert.equal(journal.log.nextSequence,finished+1);
    assert.equal(journal.log.settledRunIds.length,Math.min(finished,64));
  }
  assert.equal(finished,full?240:6);
  assert.ok(contacts.size>=(full?120:3));
  assert.ok(Buffer.byteLength(JSON.stringify(journal))<130*1024);
});
