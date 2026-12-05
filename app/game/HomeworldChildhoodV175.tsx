"use client";

import { useEffect, type KeyboardEvent } from "react";
import { fieldGlyphsV208 } from "./fieldGlyphsV208";
import HomeworldCivilianV72 from "./HomeworldCivilianV72";
import { NURSERY_ART_MANIFEST } from "./nurseryArtManifest";
import {
  CHILDHOOD_DRILLS_V175, CHILDHOOD_TRAIL_SIGNS_V175,
  childhoodCeremonyRequirementV175, childhoodLengthV175, childhoodOptionsV175, childhoodRingPositionV175, childhoodSpringOpenV175,
  childhoodRackReceiptV175, childhoodTrackSignV175, nextCohortGestureV175, nextCohortStowV175,
  type ChildhoodCommandV175, type ChildhoodViewV175,
} from "./systems/homeworldChildhoodV175";
import styles from "./HomeworldChildhoodV175.module.css";

function interactionLabel(view: ChildhoodViewV175) {
  if (view.trial === "ring") return "Attraper l’anneau";
  if (view.trial === "beam") return "Recentrer les appuis";
  if (view.trial === "spring") return "Frapper la cible";
  if (view.trial === "track") {
    if (view.track?.phase === "perched") return "Descendre par le chemin bas";
    return childhoodTrackSignV175(view) ? "Examiner l’indice" : "Monter au perchoir";
  }
  if (view.trial === "handoff") {
    if (!view.demonstrated) return "Montrer l’appui à Saar";
    if (!view.stowed) return "Ranger l’outil dans le coffre";
    return view.ceremony ? "Passer la porte du râtelier avec Saar" : "Franchir le râtelier avec Saar";
  }
  return "Interagir";
}

const labels = {
  ring: CHILDHOOD_DRILLS_V175.ring.title,
  beam: CHILDHOOD_DRILLS_V175.beam.title,
  spring: CHILDHOOD_DRILLS_V175.spring.title,
  track: "Entrer dans la réserve d’exercice",
  west: "Reculer",
  east: "Avancer",
  observe: "Observer un battement",
  use: "Interagir",
  "track-sign": "Suivre l’indice récent",
  "track-decoy": "Suivre l’autre trace",
  "show-map": "Rapporter la carte",
  "show-passage": "Indiquer le dernier passage",
  handoff: "Rejoindre Saar pour la passation",
  "cohort-gesture": "Observer le geste du camarade",
  "cohort-stow": "Voir le camarade déposer son outil",
  "accept-rack-access": "Recevoir la plaque d’accès des mains de Saar",
  "first-mask": "Commencer par le masque",
  "first-blades": "Commencer par les lames",
  "reset-current": "Reprendre au dernier repère",
} satisfies Record<ChildhoodCommandV175, string>;

const cohortArt = [
  { name: "Yena", atlas: NURSERY_ART_MANIFEST.actors.rival.left },
  { name: "Harek", atlas: NURSERY_ART_MANIFEST.actors.rival.right },
  { name: "Tov", atlas: NURSERY_ART_MANIFEST.actors.player.left },
] as const;
const cohortPoses = { ring: "ready", beam: "dodge", spring: "jab" } as const;

function CohortMember({ view, index }: { view: ChildhoodViewV175; index: number }) {
  const { name, atlas } = cohortArt[index];
  const drill = view.finished[index];
  const stowing = view.ceremony && view.cohortStowed === index + 1 && view.cohortStowed === view.cohortPresentations &&
    view.position === 2 && !view.stowed;
  const performing = !stowing && view.cohortPresentations === index + 1 && view.position === 2;
  const pose = performing && drill ? cohortPoses[drill] : "idle";
  const { rect, pivot } = atlas.clips[pose].frames[0];
  const scale = 32 / atlas.bodyHeight;
  return <span className={styles.cohortMember} style={{ gridColumn: stowing ? 5 : index + 3 }}
    data-childhood-companion={name} data-cohort-performing={performing} data-cohort-stowing={stowing}
    data-gesture={drill}>
    {performing && drill && <span className={styles.cohortProp} data-childhood-cohort-prop={drill} />}
    <span className={styles.cohortCrop} style={{
      width: rect[2] * scale, height: rect[3] * scale, left: -pivot[0] * scale, top: -pivot[1] * scale,
    }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- The atlas is clipped to its measured game frame. */}
      <img src={atlas.src} alt="" style={{
        transform: "translate(" + (-rect[0] * scale) + "px, " + (-rect[1] * scale) + "px) scale(" + scale + ")",
      }} />
    </span>
  </span>;
}

type TrainingDrill = keyof typeof CHILDHOOD_DRILLS_V175;
const isTrainingDrill = (trial: string | null): trial is TrainingDrill => trial === "ring" || trial === "beam" || trial === "spring";
const drillBanner = (drill: TrainingDrill) => `/game/interface/gestes/banniere-${drill}.webp`;

