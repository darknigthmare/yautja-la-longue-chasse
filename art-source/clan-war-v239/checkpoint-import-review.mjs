import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { join } from 'node:path';

// Run from the repository root. This review executes the actual component
// callbacks with controlled file reads and React/presentation effects stubbed.
// It is not a browser, React-rendering or full simulation integration test.
const repo = process.cwd();
const require = createRequire(join(repo, 'package.json'));
const ts = require('typescript');
const { transform } = require('esbuild');
const path = join(repo, 'app/game/ClanWarRts25dV234.tsx');
const source = await readFile(path, 'utf8');
const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const component = tree.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'ClanWarRts25dV234');
assert(component?.body, 'Component function was not found');
const names = ['applyResumed', 'importCheckpoint', 'deploy', 'togglePause', 'returnToClan'];
const functions = new Map();
for (const name of names) {
  const node = component.body.statements.find(item => ts.isFunctionDeclaration(item) && item.name?.text === name);
  assert(node, 'Missing callback: ' + name);
  functions.set(name, { text: node.getText(tree), line: tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1 });
}
const cleanups = [];
function visit(node) {
  if (ts.isReturnStatement(node) && node.expression && ts.isArrowFunction(node.expression)) {
    const text = node.expression.getText(tree);
    if (text.includes('clearInterval(timer)') && text.includes('window.removeEventListener("pagehide"')) cleanups.push(text);
  }
  ts.forEachChild(node, visit);
}
visit(component.body);
assert.equal(cleanups.length, 1, 'Expected one autosave/unmount cleanup');

