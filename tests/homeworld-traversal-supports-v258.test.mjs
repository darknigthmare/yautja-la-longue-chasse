import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import sharp from 'sharp';
import ts from 'typescript';
import { readPublicAssetV252 } from '../scripts/lib/read-public-asset-v252.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const built = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/homeworldTraversalRiderV246';
export * from './app/game/homeworldUtilityStationsV261';
export * from './app/game/homeworldUtilityFootplatesV262';
export * from './app/game/canopyWingRasterV262';
export * from './app/game/homeworldTraversalProfilesV252';
export * from './app/game/homeworldTraversalOccupantV253';
export * from './app/game/homeworldTraversalSupportFitV258';
export * from './app/game/hunterWorldMorphologyV1';
export * from './app/game/userHunterVariants';
export * from './app/game/hunterRig';
export {MOBILITY_CATALOGUE} from './app/game/systems/mobility/catalogue';
export {defaultSave} from './app/game/save';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const base = m.defaultSave('2026-12-10T00:00:00.000Z').appearance;
const source = JSON.parse(readFileSync(root + 'app/game/data/homeworldTraversalProfilesV258.json', 'utf8'));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('Deployment Skiff uses the observed passenger seat with unchanged source and ownership', async () => {
  const [profile] = source.profiles;
  assert.equal(profile.id, 'hunt_deployment_skiff');
  assert.equal(profile.role, 'occupant');
  assert.match(profile.contactProvenance.hands, /not-flight-controls/);
  assert.match(profile.notes, /poste du pilote séparé reste absent/);
  const bytes = readPublicAssetV252(root, profile.src);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), profile.sourceSha256);
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], profile.sourceDimensions);
  for (const [x, y] of [profile.station, ...profile.hands, ...profile.feet])
    assert.ok(data[(y * info.width + x) * 4 + 3] > 128, 'Registered contact lies on visible source artwork');
  const art = m.traversalTransportArtV246(profile.id, 'vehicle');
  assert.equal(art.src, profile.src);
  assert.equal(art.calibration, 'profile-sockets');
  assert.equal(art.adjustableFootrests, true);
  assert.equal(m.traversalOccupantLayersV253(profile.id, 'vehicle').role, 'occupant');
  assert.equal(m.traversalTransportPilotVisibilityV252(profile.id, 'vehicle'), 'visible');
  assert.equal(m.traversalTransportArtV246(profile.id, 'mount'), null);
});

