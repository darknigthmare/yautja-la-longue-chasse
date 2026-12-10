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
const source = JSON.parse(readFileSync(root + 'app/game/data/homeworldUtilityStationsV261.json', 'utf8'));
const built = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/homeworldUtilityStationsV261';
export {canopyAirborneV262,canopyGroundClearanceV262} from './app/game/systems/homeworldCanopyFlightModelV262';
export * from './app/game/homeworldUtilityFootplatesV262';
export {canopyIsCarriedV262,canopyPickupPointV262} from './app/game/systems/homeworldCanopyCarryModelV262';
export * from './app/game/canopyWingRasterV262';
export * from './app/game/homeworldTraversalRiderV246';
export * from './app/game/homeworldTraversalProfilesV252';
export * from './app/game/homeworldTraversalOccupantV253';
export * from './app/game/homeworldTraversalAvatarV246';
export * from './app/game/hunterWorldMorphologyV1';
export * from './app/game/userHunterVariants';
export * from './app/game/hunterRig';
export {defaultSave} from './app/game/save';
export {MOBILITY_CATALOGUE} from './app/game/systems/mobility/catalogue';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const base = m.defaultSave('2026-12-10T00:00:00.000Z').appearance;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('utility stations keep generated PNG identity, transparent space and measured visible contacts separate from legacy art', async () => {
  assert.equal(source.status, 'generated-unvalidated');
  for (const profile of source.profiles) {
    const bytes = readPublicAssetV252(root, profile.src);
    assert.equal(hash(bytes), profile.sourceSha256);
    assert.equal(hash(readFileSync(root + profile.sourcePath)), profile.sourceSha256);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], profile.sourceDimensions);
    let transparent = 0;
    for (let n = 3; n < data.length; n += 4) if (data[n] === 0) transparent++;
    assert.ok(transparent > info.width * info.height * .25, 'The sprite has real transparent space, not its former opaque backdrop');
    for (const [x, y] of [profile.station, ...profile.hands, ...profile.feet])
      assert.ok(data[(y * info.width + x) * 4 + 3] > 128, 'Every registered support lies on illustrated machinery');
    const candidate = m.traversalUtilityStationV261(profile.id, 'vehicle');
    assert.equal(candidate.art.src, profile.src);
    assert.equal(candidate.occupantLayers.role, 'pilot');
    assert.equal(candidate.art.adjustableHandgrips, true);
    assert.equal(candidate.art.adjustableFootrests, true);
    assert.equal(m.traversalTransportArtV246(profile.id, 'vehicle').src, profile.legacySrc);
    assert.equal(m.traversalTransportPilotVisibilityV252(profile.id, 'vehicle'), 'unresolved-station');
    assert.equal(m.traversalUtilityStationV261(profile.id, 'mount'), null);
  }
  for (const id of ['canopy_glider', 'hunt_deployment_skiff', 'tracker_drone_sled', 'unknown'])
    assert.equal(m.traversalUtilityStationV261(id, 'vehicle'), null, 'No passenger, drone or unrelated model gains a station');
});

test('new contacts activate only for a complete image with its exact decoded dimensions', () => {
  for (const profile of source.profiles) {
    const station = m.traversalUtilityStationV261(profile.id, 'vehicle');
    const image = { complete: true, naturalWidth: profile.sourceDimensions[0], naturalHeight: profile.sourceDimensions[1] };
    assert.equal(m.traversalUtilityImageReadyV261(station, image), true);
    assert.equal(m.traversalUtilityImageReadyV261(null, image), false);
    assert.equal(m.traversalUtilityImageReadyV261(station, null), false);
    for (const invalid of [{ ...image, complete: false }, { ...image, naturalWidth: 0 },
      { ...image, naturalHeight: 0 }, { ...image, naturalWidth: image.naturalWidth - 1 },
      { ...image, naturalHeight: image.naturalHeight + 1 }])
      assert.equal(m.traversalUtilityImageReadyV261(station, invalid), false);
  }
});

