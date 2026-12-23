import assert from 'node:assert/strict';
import test from 'node:test';
import {api,land,world,jd,copy,play} from './spee-exo-fixture.mjs';

const {climateTuning:tuning,climateOf,ExoClimateSession,CLIMATE_KEY}=api;
const {guard}=tuning;
const shelf=(init={})=>{const m=new Map(Object.entries(init));return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),m};};
const spots=[];
for(let lat=-60;lat<=60;lat+=20)for(let lon=-180;lon<180;lon+=30)spots.push({lat,lon});
const cold={id:'planet-nivalis-k',biome:'ice'};
/** A place and an hour where the storm of a world blows, or where the sky is fair. */
const moment=(w,storm)=>{for(let time=0;time<72000;time+=60)for(const p of spots){const f=api.exoWeather(w,p,time).fury;if(storm?f>.98:f===0)return {p,time};}throw new Error('Aucun moment');};

test('chaque monde de chasse a un climat et une tempête à lui',()=>{
  const ids=new Set(api.STAR_SYSTEMS.flatMap(s=>[s.id]).flatMap(id=>api.starSystem(id).bodies).map(b=>b.id));
  for(const [id,w] of Object.entries(tuning.worlds)){assert.ok(ids.has(id),id+' absent du catalogue');assert.ok(tuning.kinds[w.kind],id);assert.ok(w.storm.length>3);}
  assert.ok(Object.keys(tuning.worlds).length>=48);
  assert.equal(climateOf({id:'inconnu',biome:'ruins'}).kind,'none');
  assert.equal(new Set(Object.values(tuning.worlds).map(w=>w.kind)).size,Object.keys(tuning.kinds).length);
});

test('une tempête se voit, se nomme et finit, sur tous les climats',()=>{
  for(const [id,own] of Object.entries(tuning.worlds)){
    const w={id,biome:'ruins'},{p,time}=moment(w,true),sky=api.exoWeather(w,p,time);
    assert.equal(sky.name,own.storm);assert.ok(sky.fall>.9&&sky.gust<90,id);
    const now=api.exoStorm(w,p,time);assert.equal(now.in,0);assert.ok(now.for>0);
    assert.ok(api.exoWeather(w,p,time+now.for).fury<=.5);
  }
});

test('le masque annonce la tempête avant qu’elle arrive, à l’heure juste',()=>{
  let seen=0;
  for(const p of spots)for(let time=0;time<20000&&seen<20;time+=40){
    const next=api.exoStorm(cold,p,time);
    if(!next||!next.in)continue;
    seen++;assert.ok(next.in<=tuning.storm.lookS);
    assert.ok(api.exoWeather(cold,p,time+next.in).fury>.5&&api.exoWeather(cold,p,time+next.in-tuning.storm.stepS).fury<=.5);
  }
  assert.ok(seen>5);
});

test('la protection s’use, tient plus longtemps par temps calme et revient sous un toit',()=>{
  const c=climateOf(cold),calm=api.strain(c,0,null),storm=api.strain(c,1,null);
  assert.ok(calm>0&&storm>calm*4);
  let g=100,t=0;while(g>0){const n=api.wearGuard(g,storm,.1,false);g=n.guard;t+=.1;}
  assert.ok(Math.abs(t-guard.lastS)<.2);
  assert.ok(api.wearGuard(0,storm,1,false).harm>0);
  assert.equal(api.strain(c,1,{kind:'cave',share:0}),0);
  assert.equal(api.wearGuard(40,0,1,true).harm,0);
  assert.ok(api.wearGuard(40,0,1,true).guard>api.wearGuard(40,0,1,false).guard);
  // A rock stops the wind; it never stops a gas.
  assert.equal(api.behindRock(climateOf({id:'planet-naraka-theta'})),null);
  assert.ok(api.behindRock(c).share<1);
  assert.equal(api.strain(climateOf({id:'planet-pelagos-m'}),0,null),0);
});

