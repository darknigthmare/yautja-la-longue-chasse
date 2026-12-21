import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import ts from 'typescript';
import {loadEntry, mountFront, renderMenu, tick} from './helpers/spee-a02.mjs';

const witnesses = [
  ['yautja-long-hunt.save', ' { "v": 13 }\n'], ['yautja-long-hunt.campaign-slot.1', 'slot'],
  ['yautja.isles.profile.v1', 'isles'], ['yautja-long-hunt.the-pit.owner', 'pit'],
  ['yautja-main-menu-bonus.v81.reserve', 'bonus'], ['yautja.clan-war.local', 'rts'], ['unknown', ''],
];

function inspect(path, visit) {
  const root = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
  function scan(node) { visit(node); ts.forEachChild(node, scan); }
  scan(root);
}

test('the sole SPEE edge is import() inside openSpee, never a static import or speculative load', () => {
  const edges = [];
  for (const name of ['CampaignFrontEnd', 'CampaignMainMenu']) {
    inspect(`app/game/${name}.tsx`, node => {
      if (ts.isIdentifier(node)) assert.doesNotMatch(node.text, /^(preload|preloadModule|prefetch|preinit|preinitModule)$/);
      if (!ts.isStringLiteralLike(node) || !/(^|\/)spee\//i.test(node.text)) return;
      const call = node.parent;
      assert(ts.isCallExpression(call) && call.expression.kind === ts.SyntaxKind.ImportKeyword, node.getText());
      const owner = ts.findAncestor(call, ts.isFunctionLike);
      edges.push([name, owner?.name?.getText(), node.text]);
    });
  }
  assert.deepEqual(edges, [['CampaignFrontEnd', 'openSpee', './spee/core/entryA02']]);
});

test('the temporary entry has no import, DOM, storage, renderer, scheduler or game dependency', () => {
  inspect('app/game/spee/core/entryA02.ts', node => {
    assert(!ts.isImportDeclaration(node) && !ts.isExportDeclaration(node) && node.kind !== ts.SyntaxKind.ImportKeyword);
    if (ts.isIdentifier(node)) assert.doesNotMatch(node.text, /^(window|document|navigator|globalThis|require|localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|Worker|BroadcastChannel|Audio|AudioContext|WebGL2RenderingContext|THREE|SaveGame|setTimeout|setInterval|requestAnimationFrame|addEventListener)$/);
  });
});

function clean(host, entries) {
  assert.deepEqual([...host.localStorage.values], entries);
  assert.deepEqual([...host.sessionStorage.values], entries);
  assert.deepEqual(host.io, [], 'not even a transient write, native call or new producer');
  assert.equal(host.timers.size, 0);
  assert.equal(host.listeners.size, 1, 'only the native storage listener');
  assert.equal(host.counts.probes, host.counts.releases);
  assert(host.signals.every(signal => signal.aborted));
}

test('cold start and visiting Modes do not request a module, profile, context, task or key', async () => {
  for (const value of [undefined, '0', '1']) {
    const host = mountFront({entries: witnesses, globals: {process: {env: {NEXT_PUBLIC_YAUTJA_SPEE: value}}}});
    const menu = renderMenu(host.menuProps());
    menu.click('data-menu-section', 'modes');
    menu.render();
    menu.back();
    await tick();
    assert.deepEqual(host.io.splice(0), [['local', 'getItem', 'yautja-long-hunt.archive-transfer'], ['catalog'], ['load']]);
    assert.deepEqual(host.counts, {imports: 0, probes: 0, releases: 0});
    assert.deepEqual(host.traces, []);
    assert.equal(host.signals.length, 0);
    clean(host, witnesses);
    host.unmount();
    assert.equal(host.listeners.size, 0);
  }
});

test('no native read or write on failed import, failed start or cancellation, with and without witnesses', async () => {
  const entry = await loadEntry();
  for (const entries of [[], witnesses]) {
    for (const failure of ['import', 'start', 'cancel']) {
      const host = mountFront({entries, load() {
        if (failure === 'import') throw Error('offline');
        if (failure === 'start') return {...entry, createTemporarySpeeSession: () => ({async start() { throw Error('test'); }, async dispose() {}})};
        return new Promise(() => {});
      }});
      host.io.length = 0;
      host.menuProps().onOpenSpee();
      await tick();
      if (failure === 'cancel') host.close();
      await tick();
      assert.equal(host.counts.imports, 1);
      assert.equal(host.counts.probes, Number(failure === 'start'));
      assert.equal(host.menuProps().initialEntry.action, 'spee');
      clean(host, entries);
      host.unmount();
    }
  }
});

test('twenty round trips in one host: real profiles are distinct, released and never persisted', async () => {
  const entry = await loadEntry(), profiles = new Set();
  let session;
  const host = mountFront({entries: witnesses, load: () => ({...entry, createTemporarySpeeSession() {
    session = entry.createTemporarySpeeSession();
    return session;
  }})});
  host.io.length = 0;
  for (let i = 1; i <= 20; i++) {
    host.menuProps().onOpenSpee();
    await tick();
    assert.match(JSON.stringify(host.gate()), /Session temporaire · aucun monde chargé/);
    assert(session.profile);
    profiles.add(session.profile);
    assert.equal(profiles.size, i);
    assert.equal(host.timers.size, 0);
    host.close();
    await tick();
    assert.equal(session.profile, null);
    assert.equal(host.menuProps().initialEntry.action, 'spee');
    assert.deepEqual(host.counts, {imports: i, probes: i, releases: i});
    const trace = host.traces.slice(-7);
    assert.deepEqual(trace.map(event => event[2]), [1, 2, 3, 4, 5, 6, 7]);
    assert(trace.every((event, index) => event[1] === trace[0][1] && (!index || event[3] >= trace[index - 1][3])));
    clean(host, witnesses);
  }
  host.unmount();
  assert.equal(host.listeners.size, 0);
});
