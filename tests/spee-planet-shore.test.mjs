import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import coast from '../app/game/spee/data/planetShore.json' with {type:'json'};
import { marineMargin, worldOutlines } from '../app/game/spee/planetShore.ts';

// Independent arithmetic varint decoder. Build a longitude index directly
// from the packed source. Nothing here consults the runtime latitude raster.
function reference() {
  const packed=Buffer.from(coast.data,'base64');
  const columns=Array.from({length:360},()=>[]),probes=[];
  let cursor=0,count=0;
  function read() {
    let n=0,factor=1,byte;
    do {
      byte=packed[cursor++];
      n+=factor*(byte%128);
      factor*=128;
    } while(byte>=128);
    return n;
  }
  function delta() {
    const n=read();
    return n%2?-(n+1)/2:n/2;
  }
  for(let i=0;i<coast.polygons;i++) {
    const rings=read();
    for(let j=0;j<rings;j++) {
      const n=read();
      let a=delta(),b=delta();
      const startX=a,startY=b;
      for(let k=1;k<n;k++) {
        const c=a+delta(),d=b+delta();
        count++;
        if(!(a===c&&Math.abs(a)===180e6)&&!(b===-90e6&&d===-90e6)) {
          // A 0.4° halo covers the full support at the minimum polar scale.
          const left=Math.max(0,Math.floor(Math.min(a,c)/1e6+179.6));
          const right=Math.min(359,Math.floor(Math.max(a,c)/1e6+180.4));
          for(let col=left;col<=right;col++) columns[col].push(a,b,c,d);
          if(count%211===0&&Math.max(Math.abs(a),Math.abs(c))<179e6) {
            const length=Math.hypot(c-a,d-b);
            for(const sign of [-1,1]) {
              const shift=sign*290/length;
              probes.push([((b+d)/2+shift*(c-a))/1e6,((a+c)/2-shift*(d-b))/1e6]);
            }
          }
        }
        a=c;b=d;
      }
      assert.equal(a,startX);
      assert.equal(b,startY);
    }
  }
  assert.equal(cursor,packed.length);
  assert.equal(count,coast.segments);
  function oracle(lat,lon) {
    const segments=columns[Math.floor(lon+180)];
    const x=lon*1e6,y=lat*1e6;
    const scale=Math.max(.15,Math.cos(lat*Math.PI/180));
    let wet=true,min=52000;
    for(let i=0;i<segments.length;i+=4) {
      const a=segments[i],b=segments[i+1],c=segments[i+2],d=segments[i+3];
      // Cast a ray northwards, perpendicular to the game's test.
      if((a>x)!==(c>x)&&b+(x-a)*(d-b)/(c-a)>y) wet=!wet;
      if(Math.min(b,d)>y+min||Math.max(b,d)<y-min)continue;
      // Triangle area / base, unless outside the segment's normal strip.
      const ax=(a-x)*scale,ay=b-y,bx=(c-x)*scale,by=d-y;
      const ux=bx-ax,uy=by-ay;
      const gap=ax*ux+ay*uy>=0?Math.hypot(ax,ay):bx*ux+by*uy<=0?Math.hypot(bx,by):
        Math.abs(ax*by-ay*bx)/Math.hypot(ux,uy);
      min=Math.min(min,gap);
    }
    return (wet?-1:1)*min/52000;
  }
  return {oracle,probes};
}
const {oracle,probes}=reference();

function check(lat,lon) {
  const expected=oracle(lat,lon);
  const actual=marineMargin(lat,lon);
  assert.ok(Number.isFinite(actual)&&Math.abs(actual)<=1);
  assert.ok(Math.abs(expected-actual)<3e-8,'Margin at '+lat+', '+lon+' · '+actual+' vs '+expected);
  return actual;
}

