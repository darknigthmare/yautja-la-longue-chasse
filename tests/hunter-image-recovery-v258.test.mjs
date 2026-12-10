import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import test from "node:test";
import ts from "typescript";

const root = new URL("../", import.meta.url);
const compile = async path => ts.transpileModule(await readFile(new URL(path, root), "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const loaderCode = await compile("app/game/systems/nativeImagePreloadV94.ts");
const hookCode = await compile("app/game/useHunterImageRecoveryV258.ts");
const tick = () => new Promise(resolve => setImmediate(resolve));

/** Execute the real hook and native loader; only the browser decoder and
 * React's scheduling are controlled to expose late completion races. */
function harness(initialSources, initialOptions = {}) {
  const states = [], memos = [], effects = [], requests = [], refreshes = [];
  let stateCursor = 0, memoCursor = 0, effectCursor = 0, pending = [], sources = initialSources, options = initialOptions, result;
  const settings = { fetchStatus: 200, holdFetch: false };
  const Image = class {
    constructor() { requests.push(this); this.naturalWidth = 0; this.naturalHeight = 0; }
    decode() { return new Promise((resolve, reject) => { this.resolve = resolve; this.reject = reject; }); }
    removeAttribute() { this.detached = true; }
  };
  const loader = runInNewContext(`${loaderCode}\nexports`, {
    exports: {}, Image, AbortController, setTimeout, clearTimeout,
    fetch: (src, options) => {
      const request = { src, options }; refreshes.push(request);
      const value = { ok: settings.fetchStatus === 200, status: settings.fetchStatus, arrayBuffer: async () => new ArrayBuffer(0) };
      return settings.holdFetch ? new Promise(resolve => { request.resolve = () => resolve(value); }) : Promise.resolve(value);
    },
  });
  const changed = (a, b) => !a || a.length !== b.length || b.some((value, i) => !Object.is(value, a[i]));
  const hooks = {
    useRef(initial) { return hooks.useState({ current: initial })[0]; },
    useState(initial) {
      const index = stateCursor++;
      if (!(index in states)) states[index] = typeof initial === "function" ? initial() : initial;
      return [states[index], update => { states[index] = typeof update === "function" ? update(states[index]) : update; }];
    },
    useMemo(calculate, dependencies) {
      const index = memoCursor++;
      if (changed(memos[index]?.dependencies, dependencies)) memos[index] = { dependencies, value: calculate() };
      return memos[index].value;
    },
    useEffect(effect, dependencies) {
      const index = effectCursor++, previous = effects[index];
      if (changed(previous?.dependencies, dependencies)) pending.push(() => {
        previous?.cleanup?.(); effects[index] = { dependencies, cleanup: effect() };
      });
    },
  };
  const hook = runInNewContext(`${hookCode}\nexports.useHunterImageRecoveryV258`, {
    exports: {}, require: name => name === "react" ? hooks : loader,
  });
  const render = (next = sources, nextOptions = options) => {
    sources = next; options = nextOptions; stateCursor = 0; memoCursor = 0; effectCursor = 0; pending = [];
    result = hook(sources, options); for (const effect of pending) effect(); return result;
  };
  render();
  return { requests, refreshes, settings, render,
    get result() { return result; },
    retry(recovered) { result.retry(recovered); render(); },
    async finish(dimensions = {}) {
      for (let pass = 0; pass < 100; pass++) {
        await tick();
        const remaining = requests.filter(image => !image.done && !image.detached);
        if (!remaining.length) break;
        for (const image of remaining) {
          const expected = sources.find(source => source.src === image.src);
          assert.ok(expected, `unexpected decoder ${image.src}`);
          [image.naturalWidth, image.naturalHeight] = dimensions[image.src] ?? [expected.width ?? 11, expected.height ?? 17];
          image.done = true; image.resolve();
        }
      }
      await tick(); render();
    },
    unmount() { for (const effect of effects) effect.cleanup?.(); },
  };
}

test("an explicit recovery refreshes deduplicated exact URLs and checks source pixels, without loading on animation rerenders", async () => {
  const sources = [{ src: "/city.png", width: 58, height: 69 }, { src: "/city.png", width: 58, height: 69 }];
  const original = JSON.stringify(sources), h = harness(sources);
  assert.equal(h.result.status, "idle"); assert.equal(h.requests.length, 0); assert.equal(h.refreshes.length, 0);
  let recovered = 0; h.retry(() => recovered++); assert.equal(h.result.status, "loading");
  await h.finish(); assert.equal(h.result.status, "ready"); assert.equal(recovered, 1);
  assert.equal(h.refreshes.length, 1); assert.equal(h.refreshes[0].src, "/city.png");
  assert.equal(h.refreshes[0].options.cache, "reload");
  for (let frame = 0; frame < 5; frame++) h.render(sources.map(source => ({ ...source })));
  assert.equal(h.refreshes.length, 1); assert.equal(h.requests.length, 1);
  assert.equal(JSON.stringify(sources), original); h.unmount();
});

test("an HTTP refusal cannot clear the visual failure; the next deliberate retry can recover", async () => {
  const h = harness([{ src: "/feral.png", width: 80, height: 64 }]);
  let recovered = 0; h.settings.fetchStatus = 503; h.retry(() => recovered++);
  await h.finish(); assert.equal(h.result.status, "error"); assert.equal(recovered, 0); assert.equal(h.requests.length, 0);
  h.settings.fetchStatus = 200; h.retry(() => recovered++);
  await h.finish(); assert.equal(h.result.status, "ready"); assert.equal(recovered, 1); h.unmount();
});

test("wrong dimensions, corrupt decoding and empty old parts remain failures until valid images return", async () => {
  const h = harness([{ src: "/lasershot.png", width: 100, height: 70 }, { src: "/spiked-tail.png" }]);
  let recovered = 0; h.retry(() => recovered++);
  await h.finish({ "/lasershot.png": [99, 70] });
  assert.equal(h.result.status, "error"); assert.equal(recovered, 0);
  h.retry(() => recovered++); await tick();
  const corrupt = h.requests.filter(image => !image.done)[0]; corrupt.done = true; corrupt.reject(new Error("invalid PNG"));
  await h.finish(); assert.equal(h.result.status, "error"); assert.equal(recovered, 0);
  h.retry(() => recovered++); await h.finish({ "/spiked-tail.png": [0, 0] });
  assert.equal(h.result.status, "error"); assert.equal(recovered, 0);
  h.retry(() => recovered++); await h.finish(); assert.equal(h.result.status, "ready"); assert.equal(recovered, 1); h.unmount();
});

test("changing the body aborts its pending refresh and returning to it does not resurrect an abandoned retry", async () => {
  const old = [{ src: "/spiked-tail.png" }], next = [{ src: "/hornhead.png" }];
  const h = harness(old); h.settings.holdFetch = true;
  let recovered = 0; h.retry(() => recovered++); await tick();
  const pending = h.refreshes[0]; h.render(next);
  assert.equal(pending.options.signal.aborted, true); assert.equal(h.result.status, "idle");
  pending.resolve(); await tick(); assert.equal(recovered, 0); assert.equal(h.requests.length, 0);
  h.render(old); await tick(); assert.equal(h.result.status, "idle"); assert.equal(h.refreshes.length, 1); h.unmount();
});

test("unmount aborts a blocked decoder and late pixels cannot report recovery", async () => {
  const h = harness([{ src: "/hornhead.png" }]); let recovered = 0;
  h.retry(() => recovered++); await tick(); const image = h.requests[0];
  h.unmount(); assert.equal(image.detached, true);
  image.naturalWidth = 10; image.naturalHeight = 10; image.resolve(); await tick();
  assert.equal(recovered, 0);
});

test("a replacement retry cancels the previous refresh even when the source identity is unchanged", async () => {
  const h = harness([{ src: "/city.png", width: 21, height: 32 }]); h.settings.holdFetch = true;
  let old = 0, latest = 0; h.retry(() => old++); await tick(); const pending = h.refreshes[0];
  h.settings.holdFetch = false; h.retry(() => latest++); await tick();
  assert.equal(pending.options.signal.aborted, true); pending.resolve(); await h.finish();
  assert.equal(h.result.status, "ready"); assert.equal(old, 0); assert.equal(latest, 1); h.unmount();
});

test("optional initial preload waits for decoded exact pixels without a cache refresh or rerender churn", async () => {
  const sources = [{ src: "/boar-chest.png", width: 113, height: 97 }], h = harness(sources, { preload: true });
  assert.equal(h.result.status, "loading"); assert.equal(h.result.attempt, 0);
  assert.equal(h.refreshes.length, 0);
  await h.finish(); assert.equal(h.result.status, "ready"); assert.equal(h.requests.length, 1);
  for (let frame = 0; frame < 5; frame++) h.render(sources.map(source => ({ ...source })), { preload: true });
  assert.equal(h.requests.length, 1); assert.equal(h.refreshes.length, 0); h.unmount();
});

test("failed initial pixels stay blocked through an HTTP-failed retry, then recover with a verified refresh", async () => {
  const h = harness([{ src: "/lasershot-arm.png", width: 162, height: 273 }], { preload: true });
  await h.finish({ "/lasershot-arm.png": [162, 272] });
  assert.equal(h.result.status, "error"); assert.equal(h.refreshes.length, 0);
  let recovered = 0; h.settings.fetchStatus = 503; h.retry(() => recovered++);
  await h.finish(); assert.equal(h.result.status, "error"); assert.equal(recovered, 0);
  assert.equal(h.requests.length, 1); assert.equal(h.refreshes[0].options.cache, "reload");
  h.settings.fetchStatus = 200; h.retry(() => recovered++); await h.finish();
  assert.equal(h.result.status, "ready"); assert.equal(recovered, 1); assert.equal(h.result.attempt, 2);
  assert.equal(h.requests.length, 2); assert.equal(h.refreshes.length, 2); h.unmount();
});

test("initial preload cancels on source changes, option removal and unmount without reusing late decoded pixels", async () => {
  const old = [{ src: "/city-bracer.png", width: 92, height: 57 }], next = [{ src: "/feral-arm.png", width: 104, height: 81 }];
  const h = harness(old, { preload: true }); await tick(); const abandoned = h.requests[0];
  h.render(next); assert.equal(abandoned.detached, true); assert.equal(h.result.status, "loading");
  abandoned.naturalWidth = 92; abandoned.naturalHeight = 57; abandoned.resolve(); await tick();
  h.render(); assert.equal(h.result.status, "loading"); await h.finish(); assert.equal(h.result.status, "ready");
  h.render(old); await tick(); const pending = h.requests.at(-1);
  h.render(old, { preload: false }); assert.equal(pending.detached, true); assert.equal(h.result.status, "idle");
  h.render(old, { preload: true }); await tick(); const unmounted = h.requests.at(-1);
  h.unmount(); assert.equal(unmounted.detached, true); assert.equal(h.refreshes.length, 0);
});

test("one failed optional image preserves independent decoded equipment through a deliberate retry", async () => {
  const sources = [{ src: "/boar.png", width: 113, height: 97 }, { src: "/city.png", width: 21, height: 32 }];
  const h = harness(sources, { preload: true });
  await h.finish({ "/city.png": [21, 31] });
  assert.equal(h.result.status, "error"); assert.equal(h.result.pending, false);
  const boar = h.result.imageFor("/boar.png"); assert.ok(boar); assert.equal(h.result.imageFor("/city.png"), undefined);
  h.retry(); assert.equal(h.result.pending, true);
  assert.equal(h.result.imageFor("/boar.png"), boar, "healthy independent equipment stays available while a retry decodes");
  await h.finish(); assert.equal(h.result.status, "ready"); assert.equal(h.result.pending, false);
  assert.ok(h.result.imageFor("/city.png")); h.unmount();
});

test("a DOM error after preload invalidates only its source; old selection errors cannot poison the replacement", async () => {
  const old = [{ src: "/boar.png", width: 113, height: 97 }, { src: "/city.png", width: 21, height: 32 }];
  const h = harness(old, { preload: true }); await h.finish();
  h.result.invalidate("/city.png"); h.render();
  assert.equal(h.result.status, "error"); assert.ok(h.result.imageFor("/boar.png"));
  assert.equal(h.result.imageFor("/city.png"), undefined);
  h.retry(); await h.finish(); assert.equal(h.result.status, "ready"); assert.ok(h.result.imageFor("/city.png"));
  const lateError = h.result.invalidate;
  h.render([{ src: "/hornhead.png", width: 56, height: 78 }]); await h.finish();
  lateError("/city.png"); h.render();
  assert.equal(h.result.status, "ready"); assert.ok(h.result.imageFor("/hornhead.png"));
  assert.equal(h.result.imageFor("/boar.png"), undefined); h.unmount();
});

test("a source that fails a later refresh loses its earlier decoded readiness", async () => {
  const h = harness([{ src: "/city.png", width: 21, height: 32 }], { preload: true });
  await h.finish(); assert.ok(h.result.imageFor("/city.png"));
  h.settings.fetchStatus = 503; h.retry(); await h.finish();
  assert.equal(h.result.status, "error"); assert.equal(h.result.pending, false);
  assert.equal(h.result.imageFor("/city.png"), undefined); h.unmount();
});
