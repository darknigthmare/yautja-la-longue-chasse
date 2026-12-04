import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import Module, { createRequire } from 'node:module';

// Bounded read-only rendering check. This uses the real project components,
// React and W3 rules. Only CSS imports are stubbed. No DOM/browser globals,
// effects, client events, image decoding or Canvas rendering are emulated.
const project = path.resolve(process.argv[2] ?? process.cwd());
const output = path.resolve(process.argv[3] ?? '/tmp/yautja-v239-ssr');
const requireProject = createRequire(path.join(project, 'package.json'));
const { build } = requireProject('esbuild');
const React = requireProject('react');
const { renderToStaticMarkup } = requireProject('react-dom/server');
const cssModules = new Set();
const result = {
  startedAt: new Date().toISOString(),
  project,
  nodeVersion: process.version,
  reactVersion: React.version,
  mode: 'ReactDOMServer.renderToStaticMarkup; no hydration',
  substitutions: ['CSS module imports: property-name class strings only'],
  browserGlobalsProvided: false,
  effectsExecuted: false,
  browserInteractionsTested: false,
  canvasDrawingTested: false,
  assetDecodingTested: false,
  serverStarted: false,
  dependenciesInstalled: false,
  cases: [],
  buildWarnings: [],
  cssModules: [],
  failed: false,
};
await fs.mkdir(output, { recursive: true });

