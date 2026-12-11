import assert from "node:assert/strict";
import {test} from "node:test";
import {createIslesNativePoolV269} from "../app/game/isles/islesNativePoolV269.ts";

const flush = () => new Promise<void>(resolve => setImmediate(resolve));
function deferred() {
  let resolve!: (value: {dispose(): void}) => void;
  const promise = new Promise<{dispose(): void}>(done => { resolve = done; });
  return {promise, resolve};
}

test("departed and superseded native decodes dispose instead of resurrecting a hunter", async () => {
  const pool = createIslesNativePoolV269<{dispose(): void}>(2), old = deferred(), current = deferred();
  let oldDisposed = 0, currentDisposed = 0;
  pool.ensure("peer", "a", () => old.promise);
  pool.ensure("peer", "b", () => current.promise);
  assert.equal(pool.stats().running, 1, "appearance churn keeps one decoder per peer");
  old.resolve({dispose() { oldDisposed++; }}); await flush();
  assert.equal(oldDisposed, 1); assert.equal(pool.stats().running, 1);
  pool.remove("peer"); current.resolve({dispose() { currentDisposed++; }}); await flush();
  assert.equal(currentDisposed, 1); assert.equal(pool.stats().slots, 0); assert.equal(pool.stats().ready, 0);
});

test("global decoder bound survives rapid leave and rejoin", async () => {
  const pool = createIslesNativePoolV269<{dispose(): void}>(2), first = deferred(), second = deferred(), third = deferred();
  let decoders = 0, releases = 0;
  const load = (job: ReturnType<typeof deferred>) => () => { decoders++; return job.promise; };
  pool.ensure("a", "one", load(first)); pool.ensure("b", "one", load(second)); await flush();
  pool.remove("a"); pool.ensure("c", "one", load(third)); await flush();
  assert.equal(decoders, 2); assert.equal(pool.stats().running, 2);
  assert.equal(pool.ensure("overflow", "one", load(third)), null);
  first.resolve({dispose() { releases++; }}); await flush();
  assert.equal(decoders, 3); assert.equal(releases, 1);
  second.resolve({dispose() { releases++; }}); third.resolve({dispose() { releases++; }}); await flush();
  assert.equal(pool.stats().ready, 2);
  pool.dispose(); pool.dispose(); assert.equal(releases, 3); assert.equal(pool.stats().slots, 0);
});

test("a failed native decode stays in fallback until appearance changes", async () => {
  const pool = createIslesNativePoolV269<{dispose(): void}>(1); let calls = 0;
  const fail = async () => { calls++; throw Error("asset unavailable"); };
  pool.ensure("peer", "a", fail); await flush();
  pool.ensure("peer", "a", fail); await flush(); assert.equal(calls, 1); assert.equal(pool.stats().failed, 1);
  const ready = {dispose() {}}; pool.ensure("peer", "b", async () => ready); await flush();
  assert.equal(pool.ensure("peer", "b", fail), ready); pool.dispose();
});

test("seven peers, two companions and one physical ground mask fit the ten native slots", async () => {
  const pool = createIslesNativePoolV269<{dispose(): void}>(10);
  const ids = [...Array.from({length:7},(_,i)=>`peer-${i}`),"companion-1","companion-2","local-biomask"];
  let calls = 0;
  for(const id of ids)pool.ensure(id,"native",async()=>{calls++;return {dispose(){}};});
  await flush();
  assert.equal(calls,10); assert.equal(pool.stats().ready,10);
  assert.equal(pool.ensure("overflow","native",async()=>({dispose(){}})),null);
  pool.dispose(); assert.equal(pool.stats().slots,0);
});
