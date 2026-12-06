import React, { Suspense, lazy, useState } from "react";
import { createRoot } from "react-dom/client";
import GalaxyMapPanel from "../../app/game/GalaxyMapPanel";
import SpaceRoutesPanelV159 from "../../app/game/SpaceRoutesPanelV159";
import SpaceRouteIncidentPilotV1 from "../../app/game/SpaceRouteIncidentPilotV1";
import { DEFAULT_SHIP_ID } from "../../app/game/shipCatalogue";
import { loadSaveWithStatus, SAVE_STORAGE_KEY, writeSaveWithStatus } from "../../app/game/save";
import { actSpaceRoutesV159, spacePersonalShipV159, type SpaceRoutesActionV159 } from "../../app/game/systems/spaceRoutesV159";
import {
  pendingSpaceRouteIncidentPilotV1, resolveSpaceRouteIncidentBattleV1, spaceRouteIncidentChooseBlockedV1,
  type SpaceRouteIncidentBattleReportV1, type SpaceRouteIncidentPilotV1 as Pilot,
} from "../../app/game/systems/spaceRouteIncidentBattleV1";

const SpaceRouteIncidentBattleHandoffV1 = lazy(() => import("../../app/game/SpaceRouteIncidentBattleHandoffV1"));

/**
 * Browser host for combat route incidents fought at the helm. It reproduces
 * the wiring `GameClient` gives the galaxy map (route actions, the pilot
 * prompt in the incident card, the lazy battle beside a suspended map, the
 * unsaved-report lock) around the real campaign save read from and written to
 * localStorage. The map, the route panel, the prompt, the space battle, the
 * boarding and the hunt runtime are the real ones; `GameClient` itself is not
 * mounted, and no scripted helm is used: the battle is flown with the keyboard.
 */
const log = { toasts: [] as string[], reports: [] as SpaceRouteIncidentBattleReportV1[], exits: 0 };
(window as unknown as { __spaceRouteIncidentBattleQa: typeof log }).__spaceRouteIncidentBattleQa = log;

function Fixture() {
  const [save, setSave] = useState(() => {
    const result = loadSaveWithStatus(localStorage, SAVE_STORAGE_KEY);
    if (!result.loaded || !result.save) throw new Error("Sauvegarde de recette refusée.");
    return result.save;
  });
  const [fight, setFight] = useState<{ pilot: Pilot; fighting: boolean; report: SpaceRouteIncidentBattleReportV1 | null } | null>(null);
  const [toast, setToastText] = useState<string | null>(null);
  const setToast = (text: string) => { log.toasts.push(text); setToastText(text); };
  const ship = spacePersonalShipV159(save);
  const context = { ownerCreatedAt: save.createdAt, ship };
  const refusedAction = (message: string) => ({ accepted: false, changed: false, state: save.spaceRoutesV159 ?? null, message });
  const onAction = (action: SpaceRoutesActionV159) => {
    const fought = spaceRouteIncidentChooseBlockedV1(save.spaceRoutesV159, action,
      fight && !fight.fighting && fight.report ? fight.pilot : null, ship);
    if (fought) return refusedAction(fought);
    const result = actSpaceRoutesV159(save.spaceRoutesV159, action, context);
    if (!result.accepted || !result.changed) return result;
    const next = { ...save, spaceRoutesV159: result.state };
    if (!writeSaveWithStatus(next, localStorage, SAVE_STORAGE_KEY).persisted) return refusedAction("Écriture refusée.");
    setSave(next);
    return result;
  };
  const conclude = (pilot: Pilot, report: SpaceRouteIncidentBattleReportV1) => {
    log.reports.push(report);
    const result = resolveSpaceRouteIncidentBattleV1(save.spaceRoutesV159, { incidentId: pilot.incidentId, tripId: pilot.tripId, report }, context);
    const next = { ...save, spaceRoutesV159: result.state };
    const saved = result.accepted && writeSaveWithStatus(next, localStorage, SAVE_STORAGE_KEY).persisted;
    setToast(saved ? result.message : result.accepted ? "Écriture refusée." : result.message);
    if (saved) setSave(next);
    setFight(saved ? null : { pilot, fighting: false, report });
  };
  const pilot = pendingSpaceRouteIncidentPilotV1(save.spaceRoutesV159, ship);
  const fighting = !!fight?.fighting;
  const unsettled = pilot && fight && !fight.fighting && fight.report && fight.pilot.incidentId === pilot.incidentId &&
    fight.pilot.tripId === pilot.tripId ? fight.report : null;
  const prompt = pilot ? <SpaceRouteIncidentPilotV1 pilot={pilot} disabled={fighting} unsettled={!!unsettled}
    onPilot={() => setFight({ pilot, fighting: true, report: null })}
    onSettle={() => { if (unsettled) conclude(pilot, unsettled); }} /> : null;

  return <>
    <GalaxyMapPanel suspended={fighting} missionProgress={save.missionProgress} selectedShipId={DEFAULT_SHIP_ID}
      initialState={{ level: "sector", sectorId: "sector-tempest-veil", systemId: null, planetId: null, missionId: null, cursorIndex: 0 }}
      onBack={() => {}} onChooseMission={() => {}}
      routesPanel={<SpaceRoutesPanelV159 ownerCreatedAt={save.createdAt} state={save.spaceRoutesV159 ?? null} ship={ship}
        onAction={onAction} incidentPilot={prompt} />} />
    {fight?.fighting && <Suspense fallback={<p role="status">Le vaisseau se met en ordre de combat…</p>}>
      <SpaceRouteIncidentBattleHandoffV1 pilot={fight.pilot}
        hunter={{ loadout: save.loadout, inventory: save.inventory, appearance: save.appearance, difficulty: save.settings.difficultyId,
          controlBindings: save.settings.controlBindings, huntAccessibility: save.settings.huntAccessibility,
          reducedGore: save.settings.reducedGore, screenShake: false, highContrastVision: save.settings.highContrastVision }}
        onComplete={(report) => conclude(fight.pilot, report)}
        onExit={() => { log.exits += 1; setFight(null); }} />
    </Suspense>}
    {toast && <div className="toast" role="status" data-space-route-incident-toast>{toast}</div>}
  </>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
