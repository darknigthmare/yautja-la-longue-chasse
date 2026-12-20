import assert from 'node:assert/strict';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export * from './app/game/spee/winchClearance';
    export { createTerrain } from './app/game/spee/terrainModel';
    export { VIADUCT } from './app/game/spee/places';
    export { VERDANT } from './app/game/spee/geo';
    export { act,createSpeeState,isSpeeState,neutral,rescueBlock,step } from './app/game/spee/simulation';
    export { readInstruments } from './app/game/spee/Cockpit';
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {winchBlock,nearbyWinch,winchCeiling,winchRoute,WINCH_SOCKET,WINCH_HOVER,
  createTerrain,VIADUCT,VERDANT,act,createSpeeState,isSpeeState,neutral,rescueBlock,step,readInstruments}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));

const m=createTerrain(VIADUCT),b=m.bridge;
const still=neutral();
const standing=p=>({...createSpeeState(),siteId:VIADUCT.id,phase:'foot',visited:true,
  verified:3,observed:true,scan:1,ship:{...b.pad},player:{...p}});

test('the underside blocks insertion and recovery while the deck at the same coordinates is clear',()=>{
  const s=standing(b.beacon);
  assert.ok(isSpeeState(s));
  assert.equal(s.player.x,b.deck.x);
  assert.equal(s.player.z,b.deck.z);
  assert.ok(b.deck.y-s.player.y>6);
  for(const mode of ['ship','pod','drop']) assert.match(winchBlock(m,s.player,mode),/viaduc/);
  for(const mode of ['pod','drop']) assert.match(winchBlock(m,s.player,mode,'release'),/viaduc/);
  const before=structuredClone(s);
  assert.match(rescueBlock(s,m),/Câble.*viaduc/);
  act(s,'recall',m);
  assert.deepEqual(s,before);
  assert.equal(winchBlock(m,b.deck,'ship'),null);
  assert.equal(winchBlock(m,b.exit,'ship'),null);
  const flight={...s,phase:'flight',ship:{...b.deck,y:b.deck.y+52}};
  assert.ok(Math.abs(readInstruments(flight,m).altitude-52)<1e-6);
});

test('the alternate pickup can be reached from below on foot without crossing the deck',()=>{
  const s=standing(b.beacon);
  const goal=nearbyWinch(m,s.player,'ship',s.ship);
  assert.ok(goal);
  assert.deepEqual(nearbyWinch(m,s.player,'ship',s.ship),goal);
  assert.equal(nearbyWinch(m,s.player,'pod',s.ship),null);
  const distance=()=>Math.hypot(goal.x-s.player.x,goal.z-s.player.z);
  assert.ok(distance()>=4&&distance()<15);
  for(let i=0;i<230&&distance()>.05;i++){
    const d=distance();
    step(s,{...still,right:(goal.x-s.player.x)/d,forward:(s.player.z-goal.z)/d},m);
    assert.ok(!b.onDeck(s.player.x,s.player.z,s.player.y));
  }
  for(let i=0;i<20;i++) step(s,still,m);
  assert.ok(distance()<.05);
  assert.equal(rescueBlock(s,m),null);
  act(s,'recall',m);
  assert.equal(s.phase,'recall');
  assert.ok(isSpeeState(s));
});

test('recall resumes on the checked route and rejects a moved load, changed level or unsafe transit',()=>{
  for(const at of [b.exit,b.deck]){
    const s=standing(at);
    act(s,'recall',m);
    assert.equal(s.phase,'recall');
    assert.equal(s.zone.y,at.y);
    assert.deepEqual(s.origin,b.pad);
    assert.ok(isSpeeState(s));
    assert.ok(!isSpeeState({...s,ceiling:s.ceiling-2}));
    for(let i=0;i<2400&&s.phase==='recall';i++) {
      step(s,still,m);
      if(i%180===0){
        assert.ok(isSpeeState(structuredClone(s)));
        assert.ok(!isSpeeState({...s,ship:{...s.ship,x:s.ship.x+1}}));
      }
    }
    assert.equal(s.phase,'winch');
    assert.ok(Math.abs(s.ship.z+WINCH_SOCKET-at.z)<.001);
    assert.ok(Math.abs(s.ship.y-WINCH_HOVER-at.y)<.001);
    for(let i=0;i<250;i++) step(s,still,m);
    assert.ok(s.player.y>at.y&&isSpeeState(s));
    assert.ok(!isSpeeState({...s,zone:{...b.beacon}}));
    assert.ok(!isSpeeState({...s,player:{...s.player,y:s.player.y+1}}));
    assert.ok(!isSpeeState({...s,ship:{...s.ship,z:s.ship.z+1}}));
    for(let i=0;i<120;i++) step(s,still,m);
    assert.equal(s.phase,'ascent');
  }
});

test('envelopes distinguish a roof, a wide capsule, overhanging branches and a blocked bow',()=>{
  const base=createTerrain(VERDANT);
  assert.match(winchBlock(base,{x:8,y:0,z:31},'drop'),/toit/);
  const p={x:0,y:0,z:0};
  for(const mode of ['ship','pod','drop']) assert.equal(winchBlock(base,p,mode),null);
  const occupiedAt=(a,b,h)=>({...base,city:{covers:()=>true,wet:()=>false,
    occupied:(x,z,y,r)=>y<h&&Math.hypot(x-a,z-b)<r}});
  const narrow=occupiedAt(1.47,0,4);
  assert.equal(winchBlock(narrow,p,'drop'),null);
  assert.match(winchBlock(narrow,p,'pod'),/Capsule.*bâtiment/);
  assert.match(winchBlock(occupiedAt(0,-11,25),p,'ship'),/vaisseau.*bâtiment/);
  const tree={x:3,y:0,z:0,kind:'tree',height:14,radius:.35};
  assert.match(winchBlock({...base,nearby:(x,z,r,test)=>test(tree)},p,'drop'),/branches/);
  assert.match(winchBlock({...base,height:(x,z)=>z<-10?15:0},p,'drop'),/Relief/);
  assert.match(winchBlock({...base,floor:x=>x>.75?1:0},p,'drop'),/ressaut/);
  assert.equal(nearbyWinch({...base,blocked:()=>true},p,'ship'),null);
});

test('a high intervening ridge raises the whole cruise segment before the approach',()=>{
  const from={x:-40,y:0,z:0},zone={x:40,y:0,z:WINCH_SOCKET};
  const terrain={height:()=>0,clearance:x=>Math.abs(x)<4?74:35};
  const y=winchCeiling(terrain,from,zone);
  assert.equal(y,80);
  const route=winchRoute(from,zone,y);
  assert.deepEqual(route.position(0),from);
  assert.ok(Math.abs(route.position(.5).y-y)<1e-6);
  assert.deepEqual(route.position(1),{x:40,y:WINCH_HOVER,z:0});
});
