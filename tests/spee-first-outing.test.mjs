import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

const {outputFiles} = await build({stdin: {resolveDir: fileURLToPath(new URL('../app/game/spee/', import.meta.url)), contents: "export * from './exoFirstOuting';"}, bundle: true, format: 'esm', platform: 'node', write: false});
const {FirstOuting, OUTING_KEY, readOuting, newOuting} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));
const memory = raw => { const map = new Map(raw === undefined ? [] : [[OUTING_KEY, raw]]); return {getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v)}; };
const at = (mode, id = 'a') => ({[id]: {mode}});
const feed = (o, more = {}) => o.step({onFoot: true, armed: false, actors: {}, events: [], ...more});
/** One whole charge, struck or not while it runs. */
const charge = (o, struck = false) => { for (const mode of ['circle', 'tell', 'charge', 'recover', 'circle']) feed(o, {actors: at(mode), events: struck && mode === 'charge' ? [{type: 'wound', id: 'a'}] : []}); };
const ready = store => { const o = new FirstOuting(store ?? memory(), false); feed(o, {armed: true}); return o; };

test('outil, trois charges lues, frappe, retour, rapport, puis plus rien', () => {
  const store = memory(), o = new FirstOuting(store, false);
  feed(o); assert.equal(o.readout.phase, 'tool');
  feed(o, {armed: true}); assert.equal(o.readout.phase, 'read');
  charge(o); charge(o); assert.equal(o.readout.read, 2); charge(o);
  assert.equal(o.readout.phase, 'strike');
  feed(o, {events: [{type: 'hurt', id: 'a', health: 80, damage: 20}]});
  feed(o, {events: [{type: 'trophy'}]}); assert.equal(o.readout.phase, 'back');
  o.step({onFoot: false, armed: false, actors: {}, events: []});
  assert.deepEqual([o.readout.phase, o.state.result, o.readout.hurt], ['report', 'won', 1]);
  assert.equal(new FirstOuting(store, false).readout.phase, 'report', 'le rapport survit au rechargement');
  o.step({onFoot: false, armed: false, actors: {}, events: []}); feed(o); assert.equal(o.readout, null);
  assert.equal(new FirstOuting(store, false).readout, null);
});
test('une charge frappée ou abandonnée ne compte pas', () => {
  const o = ready(); charge(o, true); assert.equal(o.readout.read, 0);
  feed(o, {actors: at('tell')}); feed(o, {actors: at('lost')}); feed(o, {actors: at('recover')}); assert.equal(o.readout.read, 0);
});
test('un repli ou une chute est dit tel quel, puis la sortie reprend du début', () => {
  for (const [end, result] of [[{onFoot: false}, 'withdrawn'], [{events: [{type: 'defeat'}]}, 'fallen']]) {
    const o = ready(); charge(o); feed(o, end); assert.deepEqual([o.readout.phase, o.state.result], ['report', result]);
    feed(o, {onFoot: false}); feed(o); assert.deepEqual([o.readout.phase, o.readout.read, o.readout.hurt], ['tool', 0, 0]);
  }
});
test('une proie prise avant les trois lectures n’est jamais un blocage', () => {
  const o = ready(); feed(o, {events: [{type: 'trophy'}]}); assert.equal(o.readout.phase, 'back'); assert.equal(o.readout.read, 0);
});
test('chasseur aguerri, refus et registre inconnu', () => {
  assert.equal(new FirstOuting(memory(), true).readout, null);
  const o = ready(); o.skip(); assert.equal(o.readout, null);
  const future = JSON.stringify({version: 2, phase: 'read'}), store = memory(future), kept = new FirstOuting(store, false);
  assert.equal(kept.readout, null); kept.skip(); feed(kept, {armed: true}); assert.equal(store.getItem(OUTING_KEY), future);
  assert.equal(readOuting('{'), null); assert.equal(readOuting(JSON.stringify({...newOuting(), read: 4})), null); assert.equal(readOuting(JSON.stringify({...newOuting(), phase: 'report'})), null);
});
test('sans stockage, la sortie se joue et le dit', () => {
  const o = new FirstOuting({getItem: () => null, setItem() { throw Error('plein'); }}, false); feed(o, {armed: true});
  assert.equal(o.readout.phase, 'read'); assert.equal(o.readout.warning, true);
});