test('adjustable rests retain source distances, all anatomy and the seat across every body, build, heading and zoom', () => {
  const actors = [
    ...['classic', 'elder', 'super', 'feral', 'huntress', 'young'].flatMap(bodyMorphId =>
      ['balanced', 'lean', 'powerful', 'colossal'].map(bodyBuildIdV180 => ({ id: `${bodyMorphId}-${bodyBuildIdV180}`,
        appearance: { ...base, bodyMorphId, bodyBuildIdV180 } }))),
    ...m.USER_HUNTER_VARIANTS.map(variant => ({ id: variant.id, appearance: m.selectUserHunterVariant(base, variant.id) })),
  ];
  let configurations = 0, worstContactError = 0, worstFootAndSeatError = 0, worstSupportDisplacementAtZoom1 = 0;
  const art = m.traversalTransportArtV246('hunt_deployment_skiff', 'vehicle');
  const originalArt = JSON.stringify(art);
  for (const { id, appearance } of actors) {
    const before = JSON.stringify(appearance), size = m.hunterWorldMorphologyV1(appearance);
    const bind = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 }));
    for (const heading of [0, Math.PI]) for (const speed of [0, 100, 200]) for (const zoom of [.6, 1, 1.8]) {
      const geometry = m.traversalTransportGeometryV246(art, 1536, 1024, heading, zoom, { x: 100, y: 200 });
      const pose = m.traversalMountedPoseV246(appearance, art, geometry, speed, 137, false, size.heightScale, size.widthScale);
      const error = Math.max(...Object.values(pose.contactError));
      const rigidError = Math.max(pose.contactError.saddle, pose.contactError.footBack, pose.contactError.footFront);
      assert.ok(rigidError < 1e-8, `${id}/${heading}/${zoom}: fitted soles and pelvis touch their support (${rigidError})`);
      // The unchanged arm solver terminates its bounded torso-lean search at
      // .00001 world pixels. A source-correct seat must not be moved back to
      // a cushion seam merely to avoid that existing iterative branch.
      assert.ok(Math.max(pose.contactError.handBack, pose.contactError.handFront) <= .00001,
        `${id}/${heading}/${zoom}: hands meet the original IK convergence tolerance (${error})`);
      assert.ok(distance(pose.contacts.saddle, geometry.point(art.saddle)) < 1e-8, 'The seat does not move to fake a leg contact');
      for (const bone of ['armBackLower', 'armFrontLower', 'handBack', 'handFront', 'legBackLower', 'legFrontLower', 'footBack', 'footFront'])
        assert.ok(Math.abs(Math.hypot(pose.frame.localMatrices[bone].e, pose.frame.localMatrices[bone].f)
          - Math.hypot(bind.localMatrices[bone].e, bind.localMatrices[bone].f)) < 1e-8, `${id}/${bone}: authored bone length`);
      const fit = pose.supportFitV258;
      assert.ok(fit);
      assert.deepEqual(fit.sourceFootrests, art.feet.map(point => geometry.point(point)), 'The diagnostic retains the actual source sockets');
      for (const [index, name] of ['footFront', 'footBack'].entries())
        assert.ok(distance(fit.fittedFootrests[index], pose.contacts[name]) < 1e-8, 'The visible link ends at the fitted sole');
      assert.equal(fit.maximumDisplacement, Math.max(...fit.fittedFootrests.map((point, index) => distance(point, fit.sourceFootrests[index]))));
      configurations++; worstContactError = Math.max(worstContactError, error);
      worstFootAndSeatError = Math.max(worstFootAndSeatError, rigidError);
      worstSupportDisplacementAtZoom1 = Math.max(worstSupportDisplacementAtZoom1, fit.maximumDisplacement / zoom);
    }
    assert.equal(JSON.stringify(appearance), before, 'No presentation change writes the saved appearance');
  }
  assert.equal(JSON.stringify(art), originalArt, 'The source profile is not overwritten by one body fitting');
  assert.equal(configurations, actors.length * 18);
  console.log(JSON.stringify({ configurations, appearances: actors.length, worstContactError, worstFootAndSeatError,
    worstSupportDisplacementAtZoom1 }));
});

test('the short-leg failure is detected without the declared rest adaptation, while prior stations opt out', () => {
  const appearance = m.selectUserHunterVariant(base, 'series03-bone-crown-lineart');
  const size = m.hunterWorldMorphologyV1(appearance);
  const art = m.traversalTransportArtV246('hunt_deployment_skiff', 'vehicle');
  const geometry = m.traversalTransportGeometryV246(art, 1536, 1024, 0, 1, { x: 100, y: 200 });
  const unsupported = m.traversalMountedPoseV246(appearance, { ...art, adjustableFootrests: false }, geometry,
    100, 137, false, size.heightScale, size.widthScale);
  const corrected = m.traversalMountedPoseV246(appearance, art, geometry, 100, 137, false, size.heightScale, size.widthScale);
  assert.ok(Math.max(unsupported.contactError.footBack, unsupported.contactError.footFront) > 1, 'The test must detect the actual former unreachable foot');
  assert.ok(Math.max(corrected.contactError.footBack, corrected.contactError.footFront) < 1e-8);
  assert.ok(corrected.supportFitV258.maximumDisplacement > 1, 'The rest movement remains reported rather than silently discarded');
  for (const id of ['clan_hoverbike', 'canopy_glider', 'escape_orb', 'swamp_skimmer']) {
    const prior = m.traversalTransportArtV246(id, 'vehicle');
    assert.equal(prior.adjustableFootrests, undefined);
    const g = m.traversalTransportGeometryV246(prior, 1536, 1024, 0, 1, { x: 100, y: 200 });
    const normal = m.traversalMountedPoseV246(appearance, prior, g, 100, 137, false, size.heightScale, size.widthScale);
    const explicit = m.traversalMountedPoseV246(appearance, { ...prior, adjustableFootrests: false }, g, 100, 137, false, size.heightScale, size.widthScale);
    assert.deepEqual(normal, explicit, 'Existing stations retain their previous transforms and diagnostics');
    assert.equal(normal.supportFitV258, undefined);
  }
});

