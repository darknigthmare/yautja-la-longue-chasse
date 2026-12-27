import assert from 'node:assert/strict';
import test from 'node:test';
import {mapFetch} from '../app/game/spee/mapCache.ts';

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
