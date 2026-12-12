import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, stop } from 'esbuild';
import sharp from 'sharp';
import ts from 'typescript';

sharp.concurrency(1); sharp.cache(false);

const root = fileURLToPath(new URL('../', import.meta.url));
const source = JSON.parse(readFileSync(root + 'app/game/data/homeworldUtilityFootplatesV262.json', 'utf8'));
const stations = JSON.parse(readFileSync(root + 'app/game/data/homeworldUtilityStationsV261.json', 'utf8'));
const saveAst = ts.createSourceFile('save.ts', readFileSync(root + 'app/game/save.ts', 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const defaultAppearance = saveAst.statements.find(node => ts.isVariableStatement(node)
  && node.declarationList.declarations.some(declaration => declaration.name.getText(saveAst) === 'DEFAULT_HUNTER_APPEARANCE'));
assert.ok(defaultAppearance);
// Numeric and call-order checks do not need the painting modules. Extract the actual
// inspection function and its set declaration instead of loading the entire avatar renderer.
const avatarAst = ts.createSourceFile('avatar.ts', readFileSync(root + 'app/game/homeworldTraversalAvatarV246.ts', 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const inspectionSet = avatarAst.statements.find(node => ts.isVariableStatement(node)
  && node.declarationList.declarations.some(declaration => declaration.name.getText(avatarAst) === 'INSPECTION_ANATOMY_SLOTS_V260'));
const inspectionFunction = avatarAst.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'traversalInspectionAppearanceV260');
assert.ok(inspectionSet); assert.ok(inspectionFunction);
const bundleDirectory = mkdtempSync(join(tmpdir(), 'utility-footplates-v262-'));
const bundlePath = join(bundleDirectory, 'fixture.cjs');
await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
import {DEFAULT_CHROMATICS_V113} from './app/game/hunterChromaticsV113';
import {USER_HUNTER_BODY_SLOTS,USER_HUNTER_EQUIPMENT_SLOTS} from './app/game/userHunterVariants';
export * from './app/game/homeworldUtilityFootplatesV262';
export * from './app/game/homeworldUtilityStationsV261';
export * from './app/game/homeworldTraversalRiderV246';
export * from './app/game/homeworldTraversalProfilesV252';
export * from './app/game/homeworldTraversalOccupantV253';
export * from './app/game/hunterWorldMorphologyV1';
export * from './app/game/userHunterVariants';
export * from './app/game/hunterRig';
${inspectionSet.getText(avatarAst)}
${inspectionFunction.getText(avatarAst)}
export ${defaultAppearance.declarationList.getText(saveAst)};
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', minify: true, outfile: bundlePath, logLevel: 'silent' });
stop();
const m = createRequire(import.meta.url)(bundlePath);
rmSync(bundleDirectory, { recursive: true, force: true });
const base = { ...m.DEFAULT_HUNTER_APPEARANCE };
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

await test('native utility surfaces retain their master identity while new floor and mechanism sources remain explicit', async () => {
  assert.equal(source.status, 'generated-unvalidated');
  for (const rig of source.profiles) {
    const station = stations.profiles.find(item => item.id === rig.id);
    assert.equal(rig.source, station.src); assert.equal(rig.sourceSha256, station.sourceSha256);
    assert.equal(sha(readFileSync(root + station.sourcePath)), rig.sourceSha256);
    assert.equal(sha(readFileSync(root + 'public' + rig.source)), rig.sourceSha256);
    const floor = readFileSync(root + rig.floorSourcePath);
    assert.equal(sha(floor), rig.floorSha256);
    assert.equal(sha(readFileSync(root + 'public' + rig.floor)), rig.floorSha256);
    const decoded = await sharp(floor).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([decoded.info.width, decoded.info.height], rig.dimensions);
    for (const [index, plate] of rig.plates.entries()) {
      assert.deepEqual(plate.sourceContact, station.feet[index]);
      assert.equal(plate.supports.length, 2);
      for (const polygon of [plate.surface, plate.rim, ...plate.removedBrackets]) {
        assert.ok(polygon.length >= 3);
        for (const [x, y] of polygon) {
          assert.ok(x > 0 && x < 1536 && y > 0 && y < 1024);
          assert.ok(decoded.data[(Math.round(y) * 1536 + Math.round(x)) * 4 + 3] > 200,
            'Declared footprint vertices are opaque; placement on the interior floor is separately reviewed visually');
        }
      }
    }
    assert.equal(m.traversalUtilityFootplatesV262(rig.id, 'mount'), null);
  }
  assert.equal(m.traversalUtilityFootplatesV262('canopy_glider', 'vehicle'), null);
  assert.equal(m.traversalUtilityFootplatesV262('hunt_deployment_skiff', 'vehicle'), null);
  const actuator = readFileSync(root + source.actuator.sourcePath);
  assert.equal(sha(actuator), source.actuator.sha256);
  assert.equal(sha(readFileSync(root + 'public' + source.actuator.src)), source.actuator.sha256);
  const info = await sharp(actuator).metadata();
  assert.deepEqual([info.width, info.height], source.actuator.dimensions);
});
global.gc?.();

await test('all auxiliary pieces must be complete before a native footprint can change', () => {
  const good = { complete: true, naturalWidth: 1536, naturalHeight: 1024 };
  const bad = [null, { ...good, complete: false }, { ...good, naturalWidth: 0 }, { ...good, naturalHeight: 1023 }];
  for (const rig of source.profiles) {
    assert.equal(m.utilityFootplateSourcesReadyV262(rig, good, good, good), true);
    for (const image of bad) for (const index of [0, 1, 2]) {
      const inputs = [good, good, good]; inputs[index] = image;
      assert.equal(m.utilityFootplateSourcesReadyV262(rig, ...inputs), false);
    }
  }
  assert.equal(m.utilityFootplateSourcesReadyV262(null, good, good, good), false);
});

const actors = [
  ...['classic', 'elder', 'super', 'feral', 'huntress', 'young'].flatMap(bodyMorphId =>
    ['balanced', 'lean', 'powerful', 'colossal'].map(bodyBuildIdV180 => ({ id: `${bodyMorphId}-${bodyBuildIdV180}`,
      appearance: { ...base, bodyMorphId, bodyBuildIdV180 } }))),
  ...m.USER_HUNTER_VARIANTS.map(variant => ({ id: variant.id, appearance: m.selectUserHunterVariant(base, variant.id) })),
];

await test('full bare-body matrix moves each physical utility plate rigidly to its own sole without changing anatomy or saves', async () => {
  let configurations = 0, maximumWorldDisplacementAtZoom1 = 0, maximumContactError = 0;
  const worst = {};
  for (const rig of source.profiles) {
    console.log(JSON.stringify({ matrix: 'starting-utility', model: rig.id, completedConfigurations: configurations }));
    const station = m.traversalUtilityStationV261(rig.id, 'vehicle'), art = station.art;
    const unchanged = JSON.stringify({ rig, station });
    for (const actor of actors) {
      const saved = JSON.stringify(actor.appearance), appearance = m.traversalInspectionAppearanceV260(actor.appearance);
      const size = m.hunterWorldMorphologyV1(appearance);
      const bind = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 }));
      for (const heading of [0, Math.PI]) for (const speed of [0, 100, 200]) for (const zoom of [.6, 1, 1.8]) {
        const geometry = m.traversalTransportGeometryV246(art, ...rig.dimensions, heading, zoom, { x: 100, y: 200 });
        const mounted = m.traversalMountedPoseV246(appearance, art, geometry, speed, 137, false, size.heightScale, size.widthScale);
        const before = JSON.stringify(mounted), plan = m.utilityFootplatePoseV262(rig, geometry, mounted.contacts);
        assert.ok(plan);
        for (const unit of plan.units) {
          const world = geometry.point({ x: unit.targetContact.x / 1536, y: unit.targetContact.y / 1024 });
          assert.ok(distance(world, mounted.contacts[unit.plate.contact]) < 1e-8, 'The physical surface, not a decorative line, reaches the sole');
          for (let index = 0; index < unit.plate.surface.length; index++) {
            const p = unit.plate.surface[index], next = unit.plate.surface[(index + 1) % unit.plate.surface.length];
            const a = { x: p[0] + unit.delta.x, y: p[1] + unit.delta.y };
            const b = { x: next[0] + unit.delta.x, y: next[1] + unit.delta.y };
            assert.ok(Math.abs(distance(a, b) - Math.hypot(p[0] - next[0], p[1] - next[1])) < 1e-9, 'Plate edges never stretch');
          }
          const movement = unit.displacement / zoom;
          maximumWorldDisplacementAtZoom1 = Math.max(maximumWorldDisplacementAtZoom1, movement);
          if (!worst[rig.id] || movement > worst[rig.id].movement) worst[rig.id] = { actor: actor.id, contact: unit.plate.contact, movement, heading, speed, zoom };
        }
        for (const bone of ['armBackLower', 'armFrontLower', 'handBack', 'handFront', 'legBackLower', 'legFrontLower', 'footBack', 'footFront'])
          assert.ok(Math.abs(Math.hypot(mounted.frame.localMatrices[bone].e, mounted.frame.localMatrices[bone].f)
            - Math.hypot(bind.localMatrices[bone].e, bind.localMatrices[bone].f)) < 1e-8);
        assert.ok(distance(mounted.contacts.saddle, geometry.point(art.saddle)) < 1e-8);
        assert.deepEqual(mounted.supportFitV258.sourceFootrests, art.feet.map(point => geometry.point(point)));
        assert.ok(Math.max(...Object.values(mounted.contactError)) < .00002);
        assert.equal(JSON.stringify(mounted), before, 'Mechanical presentation never changes the body solution or diagnostics');
        maximumContactError = Math.max(maximumContactError, ...Object.values(mounted.contactError)); configurations++;
      }
      assert.equal(JSON.stringify(actor.appearance), saved);
      await new Promise(resolve => setImmediate(resolve));
      global.gc?.();
    }
    assert.equal(JSON.stringify({ rig, station }), unchanged);
  }
  assert.equal(configurations, 5778);
  console.log(JSON.stringify({ configurations, appearances: actors.length, maximumWorldDisplacementAtZoom1, maximumContactError, worst }));
});