test('All source outlines survive decoding and the runtime date-line repair byte for byte',()=>{
  assert.equal(coast.sha256,'1ac90796408bc6ad6911d69448485d3c4dbf2190370080368a09976e1c9f7416');
  const outlines=worldOutlines();
  assert.equal(outlines.length,6836);
  assert.equal(coast.segments,439333);
  marineMargin(45,12);
  assert.strictEqual(outlines,worldOutlines());
  const digest=createHash('sha256');
  let vertices=0;
  for(const {rings,bbox} of outlines) {
    const buffer=Buffer.allocUnsafe(4+rings.reduce((n,r)=>n+4+4*r.length,0));
    let offset=buffer.writeUInt32LE(rings.length);
    let w=Infinity,s=Infinity,e=-Infinity,n=-Infinity;
    for(const ring of rings) {
      offset=buffer.writeUInt32LE(ring.length/2,offset);
      let x=0,y=0;
      for(let i=0;i<ring.length;i+=2) {
        x+=ring[i];y+=ring[i+1];
        offset=buffer.writeInt32LE(x,offset);
        offset=buffer.writeInt32LE(y,offset);
        w=Math.min(w,x);s=Math.min(s,y);e=Math.max(e,x);n=Math.max(n,y);
        vertices++;
      }
      assert.equal(x,ring[0]);
      assert.equal(y,ring[1]);
    }
    assert.equal(offset,buffer.length);
    assert.deepEqual(bbox,[w,s,e,n]);
    digest.update(buffer);
  }
  assert.equal(vertices,446170);
  // Independently computed from upstream ne_10m_land.geojson, excluding
  // featurecla == 'Null island'. Ring/point counts, then absolute µdegrees.
  assert.equal(digest.digest('hex'),'d26026767e53220f2cfc94217a163902d1b4533227b7d01ea1d57da1d82b4d57');
});

test('Near-coast signed margins match the orthogonal reference on either side of sampled source edges',t=>{
  let dry=0,wet=0;
  for(const [lat,lon] of probes) {
    const value=check(lat,lon);
    assert.ok(Math.abs(value)<.006);
    if(value>0)dry++;else wet++;
  }
  assert.ok(dry>1900&&wet>1900);
  t.diagnostic('Coastal probes · '+dry+' dry · '+wet+' wet');
});

test('Independent global samples exercise the interiors as well as shoreline lookup cells',t=>{
  let dry=0,wet=0,near=0;
  for(let i=0;i<90;i++) for(let j=0;j<180;j++) {
    const lat=-89.8261+2*i;
    const lon=-178.6177+1.995*j;
    const value=check(lat,lon);
    if(Math.abs(value)<1) near++;
    if(value>0)dry++;else wet++;
  }
  assert.ok(near>50&&dry>3000&&wet>7000);
  t.diagnostic('Global probes · '+dry+' dry · '+wet+' wet · '+near+' in coastal band');
});

test('Real islands remain land while the Greenwich-equator Null Island sentinel is absent',()=>{
  for(const [island,lat,lon] of [
    ['Malta',35.89,14.42],['Tahiti',-17.65,-149.425],['Rapa Nui',-27.12,-109.35],
    ['Tristan da Cunha',-37.11,-12.28],['São Tomé',.335,6.73],['Malé',4.175,73.51],
    ['Bora Bora',-16.52,-151.75],['Oahu',21.31,-157.84],['Santa Cruz',-.743,-90.31],
  ]) assert.ok(check(lat,lon)>0,island);
  // The fake rectangle of the upstream placeholder encloses exactly (0,0).
  for(const lat of [-.00439,-.001,0,.001,.004817])
    for(const lon of [-.004789,-.001,0,.001,.004328]) assert.equal(check(lat,lon),-1);
});

test('The date line joins six clipped intervals without a phantom channel at mismatched source vertices',t=>{
  let maximum=0;
  function compare(lat) {
    const at=marineMargin(lat,-180);
    assert.equal(marineMargin(lat,180),at);
    for(const lon of [-180+1e-9,180-1e-9]) {
      const gap=Math.abs(marineMargin(lat,lon)-at);
      maximum=Math.max(maximum,gap);
      assert.ok(gap<3e-8,'Seam at latitude '+lat+' · '+gap);
    }
  }
  for(let i=0;i<18000;i++)compare(-89.996123+.01*i);
  // Half-sums in degrees of the paired clipping endpoints in the source.
  const cuts=[[-90,-84.3527945],[-16.963463,-16.786041],[-16.541195,-16.489729],
    [-16.1692825,-16.1491115],[65.0662095,68.98171],[70.9922165,71.536554]];
  for(const [s,n] of cuts) {
    assert.ok(marineMargin((s+n)/2,-180)>0);
    for(const lat of [s,n]) for(const delta of [-.00001,.00001]) {
      if(lat+delta< -90)continue;
      compare(lat+delta);
      assert.equal(marineMargin(lat+delta,-180)>0,lat+delta>s&&lat+delta<n);
    }
  }
  for(const lon of [-180,-90,0,45,180]) {
    assert.equal(marineMargin(-90,lon),1);
    assert.equal(marineMargin(90,lon),-1);
  }
  t.diagnostic('Largest normalised date-line residual · '+maximum.toExponential(3));
});
