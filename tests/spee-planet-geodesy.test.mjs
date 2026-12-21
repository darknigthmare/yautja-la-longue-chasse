import test from 'node:test';
import assert from 'node:assert/strict';
import { WGS84, geoToECEF } from '../app/game/spee/geo.ts';
import { advanceGeo, inverseGeo, CUBE_EDGES, CUBE_FACES, cubeTile, cubeKey, cubeFromKey,
  cubeTilePoint, cubeTileXYZ, cubeNeighbor, cubeTransition, cubeProject, cubeGeo,
  cubeChildren, cubeParent } from '../app/game/spee/planetGeodesy.ts';

const rad=Math.PI/180;
function close(x,y,eps=1e-6) {
  assert.ok(Number.isFinite(x)&&Math.abs(x-y)<=eps,x+' vs '+y+' (±'+eps+')');
}
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const xyz=p=>geoToECEF({...p,altitude:p.altitude??0});
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const separation=(a,b)=>gap(xyz(a),xyz(b));
const sample=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

// Independent geod_inverse and geod_direct fixtures from PROJ (libproj.so.25),
// ellipsoid a=6378137, 1/f=298.257223563. Distances in m and azimuths in degrees.
test('WGS84 shortest paths match reference distances and initial bearings, including the cut locus',()=>{
  for(const [lat,lon,t,l,d,h] of [
    [0,0,0,180,20003931.458625447,0],
    [0,0,0,179.6,19989165.416035745,41.537175375184965],
    [-41.32,174.81,40.96,-5.5,19959679.26735382,161.06766998616015],
    [40.64,-73.78,1.36,103.99,15347512.94051294,3.3057734780176125],
    [89.999,91,-89.999,-88.9999,20003931.458440796,-90.00004472013309],
    [.1,0,-.100001,179.999,20003931.25574654,179.90498203542094],
    [-82.37,-35,82.36,144.99,20002809.95333883,176.31738620350046],
    [40,140,-40.3,-39.8,19968633.873667493,-166.63677796689637],
    [89.9,45,89.9,-135,22338.795682520195,0],
    [90,-41,-75,37,18328903.31659307,102],
    [-90,125,52,-9,15765309.279323142,-134],
    [33,74,-90,12,13654713.772489678,-180],
    [37,179.999,37,-179.999,178.02334345311115,89.99939818497681],
    [85,0,85,90,789273.6074844326,45.109219685636255],
    [0,0,0,1e-10,1.1131949079327358e-5,90],
    [0,-126.44681215129688,1.7051357243351692e-14,54.24600136803397,19960384.694602635,-89.99999999998913],
  ]){
    const a={lat,lon},b={lat:t,lon:l},path=inverseGeo(a,b);
    close(path.metres,d);
    close(inverseGeo(b,a).metres,d);
    close(angle(path.heading,h*rad),0,1e-10);
    close(separation(advanceGeo(a,path.heading,path.metres),b),0);
  }
  assert.deepEqual(inverseGeo({lat:90,lon:123},{lat:90,lon:-99}),{metres:0,heading:0});
  assert.deepEqual(inverseGeo({lat:12,lon:180},{lat:12,lon:-180}),{metres:0,heading:0});
});

test('Direct WGS84 paths transport heading, cross poles and reverse signed steps',()=>{
  for(const [lat,lon,h,d,t,l,k] of [
    [45,-126.5,-25,1324000,55.496416173063736,-135.32487728081063,-31.818829383861043],
    [44.5,179.57,78,185000,44.823290189342316,-178.14168504152548,79.60861438262604],
    [-75,91,180,1773000,-89.12285392887696,-89,0],
    [89,73,0,120000,89.92563488949237,-107,180],
    [90,13,137,1000,89.99104696596872,56,180],
    [-90,-25,335,1000,-89.99104696596872,-50,0],
    [0,34,0,10001965.729312722,90,34,0],
    [12,34,123,-143000,12.701816204632534,32.895827750915586,122.76380783088405],
    [38,-22,278,38000000,33.584047274981714,.06883163619936994,-69.54220740137022],
  ]) {
    const p={lat,lon},end=advanceGeo(p,h*rad,d);
    close(separation(end,{lat:t,lon:l}),0);
    close(angle(end.heading,k*rad),0,1e-10);
    close(separation(advanceGeo(end,end.heading,-d),p),0);
  }
});