try {
  const built = await build({
    absWorkingDir: project,
    stdin: {
      resolveDir: project,
      sourcefile: 'v239-ssr-smoke-entry.tsx',
      contents: [
        "export { default as Rts } from './app/game/ClanWarRts25dV234';",
        "export { default as MissionPanel } from './app/game/ClanWarRtsMissionPanelV239';",
        "export { default as Gallery } from './app/game/ClanWarArtGalleryV235';",
        "export { DEFAULT_WAR_RULES_V6 as rules } from './app/game/systems/clanWarBibleV6';",
        "export { createWarRts25dV239, warRtsMissionTargetsV239, warRtsMissionContractV239 } from './app/game/systems/clanWarRtsTraversalMissionsV239';",
      ].join('\n'),
    },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'cjs',
    jsx: 'automatic',
    target: 'node22',
    packages: 'external',
    logLevel: 'silent',
    plugins: [{
      name: 'explicit-ssr-css-stub',
      setup(builder) {
        builder.onResolve({ filter: /\.css$/ }, args => {
          cssModules.add(path.relative(project, path.resolve(args.resolveDir, args.path)));
          return { path: args.path, namespace: 'ssr-css-stub' };
        });
        builder.onLoad({ filter: /.*/, namespace: 'ssr-css-stub' }, () => ({
          loader: 'js',
          contents: 'export default new Proxy({}, { get: (_target, key) => typeof key === "string" ? "ssr-" + key : undefined });',
        }));
      },
    }],
  });
  result.buildWarnings = built.warnings.map(w => ({ text: w.text, location: w.location }));
  result.bundleSha256 = crypto.createHash('sha256').update(built.outputFiles[0].text).digest('hex');
  const compiled = new Module(path.join(project, '__v239_ssr_smoke__.cjs'));
  compiled.filename = path.join(project, '__v239_ssr_smoke__.cjs');
  compiled.paths = Module._nodeModulePaths(project);
  compiled._compile(built.outputFiles[0].text, compiled.filename);
  const api = compiled.exports;
  result.rulesSha256 = api.rules.metadata.sha256;
  result.rulesUnitCount = api.rules.units.length;
  assert.equal(typeof globalThis.window, 'undefined');
  assert.equal(typeof globalThis.document, 'undefined');
  const noop = () => {};
  const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;');

  async function renderCase(name, element, verify, context = {}) {
    const warnings = [], previousError = console.error;
    const start = performance.now();
    console.error = (...args) => { warnings.push(args.map(x => typeof x === 'string' ? x : String(x)).join(' ')); };
    try {
      const html = renderToStaticMarkup(element);
      const assertions = verify(html);
      const file = path.join(output, name + '.html');
      await fs.writeFile(file, html);
      result.cases.push({
        name, status: 'passed', ...context, assertions,
        htmlBytes: Buffer.byteLength(html), htmlSha256: crypto.createHash('sha256').update(html).digest('hex'),
        file, elapsedMs: Math.round((performance.now() - start) * 100) / 100,
        warnings,
      });
    } catch (error) {
      result.failed = true;
      result.cases.push({ name, status: 'failed', ...context, error: String(error?.stack ?? error), warnings });
    } finally { console.error = previousError; }
  }

  for (const missionId of ['W3-RTS07', 'W3-RTS08', 'W3-RTS09', 'W3-RTS12', 'W3-RTS13', 'W3-RTS16']) {
    const state = api.createWarRts25dV239(missionId, api.rules);
    const contract = api.warRtsMissionContractV239(state);
    assert.equal(contract.mode, 'physical');
    const selected = state.units.filter(u => u.side === 'ally' && u.status === 'active' && u.hp > 0).map(u => u.id);
    const targets = api.warRtsMissionTargetsV239(state).filter(t => t.known);
    await renderCase(missionId.toLowerCase() + '-briefing',
      React.createElement(api.Rts, { rules: api.rules, initialMissionId: missionId, active: true, standalone: true }),
      html => {
        assert.ok(html.includes('data-rts-mission="' + missionId + '"'));
        assert.ok(html.includes('data-rts-mission-contract="physical"'));
        assert.ok(html.includes('aria-label="Briefing de la mission"'));
        assert.ok(html.includes(escape(state.mission.name)));
        assert.ok(html.includes('Déployer les détachements'));
        assert.equal((html.match(/<canvas\b/g) ?? []).length, 2);
        assert.equal((html.match(/<option\b/g) ?? []).length, 24);
        return ['correct mission root', 'physical contract', 'briefing dialog', 'real mission name', 'deployment label', 'two canvas elements only (not drawn)', '24 source choices'];
      },
      { missionId, missionName: state.mission.name, sourceMode: contract.mode });

    await renderCase(missionId.toLowerCase() + '-mission-panel',
      React.createElement(api.MissionPanel, {
        state, selected, targetId: targets[0]?.id ?? null, blocked: false,
        feedback: 'Contrôle SSR du dossier réel.',
        activeLevel: 0, onLevel: noop, onCommand: () => false, onFocus: noop, onSelect: noop, onClose: noop,
      }),
      html => {
        assert.ok(html.includes('aria-label="Objets, opérateurs et extraction du mandat"'));
        assert.ok(html.includes(missionId));
        assert.equal((html.match(/data-mission-target="/g) ?? []).length, targets.length);
        for (const target of targets) assert.ok(html.includes('data-mission-target="' + target.id + '"'));
        const checks = ['real mission panel', 'correct mission', 'all and only public known target rows'];
        if (missionId === 'W3-RTS07') {
          assert.ok(!html.includes(state.missionV238.relay.operatorId), 'hidden operator must not appear in the HTML');
          assert.ok(html.includes('Couper proprement'));
          checks.push('hidden operator absent', 'real relay action');
        }
        if (missionId === 'W3-RTS08') {
          assert.ok(html.includes('Évolution du terrain'));
          assert.ok(html.includes('Stock lourd identifié'));
          checks.push('collapse section', 'finite heavy lot');
        }
        if (missionId === 'W3-RTS09') {
          assert.ok(html.includes('Niveaux du terrain'));
          for (const plane of contract.levels) assert.ok(html.includes(escape(plane.label)));
          assert.ok(html.includes('Ancrage occidental') && html.includes('Ancrage oriental'));
          checks.push('three physical planes', 'both real anchors');
        }
        if (missionId === 'W3-RTS13') {
          assert.ok(html.includes('Transport et passagers'));
          assert.ok(html.includes('personnes à bord'));
          assert.ok(html.includes('Sélectionner les passagers'));
          assert.ok(html.includes('Marée basse'));
          assert.ok(html.includes('Levier du quai'));
          checks.push('real passenger manifest', 'capacity', 'tide', 'held dock mechanism');
        }
        if (missionId === 'W3-RTS12') {
          assert.ok(html.includes('Franchissements'));
          assert.ok(html.includes('en traversée'));
          assert.ok(html.includes('Groupes et sorties'));
          checks.push('crossings', 'in-transit group count', 'group exits');
        }
        if (missionId === 'W3-RTS16') {
          assert.ok(html.includes('Transports en approche'));
          assert.ok(html.includes('Transport côtier A') && html.includes('Transport côtier B'));
          assert.ok(html.includes('Rafales'));
          checks.push('both source transports', 'wind section');
        }
        return checks;
      },
      { missionId, selectedPeople: selected.length, publicKnownTargets: targets.length });
  }

  await renderCase('gallery-default-units', React.createElement(api.Gallery), html => {
    assert.ok(html.includes('Atelier du clan'));
    assert.ok(html.includes('aria-label="Rôles du clan"'));
    assert.equal((html.match(/data-visual-unit="/g) ?? []).length, api.rules.units.length);
    assert.ok(html.includes('data-visual-unit="W3-U01"') && html.includes('data-visual-unit="W3-U30"'));
    assert.ok(html.includes('La fidélité visuelle reste à valider.'));
    return ['real default gallery', 'all 30 source roles', 'first and last role', 'visual validation caveat retained'];
  }, {
    tab: 'units (component default)',
    otherTabsRendered: false,
    note: 'IntersectionObserver effects do not run in SSR; asset links and frame metadata render, but visibleUnits stays empty and images are not decoded.',
  });
} catch (error) {
  result.failed = true;
  result.setupError = String(error?.stack ?? error);
} finally {
  result.finishedAt = new Date().toISOString();
  result.cssModules = [...cssModules].sort();
  result.passedCases = result.cases.filter(c => c.status === 'passed').length;
  result.failedCases = result.cases.filter(c => c.status === 'failed').length;
  result.warningCount = result.buildWarnings.length + result.cases.reduce((n, c) => n + c.warnings.length, 0);
  const json = path.join(output, 'results.json');
  const lines = [
    'RTS V239 — smoke SSR réel, sans navigateur',
    'Résultat : ' + result.passedCases + '/' + result.cases.length + ' rendus réussis ; ' + result.failedCases + ' échec(s).',
    'Avertissements : ' + result.warningCount + '.',
    'CSS explicitement stubée ; hooks d’effets inactifs ; aucune émulation DOM/Canvas.',
    'Ce contrôle ne valide pas hydratation, interactions, rendu Canvas, décodage PNG ou fluidité.',
    ...result.cases.map(c => c.status.toUpperCase() + ' ' + c.name + (c.htmlBytes ? ' — ' + c.htmlBytes + ' octets HTML' : '') + (c.error ? '\n' + c.error : '')),
    ...(result.setupError ? ['SETUP ERROR\n' + result.setupError] : []),
    'Détails : ' + json,
  ];
  await fs.writeFile(json, JSON.stringify(result, null, 2) + '\n');
  await fs.writeFile(path.join(output, 'results.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  process.exitCode = result.failed ? 1 : 0;
}
