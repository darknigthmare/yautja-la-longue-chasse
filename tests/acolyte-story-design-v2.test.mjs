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

test('production CSV retains all baseline deliverables and traceable artisanat recipes', () => {
  const csv = readFileSync(new URL('../docs/gameplay/plan-production-ecosysteme-v1.csv', import.meta.url), 'utf8').replace(/^\uFEFF/, '');
  const lines = csv.trim().split(/\r?\n/);
  assert.ok(lines.length >= 928, 'at least 632 baseline tasks and 295 documented V20 hero/art/loyalty/source tasks must remain');
  const ids = lines.slice(1).map(line => line.split(',')[0]);
  for(let n=1;n<=14;n++)assert.ok(ids.includes('HERO20-'+String(n).padStart(3,'0')));
  for(let n=1;n<=84;n++)assert.ok(ids.includes('LOY20-'+String(n).padStart(3,'0')));
  for(let n=1;n<=168;n++)assert.ok(ids.includes('ART20-'+String(n).padStart(3,'0')));
  for(let n=1;n<=19;n++)assert.ok(ids.includes('SOURCE20-'+String(n).padStart(3,'0')));
  for(let n=1;n<=10;n++)assert.ok(ids.includes('S-V20-'+String(n).padStart(3,'0')));
  assert.equal(new Set(ids).size, ids.length);
  for(let n=1;n<=16;n++)assert.ok(ids.includes('MATCRAFT-'+String(n).padStart(3,'0')), 'missing crafting receipt '+n);
  for(let n=1;n<=8;n++)assert.ok(ids.includes('HOMECRAFT-'+String(n).padStart(3,'0')), 'missing home crafting trace '+n);
  for(let n=1;n<=10;n++)assert.ok(ids.includes('HOUNDCRAFT-'+String(n).padStart(3,'0')), 'missing hound crafting trace '+n);
  for(let n=1;n<=10;n++)assert.ok(ids.includes('MOUNTCRAFT-'+String(n).padStart(3,'0')), 'missing mount crafting trace '+n);
  for(let n=1;n<=10;n++)assert.ok(ids.includes('FARE-'+String(n).padStart(3,'0')), 'missing historical farewell task '+n);
  for(let n=1;n<=9;n++)assert.ok(ids.includes('MOBPAINT-'+String(n).padStart(3,'0')), 'missing real vehicle livery task '+n);
  for(let n=1;n<=13;n++)assert.ok(ids.includes('MULTICH-'+String(n).padStart(3,'0')), 'missing V21 multi-chassis requirement '+n);
  for(let n=1;n<=13;n++)assert.ok(ids.includes('WRECK-'+String(n).padStart(3,'0')), 'missing V22 recovered wreck and refit requirement '+n);
  for(let n=1;n<=20;n++)assert.ok(ids.includes('DERELICT-'+String(n).padStart(3,'0')), 'missing V23 honorable salvage and multi-chassis requirement '+n);
  for(let n=1;n<=12;n++)assert.ok(ids.includes('TOW-'+String(n).padStart(3,'0')), 'missing V24 articulated trailer deliverable '+n);
  for(let n=1;n<=7;n++)assert.ok(ids.includes('HEIR-'+String(n).padStart(3,'0')), 'missing source-aware heir continuity task '+n);
  for (let i = 1; i <= 20; i++) {
    assert.ok(ids.includes('ARC-' + String(i).padStart(3, '0')));
  }
  for (let i = 1; i <= 24; i++) {
    assert.ok(ids.includes('LOYRUN-' + String(i).padStart(3,'0')));
  }
  assert.ok(ids.includes('RARE-001'));
  assert.ok(ids.includes('RARE-002'));
  for(let n=1;n<=8;n++)assert.ok(ids.includes('TMWARN-'+String(n).padStart(3,'0')));
  for (const forbidden of ['IMPLEMENTE', 'CERTIFIE_1:1']) {
    assert.ok(!lines.some(line => line.includes(forbidden + ',')), 'no pretend-delivery status');
  }
});


// V7 contracts replay the existing eight physical hunts; they are not the
// 120 bespoke V2 chapters. The identity map and stage sequence must be stable.
test('thirty-three independent loyalty arcs stage 198 actual campaign contracts without duplicating narrative maps',()=>{
  const text=readFileSync(new URL('../app/game/systems/companionLoyaltyContractsV1.ts',import.meta.url),'utf8');
  const match=text.match(/export const COMPANION_LOYALTY_CONTRACTS_V1 = (\[[\s\S]*?\]) as const;/);
  assert.ok(match,'literal V1 contract catalogue must remain auditable');
  const base=JSON.parse(match[1].replace(/,\s*\.\.\.ADDITIONAL_HERO_LOYALTY_CONTRACTS_V20\s*,\s*\.\.\.APPRENTICE_LOYALTY_CONTRACTS_V4\s*,?\s*(?=\])/,''));
  const added=readFileSync(new URL('../app/game/systems/additionalCanonicalHeroesV20.ts',import.meta.url),'utf8');
  const addedMatch=added.match(/export const ADDITIONAL_HERO_LOYALTY_CONTRACTS_V20 = (\[[\s\S]*?\]) as const;/);
  assert.ok(addedMatch);
  const addedArcs=JSON.parse(addedMatch[1]);
  assert.equal(addedArcs.length,14);
  const arcs=[...base,...addedArcs];
  assert.equal(arcs.length,33);
  const allowed=new Set(['cadet-sable','cadet-cendre','serpent-vanguard','cinder-warden',
    'lance-fendue','ash-scar','cold-trace','avp-scar-memory','avp-celtic-memory',
    'avp-chopper-memory','phg-exalted-guest','avp-dark-guest',
    'avp-scar-pre2004','avp-celtic-pre2004','avp-chopper-pre2004',
    'pred-jungle-pre1987','pred2-city-pre1997','pred-jungle-memory','pred2-city-memory']);
  for(const arc of addedArcs) allowed.add(arc.id);
  assert.deepEqual(new Set(arcs.map(arc=>arc.id)),allowed);
  const ids=new Set();
  for(const arc of arcs) {
    assert.equal(arc.chapters.length,6,arc.id);
    for(const [index,chapter] of arc.chapters.entries()) {
      assert.equal(chapter.chapter,index+1);
      assert.equal(chapter.questId,'LOYPLAY-'+arc.id.toUpperCase()+'-'+(index+1));
      assert.ok(!ids.has(chapter.questId));
      ids.add(chapter.questId);
      assert.equal(chapter.requiredPresence,'selected-triad-member');
      assert.ok(chapter.requiredScore>=60&&chapter.requiredScore<=100);
      assert.ok(chapter.requiredScans>=2);
      assert.equal(chapter.choiceOptions.length,2);
      if(index===5)assert.deepEqual(chapter.choiceOptions.map(c=>c.id),['pledged','independent']);
      else assert.deepEqual(chapter.choiceOptions.map(c=>c.id),['respect','rupture']);
    }
  }
  assert.equal(ids.size,198);
});
