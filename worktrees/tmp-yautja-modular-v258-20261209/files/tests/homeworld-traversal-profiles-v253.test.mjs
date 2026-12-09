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
const source = JSON.parse(readFileSync(root + 'app/game/data/homeworldTraversalProfilesV253.json', 'utf8'));
const prior = JSON.parse(readFileSync(root + 'app/game/data/homeworldTraversalProfilesV252.json', 'utf8'));
const revisions = JSON.parse(readFileSync(root + 'app/game/data/homeworldTraversalProfilesV254.json', 'utf8'));
const inside = (p, polygon) => polygon.reduce((hit, a, i) => {
  const b = polygon[(i + 1) % polygon.length];
  return ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) ? !hit : hit;
}, false);

test('V253 source images, roles and historical unresolved records survive later separate station revisions', async () => {
  assert.deepEqual(source.profiles.map(p => [p.id, p.role]), [
    ['canopy_glider', 'pilot'], ['escape_orb', 'occupant'], ['arbiter_command_chariot', 'authority'],
  ]);
  assert.equal(source.remainingUncalibrated.length, 4);
  assert.deepEqual([...source.profiles, ...source.remainingUncalibrated].map(p => p.id).sort(),
    prior.vehicleSourceReview.filter(p => p.status === 'deferred' && p.pilotVisibility === 'visible').map(p => p.id).sort());
  for (const profile of [...source.profiles, ...source.remainingUncalibrated]) {
    const bytes = readPublicAssetV252(root, profile.src);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), profile.sourceSha256);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], [1536, 1024]);
    let visible = 0, clear = 0;
    for (let i = 3; i < data.length; i += 4) { visible += data[i] > 128 ? 1 : 0; clear += data[i] === 0 ? 1 : 0; }
    assert.ok(visible > 10000 && clear > 10000, profile.id + ': nonempty source and real transparency');
    const art = m.traversalTransportArtV246(profile.id, 'vehicle');
    const revision = revisions.profiles.find(item => item.id === profile.id);
    assert.equal(art.src, revision?.src ?? profile.src);
    assert.equal(art.calibration, profile.station || revision ? 'profile-sockets' : 'catalogue-preview');
    if (revision) { assert.equal(revision.previousSrc, profile.src); assert.equal(revision.previousSha256, profile.sourceSha256); }
    if (profile.station) {
      assert.deepEqual(profile.sourceDimensions, [info.width, info.height]);
      for (const [x, y] of [profile.station, ...profile.hands, ...profile.feet])
        assert.ok(data[(y * info.width + x) * 4 + 3] > 128, profile.id + ': measured contact has visible source pixels');
    } else assert.ok(profile.reason.length > 100, 'The unresolved driver is explained, not assigned to a cargo/passenger role');
  }
  assert.match(source.profiles[0].notes, /ne prétend pas produire le harnais suspendu/);
  assert.equal(m.MOBILITY_CATALOGUE.find(p => p.id === 'arbiter_command_chariot').shopEnabled, false);
  assert.match(m.MOBILITY_CATALOGUE.find(p => p.id === 'arbiter_command_chariot').acquisition, /Non possédable/);
  assert.equal(m.MOBILITY_CATALOGUE.find(p => p.id === 'escape_orb').acquisitionMode, 'narrative');
  for (const p of source.profiles) assert.equal(m.traversalTransportArtV246(p.id, 'mount'), null);
});

