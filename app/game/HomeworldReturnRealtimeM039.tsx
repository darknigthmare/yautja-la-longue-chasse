"use client";

import { Suspense, lazy, useCallback, useMemo, useRef, useState } from "react";
import styles from "./EarthRealtimeV1.module.css";
import type { ControlBindings } from "./systems/controlBindings";
import type { HuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import {
  createHomeworldReturnActionM039V1, homeworldReturnActionDebriefM039V1, homeworldReturnActionOutcomeM039V1,
  HOMEWORLD_RETURN_REALTIME_DATA_M039, type HomeworldReturnActionResultM039V1,
} from "./systems/homeworldReturnRealtimeM039";
import type { GameSfxId } from "./sound";
import type { DifficultyId, HunterAppearance, Loadout, MissionResult, PlayerInventory } from "./types";

const HuntCanvas = lazy(() => import("./HuntCanvas"));

/**
 * R2-M039 « Revenir chez les siens » in real time (2026-12-06): briefing → hunt level
 * (`HuntCanvas` + `customLevel`) → receipt. Launched from the dock officer beside the
 * classic buttons; the choice is never stored. Writes nothing itself: the hub commits the
 * receipt with `settleHomeworldReturnActionM039V1`, which replays the dock buttons' actions.
 * `onComplete` fires once when the player leaves the receipt; `onExit` leaves from the briefing.
 */
export interface HomeworldReturnRealtimeM039Props {
  places: readonly string[];
  loadout: Loadout; inventory: PlayerInventory; appearance: HunterAppearance; difficulty: DifficultyId;
  controlBindings?: ControlBindings; huntAccessibility?: HuntAccessibilityV112;
  reducedGore?: boolean; screenShake?: boolean; highContrastVision?: boolean;
  onSound?(sound: GameSfxId): void;
  onComplete(receipt: HomeworldReturnActionResultM039V1): void;
  onExit(): void;
}

/** See {@link HomeworldReturnRealtimeM039Props}. */
export default function HomeworldReturnRealtimeM039(props: HomeworldReturnRealtimeM039Props) {
  const { places, onComplete, onExit } = props;
  const built = useMemo(() => createHomeworldReturnActionM039V1(places), [places]);
  const [phase, setPhase] = useState<"plan" | "hunt" | "receipt">("plan");
  const [receipt, setReceipt] = useState<HomeworldReturnActionResultM039V1 | null>(null);
  const settled = useRef(false), reported = useRef(false);
  const settle = useCallback((result: MissionResult) => {
    if (settled.current) return;
    settled.current = true;
    setReceipt(homeworldReturnActionOutcomeM039V1(result));
    setPhase("receipt");
  }, []);
  const shell = { position: "fixed", inset: 0, zIndex: 60, overflow: "auto", background: "#0b0d10", padding: 12 } as const;

  if (built.errors.length > 0) {
    return <section className={styles.shell} style={shell} data-homeworld-return-realtime-m039="invalid">
      <div className={styles.plate}>
        <h2 className={styles.title}>Terrain indisponible</h2>
        <p className={styles.lead} role="alert">Le quai ne peut pas être monté en temps réel. Rien n’a été joué et rien n’est inscrit.</p>
        <div className={styles.actions}><button type="button" className={styles.secondary} onClick={onExit}>Revenir au quai</button></div>
      </div>
    </section>;
  }
  const { mission, level, briefing } = built;

  if (phase === "hunt") {
    return <section className={styles.shell} style={shell} data-homeworld-return-realtime-m039="hunt" data-level-id={level.id}>
      <div className={styles.field}>
        <Suspense fallback={<p className={styles.loading} role="status">Descente sur le quai…</p>}>
          <HuntCanvas key={level.id} mission={mission} customLevel={level} encounterRun={built.encounterRun}
            loadout={props.loadout} inventory={props.inventory} appearance={props.appearance} difficulty={props.difficulty}
            controlBindings={props.controlBindings} huntAccessibility={props.huntAccessibility}
            reducedGore={props.reducedGore ?? false} screenShake={props.screenShake ?? true}
            highContrastVision={props.highContrastVision ?? false}
            onSound={props.onSound} onFinish={settle} onAbort={settle} />
        </Suspense>
      </div>
    </section>;
  }

  if (phase === "receipt" && receipt) {
    const text = homeworldReturnActionDebriefM039V1(receipt);
    return <section className={styles.shell} style={shell} data-homeworld-return-realtime-m039="receipt" data-outcome={receipt.outcome === "commissioned" ? undefined : "lost"}
      data-homeworld-return-realtime-outcome={receipt.outcome}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Registre du quai · {briefing.location}</p>
        <h2 className={styles.title}>{text.title}</h2>
        <p className={styles.lead} role="status">{text.body}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} data-homeworld-return-realtime-continue autoFocus onClick={() => {
            if (reported.current) return;
            reported.current = true;
            onComplete(receipt);
          }}>{receipt.outcome === "commissioned" ? "Inscrire au registre du quai" : "Revenir à l'officier du quai"}</button>
        </div>
      </div>
    </section>;
  }

  return <section className={styles.shell} style={shell} data-homeworld-return-realtime-m039="plan" data-level-id={level.id}>
    <div className={styles.plate}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Homeworld · en temps réel · {briefing.location}</p>
        <h2 className={styles.title}>{briefing.title}</h2>
        <p className={styles.subtitle}>{briefing.subtitle}</p>
      </header>
      <p className={styles.lead}>{briefing.text}</p>
      <p className={styles.note}>Même registre que la version classique : une remise en service réussie inscrit la pièce reçue, le montage et le test, puis le rapport se remet à l’Officier des quais.</p>
      <div className={styles.columns}>
        <section>
          <h3>Objectifs</h3>
          <ol className={styles.paliers}>
            {briefing.objectives.map((objective) => <li key={objective.label}><strong>{objective.label}</strong><span>{objective.description}</span></li>)}
          </ol>
        </section>
        <section>
          <h3>Sur le quai</h3>
          <dl className={styles.ledger}>
            <div><dt>Étapes</dt><dd>{HOMEWORLD_RETURN_REALTIME_DATA_M039.stations.join(" → ")}</dd></div>
            <div><dt>Présences</dt><dd>{briefing.enemies.join(", ")}</dd></div>
            <div><dt>Cible</dt><dd>{mission.boss.name}</dd></div>
          </dl>
        </section>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.secondary} data-homeworld-return-realtime-exit onClick={onExit}>Revenir au quai</button>
        <button type="button" className={styles.primary} data-homeworld-return-realtime-start autoFocus onClick={() => setPhase("hunt")}>Descendre sur le quai</button>
      </div>
    </div>
  </section>;
}
