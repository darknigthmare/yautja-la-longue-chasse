import assert from 'node:assert/strict';
import test from 'node:test';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
import { reserveIntakeCampaignV1 } from './helpers/reserve-intake-campaign-v1.mjs';

const source = homeworldSceneSsrV78();
const ledger = c => c.game.save.endgameV213.captureIntakeV1;
const stock = c => c.game.save.reserveHuntV1?.captives ?? [];
const envelope = (c, command, suffix = 'refused') => ({ ...command, ownerCreatedAt: c.game.save.createdAt,
  expectedRevision: c.game.save.reserveHuntV1?.revision ?? 0, commandId: 'intake-test:' + suffix });
function refusedWithoutMutation(c, command) {
  const before = JSON.stringify(c.game.save), bytes = c.game.storage.getItem(c.game.key);
  const result = c.domain.runReserveHuntCommand(c.game.save, command);
  assert.equal(result.ok, false, result.message);
  assert.equal(JSON.stringify(c.game.save), before); assert.equal(c.game.storage.getItem(c.game.key), bytes);
  return result;
}
function invalidWrite(c, value) {
  const bytes = c.game.storage.getItem(c.game.key), result = c.saves.writeSaveWithStatus(value, c.game.storage, c.game.key);
  assert.equal(result.persisted, false); assert.equal(c.game.storage.getItem(c.game.key), bytes);
  return result;
}

test('capture mission jouée, reprise et admission conservent une identité et les anciennes prises', () => {
  const c = reserveIntakeCampaignV1(source, { legacyHold: ['cryostalker', 'cryostalker'] });
  assert.equal(c.domain.getReserveHuntView(c.game.save).intake.pending, null);
  assert.equal(c.game.save.endgameV213.captureIntakeV1, undefined);
  refusedWithoutMutation(c, envelope(c, { type: 'admit-capture', captureId: `capture:endgame:${c.game.save.createdAt}:1`, expectedSourceRevision: 0 }));
  c.startCapture(true);
  const id = ledger(c).active.captureId;
  assert.equal(id, `capture:endgame:${c.game.save.createdAt}:1`);
  assert.equal(ledger(c).issuedSequence, 1); assert.equal(ledger(c).closedThrough, 0);
  assert.equal(ledger(c).pending, null); assert.equal(stock(c).length, 0);
  assert.equal(c.endgame.actEndgameV213(c.game.save.endgameV213,
    { type: 'capture', action: 'spare' }, c.campaign.endgameContextFromSaveV213(c.game.save)).ok, false);
  const active = structuredClone(c.game.save.endgameV213);
  c.game.save = c.restored(); assert.deepEqual(c.game.save.endgameV213, active);
  c.captureToDecision();
  assert.equal(ledger(c).pending, null, 'immobilization alone does not award a captive');
  c.sourceAct({ type: 'capture', action: 'spare' });
  assert.equal(ledger(c).active, null); assert.equal(ledger(c).pending.captureId, id);
  assert.equal(c.game.save.endgameV213.capture, null);
  assert.equal(c.game.save.endgameV213.huntCaptures['ice-cryostalker'], 1);
  assert.deepEqual(c.game.save.endgameV213.hold, ['cryostalker', 'cryostalker']);
  assert.equal(stock(c).length, 0);
  const readout = c.domain.getReserveHuntView(c.game.save).intake.pending;
  assert.equal(readout.captureId, id); assert.equal(readout.available, true);
  assert.equal(readout.origin, 'Nivalis-K'); assert.equal(readout.art.src, '/game/sprites/cryostalker.webp');
  const proof = structuredClone(ledger(c).pending), marks = c.game.save.profile.clanMarks;
  const proposal = c.admissionProposal(); c.commit(proposal);
  assert.equal(ledger(c).pending, null); assert.equal(ledger(c).closedThrough, 1);
  assert.equal(stock(c).length, 1); assert.equal(stock(c)[0].id, id);
  assert.equal(stock(c)[0].definitionId, 'nivalis-cryostalker'); assert.equal(stock(c)[0].status, 'stasis');
  assert.equal(stock(c)[0].provenance.kind, 'endgame-capture');
  assert.deepEqual(stock(c)[0].provenance.receipt, proof);
  assert.equal(c.game.save.profile.clanMarks, marks);
  assert.deepEqual(c.game.save.endgameV213.hold, ['cryostalker', 'cryostalker']);
  assert.deepEqual(c.domain.runReserveHuntCommand(c.game.save, proposal.command).update, {});
  assert.deepEqual(c.saves.parseSaveImport(c.saves.exportSave(c.game.save)).save, c.game.save);
  c.reserve({ type: 'configure', draft: c.domain.getReserveHuntView(c.game.save).state.draft });
  refusedWithoutMutation(c, proposal.command);
  refusedWithoutMutation(c, envelope(c, { type: 'admit-capture', captureId: id, expectedSourceRevision: ledger(c).revision }, 'repeated-source'));
});

