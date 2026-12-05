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
 */
import { Suspense, lazy, useCallback, useMemo, useRef, useState } from "react";
import type { MissionResult, SaveGame } from "./types";
import type { HuntPersistencePayload } from "./HuntCanvas";
import { emptyCustomizationV146, outfitForModeV146 } from "./systems/hunterCustomizationV146";
import { normalizeHunterAppearanceV146 } from "./save";
import {
  clanWarFieldActionOutcomeV1, createClanWarFieldActionV1,
  type ClanWarFieldActionKindV1, type ClanWarFieldActionOutcomeV1,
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
  save: SaveGame;
  /** Hunt encounter index (the conquest point's `attempts`); defaults to 0. */
  encounterRun?: number;
  /** Fired exactly once, when the player acknowledges the debrief. */
  onComplete(result: { outcome: ClanWarFieldActionOutcomeV1 }): void;
  /** Leave from the briefing without playing; nothing is recorded. */
  onExit?(): void;
}

type Stage = "briefing" | "hunt" | "suspended" | "debrief";
const OBJECTIVE_GLYPH: Record<string, string> = { scan: "◎", hunt: "⚔", recover: "⬙", boss: "♛", extract: "➤", survive: "◷" };
const OUTCOME_TEXT: Record<ClanWarFieldActionOutcomeV1, { title: string; tone: string }> = {
  victory: { title: "Mandat accompli", tone: "Victoire consignée à la table de guerre." },
  defeat: { title: "Mandat brisé", tone: "Le chasseur est tombé : la position reste à l’ennemi." },
  retreat: { title: "Repli ordonné", tone: "Le mandat est interrompu sans résultat." },
};
const minutes = (seconds: number) => `${Math.floor(seconds / 60)} min ${String(Math.floor(seconds % 60)).padStart(2, "0")} s`;

/** Briefing → HuntCanvas on the generated level → debrief. See file header. */
export function ClanWarFieldActionV1({
  kind, seed, regionName, enemyClanName, biome, save, encounterRun = 0, onComplete, onExit,
}: ClanWarFieldActionPropsV1) {
  const action = useMemo(
    () => createClanWarFieldActionV1({ kind, seed, enemyClanName, regionName, biome }),
    [kind, seed, enemyClanName, regionName, biome],
  );
  const { mission, level, briefing } = action;
  const [stage, setStage] = useState<Stage>("briefing");
  const [runKey, setRunKey] = useState(0);
  const [resume, setResume] = useState<HuntPersistencePayload | null>(null);
  const [notice, setNotice] = useState("");
  const [report, setReport] = useState<{ outcome: ClanWarFieldActionOutcomeV1; result: MissionResult } | null>(null);
  const completed = useRef(false);
  const concluded = useRef(false);

  const outfit = outfitForModeV146(save.customizationV146 ?? emptyCustomizationV146(), "campaign");
  const appearance = outfit ? normalizeHunterAppearanceV146(outfit.appearance) : save.appearance;

  const conclude = useCallback((result: MissionResult, aborted: boolean) => {
    if (concluded.current) return;
    concluded.current = true;
    setResume(null);
    setReport({ outcome: clanWarFieldActionOutcomeV1(result, aborted), result });
    setStage("debrief");
  }, []);
  const acknowledge = () => {
    if (completed.current || !report) return;
    completed.current = true;
    onComplete({ outcome: report.outcome });
  };
  const launch = () => { setNotice(""); setRunKey(key => key + 1); setStage("hunt"); };

  if (stage === "hunt") {
    return <div className={styles.stage} data-field-action={kind} data-field-action-stage="hunt" data-field-action-level={level.id}>
      <Suspense fallback={<p role="status" className={styles.loading}>Insertion sur le théâtre…</p>}>
        <HuntCanvas key={runKey} mission={mission} customLevel={level} encounterRun={encounterRun}
          loadout={save.loadout} inventory={save.inventory} appearance={appearance}
          difficulty={save.settings.difficultyId} controlBindings={save.settings.controlBindings}
          huntAccessibility={save.settings.huntAccessibility} reducedGore={save.settings.reducedGore}
          screenShake={save.settings.screenShake} highContrastVision={save.settings.highContrastVision}
          resumeSnapshot={resume?.snapshot ?? null} resumeRetryCheckpoint={resume?.retryCheckpoint ?? null}
          onSuspendHunt={payload => { setResume(payload); setStage("suspended"); }}
          onResumeFailure={() => { setResume(null); setNotice("Le point de reprise n’a pas pu être relu : le mandat repart de l’insertion."); setStage("briefing"); }}
          onFinish={result => conclude(result, false)} onAbort={result => conclude(result, true)}/>
      </Suspense>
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
          {report.outcome === "victory" ? briefing.success : briefing.failureHint}
        </p>
        <dl className={styles.facts}>
          <div><dt>Durée</dt><dd>{minutes(report.result.elapsedSeconds)}</dd></div>
          <div><dt>Ennemis abattus</dt><dd>{report.result.kills}</dd></div>
          <div><dt>Signatures relevées</dt><dd>{report.result.scans}</dd></div>
          <div><dt>Objectifs</dt><dd>{report.result.completedObjectiveIds.length} / {mission.objectives.length}</dd></div>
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
            : <button type="button" className={styles.primary} data-field-action-launch onClick={launch}>Mener soi-même · insertion</button>}
          {stage === "briefing" && onExit &&
            <button type="button" className={styles.ghost} data-field-action-exit onClick={onExit}>↶ Revenir au choix</button>}
        </div>
      </>}
    </div>
  </section>;
}

export default ClanWarFieldActionV1;
