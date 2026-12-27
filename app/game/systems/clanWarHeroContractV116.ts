import { ARMORS, GEAR, WEAPONS } from "../data";
import { normalizeHunterAppearanceV146 } from "../save";
import type { DifficultyId, HunterAppearance, Loadout, PlayerInventory, SaveGame, WeaponId } from "../types";
import { gauntletByIdV132 } from "./clanWarGauntletCatalogV132";
import { emptyHarvestInventoryV112, normalizeHarvestInventoryV112 } from "./harvestInventoryV112";
import { normalizeWeaponCraftV1 } from "./weaponCraftV1";
import { normalizeControlBindings, type ControlBindings } from "./controlBindings";
import { normalizeHuntAccessibilityV112, type HuntAccessibilityV112 } from "./huntAccessibilityV112";
import { normalizeActiveHuntSave, ACTIVE_HUNT_RUNTIME_REVISION,
  type ActiveHuntSaveV1, type JsonObject } from "./activeHuntSave";
import type { WarRulesV6 } from "./clanWarBibleV6";
import type { WarOperationsStateV115 } from "./clanWarOperationsV115";
import type { CustomizationV146 } from "./hunterCustomizationV146";

/** Native runtime binding, never an alias between W3 and CON territorial IDs. */
export const WAR_HERO_TEMPLATE_V116 = "volcano-bad-blood" as const;
export const WAR_HERO_SCHEMA_V116 = "yautja.clan-war.hero.v116" as const;
export const WAR_HERO_FORGE_REGION_V116 = "W3-KR05";
export interface WarHeroHunterV116 {
  ownerCreatedAt: string; hunterName: string; clanId: string | null;
  appearance: HunterAppearance; loadout: Loadout; inventory: PlayerInventory;
  difficulty: DifficultyId; controlBindings: ControlBindings; huntAccessibility: HuntAccessibilityV112;
  reducedGore: boolean; screenShake: boolean; highContrastVision: boolean;
  heavyWear: CustomizationV146["heavyWear"]; gauntletVariantId: string | null;
}
export interface WarHeroCheckpointConfigurationV116 extends JsonObject {
  operationId: string; targetId: string; sourceSha: string; templateMissionId: typeof WAR_HERO_TEMPLATE_V116;
}
export interface WarHeroRunV116 {
  version: 1; schema: typeof WAR_HERO_SCHEMA_V116;
  operationId: string; targetId: string; sourceSha: string; templateMissionId: typeof WAR_HERO_TEMPLATE_V116;
  teamId: string; participantId: string; runId: string; encounterRun: number;
  startedAt: number; sequence: number; elapsed: number; suspended: boolean;
  hunter: WarHeroHunterV116;
  checkpoint: ActiveHuntSaveV1<WarHeroCheckpointConfigurationV116, JsonObject, JsonObject> | null;
}
export interface WarHeroContextV116 {
  operationId: string; targetId: string; sourceSha: string; teamIds: readonly string[];
}
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const id = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9:_-]{1,150}$/.test(value);
const counter = (value: unknown, maximum=1000000): value is number =>
  Number.isSafeInteger(value) && (value as number)>=0 && (value as number)<=maximum;
const same = (left: unknown, right: unknown): boolean => {
  const canonical=(value:unknown):unknown=>Array.isArray(value)?value.map(canonical):object(value)?
    Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
  return JSON.stringify(canonical(left))===JSON.stringify(canonical(right));
};
const clone = <T>(value:T):T => JSON.parse(JSON.stringify(value)) as T;
const only = (value:Record<string,unknown>, keys:readonly string[]) =>
  Object.keys(value).length===keys.length && keys.every(key=>Object.hasOwn(value,key));
const arrayIds = (value:unknown, allowed:readonly string[], maximum=100):value is string[] =>
  Array.isArray(value) && value.length<=maximum && value.every(item=>typeof item==="string"&&allowed.includes(item)) &&
  new Set(value).size===value.length;
