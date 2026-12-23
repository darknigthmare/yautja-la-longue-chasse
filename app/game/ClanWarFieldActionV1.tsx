"use client";
/**
 * Clan war field action — « Mener soi-même » for the Assault, Front and
 * Infiltration mandates (2026-12-05 request). Diegetic briefing slate →
 * the real-time hunt runtime on a seeded custom level → debrief.
 *
 * Rules, texts and levels come from systems/clanWarFieldActionV1.ts and
 * data/clanWarFieldActionV1.json; this file only presents them. The V114/V115
 * command boards (« Commander ») are untouched and stay available beside it.
 *
 * HuntCanvas props are derived from the save exactly as `HuntMission` in
 * ClanWarConquestV1.tsx does. A suspended run is kept in this component's own
 * state — never in the campaign active-hunt slot — so it lives as long as the
 * component stays mounted.
 *
 * Infiltration detection alarm: the rules live in the system module
 * (`stepClanWarFieldActionAlarmV1`). This file only feeds it — "detected" is
 * the runtime's own combat signal, `onMusicContext === "combat"` (an enemy is
 * engaging the hunter); a null context (briefing, pause, death) freezes the
 * alarm — shows the warning and, on lockdown, asks the runtime to abandon
 * through `hostAbortRequest`. Time is the simulation's own clock, read from the
 * runtime's `data-hunt-native-elapsed` telemetry, so a slow frame rate, a pause
 * or a relay retry never shortens or fast-forwards the countdown. The alarm
 * state survives a suspended run.
 *
 * Raid extraction deadline (2026-12-06, « Mener le raid » for the detached
 * operation): same clock source and freeze rule as the alarm; the rules live in
 * `stepClanWarFieldActionDeadlineV1`. When it expires the runtime is asked to
 * abandon and the data file's consequence replaces the result.
 *
 * Theatre tracker (2026-12-06, Conquest theatre missions in real time — escort,
 * extraction, canyon): the convoy and the embarkation points are entities of the
 * hunt (`level.escort`, hosted-level V1.1) — drawn in the world, moved, hit by nearby
 * hostiles and held there. The runtime reports its escort state (`onCustomEscortV1`);
 * this host mirrors it (`clanWarFieldActionTrackerFromEscortV1`) for the HUD strip.
 * A lost convoy or overrun points abort the run; an extraction before the tracker
 * completes is turned into a defeat by `clanWarFieldActionTrackerResultV1`.
 */
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MissionResult, SaveGame } from "./types";
import { wornTrophyHuntV1 } from "./systems/wornTrophyHuntV1";
import type { HuntPersistencePayload } from "./HuntCanvas";
import type { HuntEscortEventV1, HuntEscortStateV1 } from "./systems/huntCustomRuntimeV1";
import type { GameMusicContext, GameSfxId } from "./sound";
import { emptyCustomizationV146, outfitForModeV146 } from "./systems/hunterCustomizationV146";
import { normalizeHunterAppearanceV146 } from "./save";
import {
  clanWarFieldActionAlarmHudV1, clanWarFieldActionDeadlineHudV1, clanWarFieldActionDeadlineResultV1, clanWarFieldActionResultV1,
  createClanWarFieldActionAlarmV1, createClanWarFieldActionDeadlineV1, createClanWarFieldActionV1,
  stepClanWarFieldActionAlarmV1, stepClanWarFieldActionDeadlineV1,
  clanWarFieldActionTrackerFromEscortV1, clanWarFieldActionTrackerHudV1, clanWarFieldActionTrackerResultV1, createClanWarFieldActionTrackerV1,
  type ClanWarFieldActionTrackerHudV1, type ClanWarFieldActionTrackerStateV1, type ClanWarFieldActionDeadlineHudV1, type ClanWarFieldActionDeadlineStateV1,
  type ClanWarFieldActionAlarmHudV1, type ClanWarFieldActionKindV1, type ClanWarFieldActionOutcomeV1,
  type ClanWarFieldActionResultV1,
} from "./systems/clanWarFieldActionV1";
import styles from "./ClanWarFieldActionV1.module.css";