test('la clôture source et l’admission se réessaient exactement après refus de quota', () => {
  const c = reserveIntakeCampaignV1(source); c.startCapture(); c.captureToDecision();
  const sourceProof = c.sourceProposal({ type: 'capture', action: 'spare' });
  const sourceBytes = c.game.storage.getItem(c.game.key);
  c.game.storage.failPrimary = true;
  const failedSource = c.saves.writeSaveWithStatus(sourceProof.candidate, c.game.storage, c.game.key);
  assert.equal(failedSource.persisted, false); assert.equal(failedSource.failure, 'write-failed');
  assert.equal(c.game.storage.getItem(c.game.key), sourceBytes);
  assert.equal(c.restored().endgameV213.capture.view.phase, 'decision');
  assert.equal(c.saves.reconcileSaveWrite(failedSource, c.game.save.createdAt, c.game.storage, c.game.key).status, 'retry');
  c.game.storage.failPrimary = false; c.commit(sourceProof);
  const proposal = c.admissionProposal(), before = c.game.storage.getItem(c.game.key);
  c.game.storage.failPrimary = true;
  const attempt = c.saves.writeSaveWithStatus(proposal.candidate, c.game.storage, c.game.key);
  assert.equal(attempt.persisted, false); assert.equal(attempt.failure, 'write-failed');
  assert.equal(c.game.storage.getItem(c.game.key), before);
  assert.equal(stock(c).length, 0); assert(ledger(c).pending);
  assert.equal(c.saves.reconcileSaveWrite(attempt, c.game.save.createdAt, c.game.storage, c.game.key).status, 'retry');
  c.game.storage.failPrimary = false; c.commit(proposal);
  assert.equal(stock(c).length, 1); assert.equal(ledger(c).closedThrough, 1);
  assert.deepEqual(c.domain.runReserveHuntCommand(c.game.save, proposal.command).update, {});
});

test('un primaire écrit malgré son readback perdu est confirmé sans deuxième admission', () => {
  const c = reserveIntakeCampaignV1(source), id = c.capture(), proposal = c.admissionProposal();
  const writes = c.game.storage.writes.filter(write => write.key === c.game.key).length;
  c.game.storage.failNextReadback = true;
  const attempt = c.saves.writeSaveWithStatus(proposal.candidate, c.game.storage, c.game.key);
  assert.equal(attempt.persisted, false); assert.equal(attempt.failure, 'write-failed');
  assert.equal(stock(c).length, 0, 'unconfirmed UI state remains at the pending capture');
  const reconciled = c.saves.reconcileSaveWrite(attempt, c.game.save.createdAt, c.game.storage, c.game.key);
  assert.equal(reconciled.status, 'confirmed'); c.game.save = reconciled.save;
  assert.equal(c.game.storage.writes.filter(write => write.key === c.game.key).length, writes + 1);
  assert.equal(stock(c).length, 1); assert.equal(stock(c)[0].id, id); assert.equal(ledger(c).pending, null);
  assert.deepEqual(c.domain.runReserveHuntCommand(c.game.save, proposal.command).update, {});
  assert.equal(c.saves.reconcileSaveWrite(attempt, c.game.save.createdAt, c.game.storage, c.game.key).status, 'refused');
  assert.deepEqual(c.restored(), c.game.save);
});

