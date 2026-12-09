import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const root=fileURLToPath(new URL("../",import.meta.url));
const built=await build({stdin:{
    contents:[
      'export * as production from "./app/game/systems/biomaskProductionV24.ts";',
      'export * as options from "./app/game/hunterLookOptions.ts";',
      'export * as references from "./app/game/biomaskCatalogueV62.ts";',
      'export * as concepts from "./app/game/conceptBiomasksV133.ts";',
      'export * as editions from "./app/game/biomaskEditions.ts";',
      'export * as roster from "./app/game/hunterLore.ts";',
      'export * as phg from "./app/game/systems/biomaskSourceReconciliationV241.ts";',
    ].join("\n"),resolveDir:root,loader:"ts"},
  bundle:true,platform:"node",format:"esm",write:false,logLevel:"silent",
});
const api=await import("data:text/javascript;base64,"+
  Buffer.from(built.outputFiles[0].text).toString("base64"));
const registry=api.production.CURRENT_BIOMASK_PRODUCTION_V24;
const totals=api.production.BIOMASK_PRODUCTION_COUNTS_V24;

test("V24 tracks the exact union of 33 historical masks and 442 source editions without certifying their art",()=>{
  const selected=api.options.MASK_OPTIONS.filter(option=>option.id!==null);
  const historicalIds=[
    ...api.references.REFERENCE_BIOMASKS_V62.map(mask=>mask.id),
    ...api.references.PRESERVED_BIOMASKS_V62.map(mask=>mask.id),
    ...api.concepts.Y_A_U_T_J_A_CONCEPT_MASKS_V133.map(mask=>mask.id),
    "elder",
  ];
  const editionIds=api.editions.EQUIPPABLE_BIOMASK_EDITIONS.map(edition=>edition.key);
  assert.equal(historicalIds.length,33);
  assert.equal(editionIds.length,442);
  const expectedIds=new Set([...historicalIds,...editionIds]);
  assert.equal(expectedIds.size,475,"source editions have distinct keys from the historical masks");
  assert.equal(selected.length,475);
  assert.deepEqual(new Set(selected.map(option=>option.id)),expectedIds);
  assert.equal(registry.length,selected.length);
  assert.equal(totals.registered,475);
  assert.equal(new Set(registry.map(item=>item.id)).size,registry.length);
  assert.deepEqual(new Set(registry.map(item=>item.id)),new Set(selected.map(item=>item.id)));
  assert.equal(totals.referenceGuided,api.references.REFERENCE_BIOMASKS_V62.length);
  assert.equal(totals.preservedOriginal,api.references.PRESERVED_BIOMASKS_V62.length);
  assert.equal(totals.conceptOriginal,api.concepts.Y_A_U_T_J_A_CONCEPT_MASKS_V133.length);
  assert.equal(totals.clanOriginal,1);
  assert.deepEqual(registry.filter(mask=>mask.provenance==="clan-original").map(mask=>mask.id),["elder"]);
  assert.equal(totals.sourceEditions,442);
  assert.deepEqual(new Set(registry.filter(mask=>mask.provenance==="source-edition").map(mask=>mask.id)),
    new Set(editionIds));
  assert.equal(totals.sourceFidelityCertified,0);
  assert.equal(totals.actualFileVerifiedInStaticCatalogue,0);
  assert.equal(totals.distinctShapesCertified,0);
  assert.equal(totals.hunterPresets,api.roster.HUNTER_PRESETS.length);
  assert.equal(registry.reduce((total,mask)=>total+mask.usedByPresetIds.length,0),
    api.roster.HUNTER_PRESETS.filter(p=>p.biomaskId!==null).length,
    "all source hunter presets must map to a real selectable mask ID");
  assert.equal(totals.masksUsedByMultiplePresets,registry.filter(x=>x.multiplePresetUsers).length);
  assert.ok(registry.every(item=>item.actualFileVerified===false&&item.sourceFidelityCertified===false&&
    item.ownershipGranted===false&&item.distinctShapeCertified===false));
});

test("V24 preserves every source edition's exact work, edition and source instead of labelling it Elder original",()=>{
  for(const edition of api.editions.EQUIPPABLE_BIOMASK_EDITIONS){
    const mask=api.production.biomaskProductionByIdV24(edition.key);
    assert.ok(mask,edition.key);
    assert.equal(mask.provenance,"source-edition",edition.key);
    assert.equal(mask.sourceWork,edition.work);
    assert.equal(mask.sourceUrl,edition.source);
    assert.deepEqual(mask.sourceEdition,{id:edition.id,edition:edition.edition,label:edition.editionLabel});
    assert.equal(mask.rigPath,edition.face);
    assert.equal(mask.evidence,"registered-path-unverified");
    assert.equal(mask.sourceFidelityCertified,false);
    assert.equal(mask.actualFileVerified,false);
    assert.equal(mask.distinctShapeCertified,false);
    assert.equal(mask.ownershipGranted,false);
  }
  assert.equal(api.production.biomaskProductionQueryV24({provenance:"source-edition"}).length,442);
  for(const mask of registry.filter(mask=>mask.provenance!=="source-edition")){
    assert.equal(mask.sourceEdition,null);
    assert.equal(mask.sourceUrl,null);
  }
});