test('the three V253 models keep contacts and limb lengths through active profile revisions, both directions and three speeds', () => {
  const actors = [
    ...['classic', 'elder', 'super', 'feral', 'huntress', 'young'].flatMap(bodyMorphId =>
      ['balanced', 'lean', 'colossal'].map(bodyBuildIdV180 => ({ id: `${bodyMorphId}-${bodyBuildIdV180}`, appearance: { ...base, bodyMorphId, bodyBuildIdV180 } }))),
    ...m.USER_HUNTER_VARIANTS.map(variant => ({ id: variant.id, appearance: m.selectUserHunterVariant(base, variant.id) })),
  ];
  let configurations = 0, worstFootError = 0, worstHandError = 0, worstHandCase = null;
  for (const historical of source.profiles) for (const { id, appearance } of actors) {
    const profile = revisions.profiles.find(item => item.id === historical.id) ?? historical;
    const before = JSON.stringify(appearance), size = m.hunterWorldMorphologyV1(appearance);
    const art = m.traversalTransportArtV246(profile.id, 'vehicle');
    const bind = m.retargetUserHunterRigFrame(appearance, m.solveHunterRig({ pose: 'idle', facing: 1, phase: 0 }));
    for (const heading of [0, Math.PI]) for (const speed of [0, 100, 200]) {
      const geometry = m.traversalTransportGeometryV246(art, ...profile.sourceDimensions, heading, 1, { x: 100, y: 200 });
      const pose = m.traversalMountedPoseV246(appearance, art, geometry, speed, 137, false, size.heightScale, size.widthScale);
      const footError = Math.max(pose.contactError.footBack, pose.contactError.footFront);
      const handError = Math.max(pose.contactError.handBack, pose.contactError.handFront);
      assert.ok(footError < .01, `${profile.id}/${id}: foot error ${footError}`);
      const seat = geometry.point(art.saddle);
      assert.ok(Math.hypot(pose.contacts.saddle.x - seat.x, pose.contacts.saddle.y - seat.y) < 1e-8, 'Pelvis stays on the observed seat');
      for (const bone of ['armBackLower', 'armFrontLower', 'handBack', 'handFront', 'legBackLower', 'legFrontLower', 'footBack', 'footFront'])
        assert.ok(Math.abs(Math.hypot(pose.frame.localMatrices[bone].e, pose.frame.localMatrices[bone].f)
          - Math.hypot(bind.localMatrices[bone].e, bind.localMatrices[bone].f)) < 1e-8, `${id}/${bone}: no limb stretch`);
      assert.ok(handError < 1e-5, `${profile.id}/${id}: bilateral contacts must close; gap ${handError}`);
      assert.ok(pose.armSolve.fits <= 2 && pose.armSolve.reachEvaluations <= 61, `${profile.id}/${id}: bounded contact work`);
      const activeLayers = m.traversalStationLayersV254(profile.id, 'vehicle') ?? m.traversalOccupantLayersV253(profile.id, 'vehicle');
      const clip = activeLayers.interiorClip.map(p => geometry.point(p));
      if (clip.length) for (const [name, point] of Object.entries({ face: pose.frame.anchors.maskCenter, ...pose.contacts }))
        assert.ok(inside(point, clip), `${profile.id}/${id}: ${name} is inside the visible sphere`);
      if (handError > worstHandError) worstHandCase = { modelId: profile.id, appearanceId: id, heading, speed, distance: 137, errors: pose.contactError };
      configurations++; worstFootError = Math.max(worstFootError, footError); worstHandError = Math.max(worstHandError, handError);
    }
    assert.equal(JSON.stringify(appearance), before, 'Presentation does not rewrite a saved appearance');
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

test('actual renderer clips all occupant passes, restores state and puts glass patches after hands', () => {
  for (const heading of [0, Math.PI]) {
    const g = new Context(), before = JSON.stringify(visual);
    render(g, { x: 100, y: 200 }, 'vehicle', 'escape_orb', heading, 2, { visual, speed: 90, distance: 137 });
    const art = m.traversalTransportArtV246('escape_orb', 'vehicle');
    const geometry = m.traversalTransportGeometryV246(art, 1536, 1024, heading, 2, { x: 100, y: 200 });
    const layers = m.traversalOccupantLayersV253('escape_orb', 'vehicle');
    const clip = layers.interiorClip.map(p => { const q = geometry.point(p); return [q.x, q.y]; });
    const bodies = g.events.filter(e => e.kind === 'body');
    assert.deepEqual(bodies.map(e => e.pass), ['far', 'near', 'grip']);
    for (const body of bodies) { assert.deepEqual(body.clips, [clip]); assert.equal(body.alpha, .67); }
    assert.equal(g.events[0].kind, 'source', 'The existing chair is behind both sides of the occupant');
    const lastBody = g.events.findLastIndex(e => e.kind === 'body');
    const reflections = g.events.slice(lastBody + 1);
    assert.equal(reflections.length, 3);
    reflections.forEach((entry, index) => {
      assert.equal(entry.kind, 'source'); assert.deepEqual(entry.clips[0], clip);
      assert.equal(entry.clips.length, 2); assert.equal(entry.alpha, .67 * layers.reflections[index].opacity);
    });
    assert.equal(g.globalAlpha, .67); assert.equal(g.stack.length, 0); assert.deepEqual(g.clips, []);
    assert.equal(JSON.stringify(visual), before);
    const parked = new Context(); render(parked, { x: 100, y: 200 }, 'vehicle', 'escape_orb', heading, 2);
    assert.equal(parked.events.length, 1, 'No duplicate glass/source patches are painted without an occupant');
  }
});

test('previous stations preserve their pass order and closed cabins still have no exterior rider', () => {
  const g = new Context(); render(g, { x: 100, y: 200 }, 'vehicle', 'burrower_tunnel_rig', Math.PI, 1, { visual, speed: 90, distance: 137 });
  assert.equal(g.events[0].kind, 'body'); assert.equal(g.events[0].pass, 'far');
  assert.deepEqual(g.events.filter(e => e.kind === 'body').map(e => e.clips), [[], [], []]);
  assert.equal(g.events.at(-1).pass, 'grip'); assert.equal(g.globalAlpha, .67); assert.equal(g.stack.length, 0);
  for (const id of ['war_skiff', 'tracker_drone_sled']) {
    const closed = new Context(); render(closed, { x: 100, y: 200 }, 'vehicle', id, Math.PI, 1, { visual, speed: 90, distance: 137 });
    assert.equal(closed.events.length, 1); assert.equal(closed.events[0].kind, 'source');
  }
  assert.equal(m.traversalOccupantLayersV253('escape_orb', 'mount'), null);
  assert.equal(m.traversalOccupantLayersV253('unknown', 'vehicle'), null);
});