test('l’écriture interdit chaque moitié isolée de l’admission et la modification de sa récompense', () => {
  const c = reserveIntakeCampaignV1(source); c.capture(); const proposal = c.admissionProposal();
  const unconsumed = structuredClone(proposal.candidate); unconsumed.endgameV213 = structuredClone(c.game.save.endgameV213);
  invalidWrite(c, unconsumed);
  assert.equal(c.saves.parseSaveImport(JSON.stringify(unconsumed)).save, null);
  const unadmitted = structuredClone(proposal.candidate);
  if (c.game.save.reserveHuntV1) unadmitted.reserveHuntV1 = structuredClone(c.game.save.reserveHuntV1);
  else delete unadmitted.reserveHuntV1;
  invalidWrite(c, unadmitted);
  assert.equal(c.saves.parseSaveImport(JSON.stringify(unadmitted)).save, null);
  const credited = structuredClone(proposal.candidate); credited.profile.clanMarks += 1; invalidWrite(c, credited);
  const different = structuredClone(proposal.candidate); different.reserveHuntV1.captives[0].id += '0'; invalidWrite(c, different);
  const newer = structuredClone(proposal.candidate); newer.endgameV213.captureIntakeV1.closedThrough += 1; invalidWrite(c, newer);
  c.commit(proposal); assert.equal(stock(c).length, 1);
  const removed = structuredClone(c.game.save); delete removed.endgameV213.captureIntakeV1; invalidWrite(c, removed);
});

test('la stase pleine conserve la prise et accepte son même reçu après un vrai retour libérant une place', () => {
  const c = reserveIntakeCampaignV1(source); c.fillStasis(); const id = c.capture();
  const pending = c.domain.getReserveHuntView(c.game.save).intake.pending;
  assert.equal(pending.captureId, id); assert.equal(pending.available, false); assert.match(pending.reason, /pleine/i);
  refusedWithoutMutation(c, envelope(c, { type: 'admit-capture', captureId: id, expectedSourceRevision: pending.sourceRevision }));
  c.game.save = c.restored(); assert.equal(ledger(c).pending.captureId, id);
  const expendable = stock(c)[0].id;
  c.launch(expendable, 'vharuun', {});
  c.advance(() => ({ extract: true }), field => field.phase === 'returned', 300);
  assert.equal(stock(c).find(captive => captive.id === expendable).status, 'escaped');
  assert.equal(c.domain.getReserveHuntView(c.game.save).intake.pending.available, false, 'the sortie must be archived first');
  c.reserve({ type: 'archive' });
  assert.equal(c.domain.getReserveHuntView(c.game.save).intake.pending.available, true);
  c.commit(c.admissionProposal());
  assert.equal(stock(c).filter(captive => captive.status === 'stasis').length, 16);
  assert.equal(stock(c).filter(captive => captive.id === id).length, 1); assert.equal(ledger(c).pending, null);
});

test('la capture perdue ou relâchée ferme la séquence sans individu disponible', () => {
  const c = reserveIntakeCampaignV1(source); c.startCapture();
  for (let guard = 0; guard < 20 && c.game.save.endgameV213.capture; guard++) c.sourceAct({ type: 'capture', action: 'strike' });
  assert.equal(c.game.save.endgameV213.capture, null); assert.equal(ledger(c).pending, null);
  assert.equal(ledger(c).active, null); assert.equal(ledger(c).closedThrough, 1); assert.equal(stock(c).length, 0);
  c.startCapture(); c.captureToDecision(); c.sourceAct({ type: 'capture-release' });
  assert.equal(ledger(c).closedThrough, 2); assert.equal(ledger(c).issuedSequence, 2); assert.equal(ledger(c).pending, null);
  const id = c.capture(); assert.equal(id, `capture:endgame:${c.game.save.createdAt}:3`);
  c.commit(c.admissionProposal()); assert.equal(ledger(c).closedThrough, 3); assert.equal(stock(c)[0].id, id);
});

