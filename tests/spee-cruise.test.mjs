import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const {outputFiles}=await build({
  stdin:{contents:`
    export * from './app/game/spee/cruise';
    export { BODY, position } from './app/game/spee/solar';
    export { SOLID_IDS, profile } from './app/game/spee/worlds';
    export { createSpeeState, chooseSite, isSpeeState } from './app/game/spee/simulation';
    export { worldSite } from './app/game/spee/worlds';
  `,resolveDir:fileURLToPath(new URL('../',import.meta.url))},
  bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent',
});
const {course,along,BODY,position,SOLID_IDS,profile,chooseSite,createSpeeState,isSpeeState,worldSite}=
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const range=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const radius=id=>BODY[id].radius+profile(id).orbit;

test('guided transfers join future orbits and conserve reported distance in SI',()=>{
  for(const id of SOLID_IDS) for(const [from,to] of [['earth',id],[id,'earth']]) {
    const departure=createSpeeState().epoch;
    const path=course(from,to,departure);
    const start=along(path,0),end=along(path,1);
    assert.equal(start.speed,0);
    assert.equal(end.speed,0);
    assert(Math.abs(range(position(from,departure),start.position)-radius(from))<.1,from);
    const arrival=departure+path.duration/86400;
    assert(Math.abs(range(position(to,arrival),end.position)-radius(to))<.1,to);
    assert.equal(end.eta,0);
    assert.equal(end.remaining,0);
    let last=start;
    for(let i=1;i<=128;i++) {
      const t=along(path,i/128);
      assert(t.eta<last.eta&&t.remaining<last.remaining&&t.travel>last.travel);
      assert(Math.abs(t.travel+t.remaining-path.distance)<.01);
      assert(range(t.position,{x:0,y:0,z:0})>BODY.sun.radius);
      last=t;
    }
  }
});

test('a diversion starts at the saved position even after cache eviction',()=>{
  const epoch=createSpeeState().epoch;
  for(const id of SOLID_IDS){
    const outbound=course('earth',id,epoch);
    const diverted=course('earth',id,epoch,outbound.duration*.375);
    const before=along(outbound,.375);
    assert(range(before.position,along(diverted,0).position)<.05,id);
    for(let i=1;i<=10;i++) course(id,'earth',epoch+i);
    assert.deepEqual(along(diverted,.4),along(course('earth',id,epoch,outbound.duration*.375),.4));
  }
});

test('portable free coordinates retain their world and reject a fabricated checkpoint',()=>{
  const s=createSpeeState();
  assert(chooseSite(s,worldSite('moon',-21.25,151.5)));
  assert.equal(s.siteId,'moon@-21.25,151.5');
  assert(isSpeeState(s));
  for(const change of [{location:'moon'},{scan:.5},{phase:'ascent'},{phase:'descent'},
    {supply:-1},{samples:3},{reports:[s.siteId+'/partial3']},{siteId:'jupiter@0,0'}]){
    assert.equal(isSpeeState({...s,...change}),false,JSON.stringify(change));
  }
});
