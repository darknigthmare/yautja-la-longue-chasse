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
const source = JSON.parse(readFileSync(root + 'app/game/data/homeworldTraversalProfilesV254.json', 'utf8'));
const briefs = JSON.parse(readFileSync(root + 'production/freeroam-continuation-v254/driver-stations/art-edit-briefs.json', 'utf8'));
const built = await build({ stdin: { resolveDir: root, loader: 'ts', contents: `
export * from './app/game/homeworldTraversalRiderV246';
export * from './app/game/homeworldTraversalProfilesV252';
export * from './app/game/homeworldTraversalOccupantV253';
export * from './app/game/homeworldTraversalStationsV254';
export * from './app/game/hunterWorldMorphologyV1';
export * from './app/game/userHunterVariants';
export * from './app/game/hunterRig';
export {MOBILITY_CATALOGUE} from './app/game/systems/mobility/catalogue';
export {defaultSave} from './app/game/save';
` }, bundle: true, packages: 'external', platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const loaded = { exports: {} };
new Function('require', 'module', 'exports', built.outputFiles[0].text)(createRequire(import.meta.url), loaded, loaded.exports);
const m = loaded.exports;
const base = m.defaultSave('2026-12-09T00:00:00.000Z').appearance;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const inside = (p, polygon) => polygon.reduce((hit, a, i) => {
  const b = polygon[(i + 1) % polygon.length];
  return ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) ? !hit : hit;
}, false);

test('five station revisions have real separate PNGs while all original art, crew and acquisition contracts survive', async () => {
  assert.deepEqual(source.profiles.map(p => p.id).sort(), briefs.edits.map(p => p.id).sort());
  assert.equal(source.artStatus, 'generated-unvalidated');
  for (const profile of source.profiles) {
    const brief = briefs.edits.find(item => item.id === profile.id);
    assert.equal(profile.previousSrc, brief.source);
    assert.equal(profile.previousSha256, brief.sourceSha256);
    assert.notEqual(profile.src, profile.previousSrc, 'Original source is never overwritten by a generated edit');
    assert.equal(sha(readPublicAssetV252(root, profile.previousSrc)), profile.previousSha256, profile.id + ': original PNG retained byte-for-byte');
    for (const draft of profile.supersededGenerated ?? []) {
      assert.notEqual(draft.src, profile.src);
      assert.equal(sha(readPublicAssetV252(root, draft.src)), draft.sourceSha256, profile.id + ': superseded generated evidence retained byte-for-byte');
      assert.ok(draft.reason.length > 50);
    }
    const bytes = readPublicAssetV252(root, profile.src);
    assert.equal(sha(bytes), profile.sourceSha256);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], profile.sourceDimensions);
    let visible = 0, clear = 0;
    for (let i = 3; i < data.length; i += 4) { visible += data[i] > 128 ? 1 : 0; clear += data[i] === 0 ? 1 : 0; }
    assert.ok(visible > 10000 && clear > 10000, profile.id + ': actual visible art and transparent background');
    for (const [x, y] of [profile.station, ...profile.hands, ...profile.feet]) {
      assert.ok(Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < info.width && y < info.height);
      assert.ok(data[(y * info.width + x) * 4 + 3] > 128, profile.id + ': measured support lies on real source pixels');
    }
    const definition = m.MOBILITY_CATALOGUE.find(item => item.id === profile.id);
    assert.equal(definition.crew, brief.crewContract);
    assert.equal(definition.previewPath, profile.previousSrc, 'Catalogue source identity is retained');
    assert.equal(definition.shopEnabled, false);
    assert.equal(definition.artValidated, false);
    assert.equal(definition.canonValidated, false);
    assert.equal(m.traversalTransportArtV246(profile.id, 'vehicle').src, profile.src);
    assert.equal(m.traversalTransportArtV246(profile.id, 'vehicle').calibration, 'profile-sockets');
    assert.equal(m.traversalStationLayersV254(profile.id, 'vehicle').role, 'pilot');
    assert.equal(m.traversalStationProfileV254(profile.id, 'mount'), null);
    assert.equal(m.traversalStationLayersV254(profile.id, 'mount'), null);
  }
  assert.equal(m.traversalStationProfileV254('unknown-model', 'vehicle'), null);
  assert.equal(m.traversalStationProfileV254('escape_orb', 'vehicle'), null);
  assert.equal(m.traversalStationLayersV254('arbiter_command_chariot', 'vehicle'), null);
});