test('la chaleur humide donne du souffle, le froid sans résille en ôte',()=>{
  const c=climateOf(cold);
  assert.ok(api.breathIn({id:'x',biome:'jungle'},climateOf({id:'x'}),100,0)>1);
  assert.ok(api.breathIn(cold,c,0,0)<1);assert.equal(api.breathIn(cold,c,50,0),1);
});

test('la réserve est gardée, et un registre illisible n’est jamais remplacé',()=>{
  const good=shelf({[CLIMATE_KEY]:'{"version":1,"guard":41.5}'}),s=new ExoClimateSession(good);
  assert.equal(s.guard,41.5);s.guard=12.34;assert.ok(s.persist());assert.equal(good.m.get(CLIMATE_KEY),'{"version":1,"guard":12.3}');
  for(const raw of ['{','null','{"version":2,"guard":5}','{"version":1,"guard":101}','{"version":1,"guard":5,"x":1}']){
    const bad=shelf({[CLIMATE_KEY]:raw}),b=new ExoClimateSession(bad);
    assert.ok(b.locked&&b.warning);assert.equal(b.persist(),false);assert.equal(bad.m.get(CLIMATE_KEY),raw);
  }
  const none=shelf();new ExoClimateSession(none).persist();assert.equal(none.m.size,0);
});

test('à pied, le corps ne souffre qu’une fois la protection épuisée, et la navette abrite',()=>{
  const {log}=land(),s=new ExoClimateSession(shelf()),said=[];s.say=t=>said.push(t);
  const body=api.exoHuntBody(world),id=body.id,saved=tuning.worlds[id];
  tuning.worlds[id]={kind:'cold',storm:'Blizzard d’essai'};
  try{
    const e=log.exo;
    s.step(log,jd,1/60);assert.ok(s.readout().shelter,'sous la navette');assert.equal(s.guard,100);
    Object.assign(e,api.travel(e,1,400,body.radius));s.reset();s.guard=1;
    let hurt=0;for(let i=0;i<60*60&&!hurt;i++)for(const h of s.step(log,jd,1/60)){assert.equal(h.id,'climate');assert.ok(Number.isInteger(h.damage)&&h.damage>0);hurt++;}
    assert.ok(hurt);assert.equal(s.guard,0);assert.ok(said.some(t=>t.includes('Trouvez un abri')));
    const fire={lat:e.lat,lon:e.lon};s.reset();s.step(log,jd,1,[fire]);assert.equal(s.readout().shelter,'Près du feu');assert.ok(s.guard>0);
  }finally{if(saved)tuning.worlds[id]=saved;else delete tuning.worlds[id];}
});

test('le climat blesse sans rompre le voile, et peut coucher un chasseur',()=>{
  const {log,hunt}=land(),h=copy(hunt),turn=play({hunt:h,log},{harm:[{id:'climate',damage:5}]});
  assert.equal(turn.hunt.save.health,hunt.save.health-5);
  const last=copy(hunt);last.save.health=3;
  const down=play({hunt:last,log},{harm:[{id:'climate',damage:5}]});
  assert.ok(down.events.some(e=>e.type==='defeat'));assert.ok(down.log.exo&&!down.log.exo.onFoot);
});

test('un relief entre le vent et le chasseur abrite du froid, jamais d’un gaz',()=>{
  const {log}=land(),body=api.exoHuntBody(world),id=body.id,saved=tuning.worlds[id],from={lat:log.exo.lat,lon:log.exo.lon};
  try{
    let place;
    for(let i=1;i<1500&&!place;i++){
      Object.assign(log.exo,api.travel(from,i*2.4,60+i*9,body.radius));
      tuning.worlds[id]={kind:'cold',storm:'Blizzard d’essai'};
      const s=new ExoClimateSession(shelf());s.step(log,jd,1/60);
      if(s.readout().shelter==='Sous le vent')place={lat:log.exo.lat,lon:log.exo.lon};
    }
    assert.ok(place,'aucun relief abrité');
    tuning.worlds[id]={kind:'toxic',storm:'Nappe d’essai'};
    const s=new ExoClimateSession(shelf());s.step(log,jd,1/60);assert.equal(s.readout().shelter,'');
  }finally{if(saved)tuning.worlds[id]=saved;else delete tuning.worlds[id];}
});