const renderer = readFileSync(root + 'app/game/homeworldTraversalRendererV231.ts', 'utf8');
const ast = ts.createSourceFile('renderer.ts', renderer, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const drawNode = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'drawTransportPoseV238');
assert.ok(drawNode);
const drawCode = ts.transpileModule(drawNode.getText(ast), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;

function fixture(model, missing, occupied = true) {
  const rig = source.profiles.find(item => item.id === model), events = [], reports = [], stack = [];
  const context = { canvas: { dataset: {} }, globalAlpha: 1, globalCompositeOperation: 'source-over',
    save() { stack.push([this.globalAlpha, this.globalCompositeOperation]); },
    restore() { [this.globalAlpha, this.globalCompositeOperation] = stack.pop(); },
    drawImage(image) { events.push(['image', image.src, this.globalCompositeOperation]); },
    clip(rule) { events.push(['clip', rule]); }, stroke() { events.push(['line']); },
  };
  for (const key of ['transform', 'translate', 'scale', 'rotate', 'beginPath', 'moveTo', 'lineTo', 'closePath', 'rect']) context[key] = () => {};
  const image = src => {
    if (missing === 'master' && src === rig.source || missing === 'floor' && src === rig.floor
      || missing === 'actuator' && src === source.actuator.src) return null;
    return { src, complete: true, naturalWidth: 1536, naturalHeight: missing === 'floor-dimensions' && src === rig.floor ? 1023 : 1024 };
  };
  const globals = { ...m, sprite: image, drawGroundShadow() {},
    drawTraversalAvatarV246(_g, _visual, _frame, _mounted, pass) { events.push(['body', pass]); return { selected: 1, ready: 1 }; },
    drawUtilityFootplatePassV262(...args) { events.push(['pieces', args.at(-1)]); return m.drawUtilityFootplatePassV262(...args); },
  };
  const draw = new Function(...Object.keys(globals), drawCode + '\nreturn drawTransportPoseV238;')(...Object.values(globals));
  const appearance = m.selectUserHunterVariant(base, 'series03-bone-crown-lineart'), saved = JSON.stringify(appearance);
  const visual = { appearance, armorId: 'berserker', weaponIds: ['wristblades', 'plasma-caster'], inspectionHideEquipmentV260: true };
  draw(context, { x: 400, y: 400 }, 'vehicle', model, Math.PI, 1,
    occupied ? { visual, speed: 0, distance: 137, report: (...args) => reports.push(args) } : undefined);
  assert.equal(stack.length, 0); assert.equal(context.globalCompositeOperation, 'source-over'); assert.equal(context.globalAlpha, 1);
  assert.equal(JSON.stringify(appearance), saved);
  return { events, reports, dataset: context.canvas.dataset };
}

await test('actual renderer replaces foot links with far and near articulated surface passes and preserves atomic fallbacks', () => {
  for (const rig of source.profiles) {
    const live = fixture(rig.id);
    assert.equal(live.dataset.utilityFootplatesV262, 'articulated-source-pieces');
    assert.deepEqual(live.events.filter(e => ['body', 'pieces'].includes(e[0])), [
      ['pieces', 'far'], ['body', 'far'], ['pieces', 'far-rim'], ['pieces', 'near'], ['body', 'near'], ['pieces', 'near-rim'], ['body', 'grip'],
    ]);
    assert.equal(live.events.filter(e => e[0] === 'line').length, 2, 'Only the hand links remain; feet use physical surfaces and illustrated actuators');
    for (const missing of ['floor', 'actuator', 'floor-dimensions']) {
      const fallback = fixture(rig.id, missing);
      assert.equal(fallback.dataset.utilityFootplatesV262, 'static-v261-missing-floor-or-actuator');
      assert.equal(fallback.events.filter(e => e[0] === 'pieces').length, 0);
      assert.ok(fallback.events.filter(e => e[0] === 'image').every(e => e[1] === rig.source));
      assert.equal(fallback.events.filter(e => e[0] === 'line').length, 4);
    }
    const absent = fixture(rig.id, 'master');
    assert.equal(absent.dataset.utilityStationV261, 'legacy-unresolved-station');
    assert.equal(absent.dataset.utilityFootplatesV262, '');
    assert.equal(absent.events.filter(e => e[0] === 'pieces' || e[0] === 'body').length, 0);
    const parked = fixture(rig.id, undefined, false);
    assert.equal(parked.dataset.utilityFootplatesV262, 'source-rest');
    assert.deepEqual(parked.events.filter(e => e[0] === 'image'), [['image', rig.source, 'source-over']]);
  }
});
