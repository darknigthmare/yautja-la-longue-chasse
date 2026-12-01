"use client";

import { useState } from "react";
import HomeworldRouteDiagramM034 from "./HomeworldRouteDiagramM034";
import diagramStyles from "./HomeworldRouteDiagramM034.module.css";
import styles from "./HomeworldCity.module.css";
import { SPACE_ROUTE_TYPES_V159, spaceSystemNameV159 } from "./systems/spaceRoutesV159";
import {
  homeworldRouteChoicesM034,
  homeworldRouteFactsM034,
  homeworldRouteHuntNameM034,
  homeworldRouteKitM034,
  type HomeworldRouteActionM034,
  type HomeworldRouteM034,
} from "./systems/homeworldRouteM034";

const categoryLabels = { hunt: "Chasse", survey: "Exploration", service: "Service" } as const;

type BriefingProps = {
  briefing: NonNullable<ReturnType<typeof homeworldRouteChoicesM034>>;
  route: HomeworldRouteM034 | null;
  disabled: boolean;
  onAction: (action: HomeworldRouteActionM034) => void;
};

export function HomeworldRouteOfficerM034({ briefing, route, disabled, onAction }: BriefingProps) {
  const [preview, setPreview] = useState<{ origin:string; id:string } | null>(null);
  const currentPreview = preview?.origin === briefing.currentSystemId ? preview.id : "";
  const planned = route?.originSystemId === briefing.currentSystemId ? route.destinationId : undefined;
  const branches = briefing.choices.map(choice => ({id:choice.destinationId,name:choice.body.name,itinerary:choice.itinerary}));
  return (
    <section className={styles.notice} aria-label="Choisir la prochaine route" data-homeworld-route-m034-officer>
      <h4>Choisir la prochaine route</h4>
      {briefing.blocked && <p>{briefing.blocked}</p>}
      <label className={diagramStyles.preview}>Examiner un tracé
        <select value={currentPreview} onChange={event => setPreview({ origin: briefing.currentSystemId, id:event.target.value })}>
          <option value="">Vue d’ensemble</option>
          {briefing.choices.map(choice => <option key={choice.destinationId} value={choice.destinationId}>{choice.body.name}{choice.unlocked ? "" : " · contrat verrouillé"}</option>)}
        </select>
      </label>
      <HomeworldRouteDiagramM034 origin={briefing.currentSystemId} branches={branches} preview={currentPreview}
        planned={planned} sealed={route?.phase==="prepared"} />
      <ul>
        {briefing.choices.map(({ destinationId, kind, body, itinerary, unlocked, ...target }) => {
          const selected = route?.destinationId === destinationId && route.originSystemId === briefing.currentSystemId;
          return (
            <li key={destinationId}>
              <p><strong>{categoryLabels[kind]} · {body.name}</strong></p>
              {kind === "hunt" && "missionId" in target && <p>{homeworldRouteHuntNameM034(target.missionId)}</p>}
              {kind === "survey" && <p>Relevé d’approche · {body.signal}</p>}
              {kind === "service" && <p>Kit de relais · {body.signal}</p>}
              <p>{itinerary.legs ? "Étapes de route · " + itinerary.legs : "Dans le système de départ"}</p>
              {itinerary.segments.length > 0 && (
                <ol>
                  {itinerary.segments.map(({ route, toSystemId }) => (
                    <li key={route.id}>{spaceSystemNameV159(toSystemId)} · {SPACE_ROUTE_TYPES_V159[route.type].label} · risque {SPACE_ROUTE_TYPES_V159[route.type].risk}</li>
                  ))}
                </ol>
              )}
              <button type="button" data-homeworld-route-m034-choice={destinationId} aria-pressed={selected}
                disabled={disabled || !!briefing.blocked || !unlocked || selected || route?.phase === "prepared"}
                onClick={() => { setPreview(null); onAction({ kind: "plan", destinationId }); }}>
                {!unlocked ? "Contrat verrouillé" : "Désigner " + body.name}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function HomeworldRouteBoardingM034({ route, disabled, onAction }: {
  route: HomeworldRouteM034;
  disabled: boolean;
  onAction: BriefingProps["onAction"];
}) {
  const facts = homeworldRouteFactsM034(route.originSystemId, route.destinationId);
  if (!facts) return null;
  return (
    <section className={styles.notice} aria-label="Manifeste d’expédition" data-homeworld-route-m034-manifest={route.phase}>
      <h4>Manifeste d’expédition</h4>
      <p>{categoryLabels[facts.kind]} · {facts.body.name}</p>
      <HomeworldRouteDiagramM034 origin={route.originSystemId} planned={route.destinationId} sealed={route.phase==="prepared"}
        branches={[{id:route.destinationId, name:facts.body.name, itinerary:facts.itinerary}]} />
      <p>Point à vérifier · {facts.body.hazard}</p>
      {route.phase === "prepared"
        ? <p>Kit contrôlé · {homeworldRouteKitM034(route.fieldKit).join(" · ")}</p>
        : <button type="button" className={styles.primary} data-homeworld-route-m034-seal
            disabled={disabled} onClick={() => onAction({ kind: "seal" })}>Vérifier le kit et sceller le manifeste</button>}
    </section>
  );
}

export function HomeworldRouteJournalM034({ route, disabled, onGuide }: {
  route: HomeworldRouteM034;
  disabled: boolean;
  onGuide: (id: string) => void;
}) {
  const facts = homeworldRouteFactsM034(route.originSystemId, route.destinationId);
  if (!facts) return null;
  return (
    <section className={styles.youthHudV64+" "+diagramStyles.journal} aria-label="Préparation de la prochaine route" data-homeworld-route-m034={route.phase}>
      <strong>{facts.body.name} · {categoryLabels[facts.kind]}</strong>
      <details><summary>Consulter le tracé</summary>
        <HomeworldRouteDiagramM034 origin={route.originSystemId} planned={route.destinationId} sealed={route.phase==="prepared"}
          branches={[{id:route.destinationId,name:facts.body.name,itinerary:facts.itinerary}]} />
      </details>
      {route.phase === "planned"
        ? <><p>Rejoins le sas de transfert orbital pour contrôler le kit.</p>
          <button type="button" disabled={disabled} onClick={() => onGuide("point:personal-ship")}>Indiquer le sas</button></>
        : <p>Manifeste scellé · itinéraire disponible sur la carte de bord.</p>}
    </section>
  );
}
