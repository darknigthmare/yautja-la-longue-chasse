import React, { Suspense, lazy, useState } from "react";
import { createRoot } from "react-dom/client";
import GalaxyMapPanel from "../../app/game/GalaxyMapPanel";
import SpaceRoutesPanelV159 from "../../app/game/SpaceRoutesPanelV159";
import SpaceTravelContactV1 from "../../app/game/SpaceTravelContactV1";
import { DEFAULT_SHIP_ID } from "../../app/game/shipCatalogue";
import { loadSaveWithStatus, SAVE_STORAGE_KEY, writeSaveWithStatus } from "../../app/game/save";
import type { ShipBoardingResultV1 } from "../../app/game/systems/shipBoardingV1";
import { actSpaceRoutesV159, spacePersonalShipV159, type SpaceRoutesActionV159 } from "../../app/game/systems/spaceRoutesV159";
import {
  pendingSpaceTravelContactV1, resolveSpaceTravelContactV1, spaceTravelAdvanceBlockedV1,
  type SpaceTravelContactResolutionV1, type SpaceTravelContactV1 as Contact,
} from "../../app/game/systems/spaceTravelBoardingV1";

const SpaceTravelBoardingHandoffV1 = lazy(() => import("../../app/game/SpaceTravelBoardingHandoffV1"));

/**
 * Browser host for ship contacts met on a space route. It reproduces the
 * wiring `GameClient` gives the galaxy map (route actions, the hostile lock,
 * the contact prompt, the lazy on-foot boarding beside a suspended map) around
 * the real campaign save read from and written to localStorage. The map, the
 * route panel, the prompt, the boarding and the hunt runtime are the real ones;
 * `GameClient` itself is not mounted.
 */
const log = { toasts: [] as string[], results: [] as ShipBoardingResultV1[], exits: 0 };
(window as unknown as { __spaceTravelBoardingQa: typeof log }).__spaceTravelBoardingQa = log;

function Fixture() {
  const [save, setSave] = useState(() => {
    const result = loadSaveWithStatus(localStorage, SAVE_STORAGE_KEY);
    if (!result.loaded || !result.save) throw new Error("Sauvegarde de recette refusée.");
    return result.save;
  });
  const [boarding, setBoarding] = useState<{ contact: Contact; fighting: boolean; result: ShipBoardingResultV1 | null } | null>(null);
  const [toast, setToastText] = useState<string | null>(null);
  const setToast = (text: string) => { log.toasts.push(text); setToastText(text); };
  const ship = spacePersonalShipV159(save);
  const context = { ownerCreatedAt: save.createdAt, ship };
  const refusedAction = (message: string) => ({ accepted: false, changed: false, state: save.spaceRoutesV159 ?? null, message });
  const onAction = (action: SpaceRoutesActionV159) => {
    const boarded = spaceTravelAdvanceBlockedV1(save.spaceRoutesV159, action, ship);
    if (boarded) return refusedAction(boarded);
    const result = actSpaceRoutesV159(save.spaceRoutesV159, action, context);
    if (!result.accepted || !result.changed) return result;
    const next = { ...save, spaceRoutesV159: result.state };
    if (!writeSaveWithStatus(next, localStorage, SAVE_STORAGE_KEY).persisted) return refusedAction("Écriture refusée.");
    setSave(next);
    return result;
  };
  const settle = (resolution: SpaceTravelContactResolutionV1): boolean => {
    const result = resolveSpaceTravelContactV1(save.spaceRoutesV159, save.profile.clanMarks, resolution, context);
    if (!result.accepted) { setToast(result.message); return false; }
    const next = { ...save, spaceRoutesV159: result.state, profile: { ...save.profile, clanMarks: result.clanMarks } };
    if (!writeSaveWithStatus(next, localStorage, SAVE_STORAGE_KEY).persisted) { setToast("Écriture refusée."); return false; }
    setSave(next);
    setToast(result.message);
    return true;
  };
  const conclude = (contact: Contact, result: ShipBoardingResultV1) => {
    log.results.push(result);
    const saved = settle({ kind: "boarding", contactId: contact.contactId, tripId: contact.tripId, result });
    setBoarding(saved ? null : { contact, fighting: false, result });
  };
  const contact = pendingSpaceTravelContactV1(save.spaceRoutesV159, ship);
  const fighting = !!boarding?.fighting;
  const prompt = contact ? <SpaceTravelContactV1 contact={contact} disabled={fighting}
    unsettled={!!boarding && !boarding.fighting && !!boarding.result}
    onEngage={() => setBoarding({ contact, fighting: true, result: null })}
    onPass={() => { settle({ kind: "pass", contactId: contact.contactId, tripId: contact.tripId }); }}
    onSettle={() => { if (boarding?.result) conclude(contact, boarding.result); }} /> : null;

  return <>
    <GalaxyMapPanel suspended={fighting} missionProgress={save.missionProgress} selectedShipId={DEFAULT_SHIP_ID}
      initialState={{ level: "sector", sectorId: "sector-tempest-veil", systemId: null, planetId: null, missionId: null, cursorIndex: 0 }}
      onBack={() => {}} onChooseMission={() => {}}
      routesPanel={<SpaceRoutesPanelV159 ownerCreatedAt={save.createdAt} state={save.spaceRoutesV159 ?? null} ship={ship}
        onAction={onAction} travelContact={prompt} />} />
    {boarding?.fighting && <Suspense fallback={<p role="status">Les grappins se tendent…</p>}>
      <SpaceTravelBoardingHandoffV1 contact={boarding.contact}
        hunter={{ loadout: save.loadout, inventory: save.inventory, appearance: save.appearance, difficulty: save.settings.difficultyId,
          controlBindings: save.settings.controlBindings, huntAccessibility: save.settings.huntAccessibility,
          reducedGore: save.settings.reducedGore, screenShake: false, highContrastVision: save.settings.highContrastVision }}
        onComplete={(result) => conclude(boarding.contact, result)}
        onExit={() => { log.exits += 1; setBoarding(null); }} />
    </Suspense>}
    {toast && <div className="toast" role="status" data-space-travel-toast>{toast}</div>}
  </>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
