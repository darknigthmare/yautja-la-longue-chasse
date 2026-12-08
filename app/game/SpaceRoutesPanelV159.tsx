"use client";

import { useContext, useId, useRef, useState, type ReactNode } from "react";
import { W3S18RoutePostContext } from "./W3S18RoutePostContext";
import { GalaxyRouteDestinationContext } from "./GalaxyRouteDestinationContext";
import styles from "./SpaceRoutesPanelV159.module.css";
import { shipForId } from "./shipCatalogue";
import type { ShipBoardingJournalEntryV2 } from "./systems/shipBoardingJournalV2";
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
  createSpaceRoutesV159,
  type SpacePersonalShipV159,
  type SpaceRoutesActionV159,
  type SpaceRoutesResultV159,
  type SpaceRoutesStateV159,
} from "./systems/spaceRoutesV159";

export interface SpaceRoutesPanelV159Props {
  ownerCreatedAt: string;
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
}

export default function SpaceRoutesPanelV159({ ownerCreatedAt, state, ship, disabled = false, onAction, travelContact, incidentPilot, boardingHistory = [] }: SpaceRoutesPanelV159Props) {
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
            {SPACE_ROUTE_TYPES_V159[tripRoute.type].label} · {spaceSystemNameV159(trip.fromSystemId)} → {spaceSystemNameV159(trip.toSystemId)}
            {" "}· étape {trip.legsDone}/{trip.legsTotal}
          </p>
          <p className={styles.note} data-trip-ship-id={trip.manifest.shipId}>
            Appareil au manifeste · {shipForId(trip.manifest.shipId).name}
          </p>
          {trip.manifest.w3S18Passage && <p className={styles.note} data-w3-s18-passage={trip.routeId}>Accord du poste W3-S18 au manifeste.</p>}
          <progress max={trip.legsTotal} value={trip.legsDone} aria-label="Progression du trajet" />
          {spaceLegacyTripV159(view, ship) && (
            <p className={styles.note} data-legacy-trip>
              Voyage engagé avant l’exigence du reçu de vaisseau : il peut aller jusqu’à son arrivée. Un nouveau départ exigera la mission « Une coque vraiment acquise » conclue au chantier naval.
            </p>
          )}
          {!pending && travelContact}
          {!pending && !travelContact && (
            <button type="button" className="alien-button" disabled={disabled}
              onClick={() => run({ kind: "advance" })}>
              {trip.legsDone + 1 >= trip.legsTotal ? "Achever le trajet" : "Parcourir l’étape suivante"}
            </button>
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
              </span>
            </li>)}
        </ol>
      </section>}
      {message && <p className={styles.message} aria-live="polite">{message}</p>}
    </section>
  );
}
