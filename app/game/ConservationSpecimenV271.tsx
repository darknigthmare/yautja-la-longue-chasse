"use client";

import { useId, useState } from "react";
import { HUMAN_SKULL_PREY_IDS_V270 } from "./systems/anatomyHarvestV112";
import { HUMAN_SKULL_ART_V270 } from "./systems/huntRitualPresentationV270";
import { HUMAN_FIELD_TROPHY_ART_V281 } from "./systems/huntTrophyPartsV281";
import { anatomyTrophyGeometryV282 } from "./systems/anatomyTrophyGeometryV282";
import { AnatomyTrophyGlyphV282, anatomyMissingPartsLabelV282 } from "./AnatomyTrophyGlyphV282";
import { CONSERVATION_STEPS_V112, type ConservationJobV112, type FieldSpecimenV112,
  type SpecimenStageV112 } from "./systems/harvestInventoryV112";
import styles from "./ConservationPanelV112.module.css";

const humans = new Set<string>(HUMAN_SKULL_PREY_IDS_V270);
const skullPath = "/game/rituals/v270/human-skull.png";
const spinePath = "/game/assets/v3/actors/yautja/hunter/trophies/registered/trophy-spine.webp";
const stageOrder: readonly SpecimenStageV112[] = ["raw", "cleaned", "treated", "dried", "mounted"];
const stepNames = ["Nettoyage", "Traitement", "Séchage", "Montage"];
export interface ConservationGestureV271 { serial: number; stage: SpecimenStageV112 }

/** Same measured head and vertebral source as the actual field extraction.
 * Preparation changes the display/support, never the identity of the specimen. */