test('preuves malformées, futures ou étrangères bloquent import et secours automatique par un ancien backup', () => {
  const c = reserveIntakeCampaignV1(source); c.capture();
  const bytes = c.game.storage.getItem(c.game.key), backup = c.game.storage.getItem(c.game.key + '.backup');
  const mutations = [
    save => { save.endgameV213.captureIntakeV1.version = 2; },
    save => { save.endgameV213.captureIntakeV1.pending.actions.pop(); },
    save => { save.endgameV213.captureIntakeV1.pending.ownerCreatedAt = '2026-12-08T12:00:00.000Z'; },
    save => { save.endgameV213.captureIntakeV1.pending.captureId += '0'; },
    save => { save.endgameV213.captureIntakeV1.pending.origin = 'Oseris-IV'; },
    save => {
      // Rebind every part of this source proof so a foreign-owner mismatch is
      // not what rejects it: an invalid campaign timestamp must itself fail.
      const owner = 'not-a-date', state = save.endgameV213.captureIntakeV1;
      save.createdAt = owner; save.endgameV213.owner = owner; state.ownerCreatedAt = owner;
      state.pending.ownerCreatedAt = owner;
      state.pending.captureId = `capture:endgame:${owner}:${state.pending.sequence}`;
    },
    save => { save.endgameV213.captureIntakeV1.closedThrough = 1; },
    save => { save.endgameV213.captureIntakeV1.active = structuredClone(save.endgameV213.captureIntakeV1.pending); },
    save => {
      const state = save.endgameV213.captureIntakeV1;
      state.issuedSequence = 1_000_001; state.closedThrough = 1_000_000; state.revision = 2_000_002;
      state.lastCommand.expectedRevision = state.revision - 1;
      state.pending.sequence = state.issuedSequence; state.pending.captureId = `capture:endgame:${save.createdAt}:${state.issuedSequence}`;
    },
  ];
  for (const mutate of mutations) {
    const raw = JSON.parse(bytes); mutate(raw); const invalid = JSON.stringify(raw);
    assert.equal(source.load('app/game/systems/reserveHuntIntakeV1.ts').reserveHuntIntakeSaveValidV1(raw), false,
      'the intake boundary itself rejects the malformed proof before unrelated campaign normalization');
    const parsed = c.saves.parseSaveImport(invalid);
    assert.equal(parsed.save, null); assert.equal(parsed.protectedReserveCaptureIntakeV1, true);
    const refused = c.saves.writeSaveWithStatus(raw, c.game.storage, c.game.key);
    assert.equal(refused.persisted, false);
    assert.deepEqual(refused.save.endgameV213, raw.endgameV213, 'the refused candidate retains its protected proof for inspection');
    c.game.storage.values.set(c.game.key, invalid);
    const loaded = c.saves.loadSaveWithStatus(c.game.storage, c.game.key);
    assert.equal(loaded.loaded, false); assert.notEqual(loaded.source, 'backup');
    assert.equal(c.game.storage.getItem(c.game.key), invalid); assert.equal(c.game.storage.getItem(c.game.key + '.backup'), backup);
  }
  c.game.storage.values.set(c.game.key, bytes); c.saves.loadSaveWithStatus(c.game.storage, c.game.key);
  c.commit(c.admissionProposal());
  const admitted = structuredClone(c.game.save); delete admitted.endgameV213.captureIntakeV1;
  assert.equal(c.saves.parseSaveImport(JSON.stringify(admitted)).save, null);
  for (const kind of ['market', 'capture']) {
    const forged = structuredClone(c.game.save), animal = forged.reserveHuntV1.captives[0];
    if (kind === 'market') {
      animal.id = 'stasis:1:nivalis-cryostalker';
      animal.provenance = { kind, offerId: 'shipment:1:nivalis-cryostalker', paidMarks: 0, acquiredRevision: 1 };
      forged.reserveHuntV1.purchasedOfferIds.push(animal.provenance.offerId);
    } else {
      const runId = `reserve:${forged.createdAt}:1`; animal.id = `native:${runId}:nivalis-cryostalker`;
      animal.provenance = { kind, runId, worldId: 'vharuun', acquiredRevision: 1 };
    }
    assert.equal(c.saves.parseSaveImport(JSON.stringify(forged)).save, null, 'the off-market source animal cannot impersonate another acquisition');
  }
});

