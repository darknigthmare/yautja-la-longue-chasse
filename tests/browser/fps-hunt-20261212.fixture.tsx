/** A fresh local profile per scenario. All declared history is synthetic and
 * set before mount. Only production reducers choose the carried equipment. */
import React from "react";
import {createRoot} from "react-dom/client";
import HuntCanvas from "../../app/game/HuntCanvas";
import IslesModeV1 from "../../app/game/IslesModeV1";
import {defaultSave, normalizeSave, applyMissionResult, SAVE_STORAGE_KEY} from "../../app/game/save";
import {MISSION_BY_ID} from "../../app/game/data";
import {appearanceForPreset} from "../../app/game/hunterLore";
import {equipProducedArsenal, selectedProducedArsenal} from "../../app/game/producedArsenal";
import {createAmengiNativeHuntV1} from "../../app/game/systems/amengiNativeHuntV1";
import {islesHunterLoadoutV268} from "../../app/game/isles/islesHunterLoadoutV268";
import {createSpaceRoutesV159, SPACE_ROUTES_V159} from "../../app/game/systems/spaceRoutesV159";
import {badlandsEquipmentEraV1} from "../../app/game/systems/badlandsEquipmentEraV1";

const profiles = {
  jungle: ["jungle-hunter", "jungle-wrist-gauntlet", "wrist-gauntlet"],
  shield: ["feral-hunter", "feral-wrist-shield", "wrist-shield"],
  "city-launcher": ["city-hunter", "city-wrist-launcher-phg", "wrist-cannon"],
  alpha: ["alpha", "alpha-bone-shuriken", "shuriken"],
  dek: ["dek", "dek-bow-badlands", "yautja-bow"],
  phg: ["jungle-hunter", "yautja-bow-phg", "yautja-bow"],
  wolf: ["wolf", "wolf-chain-whip-avpr", "whip"],
  arm: ["jungle-hunter", "jungle-articulated-arm", "articulated-arm"],
} as const;
const query = new URLSearchParams(location.search);
const profile = query.get("profile"), host = query.get("host");
if (!profile || !Object.hasOwn(profiles,profile)) throw Error("Unknown profile");
if (host !== "native" && host !== "isles") throw Error("Unknown host");
const [appearance,model,weapon] = profiles[profile as keyof typeof profiles];
let initial = defaultSave("2026-12-12T00:00:00.000Z");
initial.profile.honor = 600;
initial.appearance = appearanceForPreset(appearance);
const milestones = ["jungle-vey", "ice-cryostalker"] as const;
const bow = weapon === "yautja-bow";
if (bow) {
  // Unlike the produced families, the original bow is opened by settlement.
  // This is an isolated history fixture, never a result for the user's save.
  const mission = MISSION_BY_ID["jungle-vey"];
  initial = applyMissionResult(initial, {
    missionId: mission.id, difficultyId: initial.settings.difficultyId, outcome: "success",
    score: 75, elapsedSeconds: 180, completedObjectiveIds: mission.objectives.map(o=>o.id),
    honorEvents: [], trophyQuality: "blooded", trophyClaims: [{
      id: "qa-fps-hunt", definitionId: mission.trophy.id, targetName: mission.targetName,
      targetKind: mission.targetKind, partId: "skull", condition: "intact", quality: "blooded",
    }],
    kills: 1, scans: 1, secondWindUsed: false, completedAt: "2026-12-12T00:03:00.000Z",
  });
} else {
  // Keep the four historical comparison profiles identical to field-v3.
  for (const id of milestones) {
    initial.missionProgress[id] = {...initial.missionProgress[id], status:"completed", completions:1};
  }
}
if (profile === "dek") {
  const prior = equipProducedArsenal(normalizeSave(initial), model);
  if (prior.ok || prior.failure !== "era-unavailable") throw Error("Unexpected early eligibility");
  // Same declared arrival as tests/badlands-base-integration-v1.test.mjs.
  const route = SPACE_ROUTES_V159[0];
  initial.spaceRoutesV159 = {...createSpaceRoutesV159(initial.createdAt),tripSequence:220,
    location:{kind:"system",systemId:route.systems[1]},currentSystemId:route.systems[1],
    arrivals:[{tripId:"voyage-v159-220",routeId:route.id,fromSystemId:route.systems[0],
      toSystemId:route.systems[1],legs:route.legs}]};
}
const eligible = normalizeSave(initial);
const equipped = equipProducedArsenal(eligible, model);
if (!equipped.ok) throw Error(equipped.failure);
const save = normalizeSave(equipped.save);
const expected = weapon === "articulated-arm" ? [weapon,"plasma-caster"] : ["wristblades",weapon];
if (!eligible.inventory.unlockedWeaponIds.includes(weapon)
  || expected.some((id,i)=>save.loadout.weaponIds[i]!==id)
  || selectedProducedArsenal(save.appearance,weapon)?.id !== model) {
  throw Error("The projected loadout does not support this profile");
}
const era = badlandsEquipmentEraV1(save);
if (profile === "dek" && (!era.available || era.year!==2400)) throw Error("Invalid chronology");
const source = createAmengiNativeHuntV1("AME-P-M01",1);
if (source.errors.length) throw Error(source.errors.join("\n"));
const initialBytes = JSON.stringify(save);
localStorage.setItem(SAVE_STORAGE_KEY,initialBytes);
Object.assign(window, {__fpsHuntFixture:{
  profile,appearance,model,host,milestones:bow?[milestones[0]]:milestones,honor:initial.profile.honor,
  scenario:profile==="dek"?"Jungle Vey settlement and declared arrival 220":bow?"Jungle Vey settlement":"Two completed missions",
  year:era.year,weapon,loadout:save.loadout,source:host==="native"?"AME-P-M01":"IslesModeV1 seed 268",
  scope:"Synthetic pre-mounted history. No earned rewards, entitlement or progression claim.",
  unchanged:()=>localStorage.getItem(SAVE_STORAGE_KEY)===initialBytes,
}});
const root=createRoot(document.getElementById("root")!);
const leave=()=>root.render(<p>Sortie de la rencontre</p>);
root.render(host==="isles"?
  <IslesModeV1 hunter={islesHunterLoadoutV268(save)} initialSeed={268} onExit={leave}/>:
  <HuntCanvas mission={source.mission} customLevel={source.level} encounterRun={1} loadout={save.loadout}
    inventory={save.inventory} appearance={save.appearance} difficulty={save.settings.difficultyId}
    controlBindings={save.settings.controlBindings} huntAccessibility={save.settings.huntAccessibility}
    reducedGore={true} screenShake={false} highContrastVision={false} onFinish={leave} onAbort={leave}/>);
