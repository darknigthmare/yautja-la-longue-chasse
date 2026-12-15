import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import GalaxyMapPanel from "../../app/game/GalaxyMapPanel";
import SpaceRoutesPanelV159 from "../../app/game/SpaceRoutesPanelV159";
import { DEFAULT_SHIP_ID } from "../../app/game/shipCatalogue";
import { loadSaveWithStatus, SAVE_STORAGE_KEY, writeSaveWithStatus } from "../../app/game/save";
import { GALAXY_NAVIGATION, createGalaxyNavigationState, reduceGalaxyNavigation } from "../../app/game/galaxyNavigation";
import { actSpaceRoutesV159, createSpaceRoutesV159, spacePersonalShipV159, type SpaceRoutesActionV159 } from "../../app/game/systems/spaceRoutesV159";

/**
 * Browser host for the in-game star chart HUD (ATLAS-STELLAIRE-AAA): the real
 * GalaxyMapPanel with the personal-ship log, the route post and off-chart
 * destinations, around a campaign save read from localStorage. The query
 * `?level=galaxy` starts on the galaxy chart; otherwise the ship's system.
 */
function Fixture() {
  const [save, setSave] = useState(() => {
    const result = loadSaveWithStatus(localStorage, SAVE_STORAGE_KEY);
    if (!result.loaded || !result.save) throw new Error("Sauvegarde de recette refusée.");
    return result.save;
  });
  const routes = save.spaceRoutesV159 ?? createSpaceRoutesV159(save.createdAt);
  const ship = spacePersonalShipV159(save);
  const onAction = (action: SpaceRoutesActionV159) => {
    const result = actSpaceRoutesV159(save.spaceRoutesV159, action, { ownerCreatedAt: save.createdAt, ship });
    if (!result.accepted || !result.changed) return result;
    const next = { ...save, spaceRoutesV159: result.state };
    writeSaveWithStatus(next, localStorage, SAVE_STORAGE_KEY);
    setSave(next);
    return result;
  };
  const [initialState] = useState(() => {
    const start = createGalaxyNavigationState();
    if (new URLSearchParams(location.search).get("level") === "galaxy") return start;
    return reduceGalaxyNavigation(GALAXY_NAVIGATION, start, { type: "open-system", systemId: routes.currentSystemId });
  });
  const shipId = ship.owned && ship.shipId ? ship.shipId : DEFAULT_SHIP_ID;
  return <main className="game-shell" data-game-screen="map">
    <GalaxyMapPanel missionProgress={save.missionProgress} selectedShipId={shipId} initialState={initialState}
      onBack={() => {}} onChooseMission={() => {}} onVisitHomeworld={() => {}} onOpenWarp={() => {}}
      onVisitEarth={() => {}} onOpenJustice={() => {}} justiceControlLabel="Dossier du clan"
      orbitalLog={{ routes, ship, disabled: false, onAction }}
      routesPanel={<SpaceRoutesPanelV159 ownerCreatedAt={save.createdAt} state={save.spaceRoutesV159 ?? null} ship={ship}
        onAction={onAction} />} />
  </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
