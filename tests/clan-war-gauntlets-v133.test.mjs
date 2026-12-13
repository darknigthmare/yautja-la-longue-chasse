import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { readHunterGauntletV133 } from "../app/game/systems/useHunterGauntletV133.ts";
import { gauntletStorageKeyV132,serializeGauntletPreferenceV132 } from "../app/game/systems/clanWarGauntletCatalogV132.ts";

const read=(path)=>readFileSync(fileURLToPath(new URL("../"+path,import.meta.url)),"utf8");

test("global gauntlet equipment is isolated by hunter, rank and local storage permissions",()=>{
  const hunterA="A-trophy-slot",hunterB="B-trophy-slot";
  const payload=serializeGauntletPreferenceV132(hunterA,"wolf","elite");
  const storage={getItem:key=>key===gauntletStorageKeyV132(hunterA)?payload:null};
  assert.equal(readHunterGauntletV133(storage,hunterA,"elite",new Map()),"wolf");
  assert.equal(readHunterGauntletV133(storage,hunterB,"elder",new Map()),"jungle-hunter");
  assert.equal(readHunterGauntletV133(storage,hunterA,"blooded",new Map()),"jungle-hunter");
  assert.equal(readHunterGauntletV133({getItem:()=>"{invalid"},hunterA,"elite",new Map()),"jungle-hunter");
  const fallback=new Map([[gauntletStorageKeyV132(hunterA),"city-hunter"]]);
  assert.equal(readHunterGauntletV133({getItem:()=>{throw new Error("denied");}},hunterA,"blooded",fallback),"city-hunter");
  assert.equal(readHunterGauntletV133(storage,hunterA,"blooded",fallback),"city-hunter");
  assert.equal(readHunterGauntletV133(null,hunterA,"young-blood",fallback),"jungle-hunter");
});

