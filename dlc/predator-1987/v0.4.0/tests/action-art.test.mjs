import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {selectActionFrame, characterArtId, sceneArtPlan} from '../src/art-runtime.mjs';

const manifest=JSON.parse(readFileSync(new URL('../src/art-manifest.json',import.meta.url),'utf8'));
const bank={get(id){const asset=manifest.assets.find(a=>a.id===id);
  return asset?{asset,image:{naturalWidth:asset.width,naturalHeight:asset.height}}:null;}};
const actionAt=(elapsed,extra={})=>selectActionFrame(manifest,bank,'dutch-duel-wet',
  {action:'punch',elapsed,duration:.6,chapterId:'H15',stepIndex:2,...extra});

test('the delivered punch drawings reach extension at the simulated contact and never loop after recovery',()=>{
  for(const [elapsed,expected] of [[0,0],[.119,0],[.12,1],[.239,1],[.24,2],[.419,2],[.42,3],[.599,3]])
    assert.equal(actionAt(elapsed).frameIndex,expected);
  assert.equal(actionAt(.6),null);assert.equal(actionAt(3),null);
  assert.equal(actionAt(-1),null);assert.equal(actionAt(NaN),null);
  assert.equal(actionAt(.1,{duration:0}),null);
  // Reading the frame repeatedly does not advance the action or move its foot anchor.
  assert.deepEqual(actionAt(.25),actionAt(.25));
});

test('each combatant keeps its own native sheet and the correct narrative phases',()=>{
  const hunter=selectActionFrame(manifest,bank,'jungle-hunter-unmasked',
    {action:'punch',elapsed:.24,duration:.6,chapterId:'P12',stepIndex:3});
  assert.equal(hunter.asset,'jungle-hunter-duel-strike-sheet');assert.equal(hunter.frameIndex,2);
  assert.equal(actionAt(.24).asset,'dutch-duel-strike-sheet');
  for(const stepIndex of [0,1,4])assert.equal(actionAt(.24,{stepIndex}),null);
  assert.equal(actionAt(.24,{chapterId:'P12',stepIndex:3}),null);
  assert.equal(selectActionFrame(manifest,bank,'jungle-hunter-unmasked',
    {action:'punch',elapsed:.24,duration:.6,chapterId:'P12',stepIndex:5}),null);
});

test('a missing sheet or invalid timing/geometry quietly returns to the still pose',()=>{
  const args={action:'punch',elapsed:.24,duration:.6,chapterId:'H15',stepIndex:2};
  assert.equal(selectActionFrame(manifest,{get:()=>null},'dutch-duel-wet',args),null);
  const sequence=manifest.sequences.find(s=>s.id==='dutch-duel-punch');
  const badTiming={...sequence,frameStarts:[0,.4,.2,.7]};
  assert.equal(selectActionFrame({sequences:[badTiming]},bank,'dutch-duel-wet',args),null);
  const badCell=structuredClone(sequence);badCell.frames[2].rect.width=99999;
  assert.equal(selectActionFrame({sequences:[badCell]},bank,'dutch-duel-wet',args),null);
});

test('the fallen Hunter replaces the upright pose only after the counterweight, whose log crosses the foreground',()=>{
  for(const [chapterId,stepIndex] of [['H15',4],['P12',5]]){
    assert.deepEqual(characterArtId('jungle-hunter',{chapterId,stepIndex}),['jungle-hunter-fallen','jungle-hunter-unmasked']);
    const log=sceneArtPlan({id:'L33'},{id:chapterId},{stepIndex}).props.find(p=>p.asset==='counterweight-log');
    assert.equal(log.depth,'foreground');assert.equal(log.groundY,575);assert.equal(log.rotation,Math.PI/2);
  }
  assert.deepEqual(characterArtId('jungle-hunter',{chapterId:'P12',stepIndex:4}),['jungle-hunter-unmasked']);
  const log=sceneArtPlan({id:'L33'},{id:'H15'},{stepIndex:3}).props.find(p=>p.asset==='counterweight-log');
  assert.equal(log.depth,'back');assert.equal(log.rotation,0);
});

test('the delivered HTML exports and executes the same action selector used by the source renderer',()=>{
  const html=readFileSync(new URL('../JOUER_PREDATOR_1987.html',import.meta.url),'utf8');
  const start=html.indexOf('window.__PREDATOR_ART_API__=');
  const end=html.indexOf('window.__PREDATOR_PROGRESS_API__=',start);
  assert.ok(start>=0&&end>start);
  const context={window:{}};runInNewContext(html.slice(start,end),context);
  const bundled=context.window.__PREDATOR_ART_API__;
  assert.equal(typeof bundled.selectActionFrame,'function');
  const cell=bundled.selectActionFrame(manifest,bank,'dutch-duel-wet',
    {action:'punch',elapsed:.24,duration:.6,chapterId:'H15',stepIndex:2});
  assert.deepEqual(JSON.parse(JSON.stringify(cell)),actionAt(.24));
});
