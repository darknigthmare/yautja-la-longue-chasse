import React from "react";
import {createRoot} from "react-dom/client";
import ClanWarOperationsV115 from "../../app/game/ClanWarOperationsV115";
import {DEFAULT_WAR_RULES_V6} from "../../app/game/systems/clanWarBibleV6";
import {importWarHeroHunterV116} from "../../app/game/systems/clanWarHeroContractV116";
import {defaultSave,SAVE_STORAGE_KEY} from "../../app/game/save";
import type {SaveGame} from "../../app/game/types";

/** Component host with an explicitly synthetic campaign fixture. All war UI,
 * Web Locks, IDB fencing, native HuntCanvas, assets and checkpoints are real.
 * This is not a full GameClient campaign or a multiplayer server. */
const fixtureKey="yautja.qa.native-war-v116.campaign-seed";
if(localStorage.getItem(fixtureKey)===null){
  if(localStorage.getItem(SAVE_STORAGE_KEY)!==null)throw new Error("Native QA requires a fresh browser storage context");
  const save=defaultSave("2026-12-01T10:00:00.000Z");
  save.profile.hunterName="Éclaireur de la session";
  localStorage.setItem(SAVE_STORAGE_KEY,JSON.stringify(save));
  localStorage.setItem(fixtureKey,"synthetic-campaign-created-once");
}
const bytes=localStorage.getItem(SAVE_STORAGE_KEY);
if(bytes===null)throw new Error("The read-only campaign fixture disappeared");
const save=JSON.parse(bytes) as SaveGame;
const hunter=importWarHeroHunterV116(save,save.appearance,"CL01","jungle-hunter");
if(!hunter)throw new Error("Cannot import the acquired campaign fixture");
createRoot(document.getElementById("root")!).render(
  <main data-testid="native-war-fixture-v116" data-campaign-fixture="synthetic-read-only-save">
    <p>Harnais de composant natif : personnage synthétique ; campagne source conservée octet pour octet.</p>
    <ClanWarOperationsV115 rules={DEFAULT_WAR_RULES_V6} persist heroHunter={hunter}/>
  </main>,
);
