import assert from 'node:assert/strict';
import test from 'node:test';
import {EarthBudget} from '../app/game/spee/earthBudget.ts';
import {cacheOverview,mapRange,mapFetch} from '../app/game/spee/mapCache.ts';

const settled = () => new Promise(r => setTimeout(r, 5));
function shelf() {
  const kept = new Map(); return {kept, match: async u => kept.get(u)?.clone(), put: async (u, r) => { await r.clone().arrayBuffer(); kept.set(u, r); }, keys: async () => [...kept.keys()], delete: async u => kept.delete(u)};
}
/** Answers in order, then nothing: like a network that goes away. */
async function network(answers, run) {
  const real = globalThis.fetch, asked = []; globalThis.fetch = async (u, init) => { init?.signal?.throwIfAborted(); asked.push(u); const a = answers.shift(); if (a === undefined) throw TypeError('hors ligne'); return new Response(a.body ?? a, {status: a.status ?? 200}); };
  try { await run(asked); } finally { globalThis.fetch = real; }
}

test('une tuile déjà vue revient sans réseau ; une neuve est demandée une fois', () => network(['tuile'], async asked => {
  const store = shelf(); assert.equal(await (await mapFetch('a', {}, {store})).text(), 'tuile'); await settled();
  assert.equal(await (await mapFetch('a', {}, {store})).text(), 'tuile'); assert.deepEqual(asked, ['a']);
  await assert.rejects(mapFetch('b', {}, {store}), /hors ligne/);
}));

test('le catalogue est relu en ligne, et sert encore quand le réseau manque', () => network(['v1', 'v2'], async asked => {
  const store = shelf(), read = async () => (await mapFetch('c', {}, {store, fresh: true})).text();
  assert.equal(await read(), 'v1'); await settled(); assert.equal(await read(), 'v2'); await settled(); assert.equal(await read(), 'v2'); assert.equal(asked.length, 3);
}));

test('une réponse en erreur n’est pas gardée ; un appel annulé le reste', () => network([{body: 'non', status: 500}, 'oui'], async () => {
  const store = shelf(); assert.equal((await mapFetch('d', {}, {store})).status, 500); await settled(); assert.equal(store.kept.size, 0);
  await mapFetch('d', {}, {store}); await settled(); const off = new AbortController(); off.abort(); await assert.rejects(mapFetch('d', {signal: off.signal}, {store})); await assert.rejects(mapFetch('d', {signal: off.signal}, {store, fresh: true}));
}));

test('les plus anciennes partent, et sans rangement tout marche encore', () => network(Array(60).fill('x'), async () => {
  const store = shelf(); for (let i = 0; i < 50; i++) { await mapFetch('t' + i, {}, {store, max: 8}); await settled(); }
  assert.ok(store.kept.size <= 8 + 24, String(store.kept.size)); assert.ok(store.kept.has('t49')); assert.ok(!store.kept.has('t0'));
  assert.equal(await (await mapFetch('z', {}, {store: null})).text(), 'x'); assert.equal(await (await mapFetch('z', {}, {store: {...store, match: async () => { throw Error('fermé'); }}})).text(), 'x');
}));

test('une coupure déclarée lit aussi le catalogue et les blocs Overture déjà vus, sans lancer un seul fetch',async t=>{
  const net=Object.getOwnPropertyDescriptor(globalThis,'navigator'),original=Object.getOwnPropertyDescriptor(globalThis,'caches');
  const store=shelf(),signal=new AbortController().signal;
  Object.defineProperty(globalThis,'caches',{configurable:true,value:{open:async()=>store}});
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:false}});
  t.after(()=>{
    if(net)Object.defineProperty(globalThis,'navigator',net);else delete globalThis.navigator;
    if(original)Object.defineProperty(globalThis,'caches',original);else delete globalThis.caches;
  });
  const url='https://invalid.example/tiles.bin';
  await store.put(url+'?segment=20-23',new Response(new Uint8Array([33,70,122,85])));
  await store.put('catalogue',new Response('ancien'));
  const before=cacheOverview().hits;
  await network([],async asked=>{
    assert.equal(await (await mapFetch('catalogue',{}, {fresh:true,store})).text(),'ancien');
    assert.deepEqual([...await mapRange(url,20,4,signal)],[33,70,122,85]);
    await assert.rejects(mapRange(url,15,4,signal),/hors connexion/);
    await assert.rejects(mapFetch('vide',{}, {store}),/hors connexion/);
    assert.deepEqual(asked,[]);
  });
  const b=new EarthBudget();
  assert.equal(b.take('streets',0),undefined);
  void b.replay;await settled();
  assert.equal(cacheOverview().hits,before+2);
  const a=b.take('streets',0,true);
  assert.ok(a);assert.equal(b.metrics.active,1);
  a('ok',64);assert.equal(b.metrics.active,0);
});