test('un autre onglet ne réadmet pas un reçu consommé et ne remplace pas le primaire', () => {
  const c = reserveIntakeCampaignV1(source); c.capture();
  const other = { getItem: name => c.game.storage.values.get(name) ?? null,
    setItem: (name, value) => c.game.storage.values.set(name, value), removeItem: name => c.game.storage.values.delete(name) };
  const loaded = c.saves.loadSaveWithStatus(other, c.game.key); assert(loaded.loaded);
  const original = c.admissionProposal(), staleCommand = { ...original.command, commandId: 'other-tab-admission' };
  const stale = c.domain.runReserveHuntCommand(loaded.save, staleCommand); assert(stale.ok);
  c.commit(original); const durable = c.game.storage.getItem(c.game.key);
  const written = c.saves.writeSaveWithStatus({ ...loaded.save, ...stale.update }, other, c.game.key);
  assert.equal(written.persisted, false); assert.equal(written.failure, 'save-conflict');
  assert.equal(c.game.storage.getItem(c.game.key), durable); assert.equal(stock(c).length, 1);
});

test('admission, déploiement habitat-v4 et recapture réelle rendent exactement le même individu', () => {
  const c = reserveIntakeCampaignV1(source), id = c.capture(true); c.commit(c.admissionProposal());
  const provenance = structuredClone(stock(c)[0].provenance), sourceState = structuredClone(c.game.save.endgameV213);
  c.launch(id);
  assert.equal(stock(c)[0].status, 'deployed'); assert.equal(c.game.save.reserveHuntV1.active.prey[0].id, id);
  assert.equal(c.game.save.reserveHuntV1.active.prey[0].definitionId, 'nivalis-cryostalker');
  assert.equal(c.game.save.reserveHuntV1.active.hybrid.habitat.version, 3);
  c.recaptureAndReturn();
  assert.equal(c.game.save.reserveHuntV1.active.phase, 'returned');
  assert.deepEqual(c.game.save.reserveHuntV1.history.at(-1).capturedIds, [id]);
  assert.equal(stock(c)[0].id, id); assert.equal(stock(c)[0].status, 'stasis'); assert.equal(stock(c)[0].recaptures, 1);
  assert.deepEqual(stock(c)[0].provenance, provenance); assert.deepEqual(c.game.save.endgameV213, sourceState);
  c.reserve({ type: 'archive' }); c.game.save = c.restored();
  assert.equal(c.game.save.reserveHuntV1.active, null); assert.equal(stock(c).length, 1);
  assert.deepEqual(c.saves.parseSaveImport(c.saves.exportSave(c.game.save)).save, c.game.save);
});

test('trente-trois sorties jouées élaguent les traces mais conservent définitivement la consommation source', () => {
  const c = reserveIntakeCampaignV1(source); let firstId, oldCommand;
  for (let index = 0; index < 33; index++) {
    const id = c.capture(), proposal = c.admissionProposal();
    if (index === 0) { firstId = id; oldCommand = structuredClone(proposal.command); }
    c.commit(proposal); c.launch(id, 'vharuun', {});
    c.advance(() => ({ extract: true }), field => field.phase === 'returned', 300);
    assert.equal(stock(c).find(captive => captive.id === id).status, 'escaped');
    c.reserve({ type: 'archive' });
  }
  assert.equal(stock(c).length, 32); assert.equal(c.game.save.reserveHuntV1.history.length, 32);
  assert.equal(stock(c).some(captive => captive.id === firstId), false);
  assert.equal(c.game.save.reserveHuntV1.history.some(report => report.escapedIds.includes(firstId)), false);
  assert.equal(ledger(c).closedThrough, 33); assert.equal(ledger(c).issuedSequence, 33); assert.equal(ledger(c).pending, null);
  c.game.save = c.restored(); refusedWithoutMutation(c, oldCommand);
  refusedWithoutMutation(c, envelope(c, { type: 'admit-capture', captureId: firstId, expectedSourceRevision: ledger(c).revision }, 'after-pruning'));
  const nextId = c.capture(); assert.equal(nextId, `capture:endgame:${c.game.save.createdAt}:34`);
  assert.equal(c.domain.getReserveHuntView(c.game.save).intake.pending.captureId, nextId);
  c.commit(c.admissionProposal()); assert.equal(ledger(c).closedThrough, 34);
  assert.equal(stock(c).filter(captive => captive.id === nextId).length, 1);
});
