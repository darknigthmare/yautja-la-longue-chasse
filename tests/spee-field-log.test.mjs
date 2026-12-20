import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const {outputFiles} = await build({
  stdin: { contents: `
    export { fieldLog } from './app/game/spee/fieldLog';
    export { SITES, VERDANT, OSM_SITES } from './app/game/spee/geo';
    export { WORLD_SITES } from './app/game/spee/worlds';
  `,resolveDir:fileURLToPath(new URL('../',import.meta.url))},
  bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent',
});
const {fieldLog,SITES,VERDANT,OSM_SITES,WORLD_SITES} =
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const tally=log=>log.counters.map(({value})=>value);
const next=log=>log.recommendations.map(({site})=>site.id);
const moon='moon-tsiolkovskiy';

test('SPEE journal offers the three different first missions',()=>{
  const log=fieldLog([]);
  assert.deepEqual(tally(log),[0,0,0]);
  assert.deepEqual(log.counters.map(({total})=>total),[30,90,7]);
  assert.deepEqual(next(log),[VERDANT.id,moon,'monaco']);
});
test('SPEE journal groups a survey and full tracking at one site',()=>{
  const home=VERDANT.id;
  const survey=fieldLog([home+'/survey']);
  assert.equal(next(survey)[0],home);
  const trail=fieldLog([home+'/withdraw',home+'/survey',home+'/trail','monaco/survey']);
  assert.deepEqual(tally(trail),[1,2,1]);
  assert.equal(trail.withdrawals,1);
  assert.equal(trail.countTracked,1);
  assert(!next(trail).includes(home));
  assert.equal(new Set(next(trail)).size,3);
});
test('SPEE journal retains the best single collection and never adds partial receipts',()=>{
  const reports=[moon+'/partial2',moon+'/withdraw',moon+'/partial1'];
  const log=fieldLog(reports);
  assert.equal(log.sampleCount,2);
  assert.deepEqual(tally(log),[0,0,0]);
  const complete=fieldLog([moon+'/survey',...reports,'mars@12,4/survey']);
  assert.equal(complete.sampleCount,6);
  assert.deepEqual(tally(complete),[2,1,0]);
  assert(!next(complete).includes(moon));
});
test('SPEE journal can finish the whole catalogue without free coordinates',()=>{
  const wilderness=SITES.filter(s=>!OSM_SITES.includes(s));
  assert.equal(wilderness.length,22);
  const reports=[...SITES,...WORLD_SITES].map(site=>site.id+'/survey');
  const log=fieldLog([...reports,...wilderness.map(site=>site.id+'/trail')]);
  assert.equal(log.countTracked,22);
  assert.deepEqual(tally(log),[30,90,7]);
  assert.equal(log.sampleCount,183);
  assert.deepEqual(next(log),[]);
});
test('SPEE journal keeps regional credit per sortie and separates it from each district',()=>{
  const partial=fieldLog(['riviera/route1','riviera/route6','riviera/withdraw']);
  assert.equal(partial.regional,2);
  assert.equal(partial.withdrawals,1);
  assert.deepEqual(tally(partial),[0,0,0]);
  const all=fieldLog(['riviera/survey','riviera/route1','monaco/survey']);
  assert.equal(all.regional,3);
  assert.deepEqual(tally(all),[1,1,1]);
});
test('SPEE journal distinguishes sightings and matched tracks without duplicating individuals',()=>{
  const receipts=['sighting0','sighting1','wild0','wild0','trail'].map(end=>VERDANT.id+'/'+end);
  const log=fieldLog(receipts);
  assert.deepEqual([...log.animals].sort(),['0','1']);
  assert.deepEqual([...log.matched],['0']);
  assert.equal(log.countTracked,1);
  assert.deepEqual(tally(log),[1,1,0]);
});