const rendererFile = readFileSync(root + 'app/game/homeworldTraversalRendererV231.ts', 'utf8');
const ast = ts.createSourceFile('renderer.ts', rendererFile, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const declaration = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'drawTransportPoseV238');
assert.ok(declaration);
const compiledRenderer = ts.transpileModule(declaration.getFullText(ast), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
const injected = { ...m, sprite: () => ({ naturalWidth: 1536, naturalHeight: 1024 }), drawGroundShadow: () => {},
  drawTraversalAvatarV246: (g, _visual, _frame, _mounted, pass) => { g.events.push({ kind: 'body', pass }); return { selected: 1, ready: 1 }; } };
const render = new Function(...Object.keys(injected), compiledRenderer + '\nreturn drawTransportPoseV238;')(...Object.values(injected));
class Context {
  globalAlpha = .67; stack = []; events = []; links = []; path = [];
  save() { this.stack.push(this.globalAlpha); }
  restore() { this.globalAlpha = this.stack.pop(); }
  beginPath() { this.path = []; } moveTo(x, y) { this.path.push({ x, y }); } lineTo(x, y) { this.path.push({ x, y }); }
  closePath() {} clip() {} translate() {} scale() {} rotate() {}
  stroke() { this.links.push(this.path); }
  drawImage() { this.events.push({ kind: 'source' }); }
}

test('real renderer draws the passenger before restraints and links each adjusted foot to its unchanged source socket', () => {
  const appearance = { ...base, bodyMorphId: 'super', bodyBuildIdV180: 'colossal' };
  const visual = { appearance, armorId: 'berserker', weaponIds: ['wristblades'] };
  const g = new Context();
  render(g, { x: 100, y: 200 }, 'vehicle', 'hunt_deployment_skiff', 0, 1, { visual, speed: 100, distance: 137 });
  assert.deepEqual(g.events.map(event => event.kind === 'body' ? event.pass : event.kind), ['source', 'far', 'near', 'source', 'grip']);
  const art = m.traversalTransportArtV246('hunt_deployment_skiff', 'vehicle'), size = m.hunterWorldMorphologyV1(appearance);
  const geometry = m.traversalTransportGeometryV246(art, 1536, 1024, 0, 1, { x: 100, y: 200 });
  const pose = m.traversalMountedPoseV246(appearance, art, geometry, 100, 137, false, size.heightScale, size.widthScale);
  assert.equal(g.links.length, 4);
  for (const [index, name] of ['footFront', 'footBack'].entries()) {
    assert.deepEqual(g.links[index + 2][0], pose.supportFitV258.sourceFootrests[index]);
    assert.deepEqual(g.links[index + 2][1], pose.contacts[name]);
  }
  assert.equal(g.globalAlpha, .67); assert.equal(g.stack.length, 0);
});

test('missing stations do not paint a fictitious driver in the cargo cage or workshop', () => {
  for (const profile of source.remainingUncalibrated) {
    const catalogue = JSON.stringify(m.MOBILITY_CATALOGUE.find(entry => entry.id === profile.id));
    assert.equal(m.traversalTransportPilotVisibilityV252(profile.id, 'vehicle'), 'unresolved-station');
    assert.equal(m.traversalTransportPilotVisibilityV252(profile.id, 'mount'), 'visible');
    const g = new Context(), reports = [];
    render(g, { x: 100, y: 200 }, 'vehicle', profile.id, 0, 1,
      { visual: { appearance: base, armorId: 'berserker', weaponIds: ['wristblades'] }, speed: 100, distance: 137,
        report: (...args) => reports.push(args) });
    assert.deepEqual(g.events, [{ kind: 'source' }]);
    assert.deepEqual(reports, [[0, 0, 0, 'catalogue-preview:unresolved-station']]);
    assert.equal(JSON.stringify(m.MOBILITY_CATALOGUE.find(entry => entry.id === profile.id)), catalogue);
  }
});
