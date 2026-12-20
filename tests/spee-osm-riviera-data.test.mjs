import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const directory = new URL('../app/game/spee/data/', import.meta.url);
const read = file => readFileSync(new URL(file, directory), 'utf8');
const source = JSON.parse(read('osm-riviera-source.json'));
const bytes = read('osm-riviera.json');
const region = JSON.parse(bytes);
const previous = JSON.parse(read('osm-sources.json')).filter(item =>
  ['monaco','cap-d-ail','roquebrune'].includes(item.id));
const [w,s,e,n] = region.bounds;
const inside = ([lon,lat]) => lon >= w && lon <= e && lat >= s && lat <= n;

test('Riviera regional export has a separate manifest, unchanged provenance and byte-exact browser encoding', () => {
  assert.equal(region.id, 'riviera');
  assert.equal(region.file, 'osm-riviera.json');
  assert.deepEqual(region.bounds, [7.394,43.716,7.473,43.764]);
  assert.deepEqual(region.origin, previous.find(site=>site.id==='monaco').origin);
  assert.equal(region.licence, 'ODbL-1.0');
  assert.equal(region.crs, 'OGC:CRS84');
  for(const key of ['source','sourceSha256','url','date','licence','licenceUrl','attribution','attributionUrl']) {
    assert.ok(previous.every(site=>site[key]===region[key]),key);
  }
  const {sha256,counts,...metadata}=source;
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256);
  assert.ok(JSON.stringify(region)+'\n'===bytes,'UTF-8 compact JSON followed by one LF');
  for(const [name,value] of Object.entries(metadata)) assert.deepEqual(region[name],value,name);
  assert.deepEqual(counts,{buildings:12335,roads:2102,parks:87,water:94,coast:21,trees:211});
  for(const [key,count] of Object.entries(counts)) {
    const data=region[key];
    assert.equal(data.length,count,key);
    if(key==='trees') {
      assert.ok(data.every(inside));
      continue;
    }
    assert.equal(new Set(data.map(item=>item.id)).size,count,key);
    for(const shape of data) {
      const points=shape.ring||shape.line;
      assert.ok(points.length>=(shape.ring?4:2)&&points.every(inside),shape.id);
      for(const ring of shape.holes??[]) assert.ok(ring.length>=4&&ring.every(inside),shape.id);
    }
  }
});

test('Riviera encloses all three district windows and retains their source features across the cuts', () => {
  assert.equal(previous.length,3);
  const id = item=>item.id.split('.')[0];
  const layers=['buildings','parks','roads','water','coast'];
  const present=Object.fromEntries(layers.map(k=>[k,new Set(region[k].map(id))]));
  const trees=new Set(region.trees.map(coords=>coords.join(',')));
  for(const site of previous) {
    const [west,south,east,north]=site.bounds;
    assert.ok(inside([west,south])&&inside([east,north])&&inside(site.origin),site.id);
    const sector=JSON.parse(read(site.file));
    for(const layer of layers) for(const shape of sector[layer]) {
      // Only the artificial IDs of open-sea fragments change with the frame.
      if(shape.kind!=='sea') assert.ok(present[layer].has(id(shape)),site.id+' '+shape.id);
    }
    assert.ok(sector.trees.every(p=>trees.has(p.join(','))),site.id);
  }
  const ocean=region.water.filter(item=>item.kind==='sea');
  assert.equal(ocean.length,1);
  assert.equal(ocean[0].holes.length,1);
});
