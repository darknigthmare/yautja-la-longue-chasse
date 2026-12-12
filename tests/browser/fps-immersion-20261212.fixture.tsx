/** Fresh profiles normalized before mounting. No edits to a live save,
 * damage state, progression, camera, treatment or simulation clock. */
import React from "react";
import {createRoot} from "react-dom/client";
import HuntCanvas from "../../app/game/HuntCanvas";
import IslesModeV1 from "../../app/game/IslesModeV1";
import {defaultSave, normalizeSave, SAVE_STORAGE_KEY} from "../../app/game/save";
import {MISSION_BY_ID} from "../../app/game/data";
import {appearanceForPreset} from "../../app/game/hunterLore";
import {fpsBiomaskProfileV1} from "../../app/game/fps/fpsBiomaskProfilesV1";
import {findBiomaskEdition} from "../../app/game/biomaskEditions.ts";
import {createAmengiNativeHuntV1} from "../../app/game/systems/amengiNativeHuntV1";
import {islesHunterLoadoutV268} from "../../app/game/isles/islesHunterLoadoutV268";

const profile = new URLSearchParams(location.search).get("profile");
if (profile !== "jungle" && profile !== "celtic" && profile !== "wolf") throw Error("Unknown profile");
const island = profile === "celtic", campaign = profile === "wolf";
const initial = defaultSave("2026-12-12T00:00:00.000Z");
const base = appearanceForPreset(profile === "jungle" ? "jungle-hunter" : profile);
const editionId = "mask-edition-film-film-avpr-2007-biomask-wolf-usure-et-degats-du-casque-jeu";
if (campaign && !findBiomaskEdition(editionId)) throw Error("Wolf variant unavailable");
initial.appearance = campaign ? {...base, presetId:"custom", biomaskId:editionId} : base;
const save = normalizeSave(initial);
if (save.appearance.biomaskId !== (campaign ? editionId : base.biomaskId)) throw Error("Unexpected biomask");
const source = createAmengiNativeHuntV1("AME-P-M01",1);
if (source.errors.length) throw Error(source.errors.join("\n"));
const initialBytes = JSON.stringify(save);
localStorage.setItem(SAVE_STORAGE_KEY,initialBytes);
Object.assign(window, {__fpsImmersionFixture:{
  profile, maskId:save.appearance.biomaskId, optics:fpsBiomaskProfileV1(save.appearance.biomaskId), loadout:save.loadout,
  source:island?"IslesModeV1 seed 268":campaign?"volcano-bad-blood":"AME-P-M01",
  scope:"Direct isolated scene mount with a normalized default inventory. No campaign or unlock claim.",
  unchanged:()=>localStorage.getItem(SAVE_STORAGE_KEY)===initialBytes,
}});
const root=createRoot(document.getElementById("root")!);
const leave=()=>root.render(<p>Sortie de la rencontre</p>);
root.render(island?
  <IslesModeV1 hunter={islesHunterLoadoutV268(save)} initialSeed={268} onExit={leave}/>:
  <HuntCanvas mission={campaign?MISSION_BY_ID["volcano-bad-blood"]:source.mission}
    customLevel={campaign?undefined:source.level} encounterRun={1} loadout={save.loadout}
    inventory={save.inventory} appearance={save.appearance} difficulty={save.settings.difficultyId}
    controlBindings={save.settings.controlBindings} huntAccessibility={save.settings.huntAccessibility}
    reducedGore={true} screenShake={false} highContrastVision={false} onFinish={leave} onAbort={leave}/>);
