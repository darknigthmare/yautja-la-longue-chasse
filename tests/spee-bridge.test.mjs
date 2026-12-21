import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { runInThisContext } from 'node:vm';
import { build } from 'esbuild';

const bundle = await build({
  stdin:{ resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export { createTerrain } from './app/game/spee/terrainModel';
    export { VIADUCT, RIVIERA } from './app/game/spee/places';
    export { createSpeeState, chooseSite, neutral, act, step } from './app/game/spee/simulation';
    export { walkPilot } from './app/game/spee/rivieraWalk';
  ` },
  format:'iife',globalName:'suite',bundle:true,platform:'node',write:false,
});
const { createTerrain, VIADUCT, RIVIERA, createSpeeState, chooseSite, neutral, act, step,
  walkPilot } = runInThisContext('(()=>{'+bundle.outputFiles[0].text+'\nreturn suite})()',{filename:'spee-bridge.js'});
const m=createTerrain(VIADUCT), b=m.bridge;
const {deck,beacon}=b;
const close=(v,target,e=1e-6)=>assert.ok(Number.isFinite(v)&&Math.abs(v-target)<=e,v+' vs '+target);
const horizontal=(a,p)=>Math.hypot(a.x-p.x,a.z-p.z);

test('Larvotto is opt-in and shares the Riviera ground, road coordinates and ENU origin',()=>{
  const base=createTerrain(RIVIERA);
  assert.equal(base.bridge,null);
  assert.equal(base.districts.length,3);
  assert.equal(m.districts.length,0);
  assert.equal(m.city.id,base.city.id);
  assert.equal(m.tileStep,base.tileStep);
  assert.equal(m.tileRadius,base.tileRadius);
  const road=base.city.roads.find(r=>r.id===b.roadId);
  assert.equal(road.id,'w92627405.0');
  assert.equal(road.line.length,7);
  assert.deepEqual(b.points.map(({x,z})=>({x,z})),road.line);
  assert.equal(b.width,road.width);
  for(const p of [...b.points,beacon,b.ramp,b.exit]) close(m.height(p.x,p.z),base.height(p.x,p.z));
  close(base.floor(deck.x,deck.z,deck.y),beacon.y);
  assert.equal(base.ceiling(beacon.x,beacon.z,beacon.y),Infinity);
  assert.ok(base.visiblePoint({...deck,y:deck.y+1},{...beacon,y:beacon.y+1}));
  assert.deepEqual(m.pad,b.pad);
  assert.deepEqual(m.animal(0),beacon);
});

test('Two floors at the crossing share X,Z but are mutually occluded',()=>{
  const {x,z}=deck;
  close(horizontal(deck,beacon),0);
  assert.ok(deck.y-beacon.y>6);
  close(m.floor(x,z),beacon.y);
  close(m.floor(x,z,beacon.y),beacon.y);
  close(m.floor(x,z,deck.y),deck.y);
  close(m.floor(x,z,deck.y+4),deck.y);
  close(m.ceiling(x,z,beacon.y,0),deck.y-b.thickness);
  assert.ok(m.ceiling(x,z,beacon.y)>beacon.y+5);
  assert.equal(m.ceiling(x,z,deck.y),Infinity);
  assert.equal(m.blocked(x,z,beacon.y),false);
  assert.equal(m.blocked(x,z,deck.y),false);
  assert.ok(m.blocked(x,z,deck.y-b.thickness-1.6));
  assert.equal(b.onDeck(x,z,deck.y),true);
  assert.equal(b.onDeck(x,z,beacon.y),false);
  assert.equal(m.visiblePoint({...deck,y:deck.y+1.6},{...beacon,y:beacon.y+1}),false);
  assert.equal(m.visiblePoint({...beacon,y:beacon.y+1.6},{...deck,y:deck.y+1}),false);
  for(const p of [deck,beacon]) assert.ok(m.visiblePoint({...p,x:p.x+1,y:p.y+1.6},{...p,y:p.y+1}));
  assert.ok(b.intersects(x,z,beacon.y,0,9));
  assert.equal(b.intersects(x,z,beacon.y,0,2),false);
  close(b.top(x,z),deck.y);
  assert.ok(m.clearance(x,z)>b.top(x,z,9)+10);
  assert.ok(m.landing(x,z));
});

test('Piers and both parapets stop movement and sight lines, including thin grazing rays',()=>{
  for(const p of b.piers) {
    const y=m.height(p.x,p.z);
    for(let i=0;i<32;i++) {
      const x=p.x+p.radius*Math.cos(i*Math.PI/16),z=p.z+p.radius*Math.sin(i*Math.PI/16);
      assert.ok(p.top>=b.deckY(x,z)-b.thickness&&p.top<b.deckY(x,z));
      assert.ok(p.bottom<m.height(x,z));
    }
    assert.ok(m.blocked(p.x,p.z,y));
    assert.ok(!m.blocked(p.x,p.z,b.deckY(p.x,p.z)));
    assert.ok(b.occludes({x:p.x-2,y:y+.5,z:p.z},{x:p.x+2,y:y+.5,z:p.z}));
  }
  for(const sign of [-1,1]) {
    const p=b.points[3], r=sign*(b.width/2-b.railWidth/2);
    const x=p.x+p.nx*r,z=p.z+p.nz*r,y=b.deckY(x,z);
    assert.ok(m.blocked(x,z,y));
    assert.ok(b.intersects(x,z,y+.6));
    assert.ok(b.occludes({x:x-.12,y:y+.6,z},{x:x+.12,y:y+.6,z}));
    assert.ok(b.top(x,z)>y+1);
    assert.ok(!m.blocked(x,z,b.top(x,z)));
  }
});

test('Both recovery and touchdown zones clear all 121 points of a two-metre square',()=>{
  assert.ok(horizontal(b.pad,b.exit)>200);
  for(const p of [b.pad,b.exit]) for(let i=-5;i<=5;i++) for(let j=-5;j<=5;j++) {
    const x=p.x+i*.2,z=p.z+j*.2;
    assert.equal(m.landing(x,z),null);
    assert.equal(m.ceiling(x,z,p.y,9),Infinity);
    assert.equal(b.top(x,z,9),-Infinity);
  }
});

function onFoot(at) {
  const s=createSpeeState();
  assert.ok(chooseSite(s,VIADUCT));
  return Object.assign(s,{phase:'foot',visited:true,player:{...at},ship:{...b.pad},yaw:0});
}

test('Walking controls climb, cross, pass below and reach extraction at 60 Hz without jumps',t=>{
  const s=onFoot(b.ramp), c=neutral();
  const stops=['ramp','deck','beacon','exit','beacon','ramp','beacon','deck','ramp'];
  for(let i=1;i<stops.length;i++) {
    const from=stops[i-1],to=stops[i],path=b.route(from,to);
    assert.deepEqual(path[0],b[from]);
    assert.deepEqual(path.at(-1),b[to]);
    let index=0,ticks=0;
    for(;ticks<5000;ticks++) {
      const d=walkPilot(path,index,s.player);
      if(!d) break;
      index=d.index;
      const before={...s.player};
      step(s,{...c,forward:-d.z,right:d.x},m);
      assert.ok(Math.abs(horizontal(before,s.player)-.07)<1e-8,
        from+' → '+to+' stopped '+index+' '+JSON.stringify(before));
      assert.ok(!m.blocked(s.player.x,s.player.z,s.player.y));
      assert.equal(s.phase,'foot');
    }
    for(let n=0;n<60;n++) step(s,c,m);
    assert.ok(ticks<5000&&ticks>0);
    assert.ok(horizontal(s.player,b[to])<.11);
    close(s.player.y,b[to].y,.1);
    assert.equal(b.onDeck(s.player.x,s.player.z,s.player.y),to==='deck');
    t.diagnostic(from+' → '+to+' · '+ticks+' ticks · '+(ticks*.07).toFixed(2)+' m');
  }
});

test('Jumping respects the slab from above and the low approach soffit underneath',()=>{
  const lower={x:633.6,z:-622.2,y:m.height(633.6,-622.2)};
  const ceiling=m.ceiling(lower.x,lower.z,lower.y);
  assert.ok(ceiling>lower.y+2 && ceiling<lower.y+3.45);
  for(const p of [deck,lower]) {
    const s=onFoot(p);
    act(s,'jump',m);
    let apex=p.y;
    for(let i=0;i<140;i++) {
      step(s,neutral(),m);
      apex=Math.max(apex,s.player.y);
      assert.ok(!m.blocked(p.x,p.z,s.player.y));
    }
    close(s.player.y,p.y);
    assert.ok(apex>p.y+.25);
    if(p===deck) assert.ok(apex>p.y+1.5);
    else assert.ok(apex+1.9<=ceiling);
  }
});