test('every bare body retains its bones and seat while the illustrated adjustable supports fit its own reach', () => {
  const actors = [
    ...['classic', 'elder', 'super', 'feral', 'huntress', 'young'].flatMap(bodyMorphId =>
      ['balanced', 'lean', 'powerful', 'colossal'].map(bodyBuildIdV180 => ({ id: `${bodyMorphId}-${bodyBuildIdV180}`,
        appearance: { ...base, bodyMorphId, bodyBuildIdV180 } }))),
    ...m.USER_HUNTER_VARIANTS.map(variant => ({ id: variant.id, appearance: m.selectUserHunterVariant(base, variant.id) })),
  ];
  let configurations = 0, worstContactError = 0, maximumGripAdjustmentAtZoom1 = 0, maximumFootAdjustmentAtZoom1 = 0;
  for (const registration of source.profiles) {
    const station = m.traversalUtilityStationV261(registration.id, 'vehicle'), art = station.art;
    const immutable = JSON.stringify(station), catalogue = JSON.stringify(m.MOBILITY_CATALOGUE);
    for (const actor of actors) {
      const saved = JSON.stringify(actor.appearance), appearance = m.traversalInspectionAppearanceV260(actor.appearance);
      const size = m.hunterWorldMorphologyV1(appearance);
      const bind = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 }));
      for (const heading of [0, Math.PI]) for (const speed of [0, 100, 200]) for (const zoom of [.6, 1, 1.8]) {
        const geometry = m.traversalTransportGeometryV246(art, ...registration.sourceDimensions, heading, zoom, { x: 100, y: 200 });
        const pose = m.traversalMountedPoseV246(appearance, art, geometry, speed, 137, false, size.heightScale, size.widthScale);
        const error = Math.max(...Object.values(pose.contactError));
        assert.ok(error < .00002, `${registration.id}/${actor.id}/${heading}/${zoom}: true contact error ${error}`);
        assert.ok(distance(pose.contacts.saddle, geometry.point(art.saddle)) < 1e-8, 'The pelvis stays on the same illustrated cushion');
        for (const bone of ['armBackLower', 'armFrontLower', 'handBack', 'handFront', 'legBackLower', 'legFrontLower', 'footBack', 'footFront'])
          assert.ok(Math.abs(Math.hypot(pose.frame.localMatrices[bone].e, pose.frame.localMatrices[bone].f)
            - Math.hypot(bind.localMatrices[bone].e, bind.localMatrices[bone].f)) < 1e-8, 'No anatomical segment is stretched');
        assert.deepEqual(pose.gripFitV260.sourceHandgrips, art.hands.map(p => geometry.point(p)));
        assert.deepEqual(pose.supportFitV258.sourceFootrests, art.feet.map(p => geometry.point(p)));
        for (const [index, key] of ['handFront', 'handBack'].entries())
          assert.ok(distance(pose.gripFitV260.fittedHandgrips[index], pose.contacts[key]) < .00002);
        for (const [index, key] of ['footFront', 'footBack'].entries())
          assert.ok(distance(pose.supportFitV258.fittedFootrests[index], pose.contacts[key]) < 1e-8);
        configurations++; worstContactError = Math.max(worstContactError, error);
        maximumGripAdjustmentAtZoom1 = Math.max(maximumGripAdjustmentAtZoom1, pose.gripFitV260.maximumAdjustment / zoom);
        maximumFootAdjustmentAtZoom1 = Math.max(maximumFootAdjustmentAtZoom1,
          ...pose.supportFitV258.fittedFootrests.map((p, index) => distance(p, pose.supportFitV258.requestedFootrests[index]) / zoom));
      }
      assert.equal(JSON.stringify(actor.appearance), saved, 'Bare inspection leaves the save appearance intact');
    }
    assert.equal(JSON.stringify(station), immutable);
    assert.equal(JSON.stringify(m.MOBILITY_CATALOGUE), catalogue, 'The station does not grant ownership or change its crew/abilities');
  }
  assert.equal(configurations, source.profiles.length * actors.length * 18);
  console.log(JSON.stringify({ configurations, appearances: actors.length, worstContactError,
    maximumGripAdjustmentAtZoom1, maximumFootAdjustmentAtZoom1 }));
});

const rendererFile = readFileSync(root + 'app/game/homeworldTraversalRendererV231.ts', 'utf8');
const ast = ts.createSourceFile('renderer.ts', rendererFile, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const declaration = name => ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === name);
const variable = name => ast.statements.find(node => ts.isVariableStatement(node)
  && node.declarationList.declarations.some(declaration => ts.isIdentifier(declaration.name) && declaration.name.text === name));
const nodes = [declaration('drawTransportPoseV238'), declaration('drawTraversalWorldV231'),
  ...['canopyPresentationsV260', 'inBounds', 'usesRoadNetworkV237', 'parkedTransportForV238'].map(variable)];
