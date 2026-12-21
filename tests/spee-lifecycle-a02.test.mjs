import assert from 'node:assert/strict';
import test from 'node:test';
import {loadEntry, mountFront, tick, walk} from './helpers/spee-a02.mjs';

const exit = host => walk(host.gate()).find(node => node.props?.['data-spee-close']).props;
const phases = host => host.traces.map(trace => trace[4]);
function returned(host, failure = false) {
  const props = host.menuProps();
  assert.deepEqual({...props.initialEntry}, {section: 'modes', action: 'spee'});
  if (failure) assert.match(props.message, /SPEE indisponible/);
  else assert.equal(props.message, null);
  assert.equal(host.timers.size, 0);
}

test('entry refuses failed probes, aborted or retired profiles; disposal is idempotent', async () => {
  const {checkSpeeAvailability, createTemporarySpeeSession} = await loadEntry();
  assert.deepEqual(checkSpeeAvailability(() => true), {ok: true});
  for (const probe of [() => false, () => { throw Error('unavailable'); }]) {
    const result = checkSpeeAvailability(probe);
    assert(!result.ok && result.reason);
  }
  const a = createTemporarySpeeSession(), b = createTemporarySpeeSession();
  assert.notEqual(a.profile, b.profile);
  await assert.rejects(a.start(AbortSignal.abort()));
  await Promise.all([a.dispose(), a.dispose()]);
  assert.equal(a.profile, null);
  await assert.rejects(a.start(new AbortController().signal));
  await b.start(new AbortController().signal);
  await b.dispose();
  assert.equal(b.profile, null);
});

test('double activation, Strict Mode mount replay, Escape and late import after a new opening', async () => {
  const entry = await loadEntry(), first = Promise.withResolvers();
  let next = false;
  const host = mountFront({replay: true, load: () => next ? entry : first.promise});
  const {onOpenSpee} = host.menuProps();
  onOpenSpee();
  onOpenSpee();
  const button = exit(host);
  assert(!button.disabled);
  assert.equal(button.children, 'Annuler et revenir');
  await tick();
  assert.equal(host.counts.imports, 1);
  const escape = repeat => host.gate().props.onKeyDown({key: 'Escape', repeat, preventDefault() {}, stopPropagation() {}});
  escape(true);
  assert.equal(host.signals[0].aborted, false);
  escape(false);
  button.onClick();
  assert(host.signals[0].aborted);
  await tick();
  returned(host);
  assert.equal(host.counts.probes, 0);
  next = true;
  onOpenSpee(); // stale menu
  await tick();
  assert.equal(host.counts.imports, 1);
  host.menuProps().onOpenSpee();
  await tick();
  first.resolve(entry);
  button.onClick(); // stale gate
  await tick();
  assert.deepEqual(host.counts, {imports: 2, probes: 1, releases: 1});
  assert.equal(exit(host).children, 'Fermer et revenir');
  assert(!host.signals[1].aborted);
  assert.deepEqual(phases(host), ['open', 'import-request', 'cancel', 'disposed', 'menu', 'open', 'import-request', 'probe', 'ready', 'late-ignored']);
  host.back();
  await tick();
  returned(host);
  host.unmount();
});

test('abort during start disposes once before returning, without waiting for start or affecting the next attempt', async () => {
  const entry = await loadEntry(), start = Promise.withResolvers(), release = Promise.withResolvers();
  const log = [];
  const host = mountFront({load: () => log.length ? entry : {...entry, createTemporarySpeeSession() {
    log.push('acquired');
    return {
      start(signal) { log.push('start'); signal.addEventListener('abort', () => log.push('abort'), {once: true}); return start.promise; },
      dispose() { log.push('dispose'); return release.promise; },
    };
  }}});
  const old = host.menuProps();
  old.onOpenSpee();
  await tick();
  host.close();
  host.close();
  old.onOpenSpee();
  await tick();
  assert.deepEqual(log, ['acquired', 'start', 'abort', 'dispose']);
  assert.equal(host.counts.imports, 1);
  assert(!exit(host).disabled);
  release.resolve();
  await tick();
  returned(host);
  host.menuProps().onOpenSpee();
  await tick();
  start.reject(Error('stale'));
  await tick();
  assert.equal(exit(host).children, 'Fermer et revenir');
  assert.equal(phases(host).at(-1), 'late-ignored');
  assert.equal(log.length, 4);
  host.close();
  await tick();
  returned(host);
  host.unmount();
});

test('cancelling while acquiring a handle releases it without ever starting it', async () => {
  const entry = await loadEntry(), log = [];
  const host = mountFront({load: () => ({...entry, createTemporarySpeeSession() {
    host.close();
    return {async start() { log.push('start'); }, async dispose() { log.push('dispose'); }};
  }})});
  host.menuProps().onOpenSpee();
  await tick();
  returned(host);
  assert.deepEqual(log, ['dispose']);
  assert(!phases(host).includes('ready'));
  host.unmount();
});

