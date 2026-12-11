"use client";
import { resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";
import { normalizeHunterAppearanceV146 } from "./save";

import { Suspense, lazy, useCallback, useMemo, useRef, useState } from "react";
import styles from "./HomeworldRegionHuntV1.module.css";
import { controlActionShortcut } from "./controlBindingLabels";
import { controlBindingsForContext, type ControlBindings } from "./systems/controlBindings";
import type { HuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import {
  createHomeworldRegionHuntV1, homeworldRegionHuntOutcomeV1, type HomeworldRegionHuntResultV1,
} from "./systems/homeworldRegionHuntV1";
import type { GameMusicContext, GameSfxId } from "./sound";
import type { DifficultyId, HunterAppearance, Loadout, MissionResult, PlayerInventory, SaveGame } from "./types";

const HuntCanvas = lazy(() => import("./HuntCanvas"));

/**
 * Regional hunt of the Yautja homeworld (V1): diegetic briefing → real-time
 * hunt level of the region → debrief. It never touches the campaign
 * active-hunt slot, mission progress or rewards: the owner decides what the
 * result means for the save.
 *
 * `onComplete` acknowledges durable storage before leaving the debrief.
 * A refused write keeps the same result available for an explicit retry.
 * `onExit` lets the player turn back from the briefing before any fighting; it
 * reports no result. Main thread, client component. It imports no `react-dom`
 * API, so a host may lazy-mount it from a server-rendered tree.
 *
 * @example
 * <HomeworldRegionHuntV1 regionId="cold-crown" seed={homeworldRegionHuntSeedV1(`${save.createdAt}:cold-crown`)}
 *   {...homeworldRegionHunterFromSaveV1(save)} onComplete={(result) => record(result)} onExit={close} />
 */
export interface HomeworldRegionHuntV1Props {
  /** A region with an authored hunt (`homeworldRegionHuntRegionIdsV1()`); others show a refusal plate. */
  regionId: string;
  seed: number;
  /** SYS-01 R5A: an unfinished regional hunt returns to the same generated terrain. */
  reusedTerrainR5A?: boolean;
  /** Campaign hunt step (Homeworld acts V1) framing this hunt; absent outside the campaign. */
  campaignStepId?: string | null;
  /** Mount for the region's mount trail (`homeworldHuntRiderForRegionV1`); null/absent → on foot only. */
  rider?: import("./systems/huntCustomLevelV1").HuntCustomMountRiderV1 | null;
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
  onComplete(result: HomeworldRegionHuntResultV1): boolean;
  onExit?(): void;
}

/** Campaign equipment and settings, with the outfit actually worn in campaign. */
export type HomeworldRegionHunterV1 = Pick<HomeworldRegionHuntV1Props, "loadout" | "inventory" | "appearance"
  | "difficulty" | "controlBindings" | "huntAccessibility" | "reducedGore" | "screenShake" | "highContrastVision">;

/**
 * Take the hunter's real loadout and settings from the save (same fields as the ship boarding hand-off).
 *
 * @example
 * <HomeworldRegionHuntV1 {...homeworldRegionHunterFromSaveV1(save)} ... />
 */
export function homeworldRegionHunterFromSaveV1(
  save: Pick<SaveGame, "createdAt" | "loadout" | "inventory" | "appearance" | "settings"> &
    Partial<Pick<SaveGame, "appearanceIdentityV3" | "customizationV146" | "gauntletV134">>,
): HomeworldRegionHunterV1 {
  return {
    loadout: save.loadout, inventory: save.inventory, appearance: resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146).appearance, difficulty: save.settings.difficultyId,
    controlBindings: save.settings.controlBindings, huntAccessibility: save.settings.huntAccessibility,
    reducedGore: save.settings.reducedGore, screenShake: save.settings.screenShake,
    highContrastVision: save.settings.highContrastVision,
  };
}

type Phase = "briefing" | "hunt" | "debrief";

/** See {@link HomeworldRegionHuntV1Props}. */
export function HomeworldRegionHuntV1(props: HomeworldRegionHuntV1Props) {
  const { regionId, seed, onComplete, onExit, campaignStepId, rider } = props;
  const hunt = useMemo(() => createHomeworldRegionHuntV1({ regionId, seed, campaignStepId, rider }), [regionId, seed, campaignStepId, rider]);
  const [phase, setPhase] = useState<Phase>("briefing");
  const [result, setResult] = useState<HomeworldRegionHuntResultV1 | null>(null);
  const settled = useRef(false);
  const reported = useRef(false);
  const [reportFailed, setReportFailed] = useState(false);
  const controlActionIds = hunt?.briefing.controlActionIds;
  const controls = useMemo(() => {
    const entries = controlBindingsForContext("hunt", props.controlBindings);
    return (controlActionIds ?? []).flatMap((actionId) => {
      const entry = entries.find((item) => item.actionId === actionId);
      return entry ? [{ id: entry.actionId, label: entry.label, keys: controlActionShortcut(entry.actionId, props.controlBindings) }] : [];
    });
  }, [controlActionIds, props.controlBindings]);

  const settle = useCallback((missionResult: MissionResult, aborted: boolean) => {
    if (settled.current) return;
    const mapped = homeworldRegionHuntOutcomeV1(aborted ? { ...missionResult, outcome: "abandoned" } : missionResult, regionId);
    if (!mapped) return;
    settled.current = true;
    setResult(mapped);
    setPhase("debrief");
  }, [regionId]);
  const finish = useCallback((missionResult: MissionResult) => settle(missionResult, false), [settle]);
  const abort = useCallback((missionResult: MissionResult) => settle(missionResult, true), [settle]);
  const report = () => {
    if (reported.current || !result) return;
    reported.current = true;
    let accepted = false;
    try { accepted = onComplete(result) === true; }
    catch {
      // An interrupted host write is unconfirmed, just like an explicit
      // refusal. Keep this exact report available for the player's retry.
      accepted = false;
    }
    finally {
      if (!accepted) {
        reported.current = false;
        setReportFailed(true);
      }
    }
  };

  if (!hunt || hunt.errors.length > 0) {
    return <section className={styles.shell} data-homeworld-region-hunt-v1="invalid" data-region={regionId}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Sentier fermé</p>
        <h2 className={styles.title}>{hunt ? "Le relevé du sentier est illisible" : "Aucune piste ouverte dans cette région"}</h2>
        <p className={styles.lead} role="alert">{hunt
          ? "Le relevé du terrain ne permet pas de s’y engager. Aucune chasse n’a été jouée et aucun résultat n’est consigné."
          : "Les pisteurs n’ont pas encore reconnu de sentier de chasse ici. Aucune chasse n’a été jouée et aucun résultat n’est consigné."}</p>
        {onExit && <div className={styles.actions}><button type="button" className={styles.secondary} onClick={onExit}>Revenir sur ses pas</button></div>}
      </div>
    </section>;
  }
  const { briefing, mission, level } = hunt;

  if (phase === "hunt") {
    return <section className={styles.shell} data-homeworld-region-hunt-v1="hunt" data-region={regionId} data-level-id={level.id}>
      <div className={styles.field}>
        <Suspense fallback={<p className={styles.loading} role="status">Le sentier s’ouvre…</p>}>
          <HuntCanvas key={level.id} mission={mission} customLevel={level} encounterRun={hunt.encounterRun}
            loadout={props.loadout} inventory={props.inventory} appearance={props.appearance} difficulty={props.difficulty}
            controlBindings={props.controlBindings} huntAccessibility={props.huntAccessibility}
            reducedGore={props.reducedGore ?? false} screenShake={props.screenShake ?? true}
            highContrastVision={props.highContrastVision ?? false}
            onSound={props.onSound} onMusicContext={props.onMusicContext} onFinish={finish} onAbort={abort} />
        </Suspense>
      </div>
    </section>;
  }

  if (phase === "debrief" && result) {
    const text = briefing.debrief[result.outcome];
    return <section className={styles.shell} data-homeworld-region-hunt-v1="debrief" data-region={regionId} data-outcome={result.outcome}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Rapport de chasse · {briefing.regionName}</p>
        <h2 className={styles.title}>{text.title}</h2>
        <p className={styles.lead} role="status">{text.body}</p>
        <dl className={styles.ledger}>
          <div><dt>Région</dt><dd>{briefing.regionName}</dd></div>
          <div data-trophy={result.trophyId ?? ""}><dt>Trophée de la région</dt>
            <dd>{result.trophyId ? briefing.trophyName : "Non pris"}</dd></div>
          <div data-dishonour={result.dishonour}><dt>Marques de déshonneur</dt>
            <dd>{result.dishonour === 0 ? "Aucune" : result.dishonour}</dd></div>
          {briefing.campaign && <div data-homeworld-campaign-result={briefing.campaign.stepId}><dt>{briefing.campaign.actTitle}</dt>
            <dd>{result.outcome === "trophy-taken" && result.dishonour <= briefing.campaign.maxDishonour
              ? `${briefing.campaign.stepTitle} : condition remplie` : `${briefing.campaign.stepTitle} : étape encore ouverte`}</dd></div>}
        </dl>
        {reportFailed && <p className={styles.lead} role="alert" data-homeworld-region-hunt-save-refused>
          Le rapport n’a pas pu être enregistré. Ton résultat reste ici ; réessaie l’enregistrement avant de quitter.
        </p>}
        <div className={styles.actions}>
          <button type="button" className={styles.primary} data-homeworld-region-hunt-continue onClick={report} autoFocus>
            {reportFailed ? "Réessayer l’enregistrement" : "Reprendre le sentier"}
          </button>
        </div>
      </div>
    </section>;
  }

  return <section className={styles.shell} data-homeworld-region-hunt-v1="briefing" data-region={regionId} data-level-id={level.id}>
    <div className={styles.plate}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Chasse régionale · {briefing.location}</p>
        <h2 className={styles.title}>{briefing.title}</h2>
        <p className={styles.subtitle}>{briefing.subtitle}</p>
      </header>
      {briefing.campaign && <p className={styles.lead} data-homeworld-campaign-hunt={briefing.campaign.stepId}>
        <strong>Acte de campagne · {briefing.campaign.actTitle}</strong> — {briefing.campaign.stepTitle}. Condition : {briefing.campaign.objective}</p>}
      <p className={styles.lead} style={{ whiteSpace: "pre-line" }}>{briefing.text}</p>
      {props.reusedTerrainR5A && <p className={styles.lead} data-regional-trail-revisited-r5a role="status">
        Sentier déjà reconnu : tu retrouves la même topographie, les passages,
        les crevasses et les repères de ta sortie précédente. Le nouveau combat
        suit encore ses règles propres ; ce relevé de terrain ne prouve ni la
        position actuelle ni les blessures d’une proie.
      </p>}
      <div className={styles.trail} role="img"
        aria-label={`Relevé du sentier : ${briefing.terrain.map((segment) => segment.label).join(", ")}`}>
        {briefing.terrain.map((segment, index) => <div key={index} className={styles.section} data-section={segment.kind}
          data-feature={segment.features[0] ?? ""} data-arena={index === briefing.terrain.length - 2}
          style={{ flexGrow: segment.width }}><span>{segment.label}</span></div>)}
      </div>
      <div className={styles.columns}>
        <section>
          <h3>Ce qu’il faut accomplir</h3>
          <ol className={styles.objectives}>
            {briefing.objectives.map((objective) => <li key={objective.id}>
              <strong>{objective.label}</strong><span>{objective.description}</span></li>)}
          </ol>
        </section>
        <section>
          <h3>Sur le sentier</h3>
          <dl className={styles.ledger}>
            {briefing.fauna.map((entry) => <div key={entry.archetype}><dt>{entry.label}</dt><dd>{entry.role}</dd></div>)}
            <div><dt>{briefing.alphaName}</dt><dd>{briefing.alphaTitle}</dd></div>
          </dl>
          <h3>Le code</h3>
          <ul className={styles.code}>{briefing.honourCode.map((line) => <li key={line}>{line}</li>)}</ul>
        </section>
        <section>
          <h3>Gestes</h3>
          <dl className={styles.controls}>
            {controls.map((control) => <div key={control.id}><dt>{control.label}</dt><dd>{control.keys}</dd></div>)}
          </dl>
        </section>
      </div>
      <div className={styles.actions}>
        {onExit && <button type="button" className={styles.secondary} data-homeworld-region-hunt-exit onClick={onExit}>Rebrousser chemin</button>}
        <button type="button" className={styles.primary} data-homeworld-region-hunt-start onClick={() => setPhase("hunt")} autoFocus>
          Prendre le sentier
        </button>
      </div>
    </div>
  </section>;
}

/**
 * Full-viewport hand-off for a host that lazy-loads this module (the default
 * export): covers the page like the ship boarding hand-off, so the hub
 * underneath keeps its state while the hunt is played.
 *
 * @example
 * const RegionHunt = lazy(() => import("./HomeworldRegionHuntV1"));
 * <Suspense fallback={null}><RegionHunt regionId="cold-crown" seed={seed} {...hunter} onComplete={record} onExit={close} /></Suspense>
 */
export default function HomeworldRegionHuntHandoffV1(props: HomeworldRegionHuntV1Props) {
  return <div data-homeworld-region-hunt-handoff={props.regionId}
    style={{ position: "fixed", inset: 0, zIndex: 2147483000, overflow: "auto", background: "#05080a" }}>
    <HomeworldRegionHuntV1 {...props} />
  </div>;
}
