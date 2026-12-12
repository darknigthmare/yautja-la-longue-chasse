/** Declarative, isolated profile for a host rendering check. This fixture
 * never updates an existing save or modifies the running simulation. */
import React from "react";
import {createRoot} from "react-dom/client";
import HuntCanvas from "../../app/game/HuntCanvas";
import IslesModeV1 from "../../app/game/IslesModeV1";
import {defaultSave, normalizeSave, SAVE_STORAGE_KEY} from "../../app/game/save";
import {appearanceForPreset} from "../../app/game/hunterLore";
import {equipProducedArsenal, selectedProducedArsenal} from "../../app/game/producedArsenal";
import {createAmengiNativeHuntV1} from "../../app/game/systems/amengiNativeHuntV1";
import {islesHunterLoadoutV268} from "../../app/game/isles/islesHunterLoadoutV268";

const query = new URLSearchParams(location.search);
const profiles = {
  jungle: ["jungle-hunter", "jungle-wrist-gauntlet", "wrist-gauntlet"],
  shield: ["feral-hunter", "feral-wrist-shield", "wrist-shield"],
  assassin: ["assassin", "assassin-wrist-cannon-neca", "wrist-cannon"],
  "city-launcher": ["city-hunter", "city-wrist-launcher-phg", "wrist-cannon"],
  "wolf-star": ["wolf", "wolf-shuriken-avpr", "shuriken"],
  alpha: ["alpha", "alpha-bone-shuriken", "shuriken"],
} as const;
const profile = query.get("profile");
if (!profile || !Object.hasOwn(profiles,profile)) throw Error("Unknown profile");
const [appearance,model,weapon] = profiles[profile as keyof typeof profiles];
const host = query.get("host");
if (host !== "native" && host !== "isles") throw Error("Unknown host");
const initial = defaultSave("2026-12-12T00:00:00.000Z");
const milestones = ["jungle-vey", "ice-cryostalker"] as const;
initial.profile.honor = 600;
initial.appearance = appearanceForPreset(appearance);
for (const id of milestones) {
  initial.missionProgress[id] = {...initial.missionProgress[id], status:"completed", completions:1};
}
const eligible = normalizeSave(initial);
const equipped = equipProducedArsenal(eligible, model);
if (!equipped.ok) throw Error(equipped.failure);
const save = normalizeSave(equipped.save);
if (!eligible.inventory.unlockedWeaponIds.includes(weapon)
  || save.loadout.weaponIds[0] !== "wristblades"
  || save.loadout.weaponIds[1] !== weapon
  || selectedProducedArsenal(save.appearance,weapon)?.id !== model) {
  throw Error("The projected loadout does not support this profile");
}
const source = createAmengiNativeHuntV1("AME-P-M01",1);
if (source.errors.length) throw Error(source.errors.join("\n"));
const initialBytes = JSON.stringify(save);
localStorage.setItem(SAVE_STORAGE_KEY,initialBytes);
Object.assign(window, {__fpsFieldFixture:{
  profile,appearance,model,host,milestones,honor:initial.profile.honor,weapon,loadout:save.loadout,
  source:host==="native"?"AME-P-M01":"IslesModeV1 seed 268",
  scope:"Predeclared synthetic history before mounting. Existing campaign normalization and equipProducedArsenal reducer. No earned rewards or progression claim.",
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
