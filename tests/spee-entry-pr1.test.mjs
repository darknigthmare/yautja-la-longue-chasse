import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import {mountFront, renderMenu, tick, walk} from './helpers/spee-front-pr1.mjs';

// Bruts, sans substitution de build : seul le littéral exact ouvre SPEE.
const invalid = [undefined, '', '0', 'true', ' 1', '1 ', '01', true, 1];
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
    // SPEE est proposé par défaut ; seule la chaîne exacte 0 le retire de la construction.
    for (const value of [...invalid, '1', '0 ', 0]) {
      const result = vm.runInNewContext(expressions[0], {process: {env: {NEXT_PUBLIC_YAUTJA_SPEE: value}}});
      assert.equal(next ? result : JSON.parse(result), value === '0' ? '0' : '1', path);
    }
  }
});

function text(node) {
  if (Array.isArray(node)) return node.map(text).join('');
  if (typeof node === 'string') return node;
  return node?.props ? text(node.props.children) : '';
}

test('SPEE retiré à la construction ou bundle sans littéral : menu natif, aucune fabrique SPEE ni E/S externes', async () => {
  const cases = invalid.map(value => {
    const env = value === undefined ? {} : {NEXT_PUBLIC_YAUTJA_SPEE: value};
    return {globals: {process: {env}}};
  });
  // Après substitution du littéral de build, aucun accès à process n'est nécessaire côté client.
  for (const process of [undefined, {}, {get env() { throw Error('denied'); }}]) {
    cases.push({defaultBuild: true, globals: {process}});
  }
  // Bundles autonomes des recettes (esbuild sans define) : aucun process Node, le menu natif doit s'afficher.
  for (const process of [undefined, {get env() { throw Error('denied'); }}]) {
    cases.push({globals: {process}});
  }
  for (const options of cases) {
    const host = mountFront(options), props = host.menuProps();
    assert.equal(props.onOpenSpee, undefined);
    const ui = renderMenu(props);
    assert.doesNotMatch(text(ui.render()), /spee/i);
    assert.doesNotMatch(text(ui.find('data-menu-section', 'modes')), /spee/i);
    ui.click('data-menu-section', 'modes');
    const modes = ui.render();
    assert.doesNotMatch(text(modes), /spee/i);
    const actions = walk(modes).map(node => node.props?.['data-menu-action']).filter(Boolean);
    assert.deepEqual(actions, ['the-pit', 'game-reserve', 'clan-war', 'the-isles']);
    await tick();
    host.unmount();
    assert.equal(host.counts.lazy, 0);
    assert.equal(host.counts.imports, 0);
    assert.deepEqual(host.io.filter(([kind]) => ['fetch', 'xhr', 'idb', 'worker'].includes(kind)), []);
  }
});

test('SPEE actif avec la chaîne 1 : entrée du menu principal, ouverture différée et retour au même bouton', async t => {
  const host = mountFront();
  t.after(host.unmount);
  const props = host.menuProps(), ui = renderMenu(props);
  const button = ui.find('data-menu-action', 'spee');
  assert.match(text(button), /SPEE · Version 3D/);
  assert.equal(button.props.onClick, props.onOpenSpee);
  await tick();
  assert.equal(host.counts.lazy, 1);
  assert.equal(host.counts.imports, 0);
  ui.click('data-menu-action', 'spee');
  const screen = host.render();
  assert.equal(screen.type, 'suspense');
  const child = screen.props.children;
  assert.equal(typeof child.type.lazy, 'function');
  assert.equal(host.counts.imports, 0);
  assert.equal((await child.type.lazy()).default, 'spee-mode');
  assert.equal(host.counts.imports, 1);
  child.props.onExit();
  const returned = host.menuProps();
  assert.deepEqual({...returned.initialEntry}, {section: 'main', action: 'spee'});
  assert.equal(renderMenu(returned).render().props['data-campaign-menu'], 'main');
});

test('AST : le seul import SPEE est dans la branche vraie du littéral de build, sous try', () => {
  const flags = [], literals = [];
  for (const path of ['app/game/CampaignFrontEnd.tsx', 'app/game/CampaignMainMenu.tsx']) {
    const source = readFileSync(path, 'utf8');
    assert.doesNotMatch(source, /NEXT_PUBLIC_SPEE/, path);
    const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
    function visit(node) {
      if (ts.isVariableDeclaration(node) && node.name.getText(tree) === 'SPEE_BUILD') {
        flags.push(node.initializer.getText(tree).replace(/\s/g, ''));
      }
      const literal = ts.isLiteralExpression(node) ? node.text : ts.isTemplateExpression(node) ? node.getText(tree) : '';
      if (literal.includes('spee/')) {
        literals.push([path, literal]);
        const call = node.parent;
        assert.ok(ts.isCallExpression(call) && call.expression.kind === ts.SyntaxKind.ImportKeyword && call.arguments[0] === node, path);
        const guard = ts.findAncestor(call, ts.isIfStatement);
        assert.ok(guard, path);
        assert.equal(guard.expression.getText(tree).replace(/\s/g, ''), "process.env.NEXT_PUBLIC_YAUTJA_SPEE==='1'", path);
        assert.ok(guard.thenStatement.pos <= call.pos && call.end <= guard.thenStatement.end, path);
        assert.equal(guard.elseStatement, undefined, path);
        assert.ok(ts.findAncestor(guard, ts.isTryStatement), path);
      }
      ts.forEachChild(node, visit);
    }
    visit(tree);
  }
  assert.deepEqual(literals, [['app/game/CampaignFrontEnd.tsx', './spee/SpeeMode']]);
  assert.deepEqual(flags, ['SpeeMode!==null']);
});

test('Build sans SPEE : aucun fournisseur de tuiles SPEE dans le JS client ou serveur', {
  skip: !existsSync('dist') || process.env.NEXT_PUBLIC_YAUTJA_SPEE !== '0' ? 'build sans SPEE absent' : false,
}, () => {
  // vinext 8 writes chunks and workers under _next/static. Keep the
  // traversal independent of the client chunk directory name.
  for (const root of ['dist/server', 'dist/client']) {
    let checked = 0;
    for (const entry of readdirSync(root, {recursive: true, withFileTypes: true})) {
      if (!entry.isFile() || !/\.[cm]?js$/.test(entry.name)) continue;
      const path = join(entry.parentPath, entry.name);
      assert.doesNotMatch(readFileSync(path, 'utf8'), /tiles\.maps\.eox\.at|tiles\.openfreemap\.org|elevation-tiles-prod|(?:tiles|stac)\.overturemaps\.org|titiler\.hotosm\.org|wmts\.geo\.admin\.ch|service\.pdok\.nl|mapsneu\.wien\.gv\.at|basemap\.nationalmap\.gov|data\.geopf\.fr|www\.ign\.es/, path);
      checked++;
    }
    assert.ok(checked > 0, 'Aucun fichier JavaScript contrôlé dans '+root);
  }
});