export {
  clanWarFieldActionKindForModeV1, clanWarFieldActionOutcomeV1,
  type ClanWarFieldActionKindV1, type ClanWarFieldActionOutcomeV1,
} from "./systems/clanWarFieldActionV1";

const HuntCanvas = lazy(() => import("./HuntCanvas"));

export interface ClanWarFieldActionPropsV1 {
  kind: ClanWarFieldActionKindV1;
  seed: number;
  regionName: string;
  enemyClanName: string;
  /** Conquest region biome hint; picks the host terrain family. */
  biome?: string;
  /** Mandate threat (V114 template `threat`); picks a raid's deadline. */
  threat?: number;
  save: SaveGame;
  /** Hunt encounter index (the conquest point's `attempts`); defaults to 0. */
  encounterRun?: number;
  /** Fired exactly once, when the player acknowledges the debrief. `dishonour` is 0 unless an alarm lockdown ended the run. */
  onComplete(result: { outcome: ClanWarFieldActionOutcomeV1; dishonour: number }): void;
  /** Leave from the briefing without playing; nothing is recorded. */
  onExit?(): void;
  /** Hunt sound effects, plus the alarm cue of the data file when an alarm is raised. */
  onSound?(sound: GameSfxId): void;
  onMusicContext?(context: GameMusicContext | null): void;
}

type Stage = "briefing" | "hunt" | "suspended" | "debrief";
const OBJECTIVE_GLYPH: Record<string, string> = { scan: "◎", hunt: "⚔", recover: "⬙", boss: "♛", extract: "➤", survive: "◷" };
const OUTCOME_TEXT: Record<ClanWarFieldActionOutcomeV1, { title: string; tone: string }> = {
  victory: { title: "Mandat accompli", tone: "Victoire consignée à la table de guerre." },
  defeat: { title: "Mandat brisé", tone: "Le chasseur est tombé : la position reste à l’ennemi." },
  retreat: { title: "Repli ordonné", tone: "Le mandat est interrompu sans résultat." },
};
/** Alarm sampling period and the longest slice of hunt time one sample may account for (a throttled tab never fast-forwards the countdown). */
const ALARM_TICK_MS = 200;
const ALARM_MAX_SLICE_SECONDS = 0.5;
/** Simulation seconds of the mounted hunt (HuntCanvas telemetry), or null before it exists. */
function huntElapsedSeconds(stage: HTMLElement | null): number | null {
  const value = Number(stage?.querySelector<HTMLElement>("[data-hunt-native-elapsed]")?.dataset.huntNativeElapsed);
  return Number.isFinite(value) ? value : null;
}
/** Hunter world x of the mounted hunt (HuntCanvas telemetry), or null. */
function huntHunterX(stage: HTMLElement | null): number | null {
  const value = Number(stage?.querySelector<HTMLElement>("[data-hunt-native-x]")?.dataset.huntNativeX);
  return Number.isFinite(value) ? value : null;
}
/** How long the "alarm lifted" line stays up. */
const ALARM_CLEARED_MS = 4000;
const minutes = (seconds: number) => `${Math.floor(seconds / 60)} min ${String(Math.floor(seconds % 60)).padStart(2, "0")} s`;

