import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import {mountFront, renderMenu, tick, walk} from './helpers/spee-a02.mjs';

const sections = ['campaign', 'modes', 'archives', 'system'];
const modes = ['the-pit', 'game-reserve', 'clan-war', 'the-isles'];
const labels = (ui, key) => walk(ui.render()).map(node => node.props?.[key]).filter(Boolean);
const invalid = [undefined, '', '0', 'true', ' 1', '1 ', '01', true, 1];

test('default off: no process, inaccessible environment or anything but the exact string 1', () => {
  const environments = [undefined, {}, {get env() { throw Error('denied'); }}, ...invalid.map(value => ({env: {NEXT_PUBLIC_YAUTJA_SPEE: value}}))];
  for (const process of environments) {
    const host = mountFront({globals: {process}}), props = host.menuProps();
    assert.equal(props.onOpenSpee, undefined);
    const ui = renderMenu(props);
    assert.deepEqual(labels(ui, 'data-menu-section'), sections);
    assert.doesNotMatch(JSON.stringify(ui.find('data-menu-section', 'modes')), /spee/i);
    ui.click('data-menu-section', 'modes');
    assert.deepEqual(labels(ui, 'data-menu-action'), modes);
    assert.equal(host.counts.imports, 0);
    host.unmount();
  }
});

test('Next and both Vite defines normalize the same public build-time literal', () => {
  for (const path of ['next.config.ts', 'vite.config.ts', 'desktop/vite.config.ts']) {
    const tree = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
    const next = path === 'next.config.ts';
    const key = next ? 'NEXT_PUBLIC_YAUTJA_SPEE' : 'process.env.NEXT_PUBLIC_YAUTJA_SPEE';
    const expressions = [];
    function visit(node) {
      if (ts.isPropertyAssignment(node) && node.name.text === key) expressions.push(node.initializer.getText(tree));
      ts.forEachChild(node, visit);
    }
    visit(tree);
    assert.equal(expressions.length, 1, path);
    for (const value of [...invalid, '1']) {
      const result = vm.runInNewContext(expressions[0], {process: {env: {NEXT_PUBLIC_YAUTJA_SPEE: value}}});
      assert.equal(next ? result : JSON.parse(result), value === '1' ? '1' : '0', path);
    }
  }
});

test('four sections; only the last independent action requests SPEE and restores Modes on exit', async () => {
  const host = mountFront({load: () => new Promise(() => {})});
  const ui = renderMenu(host.menuProps());
  assert.deepEqual(labels(ui, 'data-menu-section'), sections);
  assert.match(JSON.stringify(ui.find('data-menu-section', 'modes')), / · SPEE/);
  assert.equal(ui.find('data-menu-action', 'spee'), undefined);
  ui.click('data-menu-section', 'modes');
  assert.deepEqual(labels(ui, 'data-menu-action'), [...modes, 'spee']);
  assert.deepEqual(labels(ui, 'data-main-menu-mode'), modes.slice(0, 2));
  const button = ui.find('data-menu-action', 'spee');
  assert.equal(button.props.type, 'button');
  assert.match(JSON.stringify(button), /Exploration SPEE · expérimental/);
  assert.match(JSON.stringify(button), /Vérifier la disponibilité · profil temporaire/);
  await tick();
  assert.equal(host.counts.imports, 0);
  ui.click('data-menu-action', 'spee');
  await tick();
  assert.equal(host.counts.imports, 1);
  host.close();
  await tick();
  const returned = host.menuProps();
  assert.deepEqual({...returned.initialEntry}, {section: 'modes', action: 'spee'});
  const remounted = renderMenu(returned);
  assert.equal(remounted.render().props['data-campaign-menu'], 'modes');
  remounted.back();
  assert.equal(remounted.render().props['data-campaign-menu'], 'main');
  host.unmount();
});

test('the optional action works alone; busy and the existing spoiler dialog both own input', () => {
  const calls = [];
  const props = {catalog: null, busy: false, message: null};
  const ui = renderMenu(props);
  assert(ui.find('data-menu-section', 'modes').props.disabled);
  props.onOpenSpee = () => calls.push('spee');
  ui.click('data-menu-section', 'modes');
  assert.deepEqual(labels(ui, 'data-menu-action'), ['spee']);
  props.busy = true;
  const disabled = ui.find('data-menu-action', 'spee');
  assert(disabled.props.disabled);
  disabled.props.onClick();
  props.busy = false;
  props.onOpenGameMode = () => calls.push('mode');
  ui.click('data-menu-action', 'the-pit');
  assert(ui.find('data-main-menu-spoiler', 'the-pit'));
  ui.find('data-menu-action', 'spee').props.onClick();
  assert.deepEqual(calls, []);
  ui.back();
  ui.click('data-menu-action', 'spee');
  assert.deepEqual(calls, ['spee']);
});

test('stale native actions cannot steal the return target or start a transaction behind the gate', async () => {
  const host = mountFront({load: () => new Promise(() => {})});
  const menu = host.menuProps();
  host.io.length = 0;
  menu.onOpenSpee();
  menu.onRefresh();
  menu.onCreate(1, 'Essai');
  menu.onLoad(1, 'auto-1', 1);
  menu.onOpenIsles();
  menu.onOpenGameMode('the-pit', true);
  await tick();
  host.close();
  await tick();
  assert.deepEqual(host.io, []);
  assert.deepEqual({...host.menuProps().initialEntry}, {section: 'modes', action: 'spee'});
  host.unmount();
});

test('an old or busy menu cannot interrupt a slot transaction, another screen or an unmounted host', async () => {
  const pending = Promise.withResolvers();
  const host = mountFront({slots: {createCampaignSlot: () => pending.promise}});
  host.initial.onOpenSpee();
  const props = host.menuProps();
  props.onCreate(1, 'Essai');
  props.onOpenSpee();
  pending.resolve({ok: false, catalog: props.catalog, message: 'Annulé'});
  await tick();
  props.onOpenSpee();
  const current = host.menuProps();
  host.unmount();
  current.onOpenSpee();
  await tick();
  assert.equal(host.counts.imports, 0);
  for (const action of ['onMausoleum', 'onOpenIsles', 'onOpenSprites', 'onOpenClanWar', 'onOpenGameMode']) {
    const other = mountFront(), menu = other.menuProps();
    menu[action]('the-pit', true);
    menu.onOpenSpee();
    await tick();
    assert.equal(other.counts.imports, 0, action);
    other.unmount();
  }
});