test("gauntlet UI integrates with the REAL ship armory, character and clan war",()=>{
  const panel=read("app/game/ClanWarPanelV85.tsx");
  const game=read("app/game/GameClient.tsx");
  const rig=read("app/game/HunterRigPreview.tsx");
  const inspection=read("app/game/BiomaskInspectionPreviewV1.tsx");
  const operation=read("app/game/ClanWarOperationsV115.tsx");
  const bible=read("app/game/ClanWarBibleV6Panel.tsx");
  assert.match(game,/data-testid="hunter-gauntlet-slot-v133"/);
  assert.match(game,/useHunterGauntletV133\(save.createdAt,save.profile.rankId,save.gauntletV134\)/);
  assert.match(game,/gauntletVariantId=\{hunterGauntlet.equippedId\}/);
  // The three previews and each Homeworld parent receive current owner equipment.
  // HuntCanvas preserves the V142 mission-start identity for a suspended hunt.
  const source=ts.createSourceFile("GameClient.tsx",game,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const elementCounts=new Map([["HunterRigPreview",2],["BiomaskInspectionPreviewV1",1],
    ["HomeworldHub",1],["HomeworldRegionV68",1],["HomeworldPassageV67",1]]);
  const elements=new Map([...elementCounts.keys()].map(name=>[name,[]]));
  const huntElements=[];
  function collectElements(node){
    if ((ts.isJsxSelfClosingElement(node)||ts.isJsxOpeningElement(node))&&ts.isIdentifier(node.tagName)) {
      elements.get(node.tagName.text)?.push(node);
      if(node.tagName.text==="HuntCanvas")huntElements.push(node);
    }
    ts.forEachChild(node,collectElements);
  }
  collectElements(source);
  assert.equal(elements.get("HunterRigPreview").length+elements.get("BiomaskInspectionPreviewV1").length,3,
    "All three character/armory previews retain the current owner's gauntlet, including the inspection wrapper.");
  for (const [name,count] of elementCounts) {
    const matches=elements.get(name);
    assert.equal(matches.length,count,name+" must retain its real JSX elements");
    for (const element of matches) {
      const props=element.attributes.properties.filter(property=>
        ts.isJsxAttribute(property)&&property.name.getText(source)==="gauntletVariantId");
      assert.equal(props.length,1,name+" must set one gauntlet identity directly");
      assert.ok(props[0].initializer&&ts.isJsxExpression(props[0].initializer),
        name+" must resolve its gauntlet identity from the current owner");
      assert.equal(props[0].initializer.expression?.getText(source),"hunterGauntlet.equippedId",
        name+" must use the owner-resolved equipped identity");
    }
  }
  // The customization preview now owns a local inspection clock. Prove that
  // this actual wrapper forwards the owner's gauntlet into the real renderer,
  // rather than merely accepting a replacement tag with the right prop name.
  const inspectionSource=ts.createSourceFile("BiomaskInspectionPreviewV1.tsx",inspection,
    ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const rigImport=inspectionSource.statements.find(node=>ts.isImportDeclaration(node)
    &&ts.isStringLiteral(node.moduleSpecifier)&&node.moduleSpecifier.text==="./HunterRigPreview");
  assert.equal(rigImport?.importClause?.name?.text,"HunterRigPreview",
    "The inspection wrapper imports the real renderer.");
  const wrapper=inspectionSource.statements.find(node=>ts.isFunctionDeclaration(node)
    &&node.name?.text==="BiomaskInspectionPreviewV1");
  assert.ok(wrapper?.parameters[0]&&ts.isObjectBindingPattern(wrapper.parameters[0].name));
  const parameter=wrapper.parameters[0].name;
  const rest=parameter.elements.filter(binding=>binding.dotDotDotToken);
  assert.equal(rest.length,1);
  assert.equal(rest[0].name.getText(inspectionSource),"preview");
  assert.equal(parameter.elements.some(binding=>!binding.dotDotDotToken
    &&(binding.propertyName??binding.name).getText(inspectionSource)==="gauntletVariantId"),false,
    "The rest props must retain gauntletVariantId.");
  const forwardedRigs=[];
  const collectForwarded=node=>{
    if((ts.isJsxSelfClosingElement(node)||ts.isJsxOpeningElement(node))
      &&ts.isIdentifier(node.tagName)&&node.tagName.text==="HunterRigPreview")forwardedRigs.push(node);
    ts.forEachChild(node,collectForwarded);
  };
  collectForwarded(wrapper);
  assert.equal(forwardedRigs.length,1,"The inspection wrapper retains one real renderer.");
  const attributes=forwardedRigs[0].attributes.properties;
  const spreads=attributes.filter(ts.isJsxSpreadAttribute);
  assert.equal(spreads.length,1,"No second prop spread may replace the owner-resolved gauntlet.");
  assert.equal(spreads[0].expression.getText(inspectionSource),"preview");
  assert.equal(attributes.some(prop=>ts.isJsxAttribute(prop)
    &&prop.name.getText(inspectionSource)==="gauntletVariantId"),false,
    "The inspection wrapper must not override its inherited gauntlet identity.");
  assert.equal(huntElements.length,1,"The real hunt must retain one owner-resolved gauntlet prop.");
  const huntIdentity=huntElements[0].attributes.properties.filter(prop=>
    ts.isJsxAttribute(prop)&&prop.name.getText(source)==="gauntletVariantId");
  assert.equal(huntIdentity.length,1);
  assert.ok(huntIdentity[0].initializer&&ts.isJsxExpression(huntIdentity[0].initializer));
  assert.equal(huntIdentity[0].initializer.expression?.getText(source),
    "huntResumePayload?.gauntletVariantId ?? hunterGauntlet.equippedId");
  // Evaluate the real rig attribute: a restricted hunt exposes no gauntlet,
  // while normal previews retain both the selected identity and its fallback.
  // The anatomy-only biomask inspection deliberately excludes that equipment.
  const rigSource=ts.createSourceFile("HunterRigPreview.tsx",rig,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const rigIdentities=[];
  const collectRigIdentity=node=>{
    if(ts.isJsxAttribute(node)&&node.name.getText(rigSource)==="data-gauntlet-equipped")rigIdentities.push(node);
    ts.forEachChild(node,collectRigIdentity);
  };
  collectRigIdentity(rigSource);
  assert.equal(rigIdentities.length,1);
  const identity=rigIdentities[0].initializer;
  assert.ok(identity&&ts.isJsxExpression(identity)&&identity.expression);
  const evaluate=context=>runInNewContext("("+identity.expression.getText(rigSource)+")",{
    inspectingBiomask:false,...context,
  });
  assert.equal(evaluate({showGauntlet:true,selectedGauntlet:{id:"wolf"}}),"wolf");
  assert.equal(evaluate({showGauntlet:true,selectedGauntlet:undefined}),"jungle-hunter");
  assert.equal(evaluate({showGauntlet:false,selectedGauntlet:{id:"wolf"}}),"none");
  assert.equal(evaluate({showGauntlet:false,selectedGauntlet:undefined}),"none");
  for (const showGauntlet of [false,true]) for (const selectedGauntlet of [undefined,{id:"wolf"}])
    assert.equal(evaluate({inspectingBiomask:true,showGauntlet,selectedGauntlet}),"none",
      "Anatomy-only inspection must not expose a gauntlet identity, including the default fallback.");
  assert.match(rig,/data-gauntlet-visual-validation="individual-v139-rig-blockout-not-film-approved"/);
  assert.match(panel,/useHunterGauntletV133\(save.createdAt, save.profile.rankId,save.gauntletV134\)/);
  assert.equal((panel.match(/<ClanWarAtlasV95\b/g)||[]).length,1);
  assert.match(bible,/holographic=\{holographic\}/);
  assert.match(operation,/data-testid="clan-operations-gauntlet-v133"/);
  assert.match(operation,/mode==="outer"/);
  assert.match(operation,/mode==="stealth"/);
  assert.match(operation,/mode==="rts"/);
});

test("Jungle Hunter blockout has corrected five horizontal glyph rows and safe unique SVG paint IDs",()=>{
  const art=read("app/game/HunterGauntletArtV132.tsx");
  const locker=read("app/game/ClanWarGauntletLockerV132.tsx");
  assert.match(art,/data-jungle-glyph-panel="five-horizontal-rows"/);
  assert.match(art,/Array.from\(\{length:5\}/);
  assert.match(art,/data-cover-position=\{coverOpen\?"open":"closed"\}/);
  assert.match(art,/useId\(\)/);
  assert.match(art,/\`\$\{uid\}-armour\`/);
  assert.match(locker,/coverOpen=\{coverOpen\}/);
  assert.match(locker,/Refermer le capot/);
  assert.match(art,/blockout-awaiting-source-review/);
});

test("all modified TS and TSX files at least parse, including the full GameClient",()=>{
  const paths=[
    "app/game/systems/useHunterGauntletV133.ts",
    "app/game/systems/gauntletCampaignV134.ts",
    "app/game/save.ts",
    "app/game/types.ts",
    "app/game/ClanWarGauntletV131.tsx",
    "app/game/ClanWarGauntletLockerV132.tsx",
    "app/game/HunterGauntletArtV132.tsx",
    "app/game/HunterRigPreview.tsx",
    "app/game/BiomaskInspectionPreviewV1.tsx",
    "app/game/ClanWarBibleV6Panel.tsx",
    "app/game/ClanWarOperationsV115.tsx",
    "app/game/ClanWarPanelV85.tsx",
    "app/game/GameClient.tsx",
    "app/game/sound.ts",
  ];
  for (const path of paths) {
    const result=ts.transpileModule(read(path),{
      fileName:path,reportDiagnostics:true,
      compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}
    });
    const errors=(result.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error);
    assert.deepEqual(errors.map(d=>ts.flattenDiagnosticMessageText(d.messageText,"\n")),[],path);
  }
});

test("gauntlet sounds are original synth events with non-combat integration",()=>{
  const sound=read("app/game/sound.ts");
  const game=read("app/game/GameClient.tsx");
  assert.match(sound,/playGauntletSignalV133\(profile: GameGauntletSoundProfileV133\)/);
  assert.match(sound,/GAUNTLET_SFX_SIGNATURES_V133/);
  assert.match(sound,/this\.readyTime\(\)/);
  assert.match(game,/audio\.playGauntletSignalV133\(theme\)/);
  assert.ok(!read("app/game/systems/useHunterGauntletV133.ts").includes("advanceWarTurnV85"));
  assert.ok(!read("app/game/ClanWarGauntletLockerV132.tsx").includes("queueWarOrderV85"));
});
