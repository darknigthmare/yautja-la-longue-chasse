import React, {useState} from "react";
import {createRoot} from "react-dom/client";
import IslesModeV1 from "../../app/game/IslesModeV1";
import {defaultSave, SAVE_STORAGE_KEY} from "../../app/game/save";
import {islesHunterLoadoutV268} from "../../app/game/isles/islesHunterLoadoutV268";

// Declared fresh campaign input only. No borrowed weapon or resource grant.
// Existing QA setters remain exposed by the component's QA flag; this fixture and
// its harness never call them to arrange placement, time, resources or outcomes.
const campaign = defaultSave("2026-12-10T00:00:00.000Z");
const campaignBytes = JSON.stringify(campaign);
localStorage.setItem(SAVE_STORAGE_KEY, campaignBytes);
const hunter = islesHunterLoadoutV268(campaign);
Object.assign(window, {__fpsLatestFixture: {
  campaignKey: SAVE_STORAGE_KEY, campaignBytes, source: "defaultSave + islesHunterLoadoutV268",
  scope: "Actual IslesModeV1 with its production WebGL2 scene; no GameClient or campaign reward claim.",
}});

function Fixture() {
  const [exited, setExited] = useState(false);
  return <main data-isles-fps-fixture="20261210">
    <style>{"html,body{margin:0;background:#07110e;color:#eef6ef;font:15px system-ui}*{box-sizing:border-box}"}</style>
    {exited ? <p data-isles-fps-fixture-exited>Retour du mode The Isles.</p> :
      <IslesModeV1 hunter={hunter} initialSeed={268} onExit={() => setExited(true)}/>}
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