export function ConservationSpecimenV271({ item, reducedGore = true, reducedMotion = false, compact = false, gesture,
  anatomyUnrecordedV285 = false }: {
  item: Pick<FieldSpecimenV112, "speciesId" | "partId" | "stage"> & Partial<Pick<FieldSpecimenV112,"anatomyV282">>;
  reducedGore?: boolean;
  reducedMotion?: boolean;
  compact?: boolean;
  gesture?: ConservationGestureV271;
  /** Old aggregated reserves did not record missing anatomy. Keep their
   * quantity, but do not infer an intact detailed specimen from that absence. */
  anatomyUnrecordedV285?: boolean;
}) {
  const [failedSource, setFailedSource] = useState<string|null>(null);
  const sourceKey=`${item.speciesId}/${item.partId}/${item.stage}`;
  const unavailable=failedSource===sourceKey;
  const clipId = useId();
  const human = ["skull","head","spine","limb"].includes(item.partId) && humans.has(item.speciesId);
  const excludedPartIds=item.anatomyV282?.excludedPartIds??[];
  const anatomy=anatomyUnrecordedV285?null:anatomyTrophyGeometryV282(item.speciesId,item.partId,{stage:item.stage,excludedPartIds,reducedGore});
  const detailed = !anatomyUnrecordedV285 && human && !reducedGore && !unavailable && excludedPartIds.length===0
    &&(item.partId!=="limb"||item.stage==="raw");
  const hasSpine = item.partId === "skull" || item.partId === "spine";
  const hasSkull = item.partId === "skull" || item.partId === "head" && item.stage !== "raw";
  const rawSource = item.partId === "head" && item.stage === "raw" ? HUMAN_FIELD_TROPHY_ART_V281.head
    : item.partId === "limb" && item.stage === "raw" ? HUMAN_FIELD_TROPHY_ART_V281.limb : null;
  const { source, neckSource } = HUMAN_SKULL_ART_V270;
  const size = 178, height = size * .34, width = height * source.width / source.height;
  const head = { x: 80 - width / 2, y: 60 - height * .72 };
  const neck = { x: head.x + (neckSource.x - source.left) / source.width * width,
    y: head.y + (neckSource.y - source.top) / source.height * height };
  const spineLength = size * .66, spineWidth = 42 / 115 * spineLength;
  const spineRoot = item.partId === "spine" ? {x:80,y:45} : neck;
  const shape = item.partId === "skull" || item.partId === "head" ? "M28 5C8 5 7 28 19 31V39H37V31C49 28 48 5 28 5Z"+(hasSpine?"M28 39V53M21 45H35M22 51H34":"")
    : item.partId === "spine" ? "M28 6V53M21 9H35M20 17H36M20 25H36M21 33H35M22 41H34M23 49H33"
    : item.partId === "limb" ? "M19 6L20 34L29 49L36 45L28 32L29 6ZM20 34L28 32"
    : item.partId.includes("hide") ? "M18 8 28 15 38 8 44 25 38 48 18 48 12 25Z"
    : item.partId.includes("tissue") ? "M28 9C4 13 12 48 28 48C45 46 52 14 28 9Z"
    : "M19 9C6 3 4 19 15 23L24 35C14 46 29 55 34 43L37 30C51 24 43 11 33 18Z";
  return <div className={styles.specimenPreview} data-specimen-art={anatomyUnrecordedV285 ? "unrecorded" : detailed ? "human-"+item.partId : reducedGore && human ? "reduced" : anatomy ? anatomy.family+'-'+item.partId : "symbol"}
    data-specimen-stage={item.stage} data-compact={compact || undefined}>
    <svg viewBox="0 0 160 220" aria-hidden="true" focusable="false">
      <path className={styles.previewGuides} d="M18 28V12H37M123 12H142V28M18 190V207H37M123 207H142V190M22 110H34M126 110H138" />
      {item.stage === "mounted" && <g className={styles.mountFrame} data-conservation-mounted>
        <path d="M35 14H125V202H35ZM67 14V8H93V14M80 14V24M70 24H90" />
        <path d="M48 204H112L120 213H40Z" />
      </g>}
      {detailed ? <g data-conservation-anatomy>
        {hasSpine && Array.from({ length: 8 }, (_, index) => <svg key={index} data-conservation-vertebra
          x={spineRoot.x - spineWidth / 2} y={spineRoot.y + index * spineLength / 8 - .3}
          width={spineWidth} height={spineLength / 8 + .6}
          viewBox={`65 ${210 + index * 115 / 8} 42 ${115 / 8}`} preserveAspectRatio="none">
          <image href={spinePath} width="256" height="384" onError={() => setFailedSource(sourceKey)} />
        </svg>)}
        {hasSkull && <svg x={head.x} y={head.y} width={width} height={height}
          viewBox={`${source.left} ${source.top} ${source.width} ${source.height}`} preserveAspectRatio="xMidYMid meet">
          <image href={skullPath} width="1254" height="1254" onError={() => setFailedSource(sourceKey)} />
        </svg>}
        {rawSource && <svg x={item.partId==='head'?50:58} y="50" width={item.partId==='head'?60:44}
          height={(item.partId==='head'?60:44)*rawSource.height/rawSource.width}
          viewBox={`${rawSource.left} ${rawSource.top} ${rawSource.width} ${rawSource.height}`} preserveAspectRatio="xMidYMid meet"
          data-conservation-raw-part={item.partId}>
          {item.partId==='limb'&&<defs><clipPath id={clipId}><polygon points={HUMAN_FIELD_TROPHY_ART_V281.limbOutline.map(point=>point.join(',')).join(' ')}/></clipPath></defs>}
          <image href={HUMAN_FIELD_TROPHY_ART_V281.path} width="1024" height="1536" clipPath={item.partId==='limb'?`url(#${clipId})`:undefined}
            onError={() => setFailedSource(sourceKey)}/>
        </svg>}
      </g> : anatomy ? <AnatomyTrophyGlyphV282 x="24" y="36" width="112" height="150"
        speciesId={item.speciesId} partId={item.partId} options={{stage:item.stage,excludedPartIds,reducedGore}}/>
        : <g className={styles.specimenSymbol} transform="translate(24 45) scale(2)">
        <path d={shape} fill="currentColor" fillOpacity=".22" stroke="currentColor" strokeWidth="1.3" />
        <path d={item.partId === "skull" ? "M18 23h6m8 0h6M26 31h4" : "M18 29h20M28 18v23"} fill="none" stroke="currentColor" strokeWidth="1.3" />
      </g>}
      {gesture && !reducedMotion && <g key={gesture.serial} className={styles.conservationGesture}
        data-conservation-gesture={gesture.serial} data-preparation={gesture.stage}>
        {gesture.stage === "cleaned" ? <path d="M47 54L104 111M42 59L99 116M52 49L109 106" />
          : gesture.stage === "treated" ? <path d="M80 35C80 35 64 54 64 65A16 16 0 0 0 96 65C96 54 80 35 80 35ZM58 103H102" />
          : gesture.stage === "dried" ? <path d="M34 65C55 45 105 85 126 65M34 100C55 80 105 120 126 100M34 135C55 115 105 155 126 135" />
          : <path d="M45 39V25H61M99 25H115V39M45 179V193H61M99 193H115V179" />}
      </g>}
    </svg>
    {excludedPartIds.length>0&&!compact&&<small data-specimen-missing-v282>Pièces déjà absentes : {anatomyMissingPartsLabelV282(excludedPartIds)}.</small>}
    {unavailable && !reducedGore && <span className={styles.previewUnavailable}>Illustration indisponible</span>}
  </div>;
}

/** Only saved specimen/job state advances these marks. No timer does work. */
export function ConservationStagesV271({ item, job }: { item: FieldSpecimenV112; job?: ConservationJobV112 }) {
  const completed = stageOrder.indexOf(item.stage);
  return <ol className={styles.preparationStages} aria-label={`Préparation de ${item.label}`}>
    {CONSERVATION_STEPS_V112.map((step, index) => {
      const done = completed > index, current = !done && (job ? job.toStage === step.to : item.stage === step.from);
      const status = done ? "complete" : current ? job?.status === "paused" ? "paused" : job ? "active" : "ready" : "pending";
      return <li key={step.to} data-conservation-step={step.to} data-step-status={status} aria-current={current ? "step" : undefined}>
        <span className={styles.stepMark} aria-hidden="true">{done ? "✓" : index + 1}</span>
        <strong>{stepNames[index]}</strong>
        <small>{done ? "Terminé" : current && job ? job.status === "paused" ? "Suspendu" : `${job.unitsDone}/${job.unitsRequired}`
          : current ? "À engager" : "À faire"}</small>
      </li>;
    })}
  </ol>;
}
