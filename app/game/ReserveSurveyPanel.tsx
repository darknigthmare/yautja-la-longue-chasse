"use client";

import { useId, useState, type KeyboardEvent } from "react";
import type { SaveGame } from "./types";
import { WarpWalker } from "./WarpCommonSceneR2";
import {
  RESERVE_SURVEY_LIMIT, RESERVE_SURVEY_SITES, reserveSurveyRevision, reserveSurveySite,
  type ReserveSurveyCommand, type ReserveSurveyRecord, type ReserveSurveyResponse, type ReserveSurveySite,
} from "./systems/reserveSurvey";
import styles from "./ReserveSurveyPanel.module.css";

const floor = "24%";
const inset = 9;
const positionAt = (position: number) => `${inset + (100 - 2 * inset) * position / RESERVE_SURVEY_LIMIT}%`;

function SurveyTerrain({ site, state, identity, disabled, onCommand }: {
  site: ReserveSurveySite;
  state: ReserveSurveyRecord;
  identity: Pick<SaveGame, "appearance" | "loadout">;
  disabled: boolean;
  onCommand: (command: ReserveSurveyCommand) => ReserveSurveyResponse;
}) {
  const [position, setPosition] = useState<number>(() => site.stops[state.markers.length - 1]?.x ?? 0);
  const [facing, setFacing] = useState<-1 | 1>(() => state.markers.length === site.stops.length ? -1 : 1);
  const next = site.stops[state.markers.length];
  const target = next?.x ?? 0;
  const move = (direction: -1 | 1) => {
    if (disabled) return;
    setPosition(current => Math.max(0, Math.min(RESERVE_SURVEY_LIMIT, current + direction)));
    setFacing(direction);
  };
  const moveByKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  };
  const interact = () => {
    if (disabled || position !== target) return;
    const expectedRevision = reserveSurveyRevision(state);
    onCommand(next ? { type: "place", markerId: next.id, at: position, expectedRevision }
      : { type: "return", at: position, expectedRevision });
  };

  return <>
    <p aria-live="polite">{next ? `Prochaine balise · ${next.label}.` : "Rejoins la navette avec le relevé."}</p>
    <div role="group" aria-label={`Terrain · ${site.name}`} tabIndex={0}
      className={styles.scene} data-reserve-survey-position={position} onKeyDown={moveByKey}
      style={{ backgroundImage: `url(${site.scenery})` }}>
      <div className={styles.track} aria-hidden="true" style={{ left: positionAt(0), right: positionAt(0), bottom: floor }} />
      <span className={styles.landmark} data-target={!next} style={{ left: positionAt(0), bottom: floor }}>Navette</span>
      {site.stops.map((stop, index) => <span className={styles.landmark} key={stop.id}
        data-target={next?.id === stop.id} data-placed={state.markers.includes(stop.id)}
        style={{ left: positionAt(stop.x), bottom: floor }} aria-label={`${stop.label} · balise ${index + 1}`}>
        {index + 1}
      </span>)}
      <WarpWalker identity={identity} position={position} facing={facing} limit={RESERVE_SURVEY_LIMIT} floor={floor} inset={inset} />
    </div>
    <div className={styles.actions} role="group" aria-label="Déplacement et balises">
      <button type="button" disabled={disabled || position === 0} onClick={() => move(-1)}>Marcher à gauche</button>
      <button type="button" disabled={disabled || position === RESERVE_SURVEY_LIMIT} onClick={() => move(1)}>Marcher à droite</button>
      <button type="button" disabled={disabled || position !== target} onClick={interact}>
        {next ? "Poser la balise" : "Rejoindre le vaisseau"}
      </button>
    </div>
  </>;
}

export default function ReserveSurveyPanel({ save, blocked, disabled, onOrder }: {
  save: SaveGame;
  blocked: string | null;
  disabled?: boolean;
  onOrder: (command: ReserveSurveyCommand) => ReserveSurveyResponse;
}) {
  const title = useId();
  const [candidate, setCandidate] = useState<ReserveSurveySite>(RESERVE_SURVEY_SITES[0]);
  const [message, setMessage] = useState("");
  const state = save.reserveSurvey ?? null;
  const site = state ? reserveSurveySite(state.siteId) : candidate;
  if (!site) return null;

  const submit = (command: ReserveSurveyCommand) => {
    const result = onOrder(command);
    setMessage(result.message);
    return result;
  };

  return <section aria-labelledby={title} className={styles.panel} data-reserve-survey={state?.phase ?? "briefing"}>
    <h3 id={title}>Prospection d’une planète réserve</h3>
    {!state ? <>
      <p>Choisis un secteur de Roche-Voilée. Pose trois balises de repérage et rapporte leurs mesures.</p>
      {blocked ? <p>{blocked}</p> : <>
        <label>Secteur à reconnaître <select value={candidate.id} disabled={disabled} onChange={event => {
          const selected = reserveSurveySite(event.currentTarget.value);
          if (selected) setCandidate(selected);
        }}>
          {RESERVE_SURVEY_SITES.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <p>{candidate.description}</p>
        <button type="button" disabled={disabled}
          onClick={() => submit({ type: "depart", siteId: candidate.id, expectedRevision: 0 })}>Déposer la navette</button>
      </>}
    </> : <>
      <p><strong>Roche-Voilée · {site.name}</strong> · {state.markers.length} / {site.stops.length} balises relevées</p>
      {state.phase === "field" && <SurveyTerrain site={site} state={state} identity={save}
        disabled={Boolean(disabled)} onCommand={submit} />}
      {state.phase === "returned" && <>
        <p>Les trois relevés sont à bord.</p>
        <button type="button" disabled={disabled}
          onClick={() => submit({ type: "archive", expectedRevision: reserveSurveyRevision(state) })}>Archiver le rapport</button>
      </>}
      {state.phase === "archived" && <>
        <p>Rapport de reconnaissance archivé. La cession du territoire attend le rite Clan Leader.</p>
        <ul>{site.stops.map(stop => <li key={stop.id}>{stop.label}</li>)}</ul>
      </>}
    </>}
    {message && <p role="status">{message}</p>}
  </section>;
}
