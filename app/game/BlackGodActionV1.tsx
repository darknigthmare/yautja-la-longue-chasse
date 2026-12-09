"use client";

import { Suspense, lazy, useCallback, useMemo, useRef, useState, type CSSProperties } from "react";
import styles from "./BlackGodActionV1.module.css";
import { controlActionShortcut } from "./controlBindingLabels";
import { controlBindingsForContext, type ControlBindings } from "./systems/controlBindings";
import type { HuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import { blackGodActionOutcomeV1, createBlackGodActionV1, type BlackGodActionOutcomeV1 } from "./systems/blackGodActionV1";
import type { GameMusicContext, GameSfxId } from "./sound";
import type { DifficultyId, HunterAppearance, Loadout, MissionResult, PlayerInventory } from "./types";

const HuntCanvas = lazy(() => import("./HuntCanvas"));

/**
 * Black God — the final trial played in person (V1): briefing → real-time hunt level → debrief.
 * It never touches the campaign active-hunt slot, mission progress, honour or rewards; the caller turns
 * the outcome into the text trial's terminal run with `blackGodActionRunV1` and records it through the
 * panel's existing « Inscrire » step. `onComplete` fires exactly once, when the player leaves the debrief;
 * `onExit` leaves from the briefing before anything is played. Main thread, client component.
 *
 * @example
 * <BlackGodActionV1 seed={blackGodActionSeedV1(save.createdAt, attempt)} loadout={save.loadout} … onComplete={setOutcome} />
 */
export interface BlackGodActionV1Props {
  seed: number;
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
  onComplete(outcome: BlackGodActionOutcomeV1): void;
  onExit?(): void;
}

type Phase = "brief" | "hunt" | "debrief";

/** See {@link BlackGodActionV1Props}. */
export function BlackGodActionV1(props: BlackGodActionV1Props) {
  const { seed, onComplete, onExit } = props;
  const trial = useMemo(() => createBlackGodActionV1({ seed }), [seed]);
  const { briefing, mission, level, errors } = trial;
  const [phase, setPhase] = useState<Phase>("brief");
  const [outcome, setOutcome] = useState<BlackGodActionOutcomeV1>(null);
  const settled = useRef(false);
  const reported = useRef(false);
  const controls = useMemo(() => {
    const entries = controlBindingsForContext("hunt", props.controlBindings);
    return briefing.controlActionIds.flatMap((actionId) => {
      const entry = entries.find((item) => item.actionId === actionId);
      return entry ? [{ id: entry.actionId, label: entry.label, keys: controlActionShortcut(entry.actionId, props.controlBindings) }] : [];
    });
  }, [briefing.controlActionIds, props.controlBindings]);

  const settle = useCallback((result: MissionResult) => {
    if (settled.current) return;
    settled.current = true;
    setOutcome(blackGodActionOutcomeV1(result));
    setPhase("debrief");
  }, []);
  const report = () => {
    if (reported.current) return;
    reported.current = true;
    onComplete(outcome);
  };

  if (errors.length > 0) {
    return <section className={styles.shell} data-black-god-action-v1="invalid">
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Épreuve impossible</p>
        <h2 className={styles.title}>Le monde-ruche est illisible</h2>
        <p className={styles.lead} role="alert">Le relevé du terrain ne permet pas de s’y engager. Rien n’a été joué et rien n’est inscrit.</p>
        {onExit && <div className={styles.actions}><button type="button" className={styles.secondary} onClick={onExit}>Revenir au Mausolée</button></div>}
      </div>
    </section>;
  }

  if (phase === "hunt") {
    return <section className={styles.shell} data-black-god-action-v1="hunt" data-level-id={level.id}>
      <div className={styles.field}>
        <Suspense fallback={<p className={styles.loading} role="status">Le vaisseau se pose sur le monde-ruche…</p>}>
          <HuntCanvas key={level.id} mission={mission} customLevel={level} encounterRun={trial.encounterRun}
            loadout={props.loadout} inventory={props.inventory} appearance={props.appearance} difficulty={props.difficulty}
            controlBindings={props.controlBindings} huntAccessibility={props.huntAccessibility}
            reducedGore={props.reducedGore ?? false} screenShake={props.screenShake ?? true}
            highContrastVision={props.highContrastVision ?? false}
            onSound={props.onSound} onMusicContext={props.onMusicContext} onFinish={settle} onAbort={settle} />
        </Suspense>
      </div>
    </section>;
  }

  if (phase === "debrief") {
    const key = outcome ?? "quitte";
    const text = briefing.debrief[key];
    return <section className={styles.shell} data-black-god-action-v1="debrief" data-outcome={key}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Épreuve finale · {briefing.location} · hors canon</p>
        <h2 className={styles.title}>{text.title}</h2>
        <p className={styles.lead} role="status">{text.body}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} data-black-god-action-continue onClick={report} autoFocus>Revenir au Mausolée</button>
        </div>
      </div>
    </section>;
  }

  return <section className={styles.shell} data-black-god-action-v1="brief" data-level-id={level.id}>
    <div className={styles.plate}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Level 10 · Black God · {briefing.location}</p>
        <h2 className={styles.title}>{briefing.title}</h2>
        <p className={styles.subtitle}>{briefing.subtitle}</p>
      </header>
      <p className={styles.note}>{briefing.outOfCanon}</p>
      <p className={styles.lead}>{briefing.text}</p>
      <div className={styles.shaft} role="img" aria-label={`Le terrain : ${briefing.regions.map((region) => region.label).join(", ")}`}>
        {briefing.regions.map((region, index) => <div key={index} className={styles.chamber}
          data-chamber={region.kind === "parvis" || region.kind === "fuite" ? "seuil" : region.kind === "arene" ? "antre" : region.kind}
          style={{ flexGrow: region.width, "--step": index } as CSSProperties}><span>{region.label}</span></div>)}
      </div>
      <div className={styles.columns}>
        <section>
          <h3>Le déroulé</h3>
          <ol className={styles.paliers}>
            {briefing.stages.map((stage) => <li key={stage.phase}><strong>{stage.label}</strong><span>{stage.description}</span></li>)}
          </ol>
        </section>
        <section>
          <h3>Sur le monde-ruche</h3>
          <dl className={styles.ledger}>
            <div><dt>Créatures</dt><dd>{briefing.creatures.join(", ")}</dd></div>
            <div><dt>La proie</dt><dd>{briefing.bossName}</dd></div>
          </dl>
          <p className={styles.subtitle}>{briefing.bossTitle}.</p>
        </section>
        <section>
          <h3>Gestes</h3>
          <dl className={styles.controls}>
            {controls.map((control) => <div key={control.id}><dt>{control.label}</dt><dd>{control.keys}</dd></div>)}
          </dl>
        </section>
      </div>
      <div className={styles.actions}>
        {onExit && <button type="button" className={styles.secondary} data-black-god-action-exit onClick={onExit}>Rester au Mausolée</button>}
        <button type="button" className={styles.primary} data-black-god-action-start onClick={() => setPhase("hunt")} autoFocus>
          Se poser sur le monde-ruche
        </button>
      </div>
    </div>
  </section>;
}

export default BlackGodActionV1;
