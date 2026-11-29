import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import HuntCanvas from "../../app/game/HuntCanvas";
import HunterRigPreview from "../../app/game/HunterRigPreview";
import HunterPieceForgeV146 from "../../app/game/HunterPieceForgeV146";
import ShipLevelScene from "../../app/game/ShipLevelScene";
import { MISSION_BY_ID } from "../../app/game/data";
import { defaultSave, loadSaveWithStatus, reconcileSaveWrite, writeSaveWithStatus } from "../../app/game/save";
import { commitHunterCustomizationV146 } from "../../app/game/systems/hunterCustomizationPersistenceV146";
import { createPhysicalShipMotion } from "../../app/game/systems/physicalShipMotion";
import { createShipDoorStates, getShipCamera } from "../../app/game/systems/shipLevelLayout";
import type { HunterAppearance } from "../../app/game/types";

const owner = "2026-11-29T08:24:00.000Z";
const player = createPhysicalShipMotion();
const camera = getShipCamera(player);
const doors = createShipDoorStates();

function loadOrSeedSave() {
  const current = loadSaveWithStatus();
  if (current.loaded) return current.save;
  const seed = defaultSave(owner);
  seed.appearance.biomaskId = "jungle";
  seed.appearance.laserColorId = "cyan";
  seed.appearance.lightsV146 = { plasma: "#daa32c" };
  seed.loadout.weaponIds = ["plasma-caster", "wristblades"];
  seed.inventory.unlockedWeaponIds = [...new Set([...seed.inventory.unlockedWeaponIds, "plasma-caster" as const])];
  return seed;
}

function Fixture() {
  const [save, setSave] = useState(loadOrSeedSave);
  const [draft, setDraft] = useState<HunterAppearance | null>(null);
  const [mask, setMask] = useState(true);
  const [hunting, setHunting] = useState(false);
  return <main data-laser-qa={hunting ? "hunt" : "forge"} style={{ maxWidth: 1160, margin: "auto" }}>
    {hunting ? <HuntCanvas mission={MISSION_BY_ID["jungle-vey"]} encounterRun={0}
      loadout={save.loadout} inventory={save.inventory} difficulty={save.settings.difficultyId}
      appearance={save.appearance} reducedGore screenShake={false} highContrastVision={false}
      onFinish={() => setHunting(false)} onAbort={() => setHunting(false)}
    /> : <>
      <section aria-label="Forge de qualification">
        <HunterPieceForgeV146 save={save} onPreview={setDraft}
          onCommit={apply => {
            const commit = commitHunterCustomizationV146({ current: save, expectedOwnerCreatedAt: owner,
              apply, write: writeSaveWithStatus, reconcile: reconcileSaveWrite });
            if (!commit.ok) return false;
            setSave(commit.save);
            return true;
          }} />
        <button type="button" onClick={() => setMask(value => !value)}>Basculer le biomasque</button>
        <button type="button" onClick={() => setHunting(true)}>Partir en chasse</button>
      </section>
      <div id="laser-preview" style={{ position: "relative", minHeight: 384 }}>
        <HunterRigPreview appearance={draft ?? save.appearance} armorId={save.loadout.armorId}
          weaponIds={save.loadout.weaponIds} aiming maskWorn={mask} size={256} />
      </div>
      <div id="laser-ship">
        <ShipLevelScene player={player} camera={camera} doors={doors} appearance={save.appearance} loadout={save.loadout}
          trophyDisplays={[]} activeStationId={null} waypointId={null} suspended={false} highContrast={false}
          onStationRequest={() => undefined} />
      </div>
    </>}
  </main>;
}
const mount = document.getElementById("root");
if (!mount) throw new Error("Missing browser fixture root");
createRoot(mount).render(<Fixture />);
