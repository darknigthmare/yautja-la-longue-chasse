"use client";

import { Suspense, lazy, useCallback, useSyncExternalStore, useMemo, useRef, useState } from "react";
import styles from "./EarthRealtimeV1.module.css";
import type { PlayerProstheticsVisualV1 } from "./playerProstheticsVisualV1";
import type { PlayerInjuryModeV1 } from "./systems/playerProstheticsV1";
import type { EarthRealtimeSettlementContextV1 } from "./systems/earthRealtimeReceiptV1";
import type { ControlBindings } from "./systems/controlBindings";
import type { HuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import {
  createEarthArgosActionV1, createEarthContractActionV1, createEarthOkavangoActionV1, earthArgosActionOutcomeV1,
  earthArgosActionRoomsV1, earthContractActionOutcomeV1, earthContractChoicesV1, earthOkavangoActionOutcomeV1,
  earthRealtimeDebriefV1, earthRealtimeMessageV1, type EarthOkavangoZoneV1, type EarthRealtimeResultV1,
} from "./systems/earthRealtimeV1";
import type { GameMusicContext, GameSfxId } from "./sound";
import type { DifficultyId, HunterAppearance, Loadout, MissionResult, PlayerInventory } from "./types";
import { huntCustomLevelBindingV1 } from "./systems/huntCustomLevelV1";
import { EarthRealtimeSessionV1, type EarthRealtimeResumeReadV1 } from "./systems/earthRealtimeResumeV1";
import type { ActiveHuntSaveV1, JsonObject } from "./systems/activeHuntSave";
import type { HuntPersistencePayload } from "./HuntCanvas";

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
 * must acknowledge the durable write before the receipt can close; `onExit` leaves from the
 * briefing before anything is played. Main thread, client component.
 */
export interface EarthRealtimeV1Props {
  request: EarthRealtimeRequestV1;
  loadout: Loadout;
  inventory: PlayerInventory;
  appearance: HunterAppearance;
  difficulty: DifficultyId;
  /** Campaign identity supplied by its owner, never guessed from the local browser. */
  ownerSaveCreatedAt?: string;
  settlementContextV1?: EarthRealtimeSettlementContextV1 | null;
  prostheticsVisualV1?: PlayerProstheticsVisualV1 | null;
  playerRecoverySpeedV1?: number;
  playerInjuryModeV1?: PlayerInjuryModeV1;
  controlBindings?: ControlBindings;
  huntAccessibility?: HuntAccessibilityV112;
  reducedGore?: boolean;
  screenShake?: boolean;
  highContrastVision?: boolean;
  onSound?(sound: GameSfxId): void;
  onMusicContext?(context: GameMusicContext | null): void;
  /** Only true acknowledges the campaign write; false/void keeps the receipt open. */
  onComplete(receipt: EarthRealtimeResultV1): boolean | void;
  onExit?(): void;
}

type Phase = "plan" | "hunt" | "receipt";

const noResume: EarthRealtimeResumeReadV1 = { save: null, compatible: false, issue: null };
const serverResume = () => noResume;

// Inspection deserializes a new object. Keep a stable snapshot between
// notifications and never touch browser storage during render or SSR.
function makeResumeStore(session: EarthRealtimeSessionV1 | null) {
  let current = noResume;
  const listeners = new Set<() => void>();
  const setResume = (read: EarthRealtimeResumeReadV1) => {
    current = read;
    for (const listener of listeners) listener();
  };
  const refresh = () => setResume(session?.inspect() ?? noResume);
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    refresh();
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
      listeners.delete(listener);
    };
  };
  return { subscribe, snapshot: () => current, setResume };
}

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
  const reporting = useRef(false);
  const [persistenceBlocked, setPersistenceBlocked] = useState(false);
  const latestPersistence = useRef<HuntPersistencePayload | null>(null);
  const [launchedSession, setLaunchedSession] = useState<EarthRealtimeSessionV1 | null>(null);
  const [resumeNotice, setResumeNotice] = useState<string | null>(null);
  const configurationJson = JSON.stringify({ level: built ? huntCustomLevelBindingV1(built.level) : null, loadout: props.loadout,
    inventory: props.inventory, appearance: props.appearance, choices,
    prostheticsVisualV1: props.prostheticsVisualV1 ?? null,
    playerRecoverySpeedV1: Number.isFinite(props.playerRecoverySpeedV1) ? props.playerRecoverySpeedV1 : 1,
    playerInjuryModeV1: props.playerInjuryModeV1 ?? "standard",
    settlementOwnerV1: props.settlementContextV1 ? { owner: props.settlementContextV1.owner, hullInstanceId: props.settlementContextV1.hullInstanceId } : null });
  const settlementJson = JSON.stringify(props.settlementContextV1 ?? null);
  const plannedSession = useMemo(() => built && props.ownerSaveCreatedAt
    ? new EarthRealtimeSessionV1({ ownerSaveCreatedAt: props.ownerSaveCreatedAt, levelId: built.level.id,
      missionId: built.mission.id, difficultyId: props.difficulty, encounterRun: built.encounterRun,
      configuration: JSON.parse(configurationJson) as JsonObject, settlementContextV1: JSON.parse(settlementJson) as EarthRealtimeSettlementContextV1 | null }) : null,
  [built, props.ownerSaveCreatedAt, props.difficulty, configurationJson, settlementJson]);
  const session = phase === "plan" ? plannedSession : launchedSession;
  const { subscribe, snapshot, setResume } = useMemo(() => makeResumeStore(plannedSession), [plannedSession]);
  const resume = useSyncExternalStore(subscribe, snapshot, serverResume);
  const [launchPoint, setLaunchPoint] = useState<{ snapshot: JsonObject | null; retry: JsonObject | null }>({
    snapshot: null, retry: null,
  });
  const begin = (saved: ActiveHuntSaveV1 | null = null, restart = false) => {
    const result = session ? restart && saved ? session.restart(saved) : session.start(saved) : { ok: true, message: null };
    setResumeNotice(result.message);
    if (!result.ok) { if (session) setResume(session.inspect()); return; }
    setLaunchPoint({ snapshot: session?.resumeSnapshot ?? null, retry: session?.resumeRetryCheckpoint ?? null });
    setLaunchedSession(session);
    reported.current = false; reporting.current = false; latestPersistence.current = null; setPersistenceBlocked(false);
    const pending = session?.pendingReceipt;
    settled.current = !!pending; setReceipt(pending ?? null);
    setPhase(pending ? "receipt" : "hunt");
  };
  const persist = useCallback((payload: HuntPersistencePayload) => {
    latestPersistence.current = payload;
    if (!session) return true;
    const result = session.persist(payload);
    setResumeNotice(result.message);
    setPersistenceBlocked(!result.ok);
    return result.ok;
  }, [session]);

  const settle = useCallback((missionResult: MissionResult) => {
    if (settled.current) return;
    const outcome = request.mission === "okavango" ? earthOkavangoActionOutcomeV1(missionResult, request.zone)
      : request.mission === "argos" ? earthArgosActionOutcomeV1(missionResult, request.priorSeconds)
        : earthContractActionOutcomeV1(missionResult, request.contractId, choices);
    const terminal = session?.prepareReceipt(outcome);
    if (terminal && !terminal.ok) {
      setResumeNotice(terminal.message);
      if (!session?.pendingReceipt) {
        if (session) setResume(session.inspect());
        setPhase("plan");
        return;
      }
    }
    settled.current = true;
    setReceipt(session?.pendingReceipt ?? outcome);
    setPhase("receipt");
  }, [request, choices, session, setResume]);
  const reportReceipt = useCallback(() => {
    if (!receipt || reported.current || reporting.current) return;
    reporting.current = true;
    try {
      const result = session ? session.finish(value => onComplete(value) === true)
        : { ok: onComplete(receipt) === true, message: null };
      if (result.ok) reported.current = true;
      else setResumeNotice(result.message ?? "Le registre n’a pas confirmé ce relevé. Il reste affiché ; tu peux réessayer.");
    } catch {
      setResumeNotice("Le registre n’a pas confirmé ce relevé. Il reste affiché ; tu peux réessayer.");
    } finally { reporting.current = false; }
  }, [receipt, session, onComplete]);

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
      {resumeNotice && <p className={styles.note} role="status">{resumeNotice}</p>}
      {persistenceBlocked && <button type="button" className={styles.primary} data-earth-realtime-retry-save
        onClick={() => { if (latestPersistence.current) persist(latestPersistence.current); }}>Réessayer l’enregistrement</button>}
      <div className={styles.field}>
        <Suspense fallback={<p className={styles.loading} role="status">Insertion en cours…</p>}>
          <HuntCanvas key={level.id} mission={mission} customLevel={level} encounterRun={built.encounterRun}
            loadout={props.loadout} inventory={props.inventory} appearance={props.appearance} difficulty={props.difficulty}
            controlBindings={props.controlBindings} huntAccessibility={props.huntAccessibility}
            prostheticsVisualV1={props.prostheticsVisualV1} playerRecoverySpeedV1={props.playerRecoverySpeedV1}
            playerInjuryModeV1={props.playerInjuryModeV1} externallyPaused={persistenceBlocked}
            reducedGore={props.reducedGore ?? false} screenShake={props.screenShake ?? true}
            highContrastVision={props.highContrastVision ?? false}
            resumeSnapshot={launchPoint.snapshot} resumeRetryCheckpoint={launchPoint.retry}
            onPersistHunt={session ? persist : undefined}
            onSuspendHunt={session ? (payload) => {
              if (!persist(payload)) return false;
              setResume(session.inspect()); setPhase("plan"); return true;
            } : undefined}
            onResumeFailure={() => {
              setResumeNotice("Ce point de reprise ne correspond plus au terrain. Il est conservé ; tu peux recommencer cette sortie depuis le briefing.");
              if (session) setResume(session.inspect()); setPhase("plan");
            }}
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
        {resumeNotice && <p className={styles.note} role="alert" data-earth-realtime-pending>{resumeNotice}</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.primary} data-earth-realtime-continue autoFocus onClick={reportReceipt}>Inscrire au registre</button>
          {onExit && session?.pendingReceiptPersisted && <button type="button" className={styles.secondary}
            data-earth-realtime-keep-receipt onClick={onExit}>Revenir au registre en conservant ce relevé</button>}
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
      {resumeNotice && <p className={styles.note} role="status">{resumeNotice}</p>}
      {resume.save && <p className={styles.note}>{resume.compatible
        ? "Un point de reprise conserve ta position, les circuits coupés et les portes ouvertes manuellement de cette sortie."
        : "Une sortie est enregistrée avec un autre équipement ou terrain. Elle est conservée jusqu’à ce que tu choisisses de recommencer."}</p>}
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
            <div><dt>{mission.earthEvidenceV1 ? "Preuve" : "Cible"}</dt><dd>{mission.boss.name}</dd></div>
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
        {resume.save && resume.compatible && <button type="button" className={styles.primary} data-earth-realtime-resume
          onClick={() => begin(resume.save)}>Reprendre la sortie</button>}
        <button type="button" className={resume.save ? styles.secondary : styles.primary} data-earth-realtime-start autoFocus
          onClick={() => begin(resume.save, !!resume.save)}>{resume.save ? "Recommencer cette sortie" : "Descendre sur le terrain"}</button>
      </div>
    </div>
  </section>;
}

export default EarthRealtimeV1;