function TrainingSpace({ view }: { view: ChildhoodViewV175 }) {
  const completed = !view.trial && !view.report && view.finished[view.finished.length - 1];
  const trial = view.trial || completed || null;
  const length = childhoodLengthV175(trial === view.trial ? view : { ...view, trial });
  if (!length) return null;
  const ring = childhoodRingPositionV175(view.beat);
  const springOpen = childhoodSpringOpenV175(view.beat);
  const returnPath = view.track?.phase === "returning";
  return <div className={styles.space} data-trial={trial} data-lower={returnPath} data-drill-result={completed || undefined}
    style={{ gridTemplateColumns: "repeat(" + length + ", minmax(0, 1fr))" }} aria-hidden="true">
    <span className={styles.floor} style={{ gridColumn: "1 / " + (length + 1) }} />
    {isTrainingDrill(trial) && <>
      <img className={styles.stationBanner} src={drillBanner(trial)} alt="" />
      <img className={styles.restartMark} src="/game/interface/gestes/reprise.webp" alt="" data-childhood-restart={0} />
    </>}
    {completed && <img className={styles.successRing} src="/game/interface/gestes/reussite.webp" alt=""
      style={{ gridColumn: completed === "beam" ? 8 : view.position + 1 }} data-childhood-success={completed} />}
    {completed === "spring" && <img className={styles.targetGlint} src="/game/interface/gestes/eclat-cible.webp" alt="" />}
    {trial === "ring" && <span className={styles.ring} style={{ gridColumn: ring + 1 }} />}
    {trial === "beam" && <span className={styles.beam} data-drift={view.drift} style={{ gridColumn: "3 / 8" }} />}
    {trial === "spring" && <>
      <span className={styles.line} style={{ gridColumn: 6 }} />
      <span className={styles.spring} data-open={springOpen} style={{ gridColumn: 7 }} />
    </>}
    {view.trial === "track" && <>
      <span className={styles.path} style={{ gridColumn: "1 / 12" }} />
      {CHILDHOOD_TRAIL_SIGNS_V175.map((sign, index) =>
        <span key={sign.name} className={styles.sign} data-confirmed={(view.track?.signs ?? 0) > index} style={{ gridColumn: sign.x + 1 }} />)}
      {view.track && view.track.signs > 0 && <img src={fieldGlyphsV208.lastSign} width={26} height={26}
        alt="Dernier indice confirmé" style={{ gridRow: 2, justifySelf: "center", alignSelf: "end",
          gridColumn: CHILDHOOD_TRAIL_SIGNS_V175[view.track.signs - 1].x + 1 }} />}
      <span className={styles.perch} style={{ gridColumn: 10 }} />
      <span className={styles.boundary} style={{ gridColumn: 11 }} />
      {view.track?.phase === "perched" && <span className={styles.prey} style={{ gridColumn: 11 }} />}
    </>}
    {view.trial === "handoff" && <>
      {!view.passed && cohortArt.map(({ name }, index) => <CohortMember key={name} index={index} view={view} />)}
      {view.ceremony && <>
        <span className={styles.brazier} style={{ gridColumn: 2 }} />
        <span className={styles.brazier} style={{ gridColumn: 7 }} />
        <span className={styles.saar} style={{ gridColumn: view.passed ? 9 : view.position >= 4 ? 8 : 4 }}
          data-childhood-saar={view.passed ? "inside" : "hall"}>
          <HomeworldCivilianV72 role="instructor" facing={view.passed ? 1 : -1} height={40} />
        </span>
      </>}
      <span className={styles.demonstration} data-ready={view.demonstrated} style={{ gridColumn: 3 }} />
      <span className={styles.chest} data-ready={view.stowed} style={{ gridColumn: 5 }} />
      <span className={styles.gate} data-ready={view.stowed} data-ceremony={view.ceremony} style={{ gridColumn: 8 }} />
    </>}
    <span className={styles.actor} style={{ gridColumn: completed === "beam" ? 8 : view.position + 1 }} data-perched={view.track?.phase === "perched"} />
  </div>;
}

export type ChildhoodCeremonyAudioV175 = "outside" | "active" | "paused";

