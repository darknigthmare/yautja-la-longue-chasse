import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import ts from 'typescript';
import { build, stop } from 'esbuild';

const root = process.cwd();
// Optional source selection permits the same behavioral cases to run against
// an immutable earlier HuntCanvas during local before/after qualification.
const source = await readFile(process.env.QA_HUNT_FACE_SOURCE_V283 ?? resolve(root, 'app/game/HuntCanvas.tsx'), 'utf8');
const tree = ts.createSourceFile('HuntCanvas.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const declaration = name => {
  const found = tree.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === name);
  assert.ok(found, `native declaration remains identifiable: ${name}`); return found;
};
const nativeFunctions = ['companionPlayerState', 'drawHuntCompanions', 'drawNativePredationTargetV3',
  'drawHunterLayered', 'currentFieldTrophyVictoryV282', 'hunterFaceIntentForPlayer', 'hunterMaskCoversFace', 'hunterBiomaskWornV1'].map(name => declaration(name).getText(tree));
let nativeHeadExpression;
const findHead = node => {
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'drawAtomicBodyPart' &&
    node.arguments[4]?.getText(tree) === '"head"') {
    assert.equal(nativeHeadExpression, undefined, 'only one native head sampler is selected');
    nativeHeadExpression = node.arguments[6]?.getText(tree);
  }
  ts.forEachChild(node, findHead);
};
findHead(declaration('drawHunterLayeredParts'));
assert.ok(nativeHeadExpression?.includes('sampleHuntFace('), 'the actual native masked-head gate reaches the facial mixer');

// Native actor adapters and the native head expression run unchanged. Only the
// pixel painter is replaced by an observation of its own facial sample; this
// is not a screenshot or a claim that the four masked NBP targets show faces.
const bundle = await build({ stdin: { contents: `
  import {bindHunterMask, getHuntFacePerformance, clearHunterMask, setHuntFaceIntent,
    clearHuntFacePerformance, sampleHuntFace, attachHuntVocalReceipt} from './app/game/huntFacePerformance';
  import {createHuntMeleeState} from './app/game/systems/huntMeleeCombat';
  import {companionCloseCombatKitV27} from './app/game/systems/companionCloseCombatV27';
  import {expeditionMember, expeditionMemberLoadout} from './app/game/systems/planetInsertion';
  import {boardingNativePassengerStatusV13} from './app/game/systems/shipBoardingNativeSessionV13';
  import {dropShipVisual} from './app/game/systems/trophyRitual';
  import {hunterBodyPartPath} from './app/game/hunterVisuals';
  import {withHunterVisionSignalsV269 as nativeVisionSignals} from './app/game/hunterVisionV269';
  import {weaponModelChargeRatio} from './app/game/systems/weaponModelGameplay';
  import {selectedProducedArsenal} from './app/game/producedArsenal';
  import {carriedFieldSpecimensV112} from './app/game/systems/fieldStashV112';
  import {hunterMuzzleFlashSampleV258} from './app/game/hunterMuzzleFlashV258';
  const companionRenderStatesV269=new WeakMap(),nativePredationRenderStateV3=new WeakMap();
  const hunterDeathVisionAtV269=new WeakMap(),externalHunterFrames=new WeakMap(),VIEW_WIDTH=1280;
  const huntCasterAssetBanksV1=new WeakMap();
  function withHunterVisionSignalsV269(context,signals,paint){
    context.lastSignals=signals;return nativeVisionSignals(context,signals,paint);
  }
  function drawHunterLayeredParts(context,state,loadout,appearance,assets,alpha,reducedMotion,heavyWearV146,performanceOwner=state){
    const player=state.player;
    const face=${nativeHeadExpression};
    context.observed.push({owner:performanceOwner,phase:state.phase,health:state.player.health,
      face,signals:context.lastSignals});
  }
  ${nativeFunctions.join('\n')}
  export {drawHuntCompanions,drawNativePredationTargetV3,attachHuntVocalReceipt,getHuntFacePerformance,
    createHuntMeleeState,expeditionMemberLoadout};
`, resolveDir: root, loader: 'ts' }, bundle: true, write: false, platform: 'node', format: 'esm', logLevel: 'silent' });
const m = await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
stop();

