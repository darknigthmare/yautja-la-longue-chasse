import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveIntakeCampaignV1 } from './helpers/reserve-intake-campaign-v1.mjs';
const qa = homeworldSceneSsrV78();
const E = qa.load('app/game/systems/endgameV213.ts');
const H = qa.load('app/game/systems/earthFieldHunts.ts');
const P = qa.load('app/game/systems/endgameCaptureSourcesV2.ts');
const R = qa.load('app/game/systems/reserveHuntV1.ts');
const C = qa.load('app/game/systems/reserveHuntCatalogueV1.ts');
const V = qa.load('app/game/systems/reserveHuntIntakeV1.ts');
const S = qa.load('app/game/systems/reserveHuntSimulationV1.ts');
const sources = Object.values(P.ENDGAME_CAPTURE_SOURCES_V2).filter(s => s.admissible);
const counter = { charge: 'parry', guard: 'feint', danger: 'dodge', escape: 'pursue' };
/** These source encounters are played in the real reducer with explicitly
 * declared earlier world access. The campaign helper separately proves actual
 * ship acquisition; this test targets all species at the consumer boundary. */
function play(state, captive, owner) {
  const context = { owner, clanLeader: true, reserveCeded: true, honor: 25000,
    huntedOrigins: sources.map(s => s.origin), huntCompletions: {}, longMemory: false, successor: false };
  const act = command => { const result = E.actEndgameV213(state, command, context); assert(result.ok, result.message); state = result.state; };
  act({ type: 'capture-start', captive, intakeRules: 'reserve-v2' });
  for (let guard = 0; guard < 40 && state.capture?.view.phase === 'duel'; guard++) {
    const { view } = state.capture, hunt = E.RESERVE_CAPTIVES_V213[captive].hunt;
    act({ type: 'capture', action: view.opening ? 'strike' : counter[H.currentHuntCue(hunt, view).kind] });
  }
  assert.equal(state.capture?.view.phase, 'decision');
  act({ type: 'capture', action: 'spare' }); return state;
}
test('all nine played Endgame receipts admit exactly their own species and origin without a market offer', () => {
  const c = reserveIntakeCampaignV1(qa); let save = c.game.save;
  for (const [index, profile] of sources.entries()) {
    save = { ...save, endgameV213: play(save.endgameV213, profile.captive, save.createdAt) };
    const receipt = structuredClone(save.endgameV213.captureIntakeV1.pending), view = R.getReserveHuntView(save);
    assert.equal(view.intake.pending.captureId, receipt.captureId);
    const command = { type: 'admit-capture', ownerCreatedAt: save.createdAt, expectedRevision: view.state.revision,
      expectedSourceRevision: view.intake.pending.sourceRevision, captureId: receipt.captureId, commandId: `all-species:${index}` };
    const result = R.runReserveHuntCommand(save, command); assert(result.ok, result.message);
    const next = { ...save, ...result.update };
    assert(R.reserveHuntSuccessor(save, next)); assert(V.reserveHuntIntakeSaveValidV1(next));
    const captive = next.reserveHuntV1.captives.at(-1), definition = C.reservePreyV1(captive.definitionId);
    assert.equal(captive.definitionId, profile.reserveDefinitionId); assert.equal(definition.species, profile.species);
    assert.deepEqual(captive.provenance.receipt, receipt); assert.equal(captive.provenance.receipt.origin, profile.origin);
    assert.equal(captive.id, `capture:endgame:${save.createdAt}:${index + 1}`);
    assert.equal(C.reserveMarketPreyV1(captive.definitionId), undefined);
    assert.deepEqual(R.runReserveHuntCommand(next, command).update, {});
    assert.equal(qa.load('app/game/save.ts').parseSaveImport(JSON.stringify(next)).failure, null);
    const field = S.createReserveHuntFieldV1({ runId: `reserve:${save.createdAt}:1`, shipId: 'game-preserve-ship',
      draft: { ...next.reserveHuntV1.draft, preyIds: [captive.id] }, loadout: next.loadout, paidCost: 64, launchRevision: 1,
      prey: [{ id: captive.id, definitionId: captive.definitionId, source: 'stasis' }], supports: [] });
    assert(S.reserveHuntFieldValidV1(field)); assert.equal(field.prey[0].id, captive.id);
    const wrong = structuredClone(next); wrong.reserveHuntV1.captives.at(-1).definitionId = sources[(index + 1) % sources.length].reserveDefinitionId;
    assert.equal(V.reserveHuntIntakeSaveValidV1(wrong), false);
    assert.equal(R.normalizeReserveHuntV1(wrong.reserveHuntV1, save.createdAt), null);
    save = next;
  }
  assert.equal(save.reserveHuntV1.captives.length, 9); assert.equal(save.endgameV213.captureIntakeV1.closedThrough, 9);
  assert.equal(save.profile.clanMarks, c.game.save.profile.clanMarks);
});
test('the Endgame interface exposes each admitted source and crops the real reef atlas instead of showing the whole sheet', () => {
  const c = reserveIntakeCampaignV1(qa), context = { ...c.campaign.endgameContextFromSaveV213(c.game.save), huntedOrigins: sources.map(s => s.origin) };
  const html = qa.render('app/game/EndgamePanelV213.tsx', { state: c.game.save.endgameV213, ctx: context,
    onCommand: () => assert.fail('render is read only'), onIntakeCommand: () => assert.fail('render is read only') });
  for (const profile of sources) assert(html.includes(`data-reserve-intake-start-v2="${profile.captive}"`));
  assert(!html.includes('data-reserve-intake-start-v2="civilian"'));
  const state = play(null, 'reef-stalker', c.game.save.createdAt), save = { ...c.game.save, endgameV213: state };
  const card = qa.render('app/game/ReserveHuntIntakePanelV1.tsx', { intake: R.getReserveHuntView(save).intake, onAdmit: () => assert.fail('render is read only') });
  assert.match(card, /viewBox="1024 0 256 192"/);
  assert.match(card, /data-reserve-art-fallback="living-native-hurt"/);
  assert.doesNotMatch(card, /preserveAspectRatio="none"/);
  assert.match(card, /reef-stalker-sheet\.png/);
  assert.match(card, /width="1536"/);
});
