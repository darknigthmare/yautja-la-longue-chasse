/** A local profile per scenario, normalized and equipped before mount. */
import React from "react";
import {createRoot} from "react-dom/client";
import HuntCanvas from "../../app/game/HuntCanvas";
import IslesModeV1 from "../../app/game/IslesModeV1";
import {defaultSave, normalizeSave, SAVE_STORAGE_KEY} from "../../app/game/save";
import {appearanceForPreset} from "../../app/game/hunterLore";
import {equipProducedArsenal, selectedProducedArsenal} from "../../app/game/producedArsenal";
import {createAmengiNativeHuntV1} from "../../app/game/systems/amengiNativeHuntV1";
import {islesHunterLoadoutV268} from "../../app/game/isles/islesHunterLoadoutV268";

const profiles = {
  wolf: ["wolf", "wolf-chain-whip-avpr", "whip"],
  // Oni PHG is a registered weapon, distinct from the KOK Oni appearance.
  oni: ["jungle-hunter", "oni-chain-whip-phg", "whip"],
  "arm-jungle": ["jungle-hunter", "jungle-articulated-arm", "articulated-arm"],
  "arm-wolf": ["wolf", "wolf-articulated-arm", "articulated-arm"],
  "arm-scar": ["scar", "scar-articulated-arm-avp", "articulated-arm"],
  "arm-celtic": ["celtic", "celtic-articulated-arm-avp", "articulated-arm"],
  "arm-chopper": ["chopper", "chopper-articulated-arm-avp", "articulated-arm"],
} as const;
const query = new URLSearchParams(location.search);
const profile = query.get("profile"), host = query.get("host");
if (!profile || !Object.hasOwn(profiles,profile)) throw Error("Unknown profile");
if (host !== "native" && host !== "isles") throw Error("Unknown host");
const [appearance,model,weapon] = profiles[profile as keyof typeof profiles];
const initial = defaultSave("2026-12-12T00:00:00.000Z");
initial.profile.honor = 600;
initial.appearance = appearanceForPreset(appearance);
const milestones = ["jungle-vey", "ice-cryostalker"] as const;
for (const id of milestones) {
  initial.missionProgress[id] = {...initial.missionProgress[id], status:"completed", completions:1};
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
const source = createAmengiNativeHuntV1("AME-P-M01",1);
if (source.errors.length) throw Error(source.errors.join("\n"));
const initialBytes = JSON.stringify(save);
localStorage.setItem(SAVE_STORAGE_KEY,initialBytes);
Object.assign(window, {__fpsTrailsFixture:{
  profile,appearance,model,host,milestones,honor:initial.profile.honor,
  weapon,loadout:save.loadout,source:host==="native"?"AME-P-M01":"IslesModeV1 seed 268",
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
