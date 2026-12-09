import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa=homeworldSceneSsrV78();
const rules=qa.load("app/game/systems/companionBracerV24.ts");
const v112=qa.load("app/game/systems/harvestInventoryV112.ts");
const triad=qa.load("app/game/systems/planetInsertion.ts");
const original={id:"acolyte-bracer:cadet-sable",memberId:"cadet-sable",
  clanId:"CL7",materialUnits:3,worn:true};
const wear=(item,runId,health=78)=>rules.wearAcolyteBracerV25(item,{
  runId,missionId:"jungle-vey",encounterRun:5,health,maxHealth:78,
});
const depot=(clan,count)=>({fieldToolIds:[],unlockedWeaponIds:[],
  unlockedArmorIds:[],unlockedGearIds:[],weaponUpgrades:{},
  armorUpgrades:{},gearUpgrades:{},harvestV112:{
    ...v112.emptyHarvestInventoryV112(),archive:[{
      speciesId:rules.ACOLYTE_FORGED_BRACER_V24.materialSpecies,
      partId:clan,label:"Authentique métal échangé",count,qualityTotal:count*76,
    }],
  }});

test("old V24 receipts migrate as full-condition originals without hidden repairs",()=>{
  const copied=rules.normalizeAcolyteBracerV24(original);
  assert.deepEqual(copied,original);
  assert.equal(copied.conditionV25,undefined);
  assert.equal(rules.acolyteBracerConditionV25(copied),100);
  assert.equal(rules.acolyteBracerRepairQuoteV25(depot("CL7",2),copied).eligible,false,
    "a legacy pristine bracer may not consume materials for a phantom repair");
});

test("verified living full-health return loses eight points and resists double-run wear",()=>{
  const before=JSON.stringify(original);
  const worked=wear(original,"bracer-run-1");
  assert.equal(worked.conditionV25,92);
  assert.deepEqual(worked.lastWearV25,{
    runId:"bracer-run-1",missionId:"jungle-vey",encounterRun:5,loss:8,
  });
  assert.equal(worked.worn,true);
  assert.equal(JSON.stringify(original),before,"pure wear cannot mutate saved owner");
  assert.strictEqual(wear(worked,"bracer-run-1"),worked,"same mission run cannot wear twice");
  assert.equal(wear(worked,"bracer-run-2").conditionV25,84);
  assert.strictEqual(wear(worked,"bad\nrun"),worked,
    "control characters cannot create a persisted mission receipt");
  assert.equal(rules.normalizeAcolyteBracerV24(worked).conditionV25,92);
});

test("injured extraction loses fourteen and depleted bracer is stowed until truly repaired",()=>{
  const damaged=wear(original,"injured-one",17);
  assert.equal(damaged.conditionV25,86);
  assert.equal(damaged.lastWearV25.loss,14);
  const ruined=wear({...original,conditionV25:6},"injured-last",30);
  assert.equal(ruined.conditionV25,0);
  assert.equal(ruined.worn,false);
  assert.equal(rules.normalizeAcolyteBracerV24(ruined).worn,false);
  assert.equal(rules.acolyteBracerConditionV25(ruined),0);
  assert.strictEqual(wear(ruined,"try-again"),ruined,"stowed or broken bracer cannot keep deteriorating");
});

test("invalid receipts, phantom levels and control characters are rejected before loading",()=>{
  const base=wear(original,"r-valid");
  for(const edited of [
    {...base,conditionV25:-1},
    {...base,conditionV25:101},
    {...base,conditionV25:25.5},
    {...base,conditionV25:undefined},
    {...base,conditionV25:0,worn:true},
    {...base,conditionV25:"99"},
    {...base,bonusDefenseV25:9000},
    {...base,lastWearV25:{...base.lastWearV25,loss:999}},
    {...base,lastWearV25:{...base.lastWearV25,missionId:"not-a-mission"}},
    {...base,lastWearV25:{...base.lastWearV25,runId:"bad\nline"}},
    {...base,lastWearV25:{...base.lastWearV25,encounterRun:-2}},
    {...base,lastWearV25:{...base.lastWearV25,extra:"free mask"}},
  ])assert.equal(rules.normalizeAcolyteBracerV24(edited),null,JSON.stringify(edited));
  assert.equal(rules.normalizeAcolyteBracerV24({...original,lastWearV25:base.lastWearV25}),null,
    "wear proof requires an explicit physical condition");
});

test("repair quotes require the SAME clan's authentic V112 archive and a damaged original",()=>{
  const damaged=wear(original,"for-repair",30);
  assert.equal(damaged.conditionV25,86);
  const noMetal=rules.acolyteBracerRepairQuoteV25(depot("CL15",1),damaged);
  assert.equal(noMetal.eligible,false);
  assert.equal(noMetal.available,0);
  const paid=rules.acolyteBracerRepairQuoteV25(depot("CL7",2),damaged);
  assert.equal(paid.eligible,true,paid.reason);
  assert.equal(paid.required,1);
  assert.equal(paid.restored,100);
  assert.equal(paid.current,86);
  const noSource=rules.acolyteBracerRepairQuoteV25({...depot("CL7",2),harvestV112:{version:999}},damaged);
  assert.equal(noSource.eligible,false,"future reserves never mint spare metals");
});

test("worn metal acquires a visible weathered mark; no defense, biomask or loadout changes",()=>{
  const appearance=triad.expeditionMemberAppearance("cadet-sable");
  const originalAppearance=JSON.stringify(appearance);
  const worn={...original,conditionV25:19};
  const rusty=rules.acolyteBracerAppearanceV24(appearance,worn);
  assert.equal(rusty.piecesV146.bracer.accent,"#816B57");
  assert.equal(rusty.piecesV146.bracer.finish,"matte");
  assert.equal(rusty.biomaskId,appearance.biomaskId);
  assert.equal(rusty.bodyMorphId,appearance.bodyMorphId);
  assert.equal(JSON.stringify(appearance),originalAppearance);
  assert.strictEqual(rules.acolyteBracerAppearanceV24(appearance,{...worn,worn:false}),appearance);
  assert.equal(triad.EXPEDITION_MEMBER_HEALTH["cadet-sable"],78);
  assert.equal(triad.EXPEDITION_MEMBER_ATTACK["cadet-sable"].damage,5);
});

test("real settlement, real armory transaction and durable two-ledger commit are wired",()=>{
  const reducer=readFileSync("app/game/systems/companionResidence.ts","utf8");
  const panel=readFileSync("app/game/CompanionResidencePanel.tsx","utf8");
  const game=readFileSync("app/game/GameClient.tsx","utf8");
  assert.match(reducer,/wearAcolyteBracerV25/);
  assert.match(reducer,/outing\.extracted\.includes/);
  assert.match(reducer,/outing\.runId===session\.runId/);
  assert.match(reducer,/type==='repair-bracer'/);
  assert.match(reducer,/expectedConditionV25/);
  assert.match(panel,/data-acolyte-bracer-condition-v25/);
  assert.match(panel,/data-acolyte-bracer-repair-v25/);
  assert.match(panel,/acolyteBracerRepairQuoteV25/);
  assert.match(game,/inventory: result\.inventory/);
});
