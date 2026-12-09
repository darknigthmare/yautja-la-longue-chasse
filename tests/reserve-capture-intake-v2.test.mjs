import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveCaptureCampaignV2, playReserveCaptureV2 } from './helpers/reserve-capture-runtime-v2.mjs';
import { RESERVE_INTAKE_RULES_V1 } from './helpers/reserve-intake-campaign-v1.mjs';
const source = homeworldSceneSsrV78();
const intake = source.load('app/game/systems/reserveCaptureIntakeV2.ts');
const make = () => reserveCaptureCampaignV2({ source });
function closure(h) {
  const session = h.game.save.reserveCaptureExpeditionV2;
  const command = { type: 'settle', expectedRevision: session.revision, commandId: `capture-close:${session.config.sourceBatch}:${session.revision}` };
  const result = h.api.runReserveCaptureExpeditionCommandV2(h.game.save, command); assert(result.ok, result.message);
  return { system: 'capture', command, candidate: { ...h.game.save, ...result.update } };
}
const ledger = h => h.game.save.reserveCaptureIntakeV2;
const stock = h => h.game.save.reserveHuntV1?.captives ?? [];

test('a native net, securing and complete dropship produce one source body, then the actual Reserve recapture keeps its identity', () => {
  const h = make(), original = structuredClone(h.game.save), played = playReserveCaptureV2(h);
  assert.equal(played.report.kills, 0); assert(played.observed.wasRestrained);
  assert.deepEqual(played.observed.boardPhases, ['approach', 'hover', 'boarding', 'departure', 'complete']);
  assert.equal(ledger(h), undefined, 'terminal return must be committed before acceptance');
  played.settle(); const receipt = structuredClone(ledger(h).pending[0]);
  assert.equal(receipt.captureId, `capture:field:${original.createdAt}:1`);
  assert.equal(receipt.captureTick, played.observed.securedAt);
  assert.equal(receipt.witness.net.targetHealth, receipt.witness.net.targetMaxHealth, 'no fabricated killing or damage is necessary to net this animal');
  h.commit(h.admissionProposal());
  assert.equal(stock(h).length, 1); assert.deepEqual(stock(h)[0].provenance.receipt, receipt);
  assert.equal(ledger(h).pending.length, 0); assert.equal(ledger(h).issuedSequence, 1);
  assert.deepEqual(h.game.save.missionProgress, original.missionProgress, 'the model mission does not gain a completion');
  assert.equal(h.game.save.profile.honor, original.profile.honor); assert.deepEqual(h.game.save.trophies, original.trophies);
  h.launch(receipt.captureId, 'vharuun', { ...RESERVE_INTAKE_RULES_V1, deploymentRules: 'airdrop-v1' });
  h.reserve({ type: 'deployment-skip' }); h.recaptureAndReturn();
  const same = stock(h).find(captive => captive.id === receipt.captureId);
  assert.equal(same.status, 'stasis'); assert.equal(same.recaptures, 1); assert.deepEqual(same.provenance.receipt, receipt);
  assert.deepEqual(h.restored().reserveHuntV1, h.game.save.reserveHuntV1);
  assert.equal(ledger(h).issuedSequence, 1, 'a recapture cannot issue a new source body');
});

test('human, hostile Yautja, Amengi alien, synthetic, flora and harmless fauna keep their own source profile through real capture and admission', () => {
  const h = make();
  const profiles = [
    ['hunt-ecology-v8', 'oseris-iv--vey-jungle-marine', 'human'],
    ['hunt-ecology-v8', 'cinder-12--bad-blood-netmaster', 'yautja'],
    ['hunt-ecology-v8', 'common--weyland-security-synth', 'synthetic'],
    ['hunt-ecology-v8', 'oseris-iv--carnivore-vine', 'flora'],
    ['isles-fauna-v1', 'mouton', 'animal'],
    ['amengi-native-v1', 'AME-P01', 'alien'],
  ];
  for (const [sourceId, definitionId, bodyKind] of profiles) {
    const profile = h.catalogue.reserveCaptureDefinitionV2(sourceId, definitionId); assert(profile, definitionId);
    const played = playReserveCaptureV2(h, { source: sourceId, definitionId }); played.settle();
    const receipt = structuredClone(ledger(h).pending.at(-1)), pending = h.domain.getReserveHuntView(h.game.save).intake.pending;
    assert.equal(receipt.profileSource, sourceId); assert.equal(receipt.profileDefinitionId, definitionId);
    assert.equal(profile.bodyKind, bodyKind);
    assert.equal(pending.containment, bodyKind === 'synthetic' || bodyKind === 'flora' ? 'intact' : 'alive');
    h.commit(h.admissionProposal());
    assert.equal(stock(h).at(-1).definitionId, profile.reserveDefinitionId);
    assert.deepEqual(stock(h).at(-1).provenance.receipt, receipt);
    if (profile.harmless) { assert.equal(profile.damage, 0); assert.equal(played.report.reserveCaptureReturnV2.health, played.report.reserveCaptureReturnV2.maxHealth); }
  }
  assert.equal(new Set(stock(h).map(captive => captive.id)).size, profiles.length);
});