test('no import without DOM, AbortController or WebGL2; preserve an archive warning', async () => {
  for (const globals of [{document: undefined}, {document: {}}, {AbortController: undefined}, {WebGL2RenderingContext: undefined}]) {
    const host = mountFront({globals, catalog: {slots: [], status: 'blocked', failure: 'future'}});
    const {onOpenSpee, message} = host.menuProps();
    assert.match(message, /Archives protégées/);
    onOpenSpee();
    await tick();
    returned(host, true);
    assert(host.menuProps().message.includes(message));
    assert.deepEqual(host.counts, {imports: 0, probes: 0, releases: 0});
    host.unmount();
  }
});

test('import, probe, factory and partial start failures do not leave a session or leak error details', async () => {
  const entry = await loadEntry();
  const fail = () => { throw Error('private-test-value'); };
  for (const failure of ['import', 'null', 'lost', 'throw', 'factory', 'start']) {
    const log = [];
    const host = mountFront({
      probe: {null: () => null, throw: fail, lost: () => ({isContextLost: () => true, getExtension: () => null})}[failure],
      load: () => failure === 'import' ? Promise.reject(Error('private-test-value')) : {...entry, createTemporarySpeeSession() {
        log.push('create');
        if (failure === 'factory') fail();
        return {async start() { log.push('start'); fail(); }, async dispose() { log.push('dispose'); }};
      }},
    });
    host.menuProps().onOpenSpee();
    await tick();
    returned(host, true);
    assert.deepEqual(log, failure === 'factory' ? ['create'] : failure === 'start' ? ['create', 'start', 'dispose'] : []);
    assert(host.signals[0].aborted);
    assert.doesNotMatch(JSON.stringify([host.menuProps().message, host.traces]), /private-test-value/);
    host.unmount();
  }
});

test('a missing or ineffective context release or a rejected dispose blocks further attempts, not the menu', async () => {
  const entry = await loadEntry();
  for (const failure of ['extension', 'release', 'throw', 'dispose']) {
    const host = mountFront({
      probe: failure === 'dispose' ? undefined : () => ({isContextLost: () => false, getExtension: () => failure === 'extension' ? null : {
        loseContext() { if (failure === 'throw') throw Error('driver error'); },
      }}),
      load: () => ({...entry, createTemporarySpeeSession: () => ({async start() {}, async dispose() { throw Error('release'); }})}),
    });
    const open = host.menuProps().onOpenSpee;
    open();
    await tick();
    if (failure === 'dispose') host.close();
    await tick();
    returned(host, true);
    assert.match(host.menuProps().message, /libération/i);
    assert.equal(host.menuProps().onOpenSpee, undefined);
    open();
    await tick();
    assert.equal(host.counts.imports, 1);
    host.unmount();
  }
});

test('15 second deadline during import or start, then ignore a late rejection or resolution', async () => {
  const entry = await loadEntry();
  for (const step of ['import', 'start']) {
    const pending = Promise.withResolvers();
    let disposed = 0;
    const host = mountFront({load: () => step === 'import' ? pending.promise : {...entry, createTemporarySpeeSession: () => ({
      start: () => pending.promise, async dispose() { disposed++; },
    })}});
    host.menuProps().onOpenSpee();
    await tick();
    host.advance(15_000);
    await tick();
    returned(host, true);
    assert(host.signals[0].aborted);
    assert.equal(disposed, Number(step === 'start'));
    if (step === 'import') pending.reject(Error('late import'));
    else pending.resolve();
    await tick();
    returned(host, true);
    assert.equal(phases(host).at(-1), 'late-ignored');
    assert(!phases(host).includes('ready'));
    host.unmount();
  }
});

test('host unmount cancels pending or ready attempts without restoring a dead menu', async () => {
  const entry = await loadEntry();
  for (const step of ['import', 'start', 'ready']) {
    const pending = Promise.withResolvers();
    let disposed = 0;
    const host = mountFront({load: () => step === 'import' ? pending.promise : {...entry, createTemporarySpeeSession: () => ({
      start: () => step === 'start' ? pending.promise : Promise.resolve(), async dispose() { disposed++; },
    })}});
    host.menuProps().onOpenSpee();
    await tick();
    host.unmount();
    pending.resolve(entry);
    await tick();
    assert(host.signals[0].aborted);
    assert.equal(host.timers.size + host.listeners.size, 0);
    assert.equal(disposed, Number(step !== 'import'));
    assert(!phases(host).includes('menu'));
    assert.equal(phases(host).includes('ready'), step === 'ready');
  }
});

test('twenty interrupted openings with late imports never start a profile or leave a task behind', async () => {
  const entry = await loadEntry();
  const requests = [];
  const host = mountFront({load() { const request = Promise.withResolvers(); requests.push(request); return request.promise; }});
  for (let i = 0; i < 20; i++) {
    host.menuProps().onOpenSpee();
    await tick();
    host.close();
    await tick();
    returned(host);
  }
  for (const request of requests.reverse()) request.resolve(entry);
  await tick();
  returned(host);
  assert.deepEqual(host.counts, {imports: 20, probes: 0, releases: 0});
  assert.equal(phases(host).filter(phase => phase === 'late-ignored').length, 20);
  assert(host.signals.every(signal => signal.aborted));
  host.unmount();
});
