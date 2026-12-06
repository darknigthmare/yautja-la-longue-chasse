"use client";

import { Suspense, lazy, useCallback, useMemo, useRef, useState } from "react";
import styles from "./EarthRealtimeV1.module.css";
import type { ControlBindings } from "./systems/controlBindings";
import type { HuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import {
  createEarthArgosActionV1, createEarthContractActionV1, createEarthOkavangoActionV1, earthArgosActionOutcomeV1,
  earthArgosActionRoomsV1, earthContractActionOutcomeV1, earthContractChoicesV1, earthOkavangoActionOutcomeV1,
  earthRealtimeDebriefV1, earthRealtimeMessageV1, type EarthOkavangoZoneV1, type EarthRealtimeResultV1,
} from "./systems/earthRealtimeV1";
import type { GameMusicContext, GameSfxId } from "./sound";
import type { DifficultyId, HunterAppearance, Loadout, MissionResult, PlayerInventory } from "./types";

const HuntCanvas = lazy(() => import("./HuntCanvas"));

/** Which Earth mission is played in real time. */
export type EarthRealtimeRequestV1 =
  | { mission: "okavango"; zone: EarthOkavangoZoneV1 }
  | { mission: "argos"; priorSeconds: number }
  | { mission: "contract"; contractId: string };

/**
 * Earth missions in real time (V1): briefing → hunt level (`HuntCanvas`) →
 * receipt. Writes nothing itself: the caller commits the receipt with
 * `settleEarthRealtimeV1`, which replays the button orders. `onComplete`
 * fires once when the player leaves the receipt; `onExit` leaves from the
 * briefing before anything is played. Main thread, client component.
 */
export interface EarthRealtimeV1Props {
  request: EarthRealtimeRequestV1;
  loadout: Loadout;
  inventory: PlayerInventory;
  appearance: HunterAppearance;
  difficulty: DifficultyId;
  controlBindings?: ControlBindings;
  huntAccessibility?: HuntAccessibilityV112;
  reducedGore?: boolean;
  screenShake?: boolean;
  highContrastVision?: boolean;
  onSound?(sound: GameSfxId): void;
  onMusicContext?(context: GameMusicContext | null): void;
  onComplete(receipt: EarthRealtimeResultV1): void;
  onExit?(): void;
}

type Phase = "plan" | "hunt" | "receipt";

/** See {@link EarthRealtimeV1Props}. */
export function EarthRealtimeV1(props: EarthRealtimeV1Props) {
  const { request, onComplete, onExit } = props;
  const built = useMemo(() => request.mission === "okavango" ? createEarthOkavangoActionV1(request.zone)
    : request.mission === "argos" ? createEarthArgosActionV1() : createEarthContractActionV1(request.contractId), [request]);
  const choiceSpecs = useMemo(() => request.mission === "contract" ? earthContractChoicesV1(request.contractId) : [], [request]);
  const [choices, setChoices] = useState<Record<string, string>>(() =>
    Object.fromEntries(choiceSpecs.map((spec) => [spec.goalId, spec.options[0].id])));
  const [phase, setPhase] = useState<Phase>("plan");
  const [receipt, setReceipt] = useState<EarthRealtimeResultV1 | null>(null);
  const settled = useRef(false);
  const reported = useRef(false);

  const settle = useCallback((missionResult: MissionResult) => {
    if (settled.current) return;
    settled.current = true;
    setReceipt(request.mission === "okavango" ? earthOkavangoActionOutcomeV1(missionResult, request.zone)
      : request.mission === "argos" ? earthArgosActionOutcomeV1(missionResult, request.priorSeconds)
        : earthContractActionOutcomeV1(missionResult, request.contractId, choices));
    setPhase("receipt");
  }, [request, choices]);

  if (!built || built.errors.length > 0) {
    return <section className={styles.shell} data-earth-realtime-v1="invalid">
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Sol · Terre</p>
        <h2 className={styles.title}>Terrain indisponible</h2>
        <p className={styles.lead} role="alert">Le terrain de cette mission ne peut pas être monté. Rien n’a été joué et rien n’est inscrit.</p>
        {onExit && <div className={styles.actions}><button type="button" className={styles.secondary} onClick={onExit}>Revenir au registre</button></div>}
      </div>
    </section>;
  }
  const { mission, level, briefing } = built;

  if (phase === "hunt") {
    return <section className={styles.shell} data-earth-realtime-v1="hunt" data-earth-realtime-mission={request.mission} data-level-id={level.id}>
      <div className={styles.field}>
        <Suspense fallback={<p className={styles.loading} role="status">Insertion en cours…</p>}>
          <HuntCanvas key={level.id} mission={mission} customLevel={level} encounterRun={built.encounterRun}
            loadout={props.loadout} inventory={props.inventory} appearance={props.appearance} difficulty={props.difficulty}
            controlBindings={props.controlBindings} huntAccessibility={props.huntAccessibility}
            reducedGore={props.reducedGore ?? false} screenShake={props.screenShake ?? true}
            highContrastVision={props.highContrastVision ?? false}
            onSound={props.onSound} onMusicContext={props.onMusicContext} onFinish={settle} onAbort={settle} />
        </Suspense>
      </div>
    </section>;
  }

  if (phase === "receipt" && receipt) {
    const text = earthRealtimeDebriefV1(receipt);
    return <section className={styles.shell} data-earth-realtime-v1="receipt" data-earth-realtime-mission={request.mission}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Relevé · {briefing.location}</p>
        <h2 className={styles.title}>{text.title}</h2>
        <p className={styles.lead} role="status">{text.body}</p>
        <p className={styles.note}>{earthRealtimeMessageV1(receipt)}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} data-earth-realtime-continue autoFocus onClick={() => {
            if (reported.current) return;
            reported.current = true;
            onComplete(receipt);
          }}>Inscrire au registre</button>
        </div>
      </div>
    </section>;
  }

  return <section className={styles.shell} data-earth-realtime-v1="plan" data-earth-realtime-mission={request.mission} data-level-id={level.id}>
    <div className={styles.plate}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Sol · Terre · en temps réel · {briefing.location}</p>
        <h2 className={styles.title}>{briefing.title}</h2>
        <p className={styles.subtitle}>{briefing.subtitle}</p>
      </header>
      <p className={styles.lead}>{briefing.text}</p>
      {request.mission === "argos" && <p className={styles.note}>Plan de la base, d’ouest en est · {earthArgosActionRoomsV1().join(" → ")}</p>}
      <div className={styles.columns}>
        <section>
          <h3>Objectifs</h3>
          <ol className={styles.paliers}>
            {briefing.objectives.map((objective) => <li key={objective.label}><strong>{objective.label}</strong><span>{objective.description}</span></li>)}
          </ol>
        </section>
        <section>
          <h3>Sur le terrain</h3>
          <dl className={styles.ledger}>
            <div><dt>Présences</dt><dd>{briefing.enemies.join(", ")}</dd></div>
            <div><dt>Cible</dt><dd>{mission.boss.name}</dd></div>
          </dl>
          {choiceSpecs.map((spec) => <label key={spec.goalId} className={styles.choice}>
            <span>{spec.label} · décision retenue pour le débrief</span>
            <select value={choices[spec.goalId]} data-earth-realtime-choice={spec.goalId}
              onChange={(event) => setChoices((current) => ({ ...current, [spec.goalId]: event.target.value }))}>
              {spec.options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </label>)}
        </section>
      </div>
      <div className={styles.actions}>
        {onExit && <button type="button" className={styles.secondary} data-earth-realtime-exit onClick={onExit}>Revenir au registre</button>}
        <button type="button" className={styles.primary} data-earth-realtime-start autoFocus onClick={() => setPhase("hunt")}>Descendre sur le terrain</button>
      </div>
    </div>
  </section>;
}

export default EarthRealtimeV1;
