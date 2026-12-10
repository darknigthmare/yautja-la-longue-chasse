"use client";

import { Suspense, lazy, useCallback, useMemo, useRef, useState, type CSSProperties } from "react";
import styles from "./QueenDescentActionV1.module.css";
import { controlActionShortcut } from "./controlBindingLabels";
import { controlBindingsForContext, type ControlBindings } from "./systems/controlBindings";
import type { HuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import {
  createQueenDescentActionV1, queenDescentActionOutcomeV1, type QueenDescentActionResultV1,
} from "./systems/queenDescentActionV1";
import type { GameMusicContext, GameSfxId } from "./sound";
import type { DifficultyId, HunterAppearance, Loadout, MissionResult, PlayerInventory } from "./types";

const HuntCanvas = lazy(() => import("./HuntCanvas"));

/**
 * Queen Hunt — the Descent played on foot (V1): plan of the hive → real-time
 * hunt level → receipt. It never touches the campaign active-hunt slot,
 * mission progress, honour or rewards; the caller writes the receipt into the
 * Descent register with `settleQueenDescentActionV1`.
 *
 * `onComplete` fires exactly once, when the player leaves the receipt screen.
 * `onExit` leaves from the plan before anything is played and reports nothing.
 * Main thread, client component.
 *
 * @example
 * <QueenDescentActionV1 seed={queenDescentActionSeedV1(save.createdAt, revision)} loadout={save.loadout}
 *   inventory={save.inventory} appearance={save.appearance} difficulty={save.settings.difficultyId}
 *   onComplete={(receipt) => settle(receipt)} onExit={close} />
 */
export interface QueenDescentActionV1Props {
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
  onComplete(receipt: QueenDescentActionResultV1): void;
  onExit?(): void;
}

type Phase = "plan" | "hunt" | "receipt";

/** See {@link QueenDescentActionV1Props}. */
export function QueenDescentActionV1(props: QueenDescentActionV1Props) {
  const { seed, onComplete, onExit } = props;
  const descent = useMemo(() => createQueenDescentActionV1({ seed }), [seed]);
  const { briefing, mission, level, errors } = descent;
  const [phase, setPhase] = useState<Phase>("plan");
  const [receipt, setReceipt] = useState<QueenDescentActionResultV1 | null>(null);
  const settled = useRef(false);
  const reported = useRef(false);
  const controls = useMemo(() => {
    const entries = controlBindingsForContext("hunt", props.controlBindings);
    return briefing.controlActionIds.flatMap((actionId) => {
      const entry = entries.find((item) => item.actionId === actionId);
      return entry ? [{ id: entry.actionId, label: entry.label, keys: controlActionShortcut(entry.actionId, props.controlBindings) }] : [];
    });
  }, [briefing.controlActionIds, props.controlBindings]);

  // Finish (success or death report) and abort (abandon) both carry the runtime's own outcome.
  const settle = useCallback((missionResult: MissionResult) => {
    if (settled.current) return;
    settled.current = true;
    setReceipt(queenDescentActionOutcomeV1(missionResult));
    setPhase("receipt");
  }, []);
  const report = () => {
    if (reported.current || !receipt) return;
    reported.current = true;
    onComplete(receipt);
  };

  if (errors.length > 0) {
    return <section className={styles.shell} data-queen-descent-action-v1="invalid">
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Descente impossible</p>
        <h2 className={styles.title}>Le relevé des galeries est illisible</h2>
        <p className={styles.lead} role="alert">Le plan de la ruche ne permet pas de s’y engager. Rien n’a été joué et rien n’est archivé.</p>
        {onExit && <div className={styles.actions}><button type="button" className={styles.secondary} onClick={onExit}>Revenir au pont</button></div>}
      </div>
    </section>;
  }

  if (phase === "hunt") {
    return <section className={styles.shell} data-queen-descent-action-v1="hunt" data-level-id={level.id}>
      <div className={styles.field}>
        <Suspense fallback={<p className={styles.loading} role="status">Le câble de descente se déroule…</p>}>
          <HuntCanvas key={level.id} mission={mission} customLevel={level} encounterRun={descent.encounterRun}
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
    const text = briefing.debrief[receipt.outcome];
    const plural = receipt.cleared === 1 ? "" : "s";
    const deepest = receipt.cleared > 0 ? briefing.paliers[receipt.cleared - 1] : null;
    return <section className={styles.shell} data-queen-descent-action-v1="receipt" data-outcome={receipt.outcome} data-cleared={receipt.cleared}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Relevé de descente · {briefing.location}</p>
        <h2 className={styles.title}>{text.title}</h2>
        <p className={styles.lead} role="status">{receipt.cleared} palier{plural} sécurisé{plural}. {text.body}</p>
        <dl className={styles.ledger}>
          <div><dt>Palier le plus profond sécurisé</dt><dd>{deepest ? `${deepest.index} · ${deepest.name}` : "Aucun"}</dd></div>
          <div><dt>Chitine archivée par cette sortie</dt><dd>{receipt.outcome === "extracted" ? receipt.cleared : 0}</dd></div>
          <div><dt>Fragments royaux</dt><dd>0 · aucune reine à cette profondeur</dd></div>
        </dl>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} data-queen-descent-action-continue onClick={report} autoFocus>Regagner le pont</button>
        </div>
      </div>
    </section>;
  }

  return <section className={styles.shell} data-queen-descent-action-v1="plan" data-level-id={level.id}>
    <div className={styles.plate}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Queen Hunt · Descente · {briefing.location}</p>
        <h2 className={styles.title}>{briefing.title}</h2>
        <p className={styles.subtitle}>{briefing.subtitle}</p>
      </header>
      <p className={styles.lead}>{briefing.text}</p>
      <p className={styles.note}>{briefing.queenNote}</p>
      <div className={styles.shaft} role="img"
        aria-label={`Plan de la descente : ${briefing.chambers.map((chamber) => chamber.label).join(", ")}`}>
        {briefing.chambers.map((chamber, index) => <div key={index} className={styles.chamber} data-chamber={chamber.kind}
          style={{ flexGrow: chamber.width, "--step": index } as CSSProperties}><span>{chamber.label}</span></div>)}
      </div>
      <div className={styles.columns}>
        <section>
          <h3>Les paliers</h3>
          <ol className={styles.paliers}>
            {briefing.paliers.map((palier) => <li key={palier.objectiveId}>
              <strong>{palier.label}</strong><span>{palier.description}</span></li>)}
            <li><strong>{briefing.extract.label}</strong><span>{briefing.extract.description}</span></li>
          </ol>
        </section>
        <section>
          <h3>Dans la ruche</h3>
          <dl className={styles.ledger}>
            <div><dt>Créatures</dt><dd>{briefing.creatures}</dd></div>
            <div><dt>Au fond</dt><dd>{briefing.bossName}</dd></div>
          </dl>
          <h3>Les trois passages</h3>
          <dl className={styles.ledger}>
            {briefing.hazards.map((hazard) => <div key={hazard.lane}><dt>{hazard.lane}</dt><dd>{hazard.label}</dd></div>)}
          </dl>
        </section>
        <section>
          <h3>Gestes</h3>
          <dl className={styles.controls}>
            {controls.map((control) => <div key={control.id}><dt>{control.label}</dt><dd>{control.keys}</dd></div>)}
          </dl>
        </section>
      </div>
      <div className={styles.actions}>
        {onExit && <button type="button" className={styles.secondary} data-queen-descent-action-exit onClick={onExit}>Rester sur le pont</button>}
        <button type="button" className={styles.primary} data-queen-descent-action-start onClick={() => setPhase("hunt")} autoFocus>
          Descendre dans la ruche
        </button>
      </div>
    </div>
  </section>;
}

export default QueenDescentActionV1;