async function buildHarness(mutateDeploy = false) {
  const callbacks = names.map(name => {
    const original = functions.get(name).text;
    if (!mutateDeploy || name !== 'deploy') return original;
    assert(original.includes('loadGeneration.current++;'), 'Mutation sensitivity needs the fixed deploy invalidation');
    return original.replace('loadGeneration.current++;', '');
  }).join('\n');
  const code = `
export function createHarness() {
  const loadGeneration={current:0}, rulesRef={current:{}};
  const stateRef={current:{name:'live',time:12,paused:true,phase:'active',mission:{id:'W3-RTS07'},terrain:{start:{x:0,y:0}},units:[{id:'u',side:'ally',hp:10,status:'active',x:0,y:0}]}};
  const selectionRef={current:new Set(['u'])},canvasRef={current:{focus(){}}};
  let notice='',menu='pause',sessionStarts=0,applied=0,closed=0,saved=0,saveAllowed=true,cleaned=0;
  const setSaveNotice=value=>{notice=value};
  const restoreWarRts25dV239=raw=>JSON.parse(raw);
  const warRtsUnitAvailableV239=()=>true,warRtsUnitLevelV239=()=>0;
  const startCheckpointSession=()=>{sessionStarts++};
  const updateSnapshot=state=>{stateRef.current=state;applied++};
  const resetRtsPresentationV237=()=>{};
  const command=value=>{stateRef.current={...stateRef.current,paused:value.paused}};
  const setMenu=value=>{menu=value};
  const setHelp=()=>{},setSelected=()=>{},setMissionChoice=()=>{},setLogisticsOpen=()=>{},setTacticsOpen=()=>{},setMissionOpen=()=>{},setMissionTargetId=()=>{},cancelPlanning=()=>{},setSelectedPostId=()=>{},setGroups=()=>{},armAttack=()=>{},centerAt=()=>{};
  const save=async()=>{saved++;return saveAllowed};
  const onClose=()=>{closed++};
  const window={removeEventListener(){}},document={removeEventListener(){}};
  const timer=null,hide=()=>{},pagehide=()=>{cleaned++};
  ${callbacks}
  const unmount=${cleanups[0]};
  return {importCheckpoint,deploy,togglePause,returnToClan,unmount,
    advance(seconds){if(!stateRef.current.paused)stateRef.current.time+=seconds},
    allowSave(value){saveAllowed=value},
    view(){return {state:structuredClone(stateRef.current),notice,menu,sessionStarts,applied,closed,saved,cleaned,generation:loadGeneration.current}}
  };
}`;
  const output = await transform(code, { loader: 'ts', target: 'es2022', format: 'esm' });
  return (await import('data:text/javascript;base64,' + Buffer.from(output.code).toString('base64'))).createHarness;
}
function delayedFile(name, time = 4) {
  let resolve;
  const text = new Promise(done => { resolve = done });
  return { file: { size: 300, text: () => text }, resolve: () => resolve(JSON.stringify({name,time,paused:false,phase:'active',mission:{id:'W3-RTS07'},terrain:{start:{x:0,y:0}},units:[]})) };
}
const createHarness = await buildHarness();
const results = [];
async function check(name, run) {
  const details = await run();
  results.push({ name, passed: true, ...details });
}
await check('a delayed import cannot replace a battle resumed through deploy', async () => {
  const h=createHarness(), f=delayedFile('imported'), pending=h.importCheckpoint(f.file);
  h.deploy(); h.advance(5); const before=h.view(); f.resolve(); await pending; const after=h.view();
  assert.equal(after.state.name,'live'); assert.equal(after.state.time,17); assert.equal(after.state.paused,false);
  assert.equal(after.applied,0); assert.equal(after.sessionStarts,0);
  return {before,after};
});
await check('a delayed import cannot replace a battle resumed through togglePause', async () => {
  const h=createHarness(), f=delayedFile('imported'), pending=h.importCheckpoint(f.file);
  h.togglePause(); h.advance(5); f.resolve(); await pending; const after=h.view();
  assert.equal(after.state.name,'live'); assert.equal(after.state.time,17); assert.equal(after.applied,0);
  return {after};
});
await check('a successful return to clan invalidates an outstanding import', async () => {
  const h=createHarness(), f=delayedFile('imported'), pending=h.importCheckpoint(f.file);
  await h.returnToClan(); f.resolve(); await pending; const after=h.view();
  assert.equal(after.closed,1); assert.equal(after.saved,1); assert.equal(after.applied,0); assert.equal(after.state.name,'live');
  return {after};
});
await check('a blocked return keeps the current battle and cancels the outstanding import', async () => {
  const h=createHarness(), f=delayedFile('imported'), pending=h.importCheckpoint(f.file);
  h.allowSave(false); await h.returnToClan(); f.resolve(); await pending; const after=h.view();
  assert.equal(after.closed,0); assert.equal(after.saved,1); assert.equal(after.applied,0); assert.equal(after.state.name,'live'); assert.equal(after.menu,'pause');
  return {after};
});
await check('the actual unmount cleanup invalidates an outstanding import', async () => {
  const h=createHarness(), f=delayedFile('imported'), pending=h.importCheckpoint(f.file);
  h.unmount(); f.resolve(); await pending; const after=h.view();
  assert.equal(after.applied,0); assert.equal(after.state.name,'live'); assert.equal(after.cleaned,1);
  return {after};
});
await check('the newest import wins when file reads complete out of order', async () => {
  const h=createHarness(), older=delayedFile('older'), newer=delayedFile('newer');
  const first=h.importCheckpoint(older.file),second=h.importCheckpoint(newer.file);
  newer.resolve(); await second; older.resolve(); await first; const after=h.view();
  assert.equal(after.state.name,'newer'); assert.equal(after.applied,1); assert.equal(after.sessionStarts,1);
  return {after};
});
await check('a valid current import still applies and pauses the imported battle', async () => {
  const h=createHarness(), f=delayedFile('imported'), pending=h.importCheckpoint(f.file);
  f.resolve(); await pending; const after=h.view();
  assert.equal(after.state.name,'imported'); assert.equal(after.state.time,4); assert.equal(after.state.paused,true); assert.equal(after.applied,1); assert.equal(after.sessionStarts,1);
  return {after};
});

// A sensitivity check proves that the regression scenario detects the exact
// original bug; it mutates only an in-memory copy, never the source file.
const mutant=(await buildHarness(true))(), delayed=delayedFile('stale-import');
const pending=mutant.importCheckpoint(delayed.file); mutant.deploy(); mutant.advance(5); delayed.resolve(); await pending;
assert.equal(mutant.view().state.name,'stale-import');
const proof={
  reviewDate:'2026-12-04',scope:'Actual component callbacks; delayed File.text promises; React/presentation/decoder effects stubbed; no browser rendering claim',
  sourceFile:'app/game/ClanWarRts25dV234.tsx',sourceSha256:createHash('sha256').update(source).digest('hex'),
  functions:[...functions.entries()].map(([name,value])=>({name,line:value.line,sha256:createHash('sha256').update(value.text).digest('hex')})),
  passed:results.length,failed:0,results,
  mutationSensitivity:{removingDeployInvalidationReproducesOriginalBug:true,result:mutant.view()}
};
const proofPath=join(repo,'art-source/clan-war-v239/checkpoint-import-review-proof.json');
await writeFile(proofPath,JSON.stringify(proof,null,2)+'\n');
console.log(JSON.stringify({passed:proof.passed,failed:proof.failed,mutationSensitivity:true,sourceSha256:proof.sourceSha256,proof:proofPath}));
