import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const data=JSON.parse(readFileSync(new URL('../app/game/data/loreCoverageCandidatesV5.json',import.meta.url),'utf8'));
const buildResult=await build({stdin:{
  contents: ['export * as audit from "./app/game/systems/loreCoverageAuditV5.ts";',
    'export * as roster from "./app/game/catalogueRoster.ts";',
    'export * as hunters from "./app/game/hunterLore.ts";',
    'export * as mobility from "./app/game/systems/mobility/catalogue.ts";',
    'export * as ships from "./app/game/shipCatalogue.ts";',
    'export * as enemies from "./app/game/enemyRosterV7.ts";'].join('\n'),
  resolveDir:fileURLToPath(root),loader:'ts'
},bundle:true,platform:'node',format:'esm',write:false,logLevel:'silent'});
const api=await import('data:text/javascript;base64,'+Buffer.from(buildResult.outputFiles[0].text).toString('base64'));

test('48 audit dossiers are unique, contain sources and cannot grant inventory/rig/canon',()=>{
  assert.equal(data.entries.length,48);
  assert.equal(data.status,'audit-not-runtime-no-free-grants');
  const ids=new Set(), allowed=new Set(['P0','P1','P2']);
  const species=new Set();
  for(const candidate of data.entries){
    assert.ok(!ids.has(candidate.id),'candidate duplicated '+candidate.id);
    ids.add(candidate.id);
    assert.ok(allowed.has(candidate.priority));
    assert.ok(candidate.name && candidate.status && candidate.category);
    assert.ok(candidate.source && candidate.sourceTrust);
    assert.ok(candidate.assetGap.length>=15);
    assert.ok(candidate.existing && Object.hasOwn(candidate.existing,'masterRosterId'));
    assert.equal(candidate.production.runtimeStatus,'audit-only');
    assert.equal(candidate.production.assetStatus,'unverified-1to1');
    assert.equal(candidate.production.artReviewRequired,true);
    assert.equal(candidate.sourceAudit.relationshipCanonical,false);
    assert.ok(Array.isArray(candidate.methods)&&candidate.methods.length>=1);
    if(candidate.category==='yautja-morphology')species.add(candidate.id);
  }
  assert.ok(species.size>=4);
  assert.equal(api.audit.LORE_COVERAGE_SCOPE_V5.generatedSpritesByThisAudit,0);
  assert.equal(api.audit.LORE_COVERAGE_SCOPE_V5.newlyRecruitableByThisAudit,0);
});

test('the 48 candidates reconcile to actual existing catalogues and no anchor drifts',()=>{
  const inspections=api.audit.LORE_COVERAGE_INSPECTIONS_V5;
  assert.equal(inspections.length,48);
  const summary=api.audit.loreCoverageSummaryV5(inspections);
  assert.deepEqual(summary.sourceAnchorDrift,[]);
  assert.equal(summary.candidates,48);
  assert.equal(summary.certified1to1,0);
  assert.equal(summary.newSpeciesValidated,0);
  assert.equal(summary.newPlayableContent,0);
  assert.equal(api.audit.LORE_COVERAGE_SCOPE_V5.mobilityModels,50);
  assert.ok(api.audit.LORE_COVERAGE_SCOPE_V5.hunterPresets>=50);
  assert.ok(api.audit.LORE_COVERAGE_SCOPE_V5.sourceRows>=260);
  assert.ok(summary.linkedToMaster>20,'most named Predators are already catalogued');
  const viper=inspections.find(x=>x.entry.id==='V5-HUN-VIPER');
  assert.ok(viper.inMasterRoster);
  assert.ok(viper.inMobilityCatalogue,'Viper Blade Fighter already has a model, not a 51st new vehicle');
  assert.equal(viper.inHunterPresets,false,'Viper does not have a hunter preset yet');
  const jotun=inspections.find(x=>x.entry.id==='V5-HUN-JOTUN-PHG');
  assert.equal(jotun.inHunterPresets,true,'Grendel/Jotun already has an existing character preset');
  const father=inspections.find(x=>x.entry.id==='V5-HUN-FATHER-PHG');
  assert.equal(father.inHunterPresets,true,'Njohrr must not be duplicated by the Father PHG variant');
  assert.equal(inspections.find(x=>x.entry.id==='V5-FAUNA-KALISK-ADULT').inEnemyRoster,true,
    'existing Kalisk juvenile is source for a new adult boss, not proof adult exists');
  assert.equal(inspections.find(x=>x.entry.id==='V5-FAUNA-BONEBISON').inMobilityCatalogue,true,
    'game-original war mount is not proof of canon domestication');
  assert.equal(inspections.find(x=>x.entry.id==='V5-FAUNA-BUD').inMasterRoster,false,
    'Bud is a creature and must not enter the Yautja roster');
});

test('taxonomy keeps biology, profession, cosmetics, equipment and vehicles separate',()=>{
  const items=data.entries;
  for(const id of ['V5-HUN-SUPER','V5-HUN-FERAL','V5-HUN-FOURARMS','V5-HUN-BIONIC']){
    assert.equal(items.find(x=>x.id===id).category,'yautja-morphology');
  }
  for(const id of ['V5-ALLY-THIA','V5-HUN-MACHIKO','V5-ALLY-TESSA']){
    assert.equal(items.find(x=>x.id===id).category,'non-yautja-ally');
  }
  for(const id of ['V5-WEAP-CHAIN','V5-WEAP-SHOCK','V5-WEAP-SWORD']){
    assert.equal(items.find(x=>x.id===id).category,'weapon-asset');
  }
  assert.equal(new Set(items.map(x=>x.id)).size,48);
  for(const item of items.filter(x=>x.category==='vehicle-variant'||x.category==='vehicle-completion')){
    assert.ok(item.existing.mobilityModelId,'do not invent a 51st vehicle where models already exist');
  }
});

test('developer interface presents gaps, category and priorities without write actions',()=>{
  const panel=readFileSync(new URL('../app/dev/lore-inventory.tsx',import.meta.url),'utf8');
  const client=readFileSync(new URL('../app/dev/client.tsx',import.meta.url),'utf8');
  assert.match(panel,/data-dev-lore-inventory-v5/);
  assert.match(panel,/data-lore-gap-id/);
  assert.match(panel,/data-dev-lore-category/);
  assert.match(panel,/data-dev-lore-priority/);
  assert.match(panel,/Voir la référence indiquée/);
  assert.match(client,/LoreCoverageInventoryV5/);
  assert.ok(api.audit.findLoreCoverageV5({query:'viper'}).some(x=>x.entry.id==='V5-HUN-VIPER'));
  assert.ok(api.audit.findLoreCoverageV5({category:'fauna-enemy'}).length>=4);
  assert.ok(api.audit.findLoreCoverageV5({unlinkedOnly:true}).every(x=>!x.hasAnyCatalogueAnchor));
  assert.equal(api.audit.LORE_COVERAGE_INSPECTIONS_V5.every(x=>x.visualCertification==='unverified'),true);
});