test('revised helms and harness preserve each anatomy, pelvis support and source-contact diagnostics in both directions', () => {
  const actors = [
    ...['classic', 'elder', 'super', 'feral', 'huntress', 'young'].flatMap(bodyMorphId =>
      ['balanced', 'lean', 'colossal'].map(bodyBuildIdV180 => ({ id: `${bodyMorphId}-${bodyBuildIdV180}`, appearance: { ...base, bodyMorphId, bodyBuildIdV180 } }))),
    ...m.USER_HUNTER_VARIANTS.map(variant => ({ id: variant.id, appearance: m.selectUserHunterVariant(base, variant.id) })),
  ];
  let configurations = 0, worstFootError = 0, worstHandError = 0, worstHandCase = null;
  assert.equal(source.profiles.length, 5, 'All five intended revisions must be present before this recipe can pass');
  for (const profile of source.profiles) for (const { id, appearance } of actors) {
    const before = JSON.stringify(appearance), size = m.hunterWorldMorphologyV1(appearance);
    const art = m.traversalTransportArtV246(profile.id, 'vehicle');
    const bind = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 }));
    for (const heading of [0, Math.PI]) for (const speed of [0, 100, 200]) {
      const geometry = m.traversalTransportGeometryV246(art, ...profile.sourceDimensions, heading, 1, { x: 100, y: 200 });
      const pose = m.traversalMountedPoseV246(appearance, art, geometry, speed, 137, false, size.heightScale, size.widthScale);
      const seat = geometry.point(art.saddle);
      assert.ok(Math.hypot(pose.contacts.saddle.x - seat.x, pose.contacts.saddle.y - seat.y) < 1e-8, `${profile.id}/${id}: pelvis stays on authored support`);
      for (const bone of ['armBackLower', 'armFrontLower', 'handBack', 'handFront', 'legBackLower', 'legFrontLower', 'footBack', 'footFront'])
        assert.ok(Math.abs(Math.hypot(pose.frame.localMatrices[bone].e, pose.frame.localMatrices[bone].f)
          - Math.hypot(bind.localMatrices[bone].e, bind.localMatrices[bone].f)) < 1e-8, `${id}/${bone}: no limb stretch`);
      const footError = Math.max(pose.contactError.footBack, pose.contactError.footFront);
      const handError = Math.max(pose.contactError.handBack, pose.contactError.handFront);
      assert.ok(footError < .01, `${profile.id}/${id}: foot error ${footError}`);
      assert.ok(handError < 1e-5, `${profile.id}/${id}: both source hand contacts must close; gap ${handError}`);
      assert.ok(pose.armSolve.fits <= 2 && pose.armSolve.reachEvaluations <= 61, `${profile.id}/${id}: bounded contact work`);
      for (const polygon of art.foreground)
        assert.equal(inside(pose.frame.anchors.maskCenter, polygon.map(point => geometry.point(point))), false,
          `${profile.id}/${id}: no authored foreground console, wing or crane crosses the face centre`);
      if (handError > worstHandError) worstHandCase = { modelId: profile.id, appearanceId: id, heading, speed, distance: 137, errors: pose.contactError };
      configurations++; worstFootError = Math.max(worstFootError, footError); worstHandError = Math.max(worstHandError, handError);
    }
    assert.equal(JSON.stringify(appearance), before, 'Station fitting does not alter a saved appearance');
  }
  assert.equal(configurations, source.profiles.length * actors.length * 6);
  console.log(JSON.stringify({ configurations, appearances: actors.length, worstFootError, worstHandError, worstHandCase }));
});

const rendererFile = readFileSync(root + 'app/game/homeworldTraversalRendererV231.ts', 'utf8');
const ast = ts.createSourceFile('renderer.ts', rendererFile, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const declaration = ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === 'drawTransportPoseV238');
assert.ok(declaration, 'Test executes the actual production render function');
const compiledRenderer = ts.transpileModule(declaration.getFullText(ast), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
const injected = {
  ...m, sprite: () => ({ naturalWidth: 1536, naturalHeight: 1024 }),
  drawGroundShadow: () => {},
  drawTraversalAvatarV246: (g, _visual, _frame, _mounted, pass) => { g.events.push({ kind: 'body', pass, clips: g.clips.slice(), alpha: g.globalAlpha }); return { selected: 1, ready: 1 }; },
};
const render = new Function(...Object.keys(injected), compiledRenderer + '\nreturn drawTransportPoseV238;')(...Object.values(injected));
class Context {
  globalAlpha = .67; clips = []; stack = []; events = []; path = [];
  save() { this.stack.push({ alpha: this.globalAlpha, clips: this.clips.slice() }); }
  restore() { const state = this.stack.pop(); assert.ok(state); this.globalAlpha = state.alpha; this.clips = state.clips; }
  beginPath() { this.path = []; }
  moveTo(x, y) { this.path.push([x, y]); }
  lineTo(x, y) { this.path.push([x, y]); }
  closePath() {}
  clip() { this.clips = [...this.clips, this.path.slice()]; }
  translate() {} scale() {} rotate() {} stroke() {}
  drawImage() { this.events.push({ kind: 'source', clips: this.clips.slice(), alpha: this.globalAlpha }); }
}
const visual = { appearance: base, armorId: 'berserker', weaponIds: ['wristblades'] };

test('actual renderer uses revised open-station layering and leaves parked art free of phantom riders', () => {
  assert.equal(source.profiles.length, 5);
  for (const profile of source.profiles) for (const heading of [0, Math.PI]) {
    const g = new Context(), before = JSON.stringify(visual);
    render(g, { x: 100, y: 200 }, 'vehicle', profile.id, heading, 2, { visual, speed: 90, distance: 137 });
    assert.equal(g.events[0].kind, 'source', profile.id + ': station backrest and suspension sit behind both body passes');
    const bodies = g.events.filter(event => event.kind === 'body');
    assert.deepEqual(bodies.map(event => event.pass), ['far', 'near', 'grip']);
    assert.ok(bodies.every(event => event.alpha === .67));
    assert.equal(g.globalAlpha, .67); assert.equal(g.stack.length, 0); assert.deepEqual(g.clips, []);
    assert.equal(JSON.stringify(visual), before);
    const parked = new Context(); render(parked, { x: 100, y: 200 }, 'vehicle', profile.id, heading, 2);
    assert.equal(parked.events.length, 1); assert.equal(parked.events[0].kind, 'source');
  }
  for (const id of ['war_skiff', 'tracker_drone_sled']) {
    const g = new Context(); render(g, { x: 100, y: 200 }, 'vehicle', id, Math.PI, 1, { visual, speed: 90, distance: 137 });
    assert.equal(g.events.length, 1); assert.equal(g.events[0].kind, 'source');
  }
});
