import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';

const qa=homeworldSceneSsrV78();
const audit=qa.load('app/game/systems/additionalHeroSourceAuditV20.ts');
const presets=qa.load('app/game/hunterLore.ts');
const source=qa.load('app/game/systems/additionalCanonicalHeroesV20.ts');

test('every one of the 53 visual hunter presets is reconciled, including nineteen existing untracked ones',()=>{
  const counts=audit.HERO_PRESET_RECONCILIATION_V20;
  assert.equal(presets.HUNTER_PRESETS.length,53);
  assert.equal(counts.visualPresets,53);
  assert.equal(counts.sourceRows,56);
  assert.equal(counts.sourceOnlyRows,3);
  assert.equal(counts.sourceIdsUnique,true);
  assert.equal(audit.ADDITIONAL_SOURCE_PRESET_AUDIT_V20.length,19);
  assert.deepEqual(counts.visualPresetsUnmapped,[]);
  assert.equal(counts.originalHeroesPlayableFromTheseEntries,0);
  assert.equal(counts.newlyCertifiedSprites,0);
  assert.equal(counts.newlyRecruitedHeroes,0);
  const all=new Set(audit.COMPLETE_HERO_SOURCE_COVERAGE_V20.map(item=>item.presetId));
  for(const entry of presets.HUNTER_PRESETS)assert.ok(all.has(entry.id),entry.id);
  for(const record of audit.ADDITIONAL_SOURCE_PRESET_AUDIT_V20){
    assert.equal(record.playableInCampaign,false);
    assert.equal(record.requiresLoreVerification,true);
    assert.equal(record.successorId,null);
    assert.ok(typeof record.notes==='string'&&record.notes.length>10);
  }
});

test('Lost Tribe elders and 2004 temple guards cannot be given fake mortal fates or family lines',()=>{
  const sources=audit.ADDITIONAL_SOURCE_PRESET_AUDIT_V20;
  const lost=['boar','shaman','lost-borg','snake','warrior','guardian','lost-scout','lost-stalker'];
  for(const id of lost){
    const row=sources.find(item=>item.presetId===id);
    assert.ok(row);
    assert.equal(row.fate,'unconfirmed');
    assert.equal(row.storyYear,1997);
    assert.equal(row.successorId,null);
    assert.match(row.plan,/lost-tribe/);
  }
  for(const id of ['ancient-warrior','temple-guard','kok-arena-guard']){
    const row=sources.find(item=>item.presetId===id);
    assert.ok(row);
    assert.equal(row.successorId,null);
    assert.equal(row.playableInCampaign,false);
  }
});

test('PHG women/veterans, Rage War clan leader and Concrete Jungle cyborg remain source-only until verified',()=>{
  for(const id of ['stone-heart','valkyrie','cleopatra','bionic','hashori','bad-blood-comic']){
    const r=audit.ADDITIONAL_SOURCE_PRESET_AUDIT_V20.find(x=>x.presetId===id);
    assert.ok(r,id);
    assert.equal(r.fate,'unconfirmed');
    assert.equal(r.storyYear,null,'release date does not imply the year of death');
    assert.equal(r.requiresLoreVerification,true);
    assert.equal(r.playableInCampaign,false);
  }
  const wolf=source.ADDITIONAL_HISTORICAL_HEROES_V20.find(x=>x.sourceCharacter==='Wolf');
  assert.equal(wolf.fateYear,2004);
  assert.equal(wolf.sourcePresetId,'wolf');
  assert.equal(wolf.sourceRosterId,'Y-250');
  const classic=source.ADDITIONAL_HISTORICAL_HEROES_V20.find(x=>x.sourcePresetId==='classic-captive');
  assert.equal(classic.sourceCharacter,'Crucified Predator');
  assert.equal(classic.sourceRosterId,'Y-058');
});

test('Dev inventory shows explicit source-only statuses and never invents 19 live crew recruits',()=>{
  const dev=readFileSync(new URL('../app/dev/lore-inventory.tsx',import.meta.url),'utf8');
  assert.match(dev,/data-dev-extra-hero-presets-v20/);
  assert.match(dev,/HERO_PRESET_RECONCILIATION_V20/);
  assert.match(dev,/data-dev-source-preset-audit/);
  assert.match(dev,/sourceIdsUnique|sourceRows/);
});