/** Briefing → HuntCanvas on the generated level → debrief. See file header. */
export function ClanWarFieldActionV1({
  kind, seed, regionName, enemyClanName, biome, threat, save, encounterRun = 0, onComplete, onExit, onSound, onMusicContext,
}: ClanWarFieldActionPropsV1) {
  const action = useMemo(
    () => createClanWarFieldActionV1({ kind, seed, enemyClanName, regionName, biome, threat }),
    [kind, seed, enemyClanName, regionName, biome, threat],
  );
  const { mission, level, briefing, alarm: alarmConfig, deadline: deadlineConfig, tracker: trackerConfig } = action;
  const [stage, setStage] = useState<Stage>("briefing");
  const [runKey, setRunKey] = useState(0);
  const [resume, setResume] = useState<HuntPersistencePayload | null>(null);
  const [notice, setNotice] = useState("");
  const [report, setReport] = useState<(ClanWarFieldActionResultV1 & { result: MissionResult }) | null>(null);
  const completed = useRef(false);
  const concluded = useRef(false);
  const alarm = useRef(createClanWarFieldActionAlarmV1());
  const huntContext = useRef<GameMusicContext | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const soundRef = useRef(onSound);
  const [alarmHud, setAlarmHud] = useState<ClanWarFieldActionAlarmHudV1 | null>(null);
  const [alarmCleared, setAlarmCleared] = useState(false);
  const [abortRequest, setAbortRequest] = useState(0);
  const deadline = useRef<ClanWarFieldActionDeadlineStateV1 | null>(deadlineConfig ? createClanWarFieldActionDeadlineV1(deadlineConfig) : null);
  const [deadlineHud, setDeadlineHud] = useState<ClanWarFieldActionDeadlineHudV1 | null>(null);
  const tracker = useRef<ClanWarFieldActionTrackerStateV1 | null>(trackerConfig ? createClanWarFieldActionTrackerV1(trackerConfig) : null);
  const [trackerHud, setTrackerHud] = useState<ClanWarFieldActionTrackerHudV1 | null>(null);
  useEffect(() => { soundRef.current = onSound; }, [onSound]);

  // Theatre tracker (convoy / embarkation points): the hunt runtime owns them in the world (`level.escort`) and
  // reports its escort state; this host only mirrors it into the tracker state, plays the cue and ends a lost run.
  const onEscort = useCallback((escort: HuntEscortStateV1, events: readonly HuntEscortEventV1[]) => {
    if (!trackerConfig) return;
    tracker.current = clanWarFieldActionTrackerFromEscortV1(escort);
    if ((events.includes("casualty") || events.includes("failed")) && trackerConfig.sound) {
      soundRef.current?.(trackerConfig.sound as GameSfxId);
    }
    if (events.includes("failed")) setAbortRequest(request => request + 1);
  }, [trackerConfig]);
  // HUD strip: refreshed on the alarm tick from the mirrored state and the hunter's x.
  useEffect(() => {
    if (stage !== "hunt" || !trackerConfig) return;
    const timer = window.setInterval(() => {
      const hunterX = huntHunterX(stageRef.current);
      if (hunterX === null || !tracker.current) return;
      setTrackerHud(clanWarFieldActionTrackerHudV1(tracker.current, trackerConfig, hunterX));
    }, ALARM_TICK_MS);
    return () => window.clearInterval(timer);
  }, [stage, trackerConfig]);

  // Raid extraction clock: hunt simulation time, frozen while the runtime reports no context (pause, briefing, death).
  useEffect(() => {
    if (stage !== "hunt" || !deadlineConfig) return;
    let last: number | null = null;
    const timer = window.setInterval(() => {
      const elapsed = huntElapsedSeconds(stageRef.current);
      if (elapsed === null || !deadline.current) return;
      const delta = last === null || elapsed < last ? 0 : Math.min(ALARM_MAX_SLICE_SECONDS, elapsed - last);
      last = elapsed;
      if (huntContext.current === null) return;
      const stepped = stepClanWarFieldActionDeadlineV1(deadline.current, deadlineConfig, delta);
      deadline.current = stepped.state;
      const hud = clanWarFieldActionDeadlineHudV1(stepped.state, deadlineConfig);
      setDeadlineHud(previous => previous && previous.phase === hud.phase && previous.seconds === hud.seconds ? previous : hud);
      if (stepped.event === "warning" && deadlineConfig.sound) soundRef.current?.(deadlineConfig.sound as GameSfxId);
      if (stepped.event === "expired") setAbortRequest(request => request + 1);
    }, ALARM_TICK_MS);
    return () => window.clearInterval(timer);
  }, [stage, deadlineConfig]);

  // Detection alarm clock: samples the runtime's combat signal; frozen while the hunt reports no context.
  useEffect(() => {
    if (stage !== "hunt" || !alarmConfig) return;
    let last: number | null = null;
    let clearedUntil = 0;
    const timer = window.setInterval(() => {
      const now = performance.now();
      if (clearedUntil && now >= clearedUntil) { clearedUntil = 0; setAlarmCleared(false); }
      const elapsed = huntElapsedSeconds(stageRef.current);
      if (elapsed === null) return;
      // A relay retry rewinds the hunt clock: resynchronise instead of stepping backwards.
      const delta = last === null || elapsed < last ? 0 : Math.min(ALARM_MAX_SLICE_SECONDS, elapsed - last);
      last = elapsed;
      const context = huntContext.current;
      if (context === null) return;
      const stepped = stepClanWarFieldActionAlarmV1(alarm.current, alarmConfig, context === "combat", delta);
      if (stepped.state === alarm.current) return;
      alarm.current = stepped.state;
      const hud = clanWarFieldActionAlarmHudV1(stepped.state, alarmConfig);
      setAlarmHud(previous => previous && hud && previous.phase === hud.phase && previous.detail === hud.detail ? previous : hud);
      if (stepped.event === "raised") {
        clearedUntil = 0; setAlarmCleared(false);
        if (alarmConfig.sound) soundRef.current?.(alarmConfig.sound as GameSfxId);
      } else if (stepped.event === "stood-down") {
        clearedUntil = now + ALARM_CLEARED_MS; setAlarmCleared(true);
      } else if (stepped.event === "lockdown") {
        setAbortRequest(request => request + 1);
      }
    }, ALARM_TICK_MS);
    return () => window.clearInterval(timer);
  }, [stage, alarmConfig]);

  const outfit = outfitForModeV146(save.customizationV146 ?? emptyCustomizationV146(), "campaign");
  const appearance = outfit ? normalizeHunterAppearanceV146(outfit.appearance) : save.appearance;

  const conclude = useCallback((result: MissionResult, aborted: boolean) => {
    if (concluded.current) return;
    concluded.current = true;
    setResume(null);
    huntContext.current = null;
    setReport({ ...clanWarFieldActionTrackerResultV1(clanWarFieldActionDeadlineResultV1(
      clanWarFieldActionResultV1(result, aborted, alarm.current, alarmConfig), deadline.current, deadlineConfig),
    tracker.current, trackerConfig), result });
    setStage("debrief");
  }, [alarmConfig, deadlineConfig, trackerConfig]);
  const acknowledge = () => {
    if (completed.current || !report) return;
    completed.current = true;
    onComplete({ outcome: report.outcome, dishonour: report.dishonour });
  };
  const launch = () => {
    // A resumed run keeps its alarm; a new insertion starts quiet.
    if (stage !== "suspended") {
      alarm.current = createClanWarFieldActionAlarmV1(); setAlarmHud(null);
      deadline.current = deadlineConfig ? createClanWarFieldActionDeadlineV1(deadlineConfig) : null;
      setDeadlineHud(deadlineConfig && deadline.current ? clanWarFieldActionDeadlineHudV1(deadline.current, deadlineConfig) : null);
      tracker.current = trackerConfig ? createClanWarFieldActionTrackerV1(trackerConfig) : null;
      setTrackerHud(null);
    }
    huntContext.current = null;
    setAlarmCleared(false); setNotice(""); setRunKey(key => key + 1); setStage("hunt");
  };

  if (stage === "hunt") {
    return <div ref={stageRef} className={styles.stage} data-field-action={kind} data-field-action-stage="hunt" data-field-action-level={level.id}>
      <Suspense fallback={<p role="status" className={styles.loading}>Insertion sur le théâtre…</p>}>
        <HuntCanvas key={runKey} mission={mission} customLevel={level} encounterRun={encounterRun}
          loadout={save.loadout} inventory={save.inventory} appearance={appearance} wornTrophiesV1={wornTrophyHuntV1(save)}
          difficulty={save.settings.difficultyId} controlBindings={save.settings.controlBindings}
          huntAccessibility={save.settings.huntAccessibility} reducedGore={save.settings.reducedGore}
          screenShake={save.settings.screenShake} highContrastVision={save.settings.highContrastVision}
          resumeSnapshot={resume?.snapshot ?? null} resumeRetryCheckpoint={resume?.retryCheckpoint ?? null}
          onSound={onSound} hostAbortRequest={abortRequest} onCustomEscortV1={level.escort ? onEscort : undefined}
          onMusicContext={context => { huntContext.current = context; onMusicContext?.(context); }}
          onSuspendHunt={payload => { huntContext.current = null; setResume(payload); setStage("suspended"); }}
          onResumeFailure={() => { setResume(null); setNotice("Le point de reprise n’a pas pu être relu : le mandat repart de l’insertion."); setStage("briefing"); }}
          onFinish={result => conclude(result, false)} onAbort={result => conclude(result, true)}/>
      </Suspense>
      {/* Only the title is an alert: the countdown below changes every second and must not be re-announced. */}
      {alarmHud ? <div className={styles.alarm} data-field-action-alarm={alarmHud.phase}
        data-field-action-alarm-contact={alarmHud.contact} data-field-action-alarm-seconds={alarmHud.seconds}>
        <strong role="alert">{alarmHud.title}</strong>
        <span>{alarmHud.detail}</span>
      </div> : alarmCleared && alarmConfig ? <div className={styles.alarm} role="status" data-field-action-alarm="cleared">
        <span>{alarmConfig.texts.stoodDown}</span>
      </div> : null}
      {deadlineHud && <div className={styles.alarm} data-field-action-deadline={deadlineHud.phase}
        data-field-action-deadline-seconds={deadlineHud.seconds} style={alarmHud ? { top: "auto", bottom: 16 } : undefined}>
        <strong role={deadlineHud.phase === "running" ? undefined : "alert"}>{deadlineHud.title}</strong>
        <span>{deadlineHud.detail}</span>
      </div>}
      {trackerHud && <div className={styles.tracker} data-field-action-tracker={trackerHud.phase}
        data-field-action-tracker-integrity={trackerHud.integrity ?? undefined}>
        <strong role={trackerHud.phase === "failed" ? "alert" : undefined}>{trackerHud.title}</strong>
        <span>{trackerHud.detail}</span>
        {trackerHud.status && <small role="status">{trackerHud.status}</small>}
        <div className={styles.trackerStrip} aria-hidden="true">
          {trackerHud.markers.map((marker, index) => <i key={index} className={styles.trackerMarker} data-kind={marker.kind}
            data-done={marker.done} data-current={marker.current} style={{ left: `${marker.at * 100}%` }}/>)}
          {trackerHud.convoyAt !== null && <b className={styles.trackerConvoy} style={{ left: `${trackerHud.convoyAt * 100}%` }}/>}
          <b className={styles.trackerHunter} style={{ left: `${trackerHud.hunterAt * 100}%` }}/>
        </div>
      </div>}
    </div>;
  }

  const outcome = report ? OUTCOME_TEXT[report.outcome] : null;
  return <section className={styles.slate} data-field-action={kind} data-field-action-stage={stage}
    data-field-action-level={level.id} data-field-action-outcome={report?.outcome} aria-labelledby="field-action-v1-title">
    <div className={styles.frame}>
      <header className={styles.header}>
        <p className={styles.kicker}>{briefing.kicker}</p>
        <h3 id="field-action-v1-title">{stage === "debrief" && outcome ? outcome.title : briefing.title}</h3>
        <p className={styles.subtitle}>{stage === "debrief" && outcome ? outcome.tone : briefing.subtitle}</p>
      </header>

      {stage === "debrief" && report ? <>
        <p className={styles.summary} data-field-action-debrief>
          {report.theatre === "incomplete" && trackerConfig ? trackerConfig.texts.incompleteDebrief
            : report.theatre && trackerConfig ? trackerConfig.texts.lostDebrief
            : report.expired && deadlineConfig ? deadlineConfig.texts.expiredDebrief
            : report.lockdown && alarmConfig ? alarmConfig.texts.lockdownDebrief
            : report.outcome === "victory" ? briefing.success : briefing.failureHint}
        </p>
        <dl className={styles.facts}>
          <div><dt>Durée</dt><dd>{minutes(report.result.elapsedSeconds)}</dd></div>
          <div><dt>Ennemis abattus</dt><dd>{report.result.kills}</dd></div>
          <div><dt>Signatures relevées</dt><dd>{report.result.scans}</dd></div>
          <div><dt>Objectifs</dt><dd>{report.result.completedObjectiveIds.length} / {mission.objectives.length}</dd></div>
          {report.dishonour > 0 && <div data-field-action-dishonour={report.dishonour}><dt>Marques de déshonneur</dt><dd>{report.dishonour}</dd></div>}
        </dl>
        <ol className={styles.objectives}>
          {mission.objectives.map(objective => {
            const done = report.result.completedObjectiveIds.includes(objective.id);
            return <li key={objective.id} data-done={done}>
              <span className={styles.glyph} aria-hidden="true">{done ? "✓" : "·"}</span>
              <span><strong>{objective.label}</strong><small>{done ? "Accompli" : "Non accompli"}</small></span>
            </li>;
          })}
        </ol>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} data-field-action-acknowledge onClick={acknowledge}>
            Consigner à la table de guerre
          </button>
        </div>
      </> : <>
        <p className={styles.summary}>{stage === "suspended"
          ? "Le mandat est suspendu au dernier point enregistré. Il reprend tel quel tant que ce poste reste ouvert."
          : briefing.summary}</p>
        <dl className={styles.facts}>
          <div><dt>Théâtre</dt><dd>{regionName}</dd></div>
          <div><dt>Terrain</dt><dd>{briefing.terrainLabel}</dd></div>
          <div><dt>Cible</dt><dd>{briefing.bossName}<small>{briefing.bossTitle}</small></dd></div>
          <div><dt>Opposition</dt><dd>{briefing.enemyCount} guerriers · menace {briefing.threatLevel}/4</dd></div>
          <div><dt>Temps de référence</dt><dd>{minutes(briefing.parTimeSeconds)}</dd></div>
          {deadlineConfig && <div data-field-action-deadline-limit={deadlineConfig.seconds}><dt>Délai d’extraction</dt><dd>{minutes(deadlineConfig.seconds)}</dd></div>}
          {trackerConfig?.convoy && <div data-field-action-convoy-stages={trackerConfig.convoy.xs.length - 1}><dt>{trackerConfig.texts.convoyTitle}</dt>
            <dd>{trackerConfig.convoy.xs.length - 1} relais<small>Il roule sur la route ouverte et s’arrête sous le feu.</small></dd></div>}
          {trackerConfig?.holds && <div data-field-action-hold-points={trackerConfig.holds.xs.length}><dt>{trackerConfig.texts.holdTitle}</dt>
            <dd>{trackerConfig.holds.xs.length} × {trackerConfig.holds.holdSeconds} s<small>{trackerConfig.holds.perPoint > 0
              ? `${trackerConfig.holds.perPoint * trackerConfig.holds.xs.length} blessés · pertes tolérées ${trackerConfig.holds.maxCasualties}`
              : "Reste auprès de chaque balise, hors combat."}</small></dd></div>}
        </dl>
        <ol className={styles.objectives}>
          {briefing.objectives.map((objective, index) => <li key={objective.kind}>
            <span className={styles.glyph} aria-hidden="true">{OBJECTIVE_GLYPH[objective.kind] ?? index + 1}</span>
            <span><strong>{objective.label}</strong><small>{objective.description}</small></span>
          </li>)}
        </ol>
        <p className={styles.route}>{briefing.routeHint}</p>
        {notice && <p role="status" className={styles.notice}>{notice}</p>}
        <div className={styles.actions}>
          {stage === "suspended"
            ? <button type="button" className={styles.primary} data-field-action-resume onClick={launch}>Reprendre le mandat</button>
            : <button type="button" className={styles.primary} data-field-action-launch onClick={launch}>{briefing.launchLabel}</button>}
          {stage === "briefing" && onExit &&
            <button type="button" className={styles.ghost} data-field-action-exit onClick={onExit}>↶ Revenir au choix</button>}
        </div>
      </>}
    </div>
  </section>;
}

export default ClanWarFieldActionV1;
