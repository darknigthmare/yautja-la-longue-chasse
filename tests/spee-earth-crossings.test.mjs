import test from 'node:test';
import assert from 'node:assert/strict';
import {markCrossings} from '../app/game/spee/streetCrossings.ts';

const lat=48.86,lon=2.33,kz=1/111320,kx=kz/Math.cos(lat*Math.PI/180),at=(x,y)=>[lon+x*kx,lat+y*kz];
const run=roads=>{const survey={origin:[lon,lat],roads:roads.map((r,i)=>({id:'r'+i,width:9,...r}))};for(const step of [markCrossings(survey)])while(!step.next().done);return survey.roads;};

test('a footway over a street makes a crossing at the very point, on a new vertex of the street',()=>{
  const [road,path]=run([{kind:'residential',line:[at(-100,0),at(100,0)]},{kind:'path',line:[at(12,-8),at(12,8)]}]);
  assert.equal(road.line.length,3);assert.deepEqual(road.crossings,[[1,'marked']]);
  assert.ok(Math.abs((road.line[1][0]-lon)/kx-12)<.01&&Math.abs(road.line[1][1]-lat)<1e-9);assert.equal(path.line.length,2);
});

test('lights stand near the junction of main streets, not in a side street nor far along',()=>{
  const [a,,,far]=run([{kind:'primary',line:[at(-100,0),at(0,0),at(100,0)]},{kind:'secondary',line:[at(0,0),at(0,90)]},
    {kind:'path',line:[at(14,-9),at(14,9)]},{kind:'secondary',line:[at(-400,200),at(400,200)]},{kind:'path',line:[at(300,190),at(300,210)]}]);
  assert.deepEqual(a.crossings,[[2,'lights']]);assert.deepEqual(far.crossings,[[1,'marked']]);
});

test('no crossing on a bridge, on a track, where the footway follows the street, or twice for two parallel footways',()=>{
  const over={kind:'path',line:[at(0,-8),at(0,8)]};
  assert.equal(run([{kind:'primary',bridge:true,line:[at(-50,0),at(50,0)]},over])[0].crossings,undefined);
  assert.equal(run([{kind:'primary',line:[at(-50,0),at(50,0)]},{...over,bridge:true}])[0].crossings,undefined);
  assert.equal(run([{kind:'motorway',line:[at(-50,0),at(50,0)]},over])[0].crossings,undefined);
  assert.equal(run([{kind:'rail',line:[at(-50,0),at(50,0)]},over])[0].crossings,undefined);
  assert.equal(run([{kind:'primary',line:[at(-50,0),at(50,0)]},{kind:'path',line:[at(-40,-2),at(40,2)]}])[0].crossings,undefined);
  const twice=run([{kind:'primary',line:[at(-50,0),at(50,0)]},over,{kind:'path',line:[at(5,-8),at(5,8)]},{kind:'path',line:[at(30,-8),at(30,8)]}])[0];
  assert.equal(twice.crossings.length,2);assert.equal(twice.line.length,4);
  for(const [i] of twice.crossings)assert.ok(twice.line[i]);
});