test('source acceptance and stasis admission retry the same exact proposals after quota and lost confirmation', () => {
  const h = make(); playReserveCaptureV2(h); const terminal = structuredClone(h.game.save), proposal = closure(h);
  h.game.storage.failPrimary = true;
  assert.equal(h.saves.writeSaveWithStatus(proposal.candidate, h.game.storage, h.game.key).persisted, false);
  assert.deepEqual(h.restored().reserveCaptureExpeditionV2, terminal.reserveCaptureExpeditionV2);
  h.game.storage.failPrimary = false; h.game.storage.failNextReadback = true;
  const unconfirmed = h.saves.writeSaveWithStatus(proposal.candidate, h.game.storage, h.game.key);
  assert.equal(unconfirmed.persisted, false);
  const confirmed = h.saves.reconcileSaveWrite(unconfirmed, h.game.save.createdAt, h.game.storage, h.game.key);
  assert.equal(confirmed.status, 'confirmed'); h.game.save = confirmed.save;
  assert.equal(ledger(h).pending.length, 1); assert.equal(ledger(h).batches.hunt, 1);
  const admission = h.admissionProposal(), id = ledger(h).pending[0].captureId;
  h.game.storage.failNextReadback = true;
  const written = h.saves.writeSaveWithStatus(admission.candidate, h.game.storage, h.game.key);
  assert.equal(written.persisted, false); assert.equal(stock(h).length, 0);
  const reconciled = h.saves.reconcileSaveWrite(written, h.game.save.createdAt, h.game.storage, h.game.key);
  assert.equal(reconciled.status, 'confirmed'); h.game.save = reconciled.save;
  assert.equal(stock(h).filter(captive => captive.id === id).length, 1);
  assert.deepEqual(h.domain.runReserveHuntCommand(h.game.save, admission.command).update, {});
  assert.equal(h.saves.writeSaveWithStatus(proposal.candidate, h.game.storage, h.game.key).persisted, false, 'a stale source return cannot restore the consumed receipt');
});

test('neither half of an admission can be persisted independently, nor can a legacy source counter supply an individual', () => {
  const h = make(), played = playReserveCaptureV2(h); played.settle();
  const before = h.game.save, proposal = h.admissionProposal(), bytes = h.game.storage.getItem(h.game.key);
  for (const partial of [
    { ...before, reserveCaptureIntakeV2: proposal.candidate.reserveCaptureIntakeV2 },
    { ...before, reserveHuntV1: proposal.candidate.reserveHuntV1 },
    { ...proposal.candidate, profile: { ...before.profile, clanMarks: before.profile.clanMarks + 1 } },
  ]) {
    assert.equal(h.saves.writeSaveWithStatus(partial, h.game.storage, h.game.key).persisted, false);
    assert.equal(h.game.storage.getItem(h.game.key), bytes);
  }
  const fake = { ...before, reserveCaptureIntakeV2: null, reserveCaptureExpeditionV2: null };
  assert.equal(h.domain.getReserveHuntView(fake).intake.pending, null);
  h.commit(proposal); assert.equal(stock(h).length, 1);
});

test('full stasis leaves the played source receipt on board, and receipt capacity bounds further physical departures', () => {
  const h = make(); h.fillStasis(16); playReserveCaptureV2(h).settle();
  const pending = h.domain.getReserveHuntView(h.game.save).intake.pending;
  assert.equal(pending.available, false); assert.match(pending.reason, /pleine/i);
  assert.equal(h.restored().reserveCaptureIntakeV2.pending[0].captureId, pending.captureId);
  const attempted = h.domain.runReserveHuntCommand(h.game.save, { type: 'admit-capture', ownerCreatedAt: h.game.save.createdAt,
    expectedRevision: h.game.save.reserveHuntV1.revision, commandId: 'capture-full-stasis', captureId: pending.captureId,
    expectedSourceRevision: pending.sourceRevision }); assert.equal(attempted.ok, false);
  const pool = make();
  for (let i = 0; i < 16; i++) playReserveCaptureV2(pool).settle();
  assert.equal(intake.reserveCapturePendingCapacityV2(pool.game.save), 0);
  const attempt = pool.api.createReserveCaptureExpeditionV2(pool.game.save, 'hunt-base', 'rifle-soldier');
  assert.equal(attempt.ok, false); assert.equal(ledger(pool).pending.length, 16);
  assert.equal(pool.domain.getReserveHuntView(pool.game.save).intake.pendingCaptures.length, 16);
});