test("V24 makes inherited V3 shells and conceptual masks explicit without minting film equipment",()=>{
  for (const mask of api.references.PRESERVED_BIOMASKS_V62) {
    const item=api.production.biomaskProductionByIdV24(mask.id);
    assert.equal(item.provenance,"preserved-original");
    assert.equal(item.evidence,"inherited-shape-not-unique");
    assert.equal(item.originalSharedShapeId,mask.legacyMaskId);
    assert.notEqual(item.id,item.originalSharedShapeId);
  }
  for(const item of registry.filter(item=>item.provenance==="concept-original")) {
    assert.equal(item.sourceFidelityCertified,false);
    assert.match(item.rigPath,/\/game\/assets\/v133\/concept-masks\//);
  }
  for(const id of ["jungle","city","scar","celtic","chopper","wolf","feral","enforcer"]) {
    const item=api.production.biomaskProductionByIdV24(id);
    assert.ok(item.sourceWork.length>4);
    assert.equal(item.provenance,"reference-guided");
    assert.equal(item.requiredViews.length,5);
    assert.ok(item.requiredMotions.includes("mask-equip"));
    assert.ok(item.productionTasks.some(task=>task.includes("pivots")));
  }
  assert.equal(api.production.biomaskProductionByIdV24("missing-actor-biomask"),null);
  assert.equal(api.production.biomaskProductionQueryV24({sharedOnly:true}).length,totals.preservedOriginal);
  assert.equal(api.production.biomaskProductionQueryV24({name:"SCAR"}).some(mask=>mask.id==="scar"),true);
});

test("V24 file auditor checks real PNG/WebP bytes, alpha, hashes, missing status and emits a reproducible manifest",()=>{
  const dir=mkdtempSync(join(tmpdir(),"yautja-mask-v24-"));
  const file=join(dir,"report.json");
  try{
    const stdout=execFileSync(process.execPath,[
      fileURLToPath(new URL("../scripts/audit-biomask-customization-v24.mjs",import.meta.url)),
      "--check","--report",file,
    ],{cwd:root,encoding:"utf8",timeout:120_000});
    const result=JSON.parse(stdout.trim());
    const report=JSON.parse(readFileSync(file,"utf8"));
    assert.equal(report.trackedMasks,totals.registered);
    assert.equal(report.masks.length,totals.registered);
    assert.equal(result.invalid,0,"unsafe or corrupted source assets are not silently accepted");
    assert.ok(report.uniquePaths>=totals.registered);
    assert.equal(report.disclaimer.includes("never verified 1:1"),true);
    for(const entry of report.masks){
      const source=api.production.biomaskProductionByIdV24(entry.id);
      assert.equal(entry.provenance,source.provenance);
      assert.equal(entry.sourceWork,source.sourceWork);
      assert.equal(entry.sourceUrl,source.sourceUrl);
      assert.deepEqual(entry.sourceEdition,source.sourceEdition);
      const evidenceStatuses=["missing","missing-unverified","tracked-not-materialized","present-alpha","present-no-alpha"];
      assert.ok(evidenceStatuses.includes(entry.thumbnail.status),entry.id);
      assert.ok(evidenceStatuses.includes(entry.rig.status),entry.id);
      assert.equal(entry.sourceFidelityCertified,false);
      assert.equal(entry.animationCertified,false);
    }
    const counted=report.statusCounts;
    assert.equal(Object.values(counted).reduce((a,b)=>a+b,0),report.uniquePaths);
    assert.equal(report.schemaVersion,2);
    assert.ok(["available","unavailable"].includes(report.repository.status));
    assert.equal(report.trackedNotMaterializedPaths.length,counted["tracked-not-materialized"]??0);
    assert.equal(report.unverifiedMissingPaths.length,counted["missing-unverified"]??0);
    assert.equal(report.missingPaths.length,counted.missing??0);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test("V24 provides only exact anchored paths for hydrating its live image catalogue",()=>{
  const stdout=execFileSync(process.execPath,[
    fileURLToPath(new URL("../scripts/audit-biomask-customization-v24.mjs",import.meta.url)),
    "--list-sparse-paths",
  ],{cwd:root,encoding:"utf8",timeout:120_000});
  const actual=stdout.trim().split("\n");
  const expected=[...new Set(registry.flatMap(mask=>[mask.thumbnailPath,mask.rigPath]))]
    .sort().map(url=>"/public"+url);
  assert.deepEqual(actual,expected);
  assert.ok(actual.every(value=>/^\/public\/game\/[A-Za-z0-9._/-]+\.(png|webp)$/i.test(value)));
});

test("V24 is connected to Dev inventory with filters and never creates an acquisition endpoint",()=>{
  const page=readFileSync(new URL("../app/dev/lore-inventory.tsx",import.meta.url),"utf8");
  const board=readFileSync(new URL("../app/dev/biomask-production-v24.tsx",import.meta.url),"utf8");
  const src=readFileSync(new URL("../app/game/systems/biomaskProductionV24.ts",import.meta.url),"utf8");
  assert.match(page,/BiomaskProductionBoardV24/);
  assert.match(board,/data-dev-biomask-production-v24/);
  assert.match(board,/data-biomask-provenance-v24/);
  assert.match(board,/"source-edition":"Éditions issues du registre de sources/);
  assert.match(board,/count\.sourceEditions/);
  assert.match(board,/mask\.sourceEdition\.label/);
  assert.match(board,/href=\{mask\.sourceUrl\}/);
  assert.match(board,/data-biomask-verify-paths-v24/);
  assert.match(board,/method:"HEAD"/);
  assert.match(board,/contentType\.startsWith\("image\/"/);
  assert.match(board,/Chemins candidats et travaux à accomplir/);
  assert.doesNotMatch(src,/(applySave|grantItem|purchaseBiomask|unlockMask|setSave)\(/);
});


test("V24.1 cross-checks official PHG shapes, mask tints, warpaints and compatibility as different things",()=>{
  const counts=api.phg.PHG_MASK_SOURCE_COUNTS_V241;
  const entries=api.phg.PHG_MASK_SOURCE_RECONCILIATION_V241;
  assert.deepEqual({
    geometry:counts.geometry,tint:counts.tint,warpaint:counts.warpaint,
    compatibility:counts.compatibility,studiedTints:counts.studiedTints,
  },{geometry:3,tint:8,warpaint:6,compatibility:3,studiedTints:7});
  assert.equal(entries.length,20);
  assert.equal(new Set(entries.map(entry=>entry.id)).size,entries.length);
  assert.ok(entries.every(entry=>entry.canGrantGameMask===false&&
    entry.fidelityCertified1to1===false&&entry.sourceUrl.startsWith("https://")));
  const geometry=api.phg.phgMaskSourceRequirementsV241({kind:"geometry"});
  assert.equal(geometry.length,3);
  assert.ok(geometry.every(entry=>entry.nativeMaskId===null &&
    entry.nextAction.includes("coque indépendante")),
    "mask source geometry remains distinct from runtime City/Berserker masks");
  const tints=api.phg.phgMaskSourceRequirementsV241({kind:"tint"});
  assert.equal(tints.length,8);
  assert.equal(tints.filter(x=>x.originalStudyAvailable).length,7);
  assert.equal(tints.filter(x=>x.conceptStudyMaskId!==null).length,7);
  const ogre=tints.find(x=>x.sourceId==="mask-ogre");
  assert.equal(ogre.originalStudyAvailable,false);
  assert.equal(ogre.conceptStudyMaskId,null);
  assert.ok(tints.some(x=>x.sourceId==="mask-requiem" &&
    x.conceptStudyMaskId==="concept-v133-requiem"));
  assert.equal(api.phg.phgMaskSourceRequirementsV241({kind:"warpaint"}).length,6);
  assert.equal(entries.find(x=>x.id==="phg-compatibility:pirate").nativeMaskId,null,
    "a compatibility rule for an unregistered mask never manufactures it");
  assert.equal(counts.newlySelectableByThisAudit,0);
  assert.equal(counts.officialGeometryCertified1to1,0);
});

test("V24.1 PHG reconciliation appears in the actual Dev page as references, not grants",()=>{
  const ui=readFileSync(new URL("../app/dev/biomask-production-v24.tsx",import.meta.url),"utf8");
  assert.match(ui,/data-dev-phg-mask-source-v241/);
  assert.match(ui,/data-phg-mask-source-filter-v241/);
  assert.match(ui,/data-phg-source-id-v241/);
  assert.match(ui,/sourceUrl/);
  assert.doesNotMatch(ui,/onClick=.*unlock|grantBiomask\(/);
});
