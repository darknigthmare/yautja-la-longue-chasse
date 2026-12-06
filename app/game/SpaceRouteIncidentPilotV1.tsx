"use client";

import { useId } from "react";
import styles from "./SpaceRouteIncidentPilotV1.module.css";
import { spaceRouteIncidentPilotViewV1, type SpaceRouteIncidentPilotV1 as Pilot } from "./systems/spaceRouteIncidentBattleV1";

/**
 * Third answer of a combat route incident: « Piloter soi-même ». Renders the
 * button that goes next to the incident's two sourced choices, then (on its
 * own row) the hostile ship and the choice each battle outcome records.
 * Presentation only: the owner mounts the battle and writes the save
 * (`systems/spaceRouteIncidentBattleV1.ts`). Meant for the `incidentPilot`
 * slot of `SpaceRoutesPanelV159`, whose choice row is a wrapping flex box.
 *
 * @example
 * <SpaceRouteIncidentPilotV1 pilot={pilot} onPilot={openBattle} onSettle={retrySave} />
 */
export interface SpaceRouteIncidentPilotV1Props {
  pilot: Pilot;
  disabled?: boolean;
  /** A battle was fought but its report is not saved yet: only the retry is offered. */
  unsettled?: boolean;
  /** Start the real-time battle. */
  onPilot(): void;
  /** Retry saving the fought battle. */
  onSettle(): void;
}

/** See {@link SpaceRouteIncidentPilotV1Props}. */
export default function SpaceRouteIncidentPilotV1({ pilot, disabled = false, unsettled = false, onPilot, onSettle }: SpaceRouteIncidentPilotV1Props) {
  const view = spaceRouteIncidentPilotViewV1(pilot);
  const detailsId = useId();
  return (
    <>
      {unsettled ? (
        <button type="button" className="alien-button" disabled={disabled} aria-describedby={detailsId}
          data-space-route-incident-settle={pilot.incidentId} onClick={onSettle}>
          {view.settle}
        </button>
      ) : (
        <button type="button" className="alien-button" disabled={disabled} aria-describedby={detailsId}
          data-space-route-incident-pilot={pilot.incidentId} data-enemy-class={pilot.enemyClassId} onClick={onPilot}>
          {view.pilot}
        </button>
      )}
      <div id={detailsId} className={styles.details} data-space-route-incident-pilot-details={pilot.kind} data-unsettled={unsettled}>
        <p className={styles.enemy}>{pilot.enemyName}</p>
        <p>{view.hint}</p>
        {unsettled ? <p className={styles.unsettled} role="status">{view.unsettled}</p> : (
          <>
            <p>{view.summary}</p>
            <ul className={styles.lines}>
              {view.lines.map((line) => <li key={line}>{line}</li>)}
            </ul>
          </>
        )}
      </div>
    </>
  );
}