test('future, missing, aliased or tampered source proofs preserve the primary instead of falling back to an old backup', () => {
  const h = make(); playReserveCaptureV2(h).settle(); h.commit(h.admissionProposal());
  playReserveCaptureV2(h).settle();
  const bytes = h.game.storage.getItem(h.game.key), backup = h.game.storage.getItem(h.game.key + '.backup');
  const mutations = [
    raw => raw.reserveCaptureIntakeV2.version = 3,
    raw => raw.reserveCaptureIntakeV2.pending[0].version = 3,
    raw => raw.reserveCaptureExpeditionV2.version = 3,
    raw => delete raw.reserveCaptureExpeditionV2,
    raw => raw.reserveCaptureIntakeV2.pending[0].witness.secure.targetHealth = 0,
    raw => raw.reserveCaptureIntakeV2.pending[0].witness.board.dropShipPhase = 'approach',
    raw => raw.reserveCaptureIntakeV2.pending[0].sourceLocationId = 'cinder-12',
    raw => raw.reserveCaptureIntakeV2.pending[0].actorId = 'other-body',
    raw => { const captive = raw.reserveHuntV1.captives[0], receipt = structuredClone(raw.reserveCaptureIntakeV2.pending[0]);
      receipt.captureId = captive.id; receipt.sequence = 1; captive.provenance.receipt = receipt; },
    raw => raw.reserveCaptureExpeditionV2.config.sourceBatch = 1,
  ];
  for (const mutate of mutations) {
    const raw = JSON.parse(bytes); mutate(raw); const invalid = JSON.stringify(raw), parsed = h.saves.parseSaveImport(invalid);
    assert.equal(parsed.save, null); assert.equal(parsed.protectedReserveCaptureIntakeV1, true);
    h.game.storage.values.set(h.game.key, invalid);
    const loaded = h.saves.loadSaveWithStatus(h.game.storage, h.game.key);
    assert.equal(loaded.loaded, false); assert.equal(h.game.storage.getItem(h.game.key), invalid);
    assert.equal(h.game.storage.getItem(h.game.key + '.backup'), backup);
  }
});

test('ordinary reads and rendering never mint, consume or rename a source receipt', () => {
  const h = make(); playReserveCaptureV2(h).settle(); playReserveCaptureV2(h).settle();
  const bytes = JSON.stringify(h.game.save), readout = h.domain.getReserveHuntView(h.game.save).intake;
  assert.equal(readout.pendingCaptures.length, 2);
  const html = source.render('app/game/ReserveHuntIntakePanelV1.tsx', { intake: readout, onAdmit: () => assert.fail('render is read only') });
  assert.equal((html.match(/data-reserve-intake-capture=/g) ?? []).length, 2);
  assert.equal(JSON.stringify(h.game.save), bytes);
  assert.equal(ledger(h).issuedSequence, 2); assert.equal(ledger(h).batches.hunt, 2);
});
test('the latest source head still binds the profile after its receipt has been admitted', () => {
  const h = make(); playReserveCaptureV2(h).settle(); h.commit(h.admissionProposal());
  const raw = structuredClone(h.game.save), captive = raw.reserveHuntV1.captives.at(-1), receipt = captive.provenance.receipt;
  const profile = h.catalogue.reserveCaptureDefinitionV2('hunt-ecology-v8', 'oseris-iv--canopy-razorwing');
  const config = h.proof.createHuntCaptureConfigV2(raw.createdAt, receipt.sourceBatch, profile.source, profile.definitionId);
  receipt.profileSource = profile.source; receipt.profileDefinitionId = profile.definitionId; receipt.witness.config = config;
  captive.definitionId = profile.reserveDefinitionId;
  assert(intake.readReserveCaptureReceiptV2(receipt, raw.createdAt), 'the altered witness remains structurally coherent in isolation');
  assert.equal(intake.reserveCaptureIntakeSaveValidV2(raw), false, 'the latest actual departure/return retains the real source identity');
  assert.equal(h.saves.parseSaveImport(JSON.stringify(raw)).save, null);
});