// V116 freezes an imported hunter. Older snapshots predate produced families:
// accept their original five keys without adding any new keys to that snapshot.
const HISTORICAL_WEAPON_UPGRADES_V116 = [
  "wristblades", "combistick", "plasma-caster", "smart-disc", "yautja-bow",
] as const satisfies readonly WeaponId[];
function upgrades(value:unknown, requiredIds:readonly string[], allowedIds=requiredIds):boolean {
  return object(value) && requiredIds.every(key=>Object.hasOwn(value,key)) &&
    Object.entries(value).every(([key,level])=>allowedIds.includes(key)&&counter(level,2));
}
export function normalizeWarHeroHunterV116(value:unknown):WarHeroHunterV116|null {
  try {
    if(!object(value)||JSON.stringify(value).length>100000 || !only(value,[
      "ownerCreatedAt","hunterName","clanId","appearance","loadout","inventory","difficulty","controlBindings",
      "huntAccessibility","reducedGore","screenShake","highContrastVision","heavyWear","gauntletVariantId",
    ]))return null;
    if(typeof value.ownerCreatedAt!=="string"||!Number.isFinite(Date.parse(value.ownerCreatedAt))||new Date(value.ownerCreatedAt).toISOString()!==value.ownerCreatedAt||
      typeof value.hunterName!=="string"||value.hunterName.length<1||value.hunterName.length>120||
      (value.clanId!==null&&!id(value.clanId))||
      !["young-blood","hunter","elite","elder"].includes(value.difficulty as string)||
      !["reducedGore","screenShake","highContrastVision"].every(key=>typeof value[key]==="boolean")||
      !object(value.appearance)||!same(normalizeHunterAppearanceV146(value.appearance),value.appearance)||
      !object(value.loadout)||!only(value.loadout,["armorId","weaponIds","gearIds"])||
      !object(value.inventory))return null;
    const weapons=WEAPONS.map(item=>item.id),gear=GEAR.map(item=>item.id),armor=ARMORS.map(item=>item.id);
    const inventory=value.inventory,loadout=value.loadout;
    if(Object.keys(inventory).some(key=>!["fieldToolIds","unlockedWeaponIds","unlockedGearIds","unlockedArmorIds","weaponUpgrades","gearUpgrades","armorUpgrades","harvestV112","weaponCraftV1"].includes(key))||
      (inventory.weaponCraftV1!==undefined&&!normalizeWeaponCraftV1(inventory.weaponCraftV1))||
      (inventory.harvestV112!==undefined&&(!normalizeHarvestInventoryV112(inventory.harvestV112)||!same(normalizeHarvestInventoryV112(inventory.harvestV112),inventory.harvestV112))))return null;
    if(!arrayIds(inventory.unlockedWeaponIds,weapons)||!arrayIds(inventory.unlockedGearIds,gear)||
      !arrayIds(inventory.unlockedArmorIds,armor)||
      !Array.isArray(inventory.fieldToolIds)||inventory.fieldToolIds.length>20||
      inventory.fieldToolIds.some(item=>typeof item!=="string"||!id(item))||
      !upgrades(inventory.weaponUpgrades,HISTORICAL_WEAPON_UPGRADES_V116,weapons)||!upgrades(inventory.gearUpgrades,gear)||
      !upgrades(inventory.armorUpgrades,armor)||
      typeof loadout.armorId!=="string"||!(inventory.unlockedArmorIds as string[]).includes(loadout.armorId)||
      !Array.isArray(loadout.weaponIds)||loadout.weaponIds.length!==2||
      loadout.weaponIds.some(item=>!(inventory.unlockedWeaponIds as string[]).includes(item))||
      !Array.isArray(loadout.gearIds)||loadout.gearIds.length!==2||
      loadout.gearIds.some(item=>!(inventory.unlockedGearIds as string[]).includes(item)))return null;
    const controls=normalizeControlBindings(value.controlBindings);
    if(!controls.valid||!same(controls.bindings,value.controlBindings)||
      !same(normalizeHuntAccessibilityV112(value.huntAccessibility),value.huntAccessibility)||
      !object(value.heavyWear)||Object.keys(value.heavyWear).length>40||
      Object.entries(value.heavyWear).some(([key,wear])=>!id(key)||!counter(wear,3))||
      (value.gauntletVariantId!==null&&(typeof value.gauntletVariantId!=="string"||!gauntletByIdV132(value.gauntletVariantId))))return null;
    return clone(value) as unknown as WarHeroHunterV116;
  }catch{return null;}
}
/** Read-only import: neither this projection nor the native runner writes SaveGame. */
export function importWarHeroHunterV116(
  save:SaveGame, appearance:HunterAppearance, clanId:string|null=null, gauntletVariantId:string|null=null,
):WarHeroHunterV116|null {
  const sourceHarvest=normalizeHarvestInventoryV112(save.inventory.harvestV112);
  if(!sourceHarvest)return null;
  const inventory:PlayerInventory={...clone(save.inventory),harvestV112:{...emptyHarvestInventoryV112(),
    toolCondition:sourceHarvest.toolCondition,...(sourceHarvest.reinforcedTool?{reinforcedTool:true as const}:{})}};
  return normalizeWarHeroHunterV116({
    ownerCreatedAt:save.createdAt,hunterName:save.profile.hunterName,clanId,
    appearance:normalizeHunterAppearanceV146(appearance),loadout:clone(save.loadout),inventory,
    difficulty:save.settings.difficultyId,controlBindings:normalizeControlBindings(save.settings.controlBindings).bindings,
    huntAccessibility:normalizeHuntAccessibilityV112(save.settings.huntAccessibility),
    reducedGore:save.settings.reducedGore,screenShake:save.settings.screenShake,
    highContrastVision:save.settings.highContrastVision,heavyWear:clone(save.customizationV146?.heavyWear??{}),
    gauntletVariantId,
  });
}
export function warHeroCheckpointConfigurationV116(run:Pick<WarHeroRunV116,"operationId"|"targetId"|"sourceSha">):
 WarHeroCheckpointConfigurationV116 {
  return {operationId:run.operationId,targetId:run.targetId,sourceSha:run.sourceSha,templateMissionId:WAR_HERO_TEMPLATE_V116};
}
/** Bounded syntax/provenance validation. HuntCanvas additionally validates its actual runtime snapshot before resuming. */
export function warHeroSnapshotBoundV116(snapshot:unknown,run:Pick<WarHeroRunV116,"encounterRun">,elapsed?:number):boolean {
  if(!object(snapshot)||snapshot.version!==1||!counter(snapshot.nextCheckpointIndex,1000)||
    typeof snapshot.checksum!=="string"||!/^[a-z0-9]{1,20}$/.test(snapshot.checksum)||!object(snapshot.checkpoint))return false;
  const checkpoint=snapshot.checkpoint,nativeRun=WAR_HERO_TEMPLATE_V116+":"+run.encounterRun;
  return typeof checkpoint.elapsed==="number"&&Number.isFinite(checkpoint.elapsed)&&checkpoint.elapsed>=0&&
    (elapsed===undefined||checkpoint.elapsed===elapsed)&&["tracking","target","trophy","extraction"].includes(checkpoint.phase as string)&&
    object(checkpoint.bossMechanics)&&checkpoint.bossMechanics.missionId===WAR_HERO_TEMPLATE_V116&&
    object(checkpoint.huntRites)&&checkpoint.huntRites.missionId===WAR_HERO_TEMPLATE_V116&&checkpoint.huntRites.runId===nativeRun&&
    object(checkpoint.insertion)&&checkpoint.insertion.runId===nativeRun;
}
export function readWarHeroRunV116(raw:unknown,context:WarHeroContextV116):WarHeroRunV116|null {
  try {
    if(!object(raw)||!only(raw,["version","schema","operationId","targetId","sourceSha","templateMissionId","teamId",
      "participantId","runId","encounterRun","startedAt","sequence","elapsed","suspended","hunter","checkpoint"])||
      raw.version!==1||raw.schema!==WAR_HERO_SCHEMA_V116||raw.templateMissionId!==WAR_HERO_TEMPLATE_V116||
      raw.operationId!==context.operationId||raw.targetId!==context.targetId||raw.sourceSha!==context.sourceSha||
      !/^[a-f0-9]{64}$/.test(context.sourceSha)||!id(raw.operationId)||!id(raw.targetId)||
      !id(raw.teamId)||context.teamIds.length!==1||context.teamIds[0]!==raw.teamId||
      !id(raw.participantId)||!id(raw.runId)||!counter(raw.encounterRun,100000)||
      !Number.isSafeInteger(raw.startedAt)||(raw.startedAt as number)<0||(raw.startedAt as number)>8640000000000000||
      !counter(raw.sequence,1000000)||typeof raw.elapsed!=="number"||!Number.isFinite(raw.elapsed)||raw.elapsed<0||raw.elapsed>1000000||
      typeof raw.suspended!=="boolean")return null;
    const hunter=normalizeWarHeroHunterV116(raw.hunter);if(!hunter)return null;
    if(raw.runId!==raw.operationId+":hero:"+raw.startedAt||raw.encounterRun!==Number(raw.operationId.slice("W115-OPS-".length)))return null;
    if(raw.checkpoint===null){
      if(raw.sequence!==0||raw.elapsed!==0||raw.suspended)return null;
      return clone({...raw,hunter}) as unknown as WarHeroRunV116;
    }
    const checkpoint=normalizeActiveHuntSave<WarHeroCheckpointConfigurationV116,JsonObject,JsonObject>(raw.checkpoint,ACTIVE_HUNT_RUNTIME_REVISION);
    if(!checkpoint||checkpoint.ownerSaveCreatedAt!==hunter.ownerCreatedAt||checkpoint.missionId!==WAR_HERO_TEMPLATE_V116||
      checkpoint.difficultyId!==hunter.difficulty||checkpoint.encounterRun!==raw.encounterRun||checkpoint.runId!==raw.runId||
      checkpoint.sequence!==raw.sequence||raw.sequence===0||
      checkpoint.startedAt!==new Date(raw.startedAt as number).toISOString()||
      Date.parse(checkpoint.savedAt)<(raw.startedAt as number)||
      !same(checkpoint.configuration,warHeroCheckpointConfigurationV116({
        operationId:context.operationId,targetId:context.targetId,sourceSha:context.sourceSha,
      })))return null;
    if(!warHeroSnapshotBoundV116(checkpoint.snapshot,{encounterRun:raw.encounterRun},raw.elapsed)||
      (checkpoint.retryCheckpoint!==null&&!warHeroSnapshotBoundV116(checkpoint.retryCheckpoint,{encounterRun:raw.encounterRun})))return null;
    return clone({...raw,hunter,checkpoint}) as unknown as WarHeroRunV116;
  }catch{return null;}
}

/** Full V115-context check used by the archive reader; bounded JSON alone is not enough. */
export function validWarHeroStateV116(
  state:Pick<WarOperationsStateV115,"active"|"teams"|"assignments"|"serial">,rules:WarRulesV6,
):boolean {
  const active=state.active;if(!active||active.hero===undefined)return true;
  if(active.mode!=="stealth"||!active.stealth||
    rules.territories.find(site=>site.id===active.targetId)?.region!==WAR_HERO_FORGE_REGION_V116)return false;
  const run=readWarHeroRunV116(active.hero,{
    operationId:active.id,targetId:active.targetId,sourceSha:rules.metadata.sha256,teamIds:active.teamIds,
  });
  const team=run&&state.teams.find(item=>item.id===run.teamId);
  return !!run&&!!team&&run.encounterRun<=state.serial&&
    rules.units.find(unit=>unit.id===team.unitId)?.fullMembers===1&&team.members.length===1&&
    team.members[0].id===run.participantId&&team.members[0].status==="fit"&&
    state.assignments[run.teamId]===run.operationId;
}