assert.ok(nodes.every(Boolean));
const compiledRenderer = ts.transpileModule(nodes.map(node => node.getFullText(ast)).join('\n'),
  { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
class Context {
  globalAlpha = 1; events = []; links = []; path = []; stack = [];
  constructor() { this.canvas = { width: 800, height: 600, dataset: {}, getContext: () => this }; }
  save() { this.stack.push(this.globalAlpha); } restore() { this.globalAlpha = this.stack.pop(); }
  beginPath() { this.path = []; } moveTo(x, y) { this.path.push({ x, y }); } lineTo(x, y) { this.path.push({ x, y }); }
  closePath() {} clip() {} translate() {} scale() {} rotate() {} ellipse() {} setLineDash() {}
  stroke() { this.links.push(this.path); }
  drawImage(image) { this.events.push({ kind: 'source', src: image.src }); }
}
function renderFixture(imageState) {
  const globals = { exports: {}, ...m,
    // This historical fixture owns the V261 station sheet only. V262 mechanics have their own integration recipe.
    sprite: src => src.includes('/utility-v262/') ? null : src.includes('/utility-v261/') ? imageState && { src, ...imageState }
      : { src, complete: true, naturalWidth: 1536, naturalHeight: 1024 },
    drawGroundShadow: () => {}, label: () => {},
    drawTraversalAvatarV246: (context, _visual, _frame, _mounted, pass) => {
      context.events.push({ kind: 'body', pass }); return { selected: 1, ready: 1 };
    },
    activeInstanceZoneV241: () => ({ id: 'utility-fixture', kind: 'elite-wilds' }),
    eliteZoneV242: id => ({ id, region: 'pillar-jungle' }),
    createEliteProjectionV242: () => ({ bounds: { x: -1000, y: -1000, width: 2000, height: 2000 } }),
    traversalMobilityActionV238: () => ({ available: true, action: 'dismount' }),
    instanceAssetsStateV241: () => ({ status: 'ready' }),
    drawEliteWorldV242: (canvas, _state, _zone, _instanceOptions, _options, drawPlayer) =>
      drawPlayer(canvas.getContext('2d'), { x: 400, y: 400 }, 1),
  };
  return new Function(...Object.keys(globals), compiledRenderer
    + '\nreturn {transport:drawTransportPoseV238,world:drawTraversalWorldV231};')(...Object.values(globals));
}

test('real renderer switches source, occupant occlusion and owner diagnostics together, with an intact old-art fallback', () => {
  for (const profile of source.profiles) {
    const visual = { appearance: base, armorId: 'berserker', weaponIds: ['wristblades'], inspectionHideEquipmentV260: true };
    const state = { worldVersion: 231, roadNetworkVersion: 237, traversalMobilityVersion: 238,
      modelId: profile.id, mode: 'vehicle', isMount: false, tick: 0, x: 120, y: 120,
      heading: 0, speed: 0, distance: 0, elevation: 0, instancesV241: {}, mobilityV238: { parked: null } };
    const before = JSON.stringify(state), appearanceBefore = JSON.stringify(visual);
    const complete = { complete: true, naturalWidth: profile.sourceDimensions[0], naturalHeight: profile.sourceDimensions[1] };
    for (const image of [null, { ...complete, complete: false }, { ...complete, naturalWidth: 1 }, complete]) {
      const fixture = renderFixture(image), ready = image === complete, context = new Context();
      fixture.world(context.canvas, state, { playerVisualV246: visual, reducedMotion: true });
      assert.equal(context.canvas.dataset.riderVisibilityV252, ready ? 'visible' : 'unresolved-station');
      assert.equal(context.canvas.dataset.mountedRiderV246, String(ready));
      assert.equal(context.canvas.dataset.utilityStationV261, ready ? 'illustrated-station' : 'legacy-unresolved-station');
      assert.equal(context.canvas.dataset.riderCalibrationV246, ready ? 'profile-sockets' : 'catalogue-preview:unresolved-station');
      assert.ok(context.events.filter(event => event.kind === 'source').every(event => event.src === (ready ? profile.src : profile.legacySrc)));
      assert.deepEqual(context.events.filter(event => event.kind === 'body').map(event => event.pass), ready ? ['far', 'near', 'grip'] : []);
      assert.equal(context.stack.length, 0); assert.equal(context.globalAlpha, 1);
      if (ready) {
        assert.deepEqual(context.events.map(event => event.kind === 'body' ? event.pass : event.kind), ['source', 'far', 'near', 'source', 'grip']);
        assert.equal(context.links.length, 4, 'All four visible command/rest links reach the posed character');
      } else {
        assert.deepEqual(context.events, [{ kind: 'source', src: profile.legacySrc }]);
        assert.deepEqual(context.links, [], 'Old cargo/workshop art never receives invented support lines');
      }
      const parked = new Context();
      fixture.transport(parked, { x: 100, y: 200 }, 'vehicle', profile.id, 0, 1);
      assert.deepEqual(parked.events, [{ kind: 'source', src: ready ? profile.src : profile.legacySrc }]);
    }
    assert.equal(JSON.stringify(state), before);
    assert.equal(JSON.stringify(visual), appearanceBefore);
  }
});
