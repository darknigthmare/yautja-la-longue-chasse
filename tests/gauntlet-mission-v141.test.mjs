import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import ts from "typescript";
import {loadGauntletRigPartV141} from "../app/game/systems/gauntletMissionVisualV141.ts";
import {GAUNTLET_CATALOG_V132} from "../app/game/systems/clanWarGauntletCatalogV132.ts";
import {gauntletRigSpriteV139} from "../app/game/systems/gauntletRigSpritesV139.ts";
const root=fileURLToPath(new URL("../",import.meta.url));
const read=p=>readFileSync(root+p,"utf8");

test("the live mission chooses each real V139 source over the V3 fallback",async ()=>{
  for(const item of GAUNTLET_CATALOG_V132){
    for(const part of ["base","lid"]){
      const paths=[];
      const source=gauntletRigSpriteV139(item.id,part);
      const result=await loadGauntletRigPartV141(item.id,part,async path=>{
        paths.push(path);return {path};
      },`/legacy/gauntlet-${part}.webp`);
      assert.deepEqual(paths,[source]);
      assert.equal(result?.path,source);
    }
  }
});
test("missing or rejected V139 art uses old V3 only then, without throwing or awarding a game stat",async ()=>{
  const legacy="/game/assets/v3/actors/yautja/hunter/equipment/registered/gauntlet-base.webp";
  const attempts=[];
  const one=await loadGauntletRigPartV141("wolf","base",async path=>{
    attempts.push(path);
    return path===legacy?{url:path}:null;
  },legacy);
  assert.equal(one?.url,legacy);
  assert.deepEqual(attempts,[gauntletRigSpriteV139("wolf","base"),legacy]);
  attempts.length=0;
  const two=await loadGauntletRigPartV141("wolf","base",async path=>{
    attempts.push(path);
    if(path!==legacy)throw Error("blocked image");
    return {url:path};
  },legacy);
  assert.equal(two?.url,legacy);
  assert.equal(attempts.length,2);
  assert.equal(await loadGauntletRigPartV141("wolf","base",async()=>null,legacy),null);
  assert.equal(await loadGauntletRigPartV141("wolf","base",async()=>{throw Error("no storage")},legacy),null);
});
test("unknown identity cannot inject an arbitrary asset path into active hunt",async ()=>{
  const calls=[];
  const result=await loadGauntletRigPartV141("../../evil","lid",async path=>{
    calls.push(path);return path;
  },"/legacy/lid.webp");
  assert.equal(result,"/game/assets/v139/rig-gauntlets/jungle-hunter/lid.svg");
  assert.deepEqual(calls,["/game/assets/v139/rig-gauntlets/jungle-hunter/lid.svg"]);
});
test("the real HuntCanvas preloads per-hunter assets once and preserves battle rigs",()=>{
  const runtime=read("app/game/HuntCanvas.tsx");
  const game=read("app/game/GameClient.tsx");
  const preview=read("app/game/HunterRigPreview.tsx");
  assert.match(runtime,/gauntletVariantId\?: string/);
  assert.match(runtime,/const \[gauntletVisualId\]=useState\(\(\)=>gauntletVariantId \?\? "jungle-hunter"\)/);
  assert.match(runtime,/loadGauntletRigPartV141\(gauntletVisualId,moduleId,\s*source => loadHunterNativeAccessory\(appearance\.bodyMorphId, source, loadImage\), legacyPath, gauntletColors\)/);
  assert.match(runtime,/assets\.hunterGauntlet\[moduleId\]=image/);
  const tree=ts.createSourceFile("HuntCanvas.tsx",runtime,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const component=tree.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==="HuntCanvas");
  assert.ok(component?.body,"The real HuntCanvas component must remain inspectable.");
  const initializationEffects=[];
  for(const statement of component.body.statements){
    if(!ts.isExpressionStatement(statement)||!ts.isCallExpression(statement.expression))continue;
    const effect=statement.expression;
    if(!ts.isIdentifier(effect.expression)||effect.expression.text!=="useEffect")continue;
    const callback=effect.arguments[0];
    if(!callback||(!ts.isArrowFunction(callback)&&!ts.isFunctionExpression(callback)))continue;
    const calls=new Set();
    const visit=node=>{
      if(ts.isCallExpression(node)&&ts.isIdentifier(node.expression))calls.add(node.expression.text);
      ts.forEachChild(node,visit);
    };
    visit(callback.body);
    if(calls.has("makeGameState")&&calls.has("loadGauntletRigPartV141"))initializationEffects.push(effect);
  }
  assert.equal(initializationEffects.length,1,"One initialization effect must own both the simulation and gauntlet preload.");
  const dependencies=initializationEffects[0].arguments[1];
  assert.ok(dependencies&&ts.isArrayLiteralExpression(dependencies),"The initialization effect must declare its dependency list.");
  // New frozen hunt options may appear between these existing dependencies.
  for(const name of ["gauntletVisualId","activeBindings"]){
    assert.ok(dependencies.elements.some(node=>ts.isIdentifier(node)&&node.text===name),
      `${name} must remain in the same initialization effect's dependency list.`);
  }
  // V145: computer on the front forearm, blades on the back one (per-morph fits in the shared helpers).
  assert.match(runtime,/gauntletFrontArmMatrixV145\(appearance\.bodyMorphId/);
  assert.match(runtime,/hunterWristbladeRegistrationMatrix\(appearance\.bodyMorphId\)/);
  assert.match(runtime,/rotation: -1\.12 \* clamp\(player\.gauntletOpen, 0, 1\)/);
  assert.match(runtime,/assets\.hunterWristblades\.blades/);
  assert.match(runtime,/"armFrontLower"/);
  assert.match(preview,/gauntletRigSpriteV139\(rigGauntletId, "base", livery\)/);
  const gameTree=ts.createSourceFile("GameClient.tsx",game,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const mounts=[];
  const visitMount=node=>{
    if((ts.isJsxSelfClosingElement(node)||ts.isJsxOpeningElement(node))&&
      ts.isIdentifier(node.tagName)&&node.tagName.text==="HuntCanvas")mounts.push(node);
    ts.forEachChild(node,visitMount);
  };
  visitMount(gameTree);
  assert.equal(mounts.length,1,"The real campaign must mount exactly one HuntCanvas.");
  const gauntletProps=mounts[0].attributes.properties.filter(node=>
    ts.isJsxAttribute(node)&&node.name.text==="gauntletVariantId");
  assert.equal(gauntletProps.length,1,"The mounted hunt must receive its gauntlet identity.");
  const value=gauntletProps[0].initializer;
  assert.ok(value&&ts.isJsxExpression(value)&&value.expression&&ts.isBinaryExpression(value.expression));
  const binding=value.expression;
  assert.equal(binding.operatorToken.kind,ts.SyntaxKind.QuestionQuestionToken);
  assert.ok(ts.isPropertyAccessExpression(binding.left)&&binding.left.questionDotToken);
  assert.equal(binding.left.expression.getText(gameTree),"huntResumePayload");
  assert.equal(binding.left.name.text,"gauntletVariantId");
  assert.ok(ts.isPropertyAccessExpression(binding.right));
  assert.equal(binding.right.expression.getText(gameTree),"hunterGauntlet");
  assert.equal(binding.right.name.text,"equippedId");
  assert.equal((component.getText(tree).match(/loadGauntletRigPartV141\(/g)||[]).length,1);
  assert.ok(!read("app/game/systems/gauntletMissionVisualV141.ts").includes("damage"));
  assert.ok(!read("app/game/systems/gauntletMissionVisualV141.ts").includes("advanceWarTurnV85"));
});