test('Reproducible random inverse/direct closure including polar and near-antipodal pairs',()=>{
  const r=sample(87651);
  for(let i=0;i<5000;i++) {
    const p={lat:r()*180-90,lon:r()*360-180};
    const q=i%2?{lat:r()*180-90,lon:r()*360-180}:
      {lat:-p.lat+Math.sign(p.lat)*r()**8,lon:p.lon+179.5+r()};
    const path=inverseGeo(p,q);
    assert.ok(path.metres>=0&&path.metres<=20003931.459);
    const end=advanceGeo(p,path.heading,path.metres);
    assert.ok(end.lon>=-180&&end.lon<180&&end.heading>=0&&end.heading<2*Math.PI);
    close(separation(end,q),0,1e-4);
  }
});

test('Two full Earth circuits preserve the transported heading over 100,000 advances each',t=>{
  for(const [name,heading,length] of [['Equator',Math.PI/2,2*Math.PI*WGS84.a],['Meridian',0,40007862.91725089]]) {
    const start={lat:0,lon:34,heading};
    let p=start;
    const time=performance.now();
    for(let i=0;i<100000;i++) p=advanceGeo(p,p.heading,length/100000);
    const elapsed=performance.now()-time,error=separation(start,p);
    close(error,0,.001);
    close(angle(p.heading,heading),0,1e-11);
    t.diagnostic(name+' · '+elapsed.toFixed(1)+' ms · closure '+(error*1000).toFixed(6)+' mm');
  }
});

const uv=(side,t)=>side==='top'?[t,0]:side==='bottom'?[t,1]:side==='left'?[0,t]:[1,t];
const opposite={left:'right',right:'left',top:'bottom',bottom:'top'};

test('Every 33-point edge matches the reciprocal neighbour in ECEF, including all 24 directed face transitions',()=>{
  for(const face of CUBE_FACES) for(let x=0;x<8;x++) for(let y=0;y<8;y++) {
    const tile={face,x,y,level:3};
    for(const edge of CUBE_EDGES) {
      const other=cubeNeighbor(tile,edge);
      const link=other.face===face?{edge:opposite[edge],reversed:false}:cubeTransition(face,edge);
      assert.deepEqual(cubeNeighbor(other,link.edge),tile);
      for(let i=0;i<=32;i++) {
        const t=i/32;
        const a=cubeTileXYZ(tile,...uv(edge,t),753);
        const b=cubeTileXYZ(other,...uv(link.edge,link.reversed?1-t:t),753);
        assert.equal(gap(a,b),0);
      }
    }
  }
});

test('Coverage, hierarchy and versioned cache keys survive the poles, date line and high levels',()=>{
  const r=sample(1337);
  for(let i=0;i<3000;i++) {
    const p={lat:i<2?90-i*180:r()*180-90,lon:i<4?180:r()*720-360};
    const {face,u,v}=cubeProject(p);
    close(separation(cubeGeo(face,u,v),p),0);
    const tile=cubeTile(p,i%31);
    assert.deepEqual(cubeTile(cubeTilePoint(tile),tile.level),tile);
    const h=r()*10000;
    close(gap(cubeTileXYZ(tile,.3,.9,h),xyz({...cubeTilePoint(tile,.3,.9),altitude:h})),0);
    assert.deepEqual(cubeFromKey(cubeKey(tile)),tile);
    const full={...tile,worldKey:'Terre',datasetHash:'version/5',layer:'relief côtier'};
    assert.deepEqual(cubeFromKey(cubeKey(full)),full);
    if(tile.level<30) for(const [index,child] of cubeChildren(tile).entries()) {
      assert.deepEqual(cubeParent(child),tile);
      assert.equal(gap(cubeTileXYZ(child),cubeTileXYZ(tile,.25+.5*(index%2),index<2?.25:.75)),0);
    }
  }
});

test('Invalid inputs and malformed keys never become valid terrain addresses',()=>{
  for(const key of ['','0/1/1/2','1/31/0/0','-1/0/0/0','1/00/0/0','5/0/0/1','[]','[null,null,0,0,0,0,""]'])
    assert.equal(cubeFromKey(key),undefined);
  assert.throws(()=>cubeTile({lat:0,lon:0},-1),RangeError);
  assert.throws(()=>cubeGeo(7,.5,.5),RangeError);
  assert.throws(()=>cubeTileXYZ({face:1,level:0,x:0,y:0},NaN),RangeError);
  assert.throws(()=>advanceGeo({lat:91,lon:0},0,1),RangeError);
  assert.throws(()=>inverseGeo({lat:0,lon:NaN},{lat:0,lon:0}),RangeError);
  assert.throws(()=>advanceGeo({lat:0,lon:0},Infinity,1),RangeError);
});
