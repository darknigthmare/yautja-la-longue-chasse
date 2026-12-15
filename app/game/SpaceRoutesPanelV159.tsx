"use client";

import { useContext, useId, useRef, useState, type ReactNode } from "react";
import type {SaveGame} from "./types";
import { W3S18RoutePostContext } from "./W3S18RoutePostContext";
import { GalaxyRouteDestinationContext } from "./GalaxyRouteDestinationContext";
import styles from "./SpaceRoutesPanelV159.module.css";
import { shipForId } from "./shipCatalogue";
import { boardingCargoReceptionLabelV19 } from "./systems/shipBoardingCargoLogV19";
import type { ShipBoardingJournalEntryV2 } from "./systems/shipBoardingJournalV2";
import SpaceRescueHomingPanelR1E from "./SpaceRescueHomingPanelR1E";
import SpaceRescueSortiePanelR1EB from "./SpaceRescueSortiePanelR1EB";
import { rescueInterventionClearForDepartureR1EF, rescueSortieReturnRequiredR1EB } from "./systems/spaceRescueSortieR1EB";
import {rescueHomingReadoutR1E} from "./systems/spaceRescueHomingR1E";
import {currentRescueRecoveryR1EH} from "./systems/spaceRescueRecoveryR1EH";
import { pendingSpaceTravelContactV1 } from "./systems/spaceTravelBoardingV1";
import { routeHullStatusR1C, SPACE_ROUTE_HULL_RESTRICTED_R1C } from "./systems/spaceRouteHullR1C";
import { hullKitStockR1D, SPACE_HULL_KIT_GAIN_R1D } from "./systems/spaceHullSupplyR1D";
import {
  SPACE_ROUTE_DESTINATIONS_V159,
  SPACE_ROUTE_TYPES_V159,
  pendingSpaceIncidentV159,
  planSpaceRouteV159,
  spaceBaseV159,
  spaceIncidentV159,
  spaceRouteV159,
  spaceRoutesFromV159,
  spaceSystemNameV159,
  spaceLegacyTripV159,
  returnSteeringRefusalV159,
  spaceHullForPersonalShipV159,
  createSpaceRoutesV159,
  currentRescueSortieReadoutR1EE,
  type SpacePersonalShipV159,
  type SpaceRoutesActionV159,
  type SpaceRoutesResultV159,
  type SpaceRoutesStateV159,
} from "./systems/spaceRoutesV159";

export interface SpaceRoutesPanelV159Props {
  ownerCreatedAt: string;
  /** Real campaign for the passenger reception scene; never a fabricated berth. */
  save?: SaveGame;
  /** Saved state; null/absent means no route has been engaged yet. */
  state: SpaceRoutesStateV159 | null;
  ship: SpacePersonalShipV159;
  disabled?: boolean;
  /** Persists the action first; the panel only shows what the save confirmed. */
  onAction: (action: SpaceRoutesActionV159) => SpaceRoutesResultV159;
  /**
   * Prompt of a ship met on this leg (`SpaceTravelContactV1`). While present it
   * takes the place of the "next leg" button: the contact is answered first.
   */
  travelContact?: ReactNode;
  /**
   * Third answer of a combat incident (`SpaceRouteIncidentPilotV1`), placed after
   * the two sourced choices in the same row. Absent: the two buttons alone.
   */
  incidentPilot?: ReactNode;
  /** Durable owner-bound history of physically resolved route boardings. */
  boardingHistory?: readonly ShipBoardingJournalEntryV2[];
  /** Actual clan posts available for the radio acknowledgment; no fabricated rescue. */
  rescueCrewReady?: boolean;
  /** Spendable balance read from the campaign profile, not from route UI state. */
  clanMarks?: number;
  /** Opens the personal deck; the player still walks to its real airlock. */
  onWalkToRescueAirlock?: () => void;
  rescuePlayerEntryRefusal?: string | null;
}

