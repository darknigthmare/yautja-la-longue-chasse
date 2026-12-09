"use client";

import { Suspense, lazy, useMemo, useRef, useState } from "react";
import { useMenuGamepad } from "./useMenuGamepad";
import styles from "./ShipBoardingV1.module.css";
import { createPlayableSpaceHuntV4 } from "./systems/spaceHuntPlayableV4";
import type { SpaceHuntActiveV4, SpaceHuntActionV4 } from "./systems/spaceHuntCampaignV4";
import type { SpaceTravelBoardingHunterV1 } from "./SpaceTravelBoardingHandoffV1";
import type { MissionResult } from "./types";

const HuntCanvas = lazy(() => import("./HuntCanvas"));
type Phase = "briefing" | "hunt" | "debrief";

export default function SpaceHuntHandoffV4({
  active, hunter, onAction,
}: {
  active: SpaceHuntActiveV4;
  hunter: SpaceTravelBoardingHunterV1;
  /** Must persist V159 before claiming success or dismissing the modal. */
  onAction: (action: SpaceHuntActionV4) => { accepted: boolean; message: string };
}) {
  const sequence = Number(active.runId.slice("spacehunt-v4-".length));
  const encounter = useMemo(() => createPlayableSpaceHuntV4(active.siteId, sequence),
    [active.siteId, sequence]);
  const [phase, setPhase] = useState<Phase>("briefing");
  const [outcome, setOutcome] = useState<MissionResult | null>(null);
  const [message, setMessage] = useState("");
  const ref = useRef<HTMLElement>(null);
  const resolved = useRef(false);
  useMenuGamepad(ref, phase !== "hunt", "space-hunt-v4:" + active.runId + ":" + phase,
    () => { if (phase === "briefing") cancel(); });

  function cancel() {
    const result = onAction({ kind: "space-hunt-cancel", runId: active.runId, flightHull: active.shipId });
    if (!result.accepted) setMessage(result.message);
  }

  function finish(result: MissionResult) {
    if (resolved.current) return;
    resolved.current = true;
    setOutcome(result);
    setPhase("debrief");
  }

  function abort(result: MissionResult) {
    finish({ ...result, outcome: "abandoned" });
  }

  function settle() {
    if (!outcome) return;
    const result = onAction({ kind: "space-hunt-settle", runId: active.runId,
      flightHull: active.shipId, result: outcome });
    if (!result.accepted) setMessage(result.message);
  }

  if (!encounter || encounter.errors.length) {
    return <section ref={ref} className={styles.shell} data-space-hunt-v4="invalid"
      aria-label="Chasse spatiale indisponible">
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Sécurité de lancement · atlas</p>
        <h2 className={styles.title}>Terrain de chasse impossible à charger</h2>
        <p className={styles.lead} role="alert">La géométrie ou les données de proie ne sont pas validées. Aucun combat ni récompense ne sont créés.</p>
        <button type="button" className={styles.secondary} onClick={cancel}>Annuler ce départ</button>
        {message && <p role="alert">{message}</p>}
      </div>
    </section>;
  }

  const { site, mission, level } = encounter;
  if (phase === "hunt") {
    return <section ref={ref} className={styles.shell} data-space-hunt-v4="playing"
      data-site-id={site.id} data-run-id={active.runId} data-level-id={level.id}
      aria-label={"Chasse : " + site.title}>
      <div className={styles.field}>
        <Suspense fallback={<p className={styles.loading} role="status">Les capteurs de chasse s'initialisent…</p>}>
          <HuntCanvas key={level.id} mission={mission} customLevel={level} encounterRun={encounter.encounterRun}
            loadout={hunter.loadout} inventory={hunter.inventory} appearance={hunter.appearance}
            difficulty={hunter.difficulty} controlBindings={hunter.controlBindings}
            huntAccessibility={hunter.huntAccessibility}
            reducedGore={hunter.reducedGore ?? false} screenShake={hunter.screenShake ?? true}
            highContrastVision={hunter.highContrastVision ?? false}
            onSound={hunter.onSound} onFinish={finish} onAbort={abort} />
        </Suspense>
      </div>
    </section>;
  }

  if (phase === "debrief" && outcome) {
    return <section ref={ref} className={styles.shell} data-space-hunt-v4="debrief"
      data-site-id={site.id} data-result={outcome.outcome}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Journal de chasse · {site.kind === "memory" ? "Simulation" : "Expédition"}</p>
        <h2 className={styles.title}>{site.title}</h2>
        <p className={styles.lead}>{outcome.outcome === "success"
          ? mission.debrief.success
          : outcome.outcome === "abandoned" ? "Retraite consignée, sans récompense." : mission.debrief.failureHint}</p>
        <dl className={styles.ledger}>
          <div><dt>Résultat</dt><dd>{outcome.outcome === "success" ? "Chasse conclue" : "Retraite / échec"}</dd></div>
          <div><dt>Temps</dt><dd>{Math.round(outcome.elapsedSeconds)} secondes</dd></div>
          <div><dt>Score du moteur</dt><dd>{Math.round(outcome.score)}</dd></div>
          <div><dt>Code de chasse</dt><dd>{outcome.honorEvents.filter(event => event.kind === "violation").length} marques de violation</dd></div>
        </dl>
        <p className={styles.lead}>Le carnet spatial mémorise uniquement le rapport. Aucun butin, marque, nouvelle coque ou trophée de personnage historique n'est accordé par ce mode.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={settle}
            data-space-hunt-v4-settle>Enregistrer et regagner le vaisseau</button>
        </div>
        {message && <p role="alert">{message} · Le résultat reste disponible pour réessayer l'écriture.</p>}
      </div>
    </section>;
  }

  return <section ref={ref} className={styles.shell} data-space-hunt-v4="briefing"
    data-site-id={site.id} data-run-id={active.runId}>
    <div className={styles.plate}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Ordre de chasse spatiale · {site.kind === "memory"
          ? "Archive / simulation" : "Site physique repéré"}</p>
        <h2 className={styles.title}>{mission.title}</h2>
        <p className={styles.subtitle}>{site.location}</p>
      </header>
      <p className={styles.lead}>{mission.briefing}</p>
      {site.kind === "memory" && <p className={styles.lead}>
        Épreuve inspirée d'une archive cinématographique, utilisant des variantes du bestiaire déjà existant.
        Elle n'est ni une reconstitution visuelle 1:1, ni une nouvelle chasse sur la planète du film.
      </p>}
      <div className={styles.columns}>
        <section>
          <h3>Objectifs en jeu</h3>
          <ol className={styles.objectives}>
            {mission.objectives.map(objective => <li key={objective.id}>
              <strong>{objective.label}</strong><span>{objective.description}</span>
            </li>)}
          </ol>
        </section>
        <section>
          <h3>Proies</h3>
          <dl className={styles.ledger}>
            <div><dt>Proie principale</dt><dd>{mission.targetName}</dd></div>
            <div><dt>Menace</dt><dd>{site.difficulty}/4</dd></div>
            <div><dt>Référence</dt><dd>{site.reference === "none" ? "Originale" : site.reference}</dd></div>
          </dl>
          <h3>Honneur</h3>
          <ul className={styles.code}>
            <li>Étudier la proie avant de frapper.</li>
            <li>Épargner les innocents, les jeunes et les adversaires désarmés.</li>
            <li>Ne pas revendiquer les trophées d'un autre chasseur.</li>
          </ul>
        </section>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.secondary} onClick={cancel}
          data-space-hunt-v4-cancel>Annuler la préparation</button>
        <button type="button" className={styles.primary} onClick={() => setPhase("hunt")}
          data-space-hunt-v4-start autoFocus>Entrer dans le terrain de chasse</button>
      </div>
      {message && <p role="alert">{message}</p>}
    </div>
  </section>;
}