const appearance = { bodyMorphId: 'classic', headStyleId: 'reference', biomaskId: null };
const visual = { appearance, loadout: m.expeditionMemberLoadout('karhek'), assets: {} };
const context = () => ({ observed: [], save() {}, restore() {}, translate() {}, rotate() {}, fillRect() {}, fillText() {}, beginPath() {}, arc() {}, stroke() {} });
function fixture(phase = 'tracking') {
  const member = { id: 'karhek', order: 'follow', status: 'active', x: 200, y: 0, width: 64, height: 112,
    health: 100, maxHealth: 100, facing: 1, attackFlash: 0, velocityX: 0, velocityY: 0, grounded: true };
  const state = { phase, paused: false, elapsed: 4.7, cameraX: 0, world: { extraction: { x: 1000 } },
    mud: { thermalVisibility: 1 }, huntRites: { operation: null, carryingCorpseId: null },
    insertion: { companions: [member] },
    player: { x: 0, y: 0, width: 64, height: 112, health: phase === 'dead' ? 0 : 100, maxHealth: 100,
      activeWeaponSlot: 0, velocityX: 0, velocityY: 0, grounded: true, facing: 1, aiming: false,
      aimAngle: 0, weaponChargeSeconds: 0, melee: m.createHuntMeleeState() },
    boss: { x: 100, y: 0, width: 64, height: 112, alive: true, health: 100, maxHealth: 100,
      velocityX: 0, facing: 1, telegraph: 0 } };
  return { state, member, context: context(), assets: { insertionCompanions: { karhek: visual } } };
}
const target = f => { m.drawNativePredationTargetV3(f.context, f.state, visual, 1, false); return f.context.observed.at(-1); };
const companions = f => { m.drawHuntCompanions(f.context, f.state, f.assets); return f.context.observed.at(-1); };
const neutral = face => {
  for (const key of ['jawOpen', 'throatCompression', 'upperFaceTension', 'browLift', 'leftBlink', 'rightBlink', 'gazeX', 'gazeY']) assert.equal(face[key], 0, key);
  assert.ok(Object.values(face.mandibles).every(value => value === 0));
};

test('a confirmed dead target reaches the actual facial mixer as dead while the player remains alive', () => {
  const f = fixture(); f.state.boss.alive = false; f.state.boss.health = 0;
  f.state.elapsed = 4.79; const before = JSON.stringify(f.state), observed = target(f);
  assert.equal(observed.signals.alive, false); assert.equal(observed.phase, 'dead'); neutral(observed.face);
  f.state.elapsed = 9.49; neutral(target(f).face);
  f.state.elapsed = 4.79; assert.equal(JSON.stringify(f.state), before, 'drawing never changes player, target or persistent state');
});

test('a living target keeps its own facial life state when the player is dead', () => {
  const f = fixture('dead'); target(f); f.state.elapsed = 4.79;
  const observed = target(f); assert.equal(observed.signals.alive, true); assert.equal(observed.phase, 'tracking');
  assert.ok(observed.face.leftBlink > .9, 'the native mixer remains alive at its ordinary blink time');
  assert.equal(f.state.phase, 'dead'); assert.equal(f.state.player.health, 0);
});

test('confirmed target death consumes its voiced pose and the same cached owner relaxes without replay', () => {
  const f = fixture(); f.state.elapsed = 1; const first = target(f);
  let age = .7; const receipt = { cue: 'roar', source: 'synth', duration: 2.1, startedAt: 0, time: () => age };
  m.attachHuntVocalReceipt(first.owner, receipt); target(f); age = .9; f.state.elapsed = 1.2;
  const voiced = target(f); assert.ok(voiced.face.jawOpen > .9);
  f.state.boss.alive = false; f.state.boss.health = 0;
  assert.strictEqual(target(f).owner, first.owner, 'the actor owns one continuous mixer');
  f.state.elapsed = 1.5; neutral(target(f).face);
  assert.equal(m.getHuntFacePerformance(first.owner).vocalReceipt, undefined);
  m.attachHuntVocalReceipt(first.owner, receipt); age = 1; f.state.elapsed = 1.6; neutral(target(f).face);
  assert.equal(f.state.phase, 'tracking');
});

for (const status of ['active', 'downed']) test(`a ${status} companion stays facially alive when the player dies`, () => {
  const f = fixture('dead'); f.member.status = status; f.member.health = status === 'downed' ? 0 : 100;
  const first = companions(f); f.state.elapsed = 4.79; const observed = companions(f);
  assert.equal(observed.signals.alive, true); assert.equal(observed.phase, 'tracking');
  assert.strictEqual(observed.owner, first.owner); assert.notStrictEqual(observed.owner, f.state);
  assert.ok(observed.face.leftBlink > .9, 'downed is not confirmed death; the native face remains alive');
  assert.equal(f.member.status, status); assert.equal(f.state.phase, 'dead');
});
