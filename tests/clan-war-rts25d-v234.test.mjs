import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const bundled = await build({ stdin: { contents: "export * from './app/game/systems/clanWarRts25dV234'; export * from './app/game/systems/clanWarBibleV6';", resolveDir: process.cwd() }, bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', logLevel: 'silent' });
const api = await import('data:text/javascript;base64,' + Buffer.from(bundled.outputFiles[0].text).toString('base64'));
const rules = api.DEFAULT_WAR_RULES_V6;
const create = (id = 'W3-RTS01') => api.createWarRts25dV234(id, rules);
const command = (s, c) => api.commandWarRts25dV234(s, c);
const step = (s, dt = .1) => api.stepWarRts25dV234(s, dt);
const allies = s => s.units.filter(u => u.side === 'ally' && u.status === 'active');
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const openTerrain = () => ({ width: 900, height: 700, seed: 1, cellSize: 72, obstacles: [], covers: [], start: { x: 120, y: 120 }, extraction: { x: 120, y: 120 }, observation: { x: 400, y: 300 }, hazards: [] });
function isolatedField() {
  const s = create();
  return { ...s, terrain: openTerrain(), units: s.units.filter(u => u.side === 'ally').map((u,i) => ({...u,x:150+(i%4)*28,y:150+Math.floor(i/4)*30,order:{kind:'hold'},path:[],queue:[]})), explored: [], nextFogAt: 0 };
}
function advance(s, seconds, check) {
  for (let i=0;i<Math.ceil(seconds/.1)&&s.phase==='active';i++) { s=step(s); check?.(s); }
  return s;
}

test('all 24 W3 missions retain source limits, individual member identities and reachable objectives', () => {
  for (let n=1;n<=24;n++) {
    const s=create('W3-RTS'+String(n).padStart(2,'0'));
    assert.equal(s.sourceSha,rules.metadata.sha256);
    assert.equal(s.ravRemaining,s.mission.initialRav);
    assert.ok(s.pcCommitted<=s.mission.pcMaximum);
    assert.equal(new Set(s.units.map(u=>u.id)).size,s.units.length);
    for (const id of new Set(allies(s).map(u=>u.squadId))) {
      const members=allies(s).filter(u=>u.squadId===id);
      assert.equal(members.length,rules.units.find(u=>u.id===members[0].unitId).fullMembers);
    }
    for (const u of s.units) assert.ok(api.canStandWarRts25dV234(s.terrain,u,u.radius,s.power),u.id);
    const first=allies(s)[0];
    for (const o of [...s.objectives,s.terrain.extraction]) {
      const path=api.findPathWarRts25dV234(s.terrain,first,o,first.radius,s.power);
      assert.ok(path,s.mission.id+' reachable '+(o.id??'extraction'));
      let previous=first;
      for(const p of path){assert.ok(api.clearSegmentWarRts25dV234(s.terrain,previous,p,first.radius,s.power));previous=p;}
    }
  }
});

test('orders consume no simulation time; movement is continuous and frame-rate based', () => {
  let s=isolatedField(), u=allies(s)[0]; const x=u.x;
  let r=command(s,{kind:'move',unitIds:[u.id],point:{x:x+80.3,y:u.y},formation:'line'});
  assert.equal(r.accepted,true); assert.equal(r.state.time,0); assert.equal(r.state.units[0].x,x);
  s=step(r.state,.05);assert.ok(s.units[0].x>x&&s.units[0].x<x+5);
  assert.ok(Math.abs(s.units[0].x-x-u.speed*.05)<.001);
  assert.equal(s.time,.05);
  const half=step(step(r.state,.025),.025);assert.ok(dist(half.units[0],s.units[0])<.001);
  assert.equal(r.state.units[0].x,x,'previous state remains unchanged');
});

test('swept paths cannot cut rectangle corners or pass through solid terrain', () => {
  const t=openTerrain(); t.obstacles=[{id:'cliff',kind:'rock',shape:'rect',x:280,y:160,width:180,height:270,radius:0,elevation:40,opaque:true}];
  const a={x:180,y:280},b={x:570,y:280};
  assert.equal(api.clearSegmentWarRts25dV234(t,a,b,8),false);
  const path=api.findPathWarRts25dV234(t,a,b,8);assert.ok(path?.length>1);
  let before=a;for(const p of path){assert.ok(api.clearSegmentWarRts25dV234(t,before,p,8));before=p;}
  assert.deepEqual(path.at(-1),b);
  assert.equal(api.findPathWarRts25dV234(t,a,{x:300,y:200},8),null);
  assert.equal(api.clearSegmentWarRts25dV234(t,{x:270,y:170},{x:290,y:150},8),false,'diagonal corner pinch is blocked');
});

test('a moving formation reaches separate destinations without overlapping its members', () => {
  let s=isolatedField(), ids=allies(s).map(u=>u.id);
  const r=command(s,{kind:'move',unitIds:ids,point:{x:650,y:460},formation:'wedge'});assert.equal(r.accepted,true,r.message);
  const goals=new Map(r.state.units.map(u=>[u.id,u.order.point]));
  s=advance(r.state,20,current=>{
    const living=allies(current);
    for(let i=0;i<living.length;i++)for(let j=i+1;j<living.length;j++)assert.ok(dist(living[i],living[j])>=living[i].radius+living[j].radius-.001);
  });
  for(const u of allies(s))assert.ok(dist(u,goals.get(u.id))<4,u.id+' did not reach formation slot');
});

test('queued waypoints and stop preserve deliberate control; invalid orders are inert', () => {
  let s=isolatedField(),u=allies(s)[0];
  s=command(s,{kind:'move',unitIds:[u.id],point:{x:210,y:140},formation:'line'}).state;
  s=command(s,{kind:'move',unitIds:[u.id],point:{x:260,y:80},queued:true,formation:'line'}).state;
  assert.equal(s.units[0].queue.length,1);
  const invalid=command(s,{kind:'move',unitIds:[u.id],point:{x:NaN,y:0}});assert.equal(invalid.accepted,false);assert.equal(invalid.state,s);
  s=advance(s,5);assert.ok(dist(s.units[0],{x:260,y:80})<2);
  s=command(s,{kind:'move',unitIds:[u.id],point:{x:650,y:80}}).state;
  s=command(s,{kind:'stop',unitIds:[u.id]}).state;
  const stopped={x:s.units[0].x,y:s.units[0].y};s=advance(s,1);assert.deepEqual({x:s.units[0].x,y:s.units[0].y},stopped);
});

test('pause freezes movement, enemies, objectives and resources and suspension gaps are capped', () => {
  let s=create(); s=command(s,{kind:'pause',paused:true}).state;
  assert.equal(step(s,120),s);
  s=command(s,{kind:'pause',paused:false}).state;
  const next=step(s,120);assert.ok(Math.abs(next.time-.25)<1e-8);
  assert.equal(step(next,NaN),next);assert.equal(step(next,-1),next);
});

test('fog and LOS prevent orders against unseen enemies and a hidden opponent consumes no ammunition', () => {
  let s=isolatedField(), enemy={...create().units.find(u=>u.side==='enemy'),x:500,y:160,range:140,vision:340,path:[],queue:[],order:{kind:'hold'},cooldown:0};
  s.units=[{...s.units[0],x:220,y:160,range:200,vision:340},enemy];
  s.terrain.obstacles=[{id:'opaque',kind:'rock',shape:'rect',x:320,y:60,width:60,height:240,radius:0,elevation:30,opaque:true}];
  assert.equal(api.visibleWarRts25dEnemiesV234(s).length,0);
  const invalid=command(s,{kind:'attack',unitIds:[s.units[0].id],targetId:enemy.id});assert.equal(invalid.accepted,false);
  const next=advance(s,2);assert.equal(next.ravRemaining,s.ravRemaining);assert.equal(next.units[0].hp,s.units[0].hp);
  assert.ok(!next.explored.includes('5,1'),'terrain behind opaque obstacle stays unknown');
});

test('live attacks expend finite carried RAV only for actual ranged shots, with cover and height applied', () => {
  let s=isolatedField();const a={...s.units[0],x:200,y:300,range:190,attack:5,cooldown:0};
  const enemy={...create().units.find(u=>u.side==='enemy'),x:310,y:300,range:40,vision:10,order:{kind:'hold'},path:[],queue:[],cooldown:99};
  s.units=[a,enemy];s.ravRemaining=.2;
  let next=step(s,.1);assert.equal(next.ravRemaining,0);assert.ok(next.units[1].hp<enemy.hp);
  const shot=next.effects.find(e=>e.kind==='shot');assert.equal(shot.sourceId,a.id);assert.equal(shot.targetId,enemy.id);
  assert.ok(next.effects.some(e=>e.kind==='impact'&&e.sourceId===a.id&&e.targetId===enemy.id));
  const hp=next.units[1].hp;next=advance(next,3);assert.equal(next.units[1].hp,hp,'no free ranged shot when RAV are empty');
  s={...s,terrain:{...s.terrain,covers:[{x:310,y:300,radius:40}]}};
  const covered=step(s,.1);assert.equal(covered.units[1].hp,enemy.hp-(enemy.hp-hp)+1);
});

test('objective work requires an issued order, real proximity, sufficient time and an uncontested site', () => {
  let s=isolatedField();s.units=[s.units[0]];s.objectives=[{...s.objectives[0],x:350,y:200,required:2,progress:0,completed:false}];
  let next=advance(s,3);assert.equal(next.objectives[0].completed,false);
  const result=command(next,{kind:'interact',unitIds:[next.units[0].id]});assert.equal(result.accepted,true,result.message);
  next=advance(result.state,1);assert.equal(next.objectives[0].completed,false);
  next=advance(next,7);assert.equal(next.objectives[0].completed,true);
  assert.equal(next.phase,'active','objective completion cannot fabricate extraction');
});

test('all survivors and the physically carried escort must reach extraction before victory', () => {
  let s=isolatedField();s.objectives=s.objectives.map(o=>({...o,completed:true,progress:o.required}));
  s.units=s.units.slice(0,2).map((u,i)=>({...u,x:450+i*40,y:350}));
  s.escort={...s.escort,x:s.units[0].x,y:s.units[0].y,secured:true,carrierId:s.units[0].id};
  let r=command(s,{kind:'extract',unitIds:[s.units[0].id]});assert.equal(r.accepted,true);
  s=advance(r.state,10);assert.equal(s.phase,'active','a distant survivor prevents victory');
  assert.ok(dist(s.escort,s.terrain.extraction)<95);
  r=command(s,{kind:'extract',unitIds:[s.units[1].id]});assert.equal(r.accepted,true);
  s=advance(r.state,10);assert.equal(s.phase,'victory');assert.equal(s.escort.extracted,true);
  assert.ok(s.units.every(u=>u.status==='evacuated'));
});

test('snapshots restore the same source, paused orders, paths and resources and reject corrupt identities', () => {
  let s=create(),u=allies(s)[0];
  const r=command(s,{kind:'move',unitIds:[u.id],point:s.objectives[0],formation:'line'});assert.equal(r.accepted,true,r.message);
  s=step(r.state,.1);s=command(s,{kind:'pause',paused:true}).state;
  const raw=api.serializeWarRts25dV234(s),restored=api.restoreWarRts25dV234(raw,rules);assert.ok(restored);
  assert.equal(restored.paused,true);assert.equal(restored.time,s.time);assert.deepEqual(restored.units[0].path,s.units[0].path);
  assert.equal(restored.ravRemaining,s.ravRemaining);assert.equal(restored.terrain.width,s.terrain.width);
  for(const change of [v=>v.version=133,v=>v.sourceSha='wrong',v=>v.units[0].id='foreign',v=>v.units[0].hp=999,v=>v.ravRemaining=-1,v=>v.units[0].path=[{x:-1,y:0}],v=>v.objectives[2].completed=true,v=>v.units.push(v.units[0])]) {
    const v=JSON.parse(raw);change(v);assert.equal(api.restoreWarRts25dV234(v,rules),null);
  }
  assert.equal(api.restoreWarRts25dV234('{broken',rules),null);
  assert.equal(api.restoreWarRts25dV234(raw,{...rules,metadata:{...rules.metadata,sha256:'other'}}),null);
});

test('four source objective routes finish physically: cargo, powered repair, wounded escort and orbital pressure', () => {
  // Opponents are removed here to isolate mission navigation / objective / escort
  // contracts. This does not certify the full combat balance of these missions.
  for(const id of ['W3-RTS01','W3-RTS03','W3-RTS17','W3-RTS23']) {
    let s=create(id);s.units=s.units.filter(u=>u.side==='ally');const uid=s.units[0].id;
    for(let i=0;i<3;i++) {
      const r=command(s,{kind:'interact',unitIds:[uid]});assert.equal(r.accepted,true,id+': '+r.message);s=r.state;
      for(let n=0;n<2000&&s.phase==='active'&&!s.objectives[i].completed;n++) {
        const o=s.objectives[i];
        if(o.requiresPower&&!s.power)s=command(s,{kind:'power',unitIds:[uid]}).state;
        if(o.requiresPressure&&!s.airlockStable)s=command(s,{kind:'stabilize',unitIds:[uid]}).state;
        s=step(s);
      }
      assert.equal(s.objectives[i].completed,true,id+' objective '+i);
    }
    const r=command(s,{kind:'extract',unitIds:allies(s).map(u=>u.id)});assert.equal(r.accepted,true,id+': '+r.message);
    s=advance(r.state,160);assert.equal(s.phase,'victory',id);
    assert.equal(s.escort?.extracted,true,id+' escort');
  }
});

test('environment pulses affect both camps and an empty force cannot win by vacuous extraction', () => {
  let s=isolatedField();
  const u=s.units[0], e={...create().units.find(u=>u.side==='enemy'),x:190,y:150,vision:0,range:0,cooldown:99,order:{kind:'hold'},path:[],queue:[]};
  s.units=[{...u,vision:0,range:0,cooldown:99},e];
  s.terrain.hazards=[{x:170,y:150,radius:35}];s.time=8.95;
  const next=step(s,.1);assert.equal(next.units[0].hp,u.hp-2);assert.equal(next.units[1].hp,e.hp-2);
  assert.equal(api.warRtsEnvironmentalWindowV234(next).active,true);
  s={...s,units:s.units.map(u=>({...u,hp:0,status:'down'})),escort:null,extractionRequested:true,objectives:s.objectives.map(o=>({...o,completed:true,progress:o.required}))};
  assert.equal(step(s).phase,'defeat');
});

test('local avoidance can pass a stationary allied body without overlap or a permanent deadlock', () => {
  let s=isolatedField();s.units=s.units.slice(0,2).map((u,i)=>({...u,x:150+i*45,y:200}));
  const r=command(s,{kind:'move',unitIds:[s.units[0].id],point:{x:300,y:200},formation:'line'});assert.equal(r.accepted,true);
  s=advance(r.state,8,current=>assert.ok(dist(current.units[0],current.units[1])>=16.49));
  assert.ok(dist(s.units[0],{x:300,y:200})<2);
});
