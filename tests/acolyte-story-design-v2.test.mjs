import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => JSON.parse(readFileSync(new URL('../docs/gameplay/' + path, import.meta.url), 'utf8'));
const manifest = read('acolytes-quetes-loyaute-v2.json');
const sources = [
  { path: 'arcs-heritage-v2.json', kind: 'original-successor', arcs: read('arcs-heritage-v2.json') },
  { path: 'arcs-loyaute-compagnons-v2.json', kind: 'existing-or-original-companion', arcs: read('arcs-loyaute-compagnons-v2.json') },
];
const phases = ['trace', 'rite', 'clan', 'trial', 'crisis', 'resolution'];

test('catalogue V2 has 20 distinct arcs, 120 staged narrative missions, and only design-only statuses', () => {
  const arcIds = new Set(), questIds = new Set();
  assert.equal(manifest.status, 'specification-only-not-runtime');
  assert.equal(manifest.expectedArcCount, 20);
  assert.equal(manifest.expectedChapterCount, 120);
  for (const { path, kind, arcs: data } of sources) {
    const declaration = manifest.catalogues.find(entry => entry.path === path);
    assert.ok(declaration, path);
    assert.equal(declaration.kind, kind);
    assert.equal(data.status, 'non-runtime-design');
    assert.equal(data.count, data.arcs.length);
    assert.equal(data.questCount, data.arcs.length * phases.length);
    assert.equal(data.count, declaration.arcCount);
    assert.equal(data.questCount, declaration.questCount);
    for (const arc of data.arcs) {
      assert.ok(!arcIds.has(arc.arcId), arc.arcId);
      arcIds.add(arc.arcId);
      assert.equal(arc.availability, 'design-only', arc.arcId);
      assert.equal(arc.quests.length, 6, arc.arcId);
      assert.ok(arc.endings.length >= 3, arc.arcId);
      assert.equal(arc.startGate.stationAndDeploymentAvailabilityRequired ?? true, true);
      assert.equal(arc.quests.every((quest, index) => {
        if (quest.questId !== arc.arcId + '-S' + (index + 1)) return false;
        if (quest.chapter !== index + 1 || quest.phase !== phases[index]) return false;
        if (!quest.proposedLocation || !quest.gameplay || !quest.moralOrRelationshipConflict) return false;
        if (quest.state !== 'not-implemented' || quest.locationStatus !== 'requires-physical-anchor-review') return false;
        if (!Array.isArray(quest.acceptedProofs) || quest.acceptedProofs.length < 3) return false;
        if (questIds.has(quest.questId)) return false;
        questIds.add(quest.questId);
        return true;
      }), true, arc.arcId);
      assert.ok(arc.endings.every(ending => ending.endingId.startsWith(arc.arcId + '-E')), arc.arcId);
    }
  }
  assert.equal(arcIds.size, manifest.expectedArcCount);
  assert.equal(questIds.size, manifest.expectedChapterCount);
});

test('heirs preserve the deceased source identity and mark every new relationship as original', () => {
  for (const arc of sources[0].arcs.arcs) {
    assert.equal(arc.companion.kind, 'original-successor', arc.arcId);
    assert.equal(arc.companion.canonRelationshipAsserted, false, arc.arcId);
    assert.equal(arc.companion.revivedHistoricalCharacter, false, arc.arcId);
    assert.equal(arc.companion.sourceVerification, 'pending-primary-work-scene-review', arc.arcId);
    assert.ok(arc.companion.proposedInstanceId.startsWith('orig-'), arc.arcId);
    assert.ok(arc.companion.historicalReference, arc.arcId);
    assert.ok(arc.companion.relationship, arc.arcId);
    assert.ok(arc.startGate.mustBeRecruited, arc.arcId);
    assert.ok(arc.startGate.relationshipProofRequired, arc.arcId);
  }
});

test('known companions remain in their original recruitment owner; group arcs do not create actors', () => {
  const extant = new Set(['ash-scar', 'star-watch', 'iron-claw', 'cold-trace', 'black-suture', 'threshold-guard', 'lance-fendue']);
  const arcs = sources[1].arcs.arcs;
  const found = new Set();
  for (const arc of arcs) {
    const actor = arc.companion;
    assert.equal(actor.newRecruitmentGrantedByThisFile, false, arc.arcId);
    if (actor.kind.startsWith('existing-')) {
      if (actor.kind === 'existing-group-arc') {
        assert.equal(actor.existingOrProposedId, 'TRIO_MEMBERS');
        assert.equal(actor.identityPolicy, 'group-arc-requires-member-level-receipts');
      } else {
        assert.ok(extant.has(actor.existingOrProposedId), actor.existingOrProposedId);
        found.add(actor.existingOrProposedId);
        assert.equal(actor.identityPolicy, 'must-reference-existing-owner-register');
      }
    } else {
      assert.equal(actor.identityPolicy, 'must-create-unique-new-actor-through-authorized-recruitment');
    }
  }
  assert.deepEqual(found, extant);
});

test('production CSV keeps 334 unique deliverables, including arcs and 24 live loyalty contracts', () => {
  const csv = readFileSync(new URL('../docs/gameplay/plan-production-ecosysteme-v1.csv', import.meta.url), 'utf8').replace(/^\uFEFF/, '');
  const lines = csv.trim().split(/\r?\n/);
  assert.equal(lines.length, 335);  // header + 334 work items
  const ids = lines.slice(1).map(line => line.split(',')[0]);
  assert.equal(new Set(ids).size, ids.length);
  for (let i = 1; i <= 20; i++) {
    assert.ok(ids.includes('ARC-' + String(i).padStart(3, '0')));
  }
  for (let i = 1; i <= 24; i++) {
    assert.ok(ids.includes('LOYRUN-' + String(i).padStart(3,'0')));
  }
  assert.ok(ids.includes('RARE-001'));
  assert.ok(ids.includes('RARE-002'));
  for (const forbidden of ['IMPLEMENTE', 'CERTIFIE_1:1']) {
    assert.ok(!lines.some(line => line.includes(forbidden + ',')), 'no pretend-delivery status');
  }
});