export default function SpaceRoutesPanelV159({ ownerCreatedAt, save, state, ship, disabled = false, onAction, travelContact, incidentPilot, boardingHistory = [], rescueCrewReady = false, clanMarks, onWalkToRescueAirlock, rescuePlayerEntryRefusal }: SpaceRoutesPanelV159Props) {
  const [message, setMessage] = useState<string | null>(null);
  const mapDestination = useContext(GalaxyRouteDestinationContext);
  const confirmW3S18Post = useContext(W3S18RoutePostContext);
  const passagePending = useRef(false);
  const [requestingPassage, setRequestingPassage] = useState(false);
  const [manualDestination, setManualDestination] = useState<{ mapDestination: string | null; id: string } | null>(null);
  const itineraryTitleId = useId();
  const mapDestinationId = mapDestination && SPACE_ROUTE_DESTINATIONS_V159.includes(mapDestination) ? mapDestination : "";
  const destination = manualDestination && manualDestination.mapDestination === mapDestination
    ? manualDestination.id
    : mapDestinationId;
  const view = state ?? createSpaceRoutesV159(ownerCreatedAt);
  const trip = view.trip;
  const returnV1 = trip?.returnV1 ?? null;
  const lastRetreatV1 = view.retreatLogV1?.at(-1) ?? null;
  const lastDistressR1C = view.distressLogR1C?.at(-1) ?? null;
  const hullR1C = spaceHullForPersonalShipV159(view, ship);
  const hullStatusR1C = hullR1C ? routeHullStatusR1C(hullR1C.integrityPercent) : null;
  const shipLockerR1D=view.shipHullSuppliesR1D;
  const kitStockR1D=shipLockerR1D?.hullInstanceId===ship.instanceId &&
    shipLockerR1D?.shipId===ship.shipId ? hullKitStockR1D(shipLockerR1D) : 0;
  const rescueOriginR1E=trip?.distressR1C ? {ownerCreatedAt,tripId:trip.tripId,routeId:trip.routeId,
    hullInstanceId:trip.distressR1C.hullInstanceId,atLeg:trip.distressR1C.atLeg} : null;
  const rescueRecordR1E=trip ? view.rescueHomingLogR1E?.find(item=>item.tripId===trip.tripId) ?? null : null;
  const rescueReadoutR1E=rescueOriginR1E ? rescueHomingReadoutR1E(rescueRecordR1E,rescueOriginR1E) : null;
  const rescueSortieR1EB=trip ? view.rescueSortieLogR1EB?.find(item=>item.tripId===trip.tripId)??null : null;
  const rescuePassageR1EE = currentRescueSortieReadoutR1EE(view);
  const rescueRecoveryR1EH = currentRescueRecoveryR1EH(view);
  const rescueAirlockOpenR1EE = !rescuePassageR1EE?.transport && rescuePassageR1EE?.docking?.phase === 'open' &&
    rescueInterventionClearForDepartureR1EF(rescuePassageR1EE) && !rescueSortieReturnRequiredR1EB(rescuePassageR1EE) &&
    (!rescuePassageR1EE.player || rescuePassageR1EE.player.stage === 'cancelled');
  const neutralContactBeforeReturn = pendingSpaceTravelContactV1(view, ship)?.stance === "passant";
  const itineraryOrigin = trip?.toSystemId ?? view.currentSystemId;
  const itinerary = destination ? planSpaceRouteV159(itineraryOrigin, destination) : null;
  const firstSegment = itinerary?.segments[0];
  const pending = pendingSpaceIncidentV159(view);
  const run = (action: SpaceRoutesActionV159) => {
    if (disabled) return;
    setMessage(onAction(action).message);
  };
  const passage = view.w3S18Passage;
  const authorized = (routeId: string) => passage?.routeId === routeId && passage.shipId === ship.shipId;
  async function submitW3S18Passage(kind: "w3-authorize" | "w3-engage", routeId: string) {
    if (disabled || !ship.owned || !confirmW3S18Post || passagePending.current) return;
    passagePending.current = true;
    setRequestingPassage(true);
    try {
      const result = await confirmW3S18Post(post => onAction({ kind, routeId, post }));
      setMessage(result.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Le poste W3-S18 ne répond pas.");
    } finally {
      passagePending.current = false;
      setRequestingPassage(false);
    }
  }
  function engageRoute(routeId: string) {
    if (confirmW3S18Post) {
      void submitW3S18Passage("w3-engage", routeId);
      return;
    }
    run({ kind: "engage", routeId });
  }
  const tripRoute = trip ? spaceRouteV159(trip.routeId) : null;
  const resolved = trip?.incident && trip.incident.option !== null ? spaceIncidentV159(trip.incident.incidentId) : null;
  const lastArrival = view.arrivals.at(-1) ?? null;

  return (
    <section className={styles.panel} aria-labelledby="space-routes-v159-title" data-space-routes-v159
      data-location={view.location.kind} data-current-system={view.currentSystemId}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Poste de route · routes typées</p>
        <h2 id="space-routes-v159-title">
          {trip ? `En route vers ${spaceSystemNameV159(trip.toSystemId)}` : `Vaisseau à ${spaceSystemNameV159(view.currentSystemId)}`}
        </h2>
        <p className={styles.ship} data-ship-owned={ship.owned}>
          {ship.owned && ship.shipId ? `Vaisseau personnel : ${shipForId(ship.shipId).name}` : ship.reason}
        </p>
      </header>

      {hullR1C && (
        <section className={styles.note} data-space-hull-r1c={hullStatusR1C}
          aria-label="État persistant de la coque">
          <h3>État de coque · même instance</h3>
          <p role="status">Intégrité réellement constatée au combat : {hullR1C.integrityPercent} %.
            {" "}État : {hullStatusR1C === "operational" ? "opérationnel" :
              hullStatusR1C === "restricted" ? "poussée limitée par sécurité" :
              hullStatusR1C === "critical" ? "coque critique" : "coque détruite / immobilisée"}.
            {" "}{hullR1C.stabilized ? "Redistribution de puissance active (provisoire)." :
              hullR1C.diagnosed ? "Diagnostic effectué." : "Diagnostic à effectuer."}
          </p>
          <p>Aucune valeur de coque n&apos;est restaurée par un changement d&apos;écran ou une stabilisation provisoire.
            {" "}Kits de réparation du casier : {kitStockR1D}. Ils s&apos;obtiennent au hangar du Clan Ship.</p>
          {trip && (
            <div className={styles.choices}>
              {hullR1C.integrityPercent > 0 && !hullR1C.diagnosed && (
                <button type="button" className="ghost-button" disabled={disabled}
                  onClick={() => run({kind:"hull-diagnose"})}>Diagnostiquer les avaries</button>
              )}
              {hullR1C.diagnosed && !hullR1C.stabilized &&
                  hullR1C.integrityPercent > 0 &&
                  hullR1C.integrityPercent <= SPACE_ROUTE_HULL_RESTRICTED_R1C && (
                <button type="button" className="ghost-button" disabled={disabled}
                  onClick={() => run({kind:"hull-stabilize"})}>Redistribuer la puissance provisoirement</button>
              )}
              {hullR1C.integrityPercent <= 15 && !trip.distressR1C && (
                <button type="button" className="ghost-button" disabled={disabled}
                  onClick={() => run({kind:"send-distress"})}>Émettre une balise de détresse</button>
              )}
              {hullR1C.diagnosed && hullR1C.integrityPercent>0 && hullR1C.integrityPercent<100 &&
                kitStockR1D>0 && (
                <button type="button" className="ghost-button" disabled={disabled}
                  onClick={() => run({kind:"install-hull-kit"})}>
                  Installer le kit embarqué · +{SPACE_HULL_KIT_GAIN_R1D} points max.
                </button>
              )}
              {trip.distressR1C && <p role="status">
                Balise de détresse émise sur ce voyage. {rescueRecoveryR1EH?.readout.phase === 'closed-returned'
                  ? 'Ton retour dans cette coque est confirmé ; le signal reste dans son historique.'
                  : rescuePassageR1EE ? 'La mission du cotre et les passages confirmés sont consignés ci-dessous.'
                    : 'Aucun secours n’est encore arrivé ni confirmé.'}
              </p>}
            </div>
          )}
          {!trip && hullStatusR1C !== "operational" && (
            <p>Une réparation réelle exige un atelier et des ressources enregistrés. Cette console
              n&apos;accorde ni réparation gratuite ni droits sur une autre coque.</p>
          )}
        </section>
      )}

      {rescueOriginR1E && (
        <SpaceRescueHomingPanelR1E origin={rescueOriginR1E} record={rescueRecordR1E}
          crewReady={rescueCrewReady} disabled={disabled}
          onAction={onAction} />
      )}
      {rescueOriginR1E && trip && rescueReadoutR1E?.phase==='acknowledged' && rescueReadoutR1E.proof && (
        <SpaceRescueSortiePanelR1EB origin={{...rescueOriginR1E,sourceSystemId:trip.fromSystemId}}
          recoveredToHull={rescueRecoveryR1EH?.readout.phase === 'closed-returned'}
          save={save}
          ackProof={rescueReadoutR1E.proof} record={rescueSortieR1EB}
          clanMarks={clanMarks} crewReady={rescueCrewReady} disabled={disabled}
          onAction={onAction} />
      )}
      {rescueAirlockOpenR1EE && onWalkToRescueAirlock && (
        <section className={styles.note} aria-label="Rejoindre le passage de secours" data-rescue-airlock-entry-r1ee>
          <h3>Le passage vers le cotre est ouvert</h3>
          <p>Reviens au pont, puis marche jusqu’au sas de lancement pour embarquer.
            Le cotre ramènera ton chasseur au clan ; ta coque restera sur cette route.</p>
          {rescuePlayerEntryRefusal && <p role="status">{rescuePlayerEntryRefusal}</p>}
          <button type="button" className="alien-button" disabled={disabled || !!rescuePlayerEntryRefusal} onClick={onWalkToRescueAirlock}>
            Revenir au pont pour rejoindre le sas
          </button>
        </section>
      )}
      {!trip && lastDistressR1C && (
        <p className={styles.note} data-space-last-distress-r1c={lastDistressR1C.tripId}>
          Dernière détresse : signal émis sur {lastDistressR1C.routeId}, à l&apos;étape {lastDistressR1C.atLeg}.
          {" "}Le signal et les missions de secours enregistrées restent au journal après la fin du voyage.
        </p>
      )}

      {confirmW3S18Post && !trip && (
        <div className={styles.note}>
          <p>Demandez l’accord du poste pour cette coque et une liaison. La navette prêtée a sa propre autorisation.</p>
          {passage && <p data-w3-s18-passage={passage.routeId}>Accord enregistré pour le voyage {passage.tripId}.</p>}
        </div>
      )}

      <section className={styles.itinerary} aria-labelledby={itineraryTitleId} data-space-itinerary
        data-itinerary-from={itineraryOrigin} data-itinerary-destination={destination}>
        <h3 id={itineraryTitleId}>Préparer un itinéraire</h3>
        <label className={styles.destination}>
          <span>Destination de l’itinéraire</span>
          <select value={destination} onChange={(event) => setManualDestination({ mapDestination, id: event.target.value })}>
            <option value="">Choisir un système</option>
            {SPACE_ROUTE_DESTINATIONS_V159.map((id) => <option key={id} value={id}>{spaceSystemNameV159(id)}</option>)}
          </select>
        </label>
        {destination && (
          <p role="status" className={styles.note}>
            {itinerary && firstSegment
              ? `${trip ? "Après l’arrivée à" : "Depuis"} ${spaceSystemNameV159(itineraryOrigin)} · ${itinerary.legs} étapes de base, hors incidents.`
              : itinerary
                ? trip ? "Ce système est la destination du voyage en cours." : "Le vaisseau est déjà dans ce système."
                : "Aucune liaison connue vers ce système."}
          </p>
        )}
        {itinerary && firstSegment && (
          <>
            <ol className={styles.routes} aria-label="Liaisons de l’itinéraire">
              {itinerary.segments.map(({ route, fromSystemId, toSystemId }) => {
                const type = SPACE_ROUTE_TYPES_V159[route.type];
                return (
                  <li key={route.id} className={styles.route} data-itinerary-route={route.id} data-route-type={route.type}>
                    <div>
                      <strong>{spaceSystemNameV159(fromSystemId)} → {spaceSystemNameV159(toSystemId)}</strong>
                      <span>{type.label} · risque {type.risk} · {route.legs} étapes</span>
                    </div>
                  </li>
                );
              })}
            </ol>
            {!trip && (
              <div className={styles.choices}>
                {confirmW3S18Post && (
                  <button type="button" className="ghost-button" disabled={disabled || !ship.owned || requestingPassage}
                    onClick={() => void submitW3S18Passage("w3-authorize", firstSegment.route.id)}>
                    {authorized(firstSegment.route.id) ? "Renouveler l’accord de la première liaison" : "Demander l’accord pour la première liaison"}
                  </button>
                )}
                <button type="button" className="ghost-button"
                  disabled={disabled || !ship.owned || requestingPassage || (!!confirmW3S18Post && !authorized(firstSegment.route.id))}
                  onClick={() => engageRoute(firstSegment.route.id)}>
                  Engager la première liaison
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {!trip && (
        <ul className={styles.routes} aria-label="Routes depuis ce système">
          {spaceRoutesFromV159(view.currentSystemId).map((entry) => {
            const type = SPACE_ROUTE_TYPES_V159[entry.type];
            const destination = entry.systems[0] === view.currentSystemId ? entry.systems[1] : entry.systems[0];
            return (
              <li key={entry.id} className={styles.route} data-route-id={entry.id} data-route-type={entry.type}>
                <div>
                  <strong>{spaceSystemNameV159(destination)}</strong>
                  <span>{type.label} · risque {type.risk} · {entry.legs} étapes</span>
                  <small>{type.typical}</small>
                </div>
                <div className={styles.choices}>
                  {confirmW3S18Post && (
                    <button type="button" className="ghost-button" disabled={disabled || !ship.owned || requestingPassage}
                      onClick={() => void submitW3S18Passage("w3-authorize", entry.id)}>
                      {authorized(entry.id) ? "Renouveler l’accord de passage" : "Demander l’accord de passage"}
                    </button>
                  )}
                  <button type="button" className="ghost-button"
                    disabled={disabled || !ship.owned || requestingPassage || (!!confirmW3S18Post && !authorized(entry.id))}
                    onClick={() => engageRoute(entry.id)}>
                    Engager la route
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {trip && tripRoute && (
        <div className={styles.trip} data-trip-id={trip.tripId} data-legs-done={trip.legsDone} data-legs-total={trip.legsTotal}>
          <p>
            {SPACE_ROUTE_TYPES_V159[tripRoute.type].label} · {returnV1
              ? `Retour vers ${spaceSystemNameV159(trip.fromSystemId)}`
              : `${spaceSystemNameV159(trip.fromSystemId)} → ${spaceSystemNameV159(trip.toSystemId)}`}
            {" "}· {returnV1
              ? `segments repris ${returnV1.legsRecovered}/${returnV1.startedFromLeg}`
              : `étape ${trip.legsDone}/${trip.legsTotal}`}
          </p>
          <p className={styles.note} data-trip-ship-id={trip.manifest.shipId}>
            Appareil au manifeste · {shipForId(trip.manifest.shipId).name}
          </p>
          {trip.manifest.w3S18Passage && <p className={styles.note} data-w3-s18-passage={trip.routeId}>Accord du poste W3-S18 au manifeste.</p>}
          <progress max={returnV1 ? returnV1.startedFromLeg : trip.legsTotal}
            value={returnV1 ? returnV1.legsRecovered : trip.legsDone}
            aria-label={returnV1 ? "Progression des segments de retour" : "Progression du trajet"} />
          {spaceLegacyTripV159(view, ship) && (
            <p className={styles.note} data-legacy-trip>
              Voyage engagé avant l’exigence du reçu de vaisseau : il peut aller jusqu’à son arrivée. Un nouveau départ exigera la mission « Une coque vraiment acquise » conclue au chantier naval.
            </p>
          )}
          {returnV1 && (
            <section className={styles.note} data-space-return-v1 data-return-phase={returnV1.phase}
              aria-label="Pilotage du retour spatial">
              <h3>Repli piloté · même coque et même route</h3>
              <p>La destination prévue n&apos;a pas été atteinte. Revenez par les segments déjà parcourus,
                puis freinez et confirmez le retour au point d&apos;origine.</p>
              <p role="status">Phase : {returnV1.phase === "align" ? "Alignement"
                : returnV1.phase === "burn" ? "Poussée du segment" : "Freinage final"}.
                {" "}Écart : {returnV1.lateral} · Poussée : {returnV1.speed}/2
                {" "}· Reculs de sécurité : {returnV1.setbacks}</p>
              {returnV1.setbacks > 0 && <p role="status">
                Propulseur latéral endommagé. Pendant ce repli, tu peux seulement corriger vers la balise.
                {returnV1.phase === "align" && (returnV1.lateral === 0 ? " Confirme l’axe." :
                  returnV1.lateral > 0 ? " Corrige à gauche." : " Corrige à droite.")}
              </p>}
              <div className={styles.choices}>
                {returnV1.phase === "align" && (
                  <>
                    <button type="button" className="ghost-button" disabled={disabled || !!returnSteeringRefusalV159(returnV1, -1)}
                      onClick={() => run({ kind: "return-steer", direction: -1 })}>Corriger à gauche</button>
                    <button type="button" className="ghost-button" disabled={disabled || !!returnSteeringRefusalV159(returnV1, 1)}
                      onClick={() => run({ kind: "return-steer", direction: 1 })}>Corriger à droite</button>
                    <button type="button" className="alien-button" disabled={disabled || returnV1.lateral !== 0}
                      onClick={() => run({ kind: "return-align" })}>Confirmer l&apos;axe de retour</button>
                  </>
                )}
                {(returnV1.phase === "burn" || returnV1.phase === "brake") && (
                  <>
                    <button type="button" className="ghost-button" disabled={disabled || returnV1.speed <= 0}
                      onClick={() => run({ kind: "return-throttle", direction: -1 })}>Freiner d&apos;un cran</button>
                    {returnV1.phase === "burn" && (
                      <button type="button" className="ghost-button"
                        disabled={disabled || returnV1.speed >= 2 ||
                          !!(hullR1C && hullR1C.integrityPercent <= SPACE_ROUTE_HULL_RESTRICTED_R1C &&
                            (!hullR1C.stabilized || returnV1.speed >= 1))}
                        onClick={() => run({ kind: "return-throttle", direction: 1 })}>Pousser d&apos;un cran</button>
                    )}
                    {returnV1.phase === "burn" && (
                      <button type="button" className="alien-button"
                        disabled={disabled || returnV1.speed === 0 ||
                          hullR1C?.integrityPercent === 0 ||
                          !!(hullR1C && hullR1C.integrityPercent <= SPACE_ROUTE_HULL_RESTRICTED_R1C && !hullR1C.stabilized)}
                        onClick={() => run({ kind: "return-burn" })}>Traverser le segment de retour</button>
                    )}
                    {returnV1.phase === "brake" && (
                      <button type="button" className="alien-button" disabled={disabled || returnV1.speed !== 0}
                        onClick={() => run({ kind: "return-dock" })}>Confirmer le retour à l&apos;origine</button>
                    )}
                  </>
                )}
              </div>
              <small>Ordres de pilotage à crans, sans distance canonique inventée.
                Chaque ordre est conservé dans le carnet de route ; l&apos;issue finale n&apos;accorde ni trophée ni navire.</small>
            </section>
          )}
          {!returnV1 && !pending && travelContact}
          {!returnV1 && !pending && travelContact && neutralContactBeforeReturn && trip.legsDone > 0 && (
            <div className={styles.choices} data-route-neutral-return>
              <button type="button" className="ghost-button" disabled={disabled}
                onClick={() => run({ kind: "begin-return" })}>
                Revenir sans attaquer le navire de passage
              </button>
            </div>
          )}
          {!returnV1 && !pending && !travelContact && (
            <div className={styles.choices} data-route-withdraw-options>
              <button type="button" className="alien-button" disabled={disabled}
                onClick={() => run({ kind: "advance" })}>
                {trip.legsDone + 1 >= trip.legsTotal ? "Achever le trajet" : "Parcourir l’étape suivante"}
              </button>
              <button type="button" className="ghost-button" disabled={disabled}
                onClick={() => run({ kind: trip.legsDone === 0 ? "cancel-before-movement" : "begin-return" })}>
                {trip.legsDone === 0 ? "Annuler avant le premier mouvement"
                  : trip.incident?.incidentId === "SPACE-E24" && trip.incident.option === 1
                    ? "Exécuter le retour choisi à l'incident E24"
                    : "Faire demi-tour vers l'origine"}
              </button>
            </div>
          )}
          {resolved && trip.incident && trip.incident.option !== null && (
            <p className={styles.resolved} data-incident-resolved={resolved.id}>
              {resolved.id} · {resolved.title} : « {resolved.choices[trip.incident.option]} » enregistré.
            </p>
          )}
        </div>
      )}

      {pending && (
        <article className={styles.incident} aria-labelledby="space-incident-v159-title" data-incident-id={pending.id}>
          <p className={styles.eyebrow}>{pending.id} · {pending.trigger}</p>
          <h3 id="space-incident-v159-title">{pending.title}</h3>
          <p>Lieu : {pending.baseId} — {spaceBaseV159(pending.baseId)?.title ?? "base inconnue"}</p>
          <p>Action : {pending.action}.</p>
          <p className={styles.note}>{pending.entry}</p>
          <div className={styles.choices}>
            {pending.choices.map((choice, index) => (
              <button key={choice} type="button" className="alien-button" disabled={disabled}
                data-choice={index} onClick={() => run({ kind: "choose", option: index as 0 | 1 })}>
                {choice}
              </button>
            ))}
            {incidentPilot}
          </div>
          <p className={styles.note}>{pending.consequence}</p>
        </article>
      )}

      {!trip && lastRetreatV1 && (
        <p className={styles.note} data-route-last-retreat={lastRetreatV1.tripId}>
          Dernier repli : {lastRetreatV1.outcome === "cancelled-before-movement"
            ? "annulation avant le premier mouvement"
            : `${lastRetreatV1.legsRecovered} segments parcourus en sens inverse`}.
          {" "}Retour à {spaceSystemNameV159(lastRetreatV1.originSystemId)} ; destination
          {" "}{spaceSystemNameV159(lastRetreatV1.avoidedSystemId)} non atteinte. Aucun butin accordé.
        </p>
      )}
      {!trip && lastArrival && (
        <p className={styles.resolved} data-last-arrival={lastArrival.tripId}>
          Dernière arrivée : {spaceSystemNameV159(lastArrival.toSystemId)} ({lastArrival.legs} étapes).
          {lastArrival.w3S18Passage && " Accord W3-S18 joint au relevé d’arrivée."}
        </p>
      )}
      {boardingHistory.length > 0 && <section className={styles.boardingHistory} data-boarding-journal-v2>
        <h3>Registre des abordages</h3>
        <p className={styles.note}>Prises déclarées, coques épargnées et destructions confirmées. Une prise déclarée ne constitue pas encore un navire de flotte.</p>
        <ol>
          {boardingHistory.slice(-6).reverse().map(entry =>
            <li key={entry.tripId + ":" + entry.contactId} data-boarding-fate={entry.fate ?? "unknown"}>
              <strong>{entry.shipName}</strong>
              {entry.routeId && entry.atLeg !== undefined &&
                <span data-boarding-route-leg={entry.atLeg}>
                  {spaceSystemNameV159(entry.fromSystemId ?? "")} →
                  {" "}{spaceSystemNameV159(entry.toSystemId ?? "")}
                  {" · étape "}{entry.atLeg}
                </span>}
              <span>{entry.outcome === "destroyed" ? "Détruit" : entry.outcome === "extracted" ? "Coque épargnée" :
                entry.outcome === "captured" ? "Prise déclarée" : entry.outcome === "repelled" ? "Attaque repoussée" :
                entry.outcome === "lost" ? "Échec d'abordage" : "Retrait"}
                {" · "}{entry.approach === "stealth" ? "Infiltration" : "Assaut"}
                {" · "}{entry.marksDelta >= 0 ? "+" : ""}{entry.marksDelta} marques
                {entry.hostileAlertsV2 !== undefined && <> · {entry.hostileAlertsV2} alerte(s) confirmée(s)</>}
                {entry.contactsEvadedV3 !== undefined && <> · {entry.contactsEvadedV3} adversaire(s) contourné(s)</>}
                {entry.contactsRepelledV3 !== undefined && <> · {entry.contactsRepelledV3} adversaire(s) repoussé(s)</>}
                {entry.reactorDisarmedV5 && <> · Réacteur désarmé sur place, bâtiment épargné</>}
                {entry.crewExtractedV6 !== undefined && <>
                  · {entry.crewExtractedV6} acolyte(s) évacué(s) ·
                  {entry.crewMissingV6} porté(s) disparu(s)
                </>}
                {entry.captivesRescuedV10 !== undefined && <>
                  · {entry.captivesRescuedV10} captif(s) effectivement secouru(s)
                  · {entry.captivesMissingV10} resté(s) à bord
                  {entry.captivesDeadV10 ? <> · {entry.captivesDeadV10} décès confirmé(s)</> : null}
                </>}
                {entry.cargoReceptionV19 && <span data-boarding-cargo-reception-v19> · {boardingCargoReceptionLabelV19(entry.cargoReceptionV19)}</span>}
              </span>
            </li>)}
        </ol>
      </section>}
      {message && <p className={styles.message} aria-live="polite">{message}</p>}
    </section>
  );
}
