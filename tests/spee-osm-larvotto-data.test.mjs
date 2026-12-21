import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runInThisContext } from 'node:vm';
import { build } from 'esbuild';

const read=file=>readFileSync(new URL('../app/game/spee/data/'+file,import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const bytes=read('osm-riviera.json');
const region=JSON.parse(bytes);
const meta=JSON.parse(read('osm-larvotto-source.json'));
const {deck,crossings,connections}=meta;
const roads=new Map(region.roads.map(road=>[road.id,road]));

test('Larvotto is traceable to the pinned historical PBF and the matching Riviera data',()=>{
  assert.equal(meta.region,'riviera');
  assert.equal(meta.regionSha256,sha(bytes));
  assert.equal(meta.sourceSha256,'36c0f0029ed838897322382611b67e8e5e7bcb07d5b17a25f3574dec54f1c23c');
  for(const key of ['origin','source','date','url','sourceSha256','licence','licenceUrl','attribution','attributionUrl']) {
    assert.deepEqual(meta[key],region[key],key);
  }
  assert.equal(deck.id,'w92627405.0');
  assert.equal(deck.version,6);
  assert.equal(deck.tags.name,'Boulevard du Larvotto');
  assert.equal(deck.tags.bridge,'yes');
  assert.equal(deck.tags.layer,'1');
  assert.equal(deck.tags.lanes,'2');
  assert.equal(roads.get(deck.id).bridge,true);
  assert.equal(deck.nodes.length,7);
  for(const item of [deck,...crossings]) {
    const road=roads.get(item.id);
    assert.equal(item.tags.highway,road.kind);
    assert.equal(item.widthM,road.width);
    assert.equal(item.widthSource,'estimate');
    assert.equal(road.widthSource,item.widthSource);
    for(const key of ['ele','height','width','maxheight','bridge:height']) assert.equal(item.tags[key],undefined);
  }
  assert.ok(crossings.every(({tags})=>tags.layer===undefined));
  assert.equal(crossings[1].tags.name,'Avenue des Spélugues');
  const south=connections.find(c=>c.node===deck.nodes[0]);
  const north=connections.find(c=>c.node===deck.nodes.at(-1));
  assert.equal(south.tags.tunnel,'yes');
  assert.equal(north.tags.bridge,'yes');
  assert.equal(south.inRegion,false);
  assert.equal(north.inRegion,true);
  for(const c of connections) assert.equal(roads.has('w'+c.way+'.0'),c.inRegion);
});

test('All six independent crossings follow the actual projected game roads',async()=>{
  const bundle=await build({
    stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
      export { geoToENU } from './geo';
      export { BRIDGE_ROAD_ID, BRIDGE_CROSSING } from './bridge';
    `},
    format:'iife',globalName:'larvottoGeo',bundle:true,platform:'node',write:false,
  });
  const {geoToENU,BRIDGE_ROAD_ID,BRIDGE_CROSSING}=runInThisContext(bundle.outputFiles[0].text+'\nlarvottoGeo');
  const origin={lon:region.origin[0],lat:region.origin[1],altitude:0};
  const project=([lon,lat])=>{
    const {east,north}=geoToENU({lon,lat,altitude:0},origin);
    return [east,-north];
  };
  const mm=n=>Math.round(n*1000)/1000;
  assert.equal(BRIDGE_ROAD_ID,deck.id);
  const projected=new Map(region.roads.map(road=>[road.id,road.line.map(project)]));
  const axis=projected.get(deck.id);
  assert.deepEqual(axis.map(p=>p.map(mm)),deck.lineXZ);
  const hits=[];
  const sub=([x,z],[a,b])=>[x-a,z-b];
  const cross=([x,z],[a,b])=>x*b-z*a;
  let distance=0;
  for(let i=1;i<axis.length;i++) {
    const a=axis[i-1],ab=sub(axis[i],a),len=Math.hypot(...ab);
    for(const [id,line] of projected) {
      if(id===deck.id)continue;
      for(let j=1;j<line.length;j++) {
        const c=line[j-1],cd=sub(line[j],c),ac=sub(c,a);
        const denominator=cross(ab,cd);
        if(!denominator)continue;
        const t=cross(ac,cd)/denominator,u=cross(ac,ab)/denominator;
        if(t<=0||t>=1||u<=0||u>=1)continue;
        hits.push({id,alongM:mm(distance+len*t),x:mm(a[0]+ab[0]*t),z:mm(a[1]+ab[1]*t)});
      }
    }
    distance+=len;
  }
  assert.equal(deck.lengthM,mm(distance));
  assert.equal(hits.length,6);
  assert.deepEqual(hits.sort((a,b)=>a.alongM-b.alongM),crossings.map(({id,alongM,x,z})=>({id,alongM,x,z})));
  assert.ok(Math.hypot(BRIDGE_CROSSING.x-hits[1].x,BRIDGE_CROSSING.z-hits[1].z)<.1);
});