export default function HomeworldChildhoodV175({ view, message, paused, mayEnter, trainingStarted, onAction, onEnter, onCeremonyAudio }: {
  view: ChildhoodViewV175; message: string; paused: boolean; mayEnter: boolean; trainingStarted: boolean;
  onAction(action: ChildhoodCommandV175): void; onEnter(): void;
  onCeremonyAudio?(state: ChildhoodCeremonyAudioV175): void;
}) {
  const inCeremony = view.trial === "handoff" && view.ceremony && (!view.passed || view.rackAccess === "pending");
  const ceremonyAudio = !inCeremony ? "outside" : paused ? "paused" : "active";
  useEffect(() => { onCeremonyAudio?.(ceremonyAudio); }, [ceremonyAudio, onCeremonyAudio]);
  useEffect(() => () => onCeremonyAudio?.("outside"), [onCeremonyAudio]);
  const options = childhoodOptionsV175(view).filter(action =>
    !trainingStarted || (action !== "first-mask" && action !== "first-blades"));
  const sign = childhoodTrackSignV175(view);
  const comparing = view.track?.comparing;
  const performer = nextCohortGestureV175(view);
  const stowingCompanion = nextCohortStowV175(view);
  const pendingExercise = childhoodCeremonyRequirementV175(view);
  const rackReceipt = childhoodRackReceiptV175(view);
  const title = view.trial === "handoff" ? view.ceremony ? "La passation Unblooded" : "La passation"
    : view.trial === "track" ? "La piste avant la prise" : "L’épreuve des trois gestes";
  const key = (event: KeyboardEvent<HTMLDivElement>) => {
    if (paused || event.repeat || event.target !== event.currentTarget) return;
    const command = event.key === "ArrowLeft" ? "west" : event.key === "ArrowRight" ? "east"
      : event.key === " " ? "use" : event.key.toLowerCase() === "r" ? "observe" : null;
    if (!command) return;
    event.preventDefault();
    event.stopPropagation();
    if (options.includes(command)) onAction(command);
  };
  return <section className={styles.panel} data-homeworld-childhood-v175={view.trial ?? "yard"}
    data-childhood-position={view.position} data-childhood-drills={view.finished.length}
    data-childhood-track-phase={view.track?.phase} data-childhood-passed={view.passed}
    data-childhood-first-workshop={view.firstWorkshop ?? undefined}
    data-childhood-ceremony={view.ceremony ? view.passed && view.rackAccess !== "pending" ? "complete" : "active" : undefined}
    data-childhood-rack-access={view.passed ? view.rackAccess ?? undefined : undefined} aria-label={title}>
    <h4>{title}</h4>
    {view.companion && <p><strong>{view.companion}</strong> · {view.trial === "ring" || view.trial === "beam" || view.trial === "spring"
      ? CHILDHOOD_DRILLS_V175[view.trial].title : ""}</p>}
    {!view.trial && !view.report && <p>{view.finished.length}/3 gestes consignés.</p>}
    <div role="group" aria-label="Terrain d’exercice" tabIndex={view.trial && !view.passed ? 0 : undefined} onKeyDown={key}>
      <TrainingSpace view={view} />
    </div>
    {view.trial === "ring" && <p>Anneau · dalle {childhoodRingPositionV175(view.beat)}. Ta position · dalle {view.position}.</p>}
    {view.trial === "spring" && <p>Cible {childhoodSpringOpenV175(view.beat) ? "ouverte" : "fermée"} · ligne de frappe à la dalle 5.</p>}
    {view.trial === "track" && <p>Indices confirmés · {view.track?.signs}/3. {view.track?.phase === "returning" && "Retour par le chemin bas."}</p>}
    {view.report && <p data-childhood-report={view.report}>{view.report === "map" ? "Carte remise." : "Dernier passage indiqué."}</p>}
    {view.trial === "handoff" && <p data-childhood-cohort={view.cohortPresentations}>
      Gestes des camarades consignés · {view.cohortPresentations}/3
    </p>}
    {view.ceremony && <p data-childhood-cohort-tools={view.cohortStowed}>Outils des camarades au coffre · {view.cohortStowed}/3</p>}
    {rackReceipt && <div className={styles.rackReceipt} data-childhood-rack-receipt={rackReceipt.sourceId}>
      <span className={styles.rackSeal} aria-hidden="true" />
      <div><strong>Plaque d’admission aux ateliers Unblooded</strong>
        <p>{rackReceipt.instructor} · {rackReceipt.gestures} gestes de cohorte · {rackReceipt.tools} outils au coffre</p></div>
    </div>}
    {view.firstWorkshop && <p>Premier atelier · {view.firstWorkshop === "mask" ? "Le masque et ses lectures" : "La distance des lames"}</p>}
    <p role="status">{message || view.message}</p>
    <div className={styles.controls}>
      {options.map(action => {
        const choiceLabel = action === "track-sign" ? sign?.actual : action === "track-decoy" ? sign?.decoy
          : action === "cohort-gesture" && performer ? "Observer " + performer.name + " · " + CHILDHOOD_DRILLS_V175[performer.drill].title
          : action === "cohort-stow" && stowingCompanion ? "Voir " + stowingCompanion.name + " ranger son outil"
          : action === "handoff" && pendingExercise ? view.trial ? "Reprendre avec Saar" : "Demander la passation"
          : undefined;
        return <button type="button" key={action} data-childhood-action={action} disabled={paused}
          onClick={() => onAction(action)}>{isTrainingDrill(action) && <img className={styles.drillChoice} src={drillBanner(action)} width={19} height={24} alt="" />}{choiceLabel ?? (action === "use" ? interactionLabel(view) : labels[action])}</button>;
      })}
      {view.passed && mayEnter && (view.firstWorkshop || trainingStarted) && <button type="button" data-childhood-enter-dojo disabled={paused}
        onClick={onEnter}>Rejoindre le dojo des Unblooded</button>}
    </div>
    {comparing && <p><small>Choisis le signe le plus récent dans la direction du perchoir.</small></p>}
  </section>;
}
