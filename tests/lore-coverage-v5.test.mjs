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
    'export * as enemies from "./app/game/enemyRosterV7.ts";',
    'export * as stats from "./app/game/systems/loreCandidateStatsV5.ts";',
    'export * as archetypes from "./app/game/systems/hunterArchetypeDesignV5.ts";'].join('\n'),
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


test('all 48 candidates have individual rarity, intended level and complete typed stat fields',()=>{
  const counts = { 1:0,2:0,3:0,4:0,5:0 };
  for (const candidate of data.entries) {
    const balance=candidate.balancing;
    assert.ok(balance.tier>=1 && balance.tier<=5);
    assert.equal(balance.recommendedLevel,(balance.tier-1)*10+1);
    assert.equal(balance.targetCap,50);
    assert.equal(balance.status,'design-only-no-runtime-xp');
    assert.equal(balance.numericHealthDamageArmorSource,'not-established-for-this-new-candidate');
    assert.equal(candidate.taxonomy.newCanonicalRaceAsserted,false);
    counts[balance.tier]++;
    const stats=api.stats.loreCandidateStatsV5(candidate);
    assert.ok(stats.length>=20,candidate.id+' has sufficient typed stats');
    assert.equal(new Set(stats.map(stat=>stat.id)).size,stats.length,
      candidate.id+' stats must not duplicate IDs');
    assert.ok(stats.some(stat=>stat.evidence==='design-only'&&stat.value===null),
      'missing gameplay stats cannot be fabricated');
    for (const s of stats) {
      assert.ok(s.id&&s.label&&s.unit!==undefined);
      if (s.evidence==='source-catalogue') {
        assert.match(s.id,/^source-model-/);
        assert.ok(candidate.existing.mobilityModelId,'source indices require a native model');
        assert.equal(typeof s.value,'number');
      } else {
        assert.equal(s.value,null,candidate.id+':'+s.id);
      }
    }
  }
  assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),48);
});

test('candidate anatomy-specific stats are appropriate for Kalisk, flora, gauntlets and drones',()=>{
  const get=id=>api.stats.loreCandidateStatsV5(data.entries.find(candidate=>candidate.id===id));
  const boss=get('V5-FAUNA-KALISK-ADULT');
  assert.ok(boss.some(s=>s.id==='regeneration'));
  assert.ok(boss.some(s=>s.id==='phases'));
  const bud=get('V5-FAUNA-BUD');
  assert.ok(bud.some(s=>s.id==='shelledRoll'));
  assert.ok(bud.some(s=>s.id==='bond'));
  const grass=get('V5-FLORA-RAZOR');
  assert.ok(grass.some(s=>s.id==='contactDamage'));
  assert.ok(grass.some(s=>s.id==='hazardZone'));
  const sword=get('V5-WEAP-SWORD');
  assert.ok(sword.some(s=>s.id==='hitbox'));
  assert.ok(sword.some(s=>s.id==='armorPenetration'));
  const drone=get('V5-WEAP-DRONE');
  assert.ok(drone.some(s=>s.id==='scanRadius'));
  assert.ok(drone.some(s=>s.id==='signalRange'));
  const vehicle=get('V5-VEH-BLADE-VIPER');
  assert.ok(vehicle.some(s=>s.id==='source-model-speed'));
  assert.equal(vehicle.find(s=>s.id==='source-model-speed')?.evidence,'source-catalogue');
  assert.ok(vehicle.some(s=>s.id==='hullHP'&&s.value===null),'vehicle HP has not been invented');
});

test('developer interface renders levels, stats and source distinctions as read-only plans',()=>{
  const panel=readFileSync(new URL('../app/dev/lore-inventory.tsx',import.meta.url),'utf8');
  const css=readFileSync(new URL('../app/dev/lore-inventory.module.css',import.meta.url),'utf8');
  assert.match(panel,/data-lore-balance/);
  assert.match(panel,/loreCandidateStatsV5/);
  assert.match(panel,/data-lore-stat-panel/);
  assert.match(panel,/Non défini/);
  assert.match(css,/\.statDetails/);
  assert.equal(data.entries.some(e=>e.production.runtimeStatus!=='audit-only'),false);
});


test('22 classes of gameplay are not 22 new races, weapons, purchases or automatic Enforcers',()=>{
  const roster=api.archetypes.HUNTER_ARCHETYPE_DESIGNS_V5;
  assert.equal(roster.length,22);
  assert.equal(new Set(roster.map(item=>item.id)).size,22);
  assert.equal(api.archetypes.HUNTER_ARCHETYPE_COUNTS_V5.canonicalNewSpecies,0);
  assert.equal(api.archetypes.HUNTER_ARCHETYPE_COUNTS_V5.currentlyEquippedByThisCatalogue,0);
  const sixMorphs=['classic','elder','super','feral','huntress','young'];
  for(const item of roster) {
    assert.equal(item.independentOfSpecies,true);
    assert.equal(item.playableStatus,'design-only');
    assert.equal(item.recommendedLevel,(item.tier-1)*10+1);
    assert.equal(item.targetCap,50);
    assert.equal(item.compatibleBodyMorphsToValidate.length,6);
    assert.deepEqual([...item.compatibleBodyMorphsToValidate],sixMorphs);
    assert.ok(item.unlockProposal.gate && item.sourceFiles.length);
    assert.ok(item.statsFocus.length>=2 && item.weaknesses.length>=1);
    if(item.faction==='enforcer') assert.ok(/mandat|judiciaire/i.test(item.unlockProposal.gate));
    if(item.faction==='bad-blood') {
      assert.equal(item.unlockProposal.method,'faction');
      assert.ok(/renégat|rupture|réseau|pacte clandestin/i.test(item.unlockProposal.gate));
    }
  }
  const dev=readFileSync(new URL('../app/dev/lore-inventory.tsx',import.meta.url),'utf8');
  assert.match(dev,/data-dev-lore-archetypes-v5/);
  assert.match(dev,/data-dev-archetype/);
  assert.ok(roster.some(item=>item.id==='hound-master'));
  assert.ok(roster.some(item=>item.id==='enforcer-tracker'));
  assert.ok(roster.some(item=>item.id==='clan-scout-pilot'));
  assert.match(roster.find(item=>item.id==='bad-blood-hunter').unlockProposal.gate,/distinct d’un exil non coupable/,
    'An exile without guilt must not automatically qualify a Bad Blood faction pact');
});
