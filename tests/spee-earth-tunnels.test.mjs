import test from 'node:test';
import assert from 'node:assert/strict';
import {openTunnels,portal} from '../app/game/spee/tunnelPlaces.ts';
import {mouthGeometry} from '../app/game/spee/TunnelMouths.ts';

// A tile of about 2 km: shares of it become degrees near Modane.
const geo=([x,y])=>[6.66+x*.022,45.2-y*.0155];
const raise=(bores,openings)=>{const survey={buildings:[]};openTunnels(survey,bores,new Set(openings),geo);return survey.buildings;};
const line=[[.2,.5],[.3,.5],[.4,.45]];

test('a portal stands where the surface way meets the underground one, and only there',()=>{
  const [one,...rest]=raise([{line,width:12,rail:false}],['0.2:0.5']);
  assert.equal(rest.length,0);
  assert.deepEqual([one.hidden,one.closed,one.height],[true,true,portal.high]);
  const [a,b,,d]=one.ring,kx=111320*Math.cos(45.19*Math.PI/180);
  assert.ok(Math.abs(Math.hypot((b[0]-a[0])*kx,(b[1]-a[1])*111320)-15)<.05,'the way and its two margins');
  assert.ok(Math.abs((d[0]-a[0])*kx-portal.deep)<.05,'its depth goes under the hill, to the east');
  assert.ok(Math.abs((one.mouth.inward[0]-geo(line[0])[0])*kx-portal.sound)<.1);
  assert.equal(raise([{line,width:12,rail:false}],['0.2:0.5','0.4:0.45']).length,2);
  assert.equal(raise([{line,width:12,rail:false}],[]).length,0);
});

test('neither an underpass nor the point of a neighbouring tile raises a portal',()=>{
  assert.equal(raise([{line:[[.2,.5],[.208,.5]],width:7,rail:false}],['0.2:0.5','0.208:0.5']).length,0,'14 m under a street');
  assert.equal(raise([{line:[[1.01,.5],[.8,.5]],width:7,rail:true}],['1.01:0.5']).length,0);
});

const house=(x,flat=false)=>{const shape={ring:[{x:x-7.5,z:0},{x:x+7.5,z:0},{x:x+7.5,z:-7},{x:x-7.5,z:-7}],base:100,roof:107,flat,mouth:{width:12,rail:false}};return {record:shape,shape};};
const draw=(...squares)=>{const cells=squares.map(buildings=>({buildings})),survey={cells:new Map(cells.entries()),building:f=>f.shape};return cells.map(c=>mouthGeometry(c,survey));};
test('the front is finite, faces outward, and leaves twin mouths clear',()=>{
  const [g]=draw([house(0)]),p=g.attributes.position,bore=g.attributes.bore;
  assert.ok([...p.array].every(Number.isFinite));
  let open=0;for(let i=0;i<p.count;i++)if(bore.getZ(i)===1){open++;assert.ok(Math.abs(p.getX(i))<=6.5+1e-6&&p.getY(i)<=105.2&&p.getY(i)>=100);}
  assert.ok(open>60);
  const count=n=>n.attributes.position.count,[twins]=draw([house(0),house(15)]);
  assert.equal(count(g)*2-count(twins),24,'two walls fewer, of two faces each');
  const apart=draw([house(0)],[house(15)]);
  assert.equal(count(apart[0])+count(apart[1]),count(twins),'also from one square of the map to the next');
  assert.equal(draw([house(0,true)])[0],undefined,'nothing on the plain');
});
