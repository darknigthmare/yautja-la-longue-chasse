import test from 'node:test';
import assert from 'node:assert/strict';
import { packDEM } from '../scripts/spee-planet-dem.mjs';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createDemAtlas, demDetail, demCredits } from '../app/game/spee/planetDEM.ts';
import coast from '../app/game/spee/data/elevationRiviera.json' with { type: 'json' };
import alps from '../app/game/spee/data/elevationVaduz.json' with { type: 'json' };
import manifest from '../app/game/spee/data/planetDEM.json' with { type: 'json' };

const empty = { ...manifest, tiles:[] };
const near = (a,b,tol = 1e-6) => assert.ok(Math.abs(a-b) < tol, a + ' ≠ ' + b);
const mixed = (hit,base = 240) => hit ? base + hit.weight * (hit.height - base) : base;

test('native grids match the original signed big-endian samples and sub-cell interpolation', () => {
  const { sample, stats } = createDemAtlas(empty);
  assert.equal(stats().decodedBytes,0);
  assert.equal(sample(-29,20),null);
  assert.equal(sample(89.98,-175),null);
  assert.equal(sample(Infinity,NaN),null);
  assert.equal(stats().decodes,0);
  for (const [grid,source,resolutionM] of [[alps,'Copernicus GLO-30',31],[coast,'SRTM3',93]]) {
    assert.ok(demCredits.some(c => c.credit === grid.credit && c.datum === grid.datum));
    const data = Buffer.from(grid.int16BE,'base64');
    const read = (x,y) => data.readInt16BE((y * grid.width + x) * 2);
    const at = (x,y) => sample(grid.north - y/grid.samplesPerDegree,grid.west + x/grid.samplesPerDegree);
    assert.deepEqual(at(360,360),{height:read(360,360),weight:1,resolutionM,source});
    const result = at(119.5,239.5);
    near(result.height,(read(119,239)+read(120,239)+read(119,240)+read(120,240))/4);
    near(at(120.00000001,240).height,at(119.99999999,240).height,1e-4);
    assert.equal(at(-.01,380),null);
    assert.ok(at(2,380).weight < .1);
    near(mixed(at(.00001,380)),mixed(null));
    if (!manifest.tiles.length) {
      assert.deepEqual(demDetail(grid.north-360/grid.samplesPerDegree,grid.west+360/grid.samplesPerDegree),at(360,360));
    }
  }
  const realHole = x => sample(44-21/1200,7+x/1200);
  assert.equal(realHole(797),null);
  assert.ok(realHole(794).weight < .1);
  near(mixed(realHole(794.99999)),mixed(null));
  assert.equal(realHole(780).weight,1);
});

function sandbox(t) {
  const dir = mkdtempSync(join(tmpdir(),'spee-dem-'));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const output = join(dir,'atlas.json');
  function run(...args) {
    return packDEM(['--output',output,...args]);
  }
  return {dir,output,run};
}

