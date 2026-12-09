import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';

const root = process.cwd();
const requirePackage = createRequire(path.join(root, 'package.json'));
const React = requirePackage('react');
const {renderToStaticMarkup} = requirePackage('react-dom/server');
const cache = new Map();
const physicalChildren = new Set([
  'ClanWarBibleV6Panel.tsx', 'ClanWarMissionsV114.tsx', 'ClanWarConquestV1.tsx',
  'WarNarrativeR2M035.tsx', 'WarConquestR2M037Panel.tsx',
]);
let requestedTab = 'korthas', firstState = true;
const mountedPhysicalChildren = [];

// Render the real panel and force its tab before effects, reproducing a panel
// already open when campaign presence changes. Only the physical child boundary
// is observed instead of running unrelated battle engines. This is a mounting
// regression test, not a browser or battle-playthrough claim.
const observedReact = {...React, useState(initial) {
  if (firstState) { firstState = false; return React.useState(requestedTab); }
  return React.useState(initial);
}, useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot) {
  const snapshot = getSnapshot();
  if (snapshot && typeof snapshot === 'object' && 'simulation' in snapshot && 'loaded' in snapshot) {
    // Hydrate the real V85 store through its public subscription, then render
    // that confirmed snapshot instead of its intentional SSR loading screen.
    if (!snapshot.loaded) subscribe(() => {})();
    return React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  }
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}};

function load(file) {
  const resolved = path.resolve(root, file);
  if (cache.has(resolved)) return cache.get(resolved).exports;
  if (resolved.endsWith('.module.css')) return new Proxy({}, {get: (_value, key) => key === '__esModule' ? false : String(key)});
  const loaded = {exports: {}}; cache.set(resolved, loaded);
  if (physicalChildren.has(path.basename(resolved))) {
    loaded.exports.default = function ObservedPhysicalChild() {
      const name = path.basename(resolved);
      mountedPhysicalChildren.push(name);
      return React.createElement('span', {'data-physical-child': name});
    };
    loaded.exports.__esModule = true;
    return loaded.exports;
  }
  if (resolved.endsWith('.json')) return loaded.exports = JSON.parse(fs.readFileSync(resolved, 'utf8'));
  const code = ts.transpileModule(fs.readFileSync(resolved, 'utf8'), {fileName: resolved, compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  }}).outputText.replace(/\bimport\.meta\.url\b/g, JSON.stringify(pathToFileURL(resolved).href));
  const localRequire = specifier => {
    if (specifier === 'react') return observedReact;
    if (!specifier.startsWith('.')) return requirePackage(specifier);
    const candidate = path.resolve(path.dirname(resolved), specifier);
    const next = [candidate, candidate + '.ts', candidate + '.tsx', candidate + '.json']
      .find(name => fs.existsSync(name) && fs.statSync(name).isFile());
    assert.ok(next, `missing dependency ${candidate}`);
    return load(next);
  };
  new Function('require', 'module', 'exports', code)(localRequire, loaded, loaded.exports);
  return loaded.exports;
}

const Panel = load('app/game/ClanWarPanelV85.tsx').default;
const save = load('app/game/save.ts').defaultSave('2026-12-08T15:15:00.000Z');
const before = JSON.stringify(save);
function render(tab, commandOnly) {
  requestedTab = tab; firstState = true; mountedPhysicalChildren.length = 0;
  const html = renderToStaticMarkup(React.createElement(Panel, {
    save, onClose() {}, commandOnly,
    // A caller can still supply an old hunter and campaign callbacks. The
    // rendering boundary, not the absence of these capabilities, is the guard.
    heroHunter: {ownerCreatedAt: save.createdAt},
    onNarrativeCommand() { throw Error('campaign narrative must not be called by rendering'); },
    onConquestCommand() { throw Error('campaign conquest must not be called by rendering'); },
  }));
  assert.equal(JSON.stringify(save), before, 'consulting the command post never rewrites the campaign');
  return html;
}

test('command-only never mounts a physical battle or resumes its existing archive, even on a previously selected tab', () => {
  for (const tab of ['korthas', 'bible', 'operations', 'conquest', 'm035', 'm037', 'canyon']) {
    const html = render(tab, true);
    assert.deepEqual(mountedPhysicalChildren, [], tab);
    assert.match(html, /data-war-command-only="true"/);
    assert.match(html, /data-war-personal-deployment-blocked/);
    assert.doesNotMatch(html, /data-physical-child|Grimper à la corniche/);
    for (const id of ['bible', 'operations', 'conquest', 'm035', 'm037']) {
      const button = html.match(new RegExp('<button[^>]*data-command-section="' + id + '"[^>]*>'))?.[0];
      assert.ok(button?.includes('disabled=""'), `${tab}: ${id} launch is disabled`);
    }
  }
});

test('front strategy, composition and historical dossiers remain available without instantiating the hunter', () => {
  const front = render('korthas', true);
  assert.match(front, /Carte du front/);
  const button = front.match(/<button[^>]*data-command-section="korthas"[^>]*>/)?.[0];
  assert.ok(button && !button.includes('disabled'));
  assert.match(render('composition', true), /Formations et limites de composition/);
  assert.match(render('dossier', true), /ARCHIVES TACTIQUES/);
  assert.deepEqual(mountedPhysicalChildren, []);
});

test('ordinary visits retain the existing deployment panels when command-only is absent', () => {
  for (const [tab, child] of [['bible', 'ClanWarBibleV6Panel.tsx'], ['operations', 'ClanWarMissionsV114.tsx'],
    ['conquest', 'ClanWarConquestV1.tsx'], ['m035', 'WarNarrativeR2M035.tsx'], ['m037', 'WarConquestR2M037Panel.tsx']]) {
    const html = render(tab, false);
    assert.ok(mountedPhysicalChildren.includes(child), tab);
    assert.doesNotMatch(html, /data-war-command-only|data-war-personal-deployment-blocked/);
  }
});