test('offline batch supports mixed 1″/3″ data, opposite longitudes, void halos and a three-tile corner', t => {
  const {dir,output,run} = sandbox(t);
  const input = join(dir,'tiles');
  mkdirSync(join(input,'south'),{recursive:true});
  // A gradient, a native hole on a sub-tile seam, then a different-height,
  // finer eastern neighbour and one tile to the north. NE is uncovered.
  const raw = Buffer.alloc(1201*1201*2);
  for (let y=0;y<=1200;y++) for (let x=0;x<=1200;x++) {
    raw.writeInt16BE(x - y - 100,2*(1201*y+x));
  }
  raw.writeInt16BE(-32768,2*(1201*600+601));
  writeFileSync(join(input,'south','S04E179.hgt'),raw);
  writeFileSync(join(input,'south','S04W180.HGT'),Buffer.alloc(3601*3601*2,Buffer.from([1,244])));
  writeFileSync(join(input,'S03E179.hgt'),Buffer.alloc(1201*1201*2,Buffer.from([2,88])));
  const args = ['--source','Survey','--credit','Fixture only','--datum','EGM2008',input];
  run(...args);
  const file = readFileSync(output,'utf8');
  assert.ok(file.length < 4000000);
  t.diagnostic('Pack HGT d’essai, ' + (raw.length*2+3601*3601*2) + ' octets bruts, ' + Buffer.byteLength(file) + ' octets JSON');
  const pack = JSON.parse(file);
  assert.equal(pack.credit,'Fixture only');
  assert.equal(pack.datum,'EGM2008');
  assert.equal(pack.tiles.length,3);
  assert.deepEqual(pack.tiles.map(tile => tile.blocks.length),[100,100,900]);
  assert.ok(pack.tiles.every(tile => /^[a-f0-9]{64}$/.test(tile.sha256)));
  const {sample,stats} = createDemAtlas(pack);
  const point = (x,y = 600) => sample(-3-y/1200,179+x/1200);
  assert.equal(stats().decodes,0);
  const signed = point(240,360);
  assert.deepEqual(signed,{height:-220,weight:1,resolutionM:93,source:'Survey'});
  near(point(239.7,360.5).height,-220.8);
  assert.deepEqual(sample(-3.5,-179.5),{height:500,weight:1,resolutionM:31,source:'Survey'});
  assert.equal(sample(-3.5,178.9999),null);
  assert.equal(point(601),null);
  assert.ok(point(600).weight < .05);
  near(mixed(point(600+.000001)),mixed(point(600-.000001)),1e-4);
  near(mixed(point(601-.00001)),mixed(null));
  near(point(609).weight,1);
  near(point(601,603).height,-102);
  assert.ok(point(601,603).weight < .5);
  for (const y of [10,321.3,800]) {
    const center = sample(-3-y/1200,180);
    assert.deepEqual(center,sample(-3-y/1200,-180));
    assert.deepEqual(center,sample(-3-y/1200,540));
    near(center.weight,y === 10 ? .5 : 1);
    near(point(1200-.0000001,y).height,point(1200+.0000001,y).height,1e-4);
  }
  near(point(1200,600).height,500);
  near(mixed(point(700,.000001)),mixed(point(700,-.000001)),1e-4);
  near(mixed(point(1199.9999,.0001)),mixed(point(1200.0001,-.0001)),1e-4);
  near(point(600,0).weight,1);
  near(point(10,600).weight,.5);
  assert.equal(sample(-2.5,-179.5),null);
  assert.equal(sample(-3.5,179),null);
  assert.equal(sample(-4,179.5),null);

  // The regional atlas is always available alongside a user batch.
  assert.equal(sample(47.14,9.52).height,460);
  for (let row=0; row<10; row++) for (let col=0; col<10; col++) point(60+120*col,60+120*row);
  assert.ok(stats().evictions > 0);
  assert.ok(stats().decodedBytes <= stats().budgetBytes);
  assert.deepEqual(point(240,360),signed);
  const broken = structuredClone(pack);
  broken.tiles[0].blocks[0] = 'AA==';
  assert.throws(() => createDemAtlas(broken).sample(-2.05,179.05),/invalide/);
});

test('LRU keeps only the two most recently sampled blocks on a small budget', () => {
  const budget = 2*137*137*3;
  const { sample, stats } = createDemAtlas(empty,budget);
  assert.throws(() => createDemAtlas(empty,1),/Budget/);
  const at = x => sample(47.14,9.42+x/3600);
  const a = at(160), b = at(280);
  assert.deepEqual(a,at(160));
  assert.equal(stats().decodes,2);
  at(400);
  assert.equal(stats().decodedBytes,budget);
  assert.equal(stats().blocks,2);
  assert.equal(stats().evictions,1);
  assert.deepEqual(a,at(160));
  assert.equal(stats().decodes,3);
  assert.deepEqual(b,at(280));
  assert.equal(stats().decodes,4);
  assert.equal(stats().decodedBytes,budget);
});

test('invalid input or missing provenance leaves an existing offline atlas untouched',t => {
  const {dir,output,run} = sandbox(t);
  const fixture = join(dir,'N48E002.hgt');
  writeFileSync(fixture,Buffer.alloc(1201*1201*2));
  writeFileSync(output,'original');
  assert.throws(() => run(fixture),/credit/);
  assert.throws(() => run('--credit','test',fixture,fixture),/double/);
  assert.throws(() => run('--credit','test','--datum','ellipsoid',fixture),/EGM96/);
  writeFileSync(fixture,'short');
  assert.throws(() => run('--credit','test',fixture),/HGT/);
  assert.equal(readFileSync(output,'utf8'),'original');
  run('--empty');
  assert.deepEqual(JSON.parse(readFileSync(output,'utf8')).tiles,[]);
});
