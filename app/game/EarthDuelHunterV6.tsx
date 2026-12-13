"use client";

import HunterRigPreview from "./HunterRigPreview";
import { HUNTER_RIG_CANVAS } from "./hunterRig";
import { hunterWorldMorphologyV1 } from "./hunterWorldMorphologyV1";
import { hunterAppearanceHasMask } from "./userHunterVariants";
import type { HunterAppearance, Loadout } from "./types";
import type { EarthFieldHuntView } from "./systems/earthFieldHunts";
import type { CustomizationV146 } from "./systems/hunterCustomizationV146";
import type { EarthDuelNetPresentationV7 } from "./earthDuelNetGestureV7";
import type { solveHunterNetThrowV7 } from "./hunterNetThrowV7";
import styles from "./EarthDuelSceneV208.module.css";

/** Read-only presentation supplied by the campaign. It grants no equipment,
 * capture ability, combat action or save field to the existing encounter. */
export interface EarthDuelHunterPresentationV6 {
  name: string;
  appearance: HunterAppearance;
  loadout: Loadout;
  gauntletVariantId?: string;
  heavyWear?: CustomizationV146["heavyWear"];
}

export const EARTH_DUEL_HUNTER_ANCHOR_V6 = { x: 170, y: 150, size: 68 } as const;

/** One world scale for the whole registered body and kit. The rig's real foot
 * registration remains on the existing ground, including the tallest authored
 * Super/Assassin scale; a different morphology is never squeezed into a box. */
export function earthDuelHunterGeometryV6(appearance: HunterAppearance) {
  const { x, y, size } = EARTH_DUEL_HUNTER_ANCHOR_V6;
  const morphology = hunterWorldMorphologyV1(appearance);
  const scale = size / HUNTER_RIG_CANVAS.width;
  const width = size * morphology.widthScale;
  const height = HUNTER_RIG_CANVAS.height * scale * morphology.heightScale;
  const foot = HUNTER_RIG_CANVAS.groundY * scale * morphology.heightScale;
  return { x: x - width / 2, y: y - foot, width, height, size, foot,
    nativeHeight: HUNTER_RIG_CANVAS.height * scale, morphology };
}

/** The source encounter has exchanges, not a render clock or a net-throw clip.
 * Sample the existing idle pose only from confirmed exchange state. CSS can
 * ease those small native changes; rendering never advances the duel. */
export function earthDuelHunterPoseV6({ phase, exchange = 0, captureMethod, reducedMotion = false }: {
  phase?: EarthFieldHuntView["phase"]; exchange?: number; captureMethod?: "net"; reducedMotion?: boolean;
}) {
  const exchangeIndex = Number.isFinite(exchange) ? Math.max(0, Math.floor(exchange)) : 0;
  return { pose: "idle" as const,
    sample: !reducedMotion && (phase === "duel" || phase === "decision") ? (exchangeIndex % 8) / 8 : 0,
    stowWeapons: captureMethod === "net" || phase !== "duel",
    mayReadyBlades: captureMethod !== "net" && phase === "duel" };
}

export default function EarthDuelHunterV6({ presentation, hasBiomask, phase, exchange, captureMethod, reducedMotion, blocked, netPresentation, netRig }: {
  presentation: EarthDuelHunterPresentationV6; hasBiomask: boolean; phase?: EarthFieldHuntView["phase"];
  exchange?: number; captureMethod?: "net"; reducedMotion?: boolean; blocked: boolean;
  netPresentation?: EarthDuelNetPresentationV7; netRig?: ReturnType<typeof solveHunterNetThrowV7>;
}) {
  const geometry = earthDuelHunterGeometryV6(presentation.appearance);
  const posture = earthDuelHunterPoseV6({ phase, exchange, captureMethod, reducedMotion });
  const maskWorn = hasBiomask && hunterAppearanceHasMask(presentation.appearance);
  const { loadout } = presentation;
  const net = captureMethod === "net" && netPresentation?.enabled && netRig;
  return <g data-earth-duel-hunter="native-rig" data-earth-duel-hunter-name={presentation.name}
    data-earth-duel-hunter-foot="170:150" data-earth-duel-hunter-stature={geometry.morphology.heightScale}
    data-earth-duel-hunter-morphology={geometry.morphology.artStatus}
    data-earth-duel-hunter-pose={net ? `native-net-${netPresentation.phase}` : "native-idle"}
    data-earth-duel-hunter-sample={net ? 0 : posture.sample}
    data-earth-duel-hunter-action-art={net ? "native-net-gesture-v7" : captureMethod === "net" ? "native-hold-net-state-unavailable" : "native-hold"}
    data-earth-duel-net-rig={!!net}
    data-earth-duel-hunter-stowed={posture.stowWeapons} data-earth-duel-hunter-mask-worn={maskWorn}
    data-earth-duel-hunter-suspended={netPresentation?.suspended ?? blocked}
    data-earth-duel-hunter-reduced-motion={netPresentation?.reducedMotion ?? !!reducedMotion}
    className={styles.nativeHunter} pointerEvents="none">
    <ellipse cx={170} cy={151} rx={20 * geometry.morphology.widthScale} ry={3.5} className={styles.hunterShadow} />
    <foreignObject x={geometry.x} y={geometry.y} width={geometry.width} height={geometry.height} overflow="visible">
      <div className={styles.hunterRig} style={{ width: geometry.size, height: geometry.nativeHeight,
        transform: `scale(${geometry.morphology.widthScale}, ${geometry.morphology.heightScale})`, transformOrigin: "0 0" }}>
        <HunterRigPreview appearance={presentation.appearance} armorId={loadout.armorId}
          weaponIds={loadout.weaponIds} gearIds={loadout.gearIds} gauntletVariantId={presentation.gauntletVariantId}
          heavyWearV146={presentation.heavyWear} size={geometry.size} facing={1} pose={posture.pose}
          phase={net ? 0 : posture.sample} speed={0} maskWorn={maskWorn} mountedCarry={posture.stowWeapons}
          rigFrame={net ? net.frame : undefined} rigFrameSource={net ? "capture-net" : undefined}
          gripHandBones={net ? net.grippingHands : undefined}
          bladesExtended={posture.mayReadyBlades && loadout.weaponIds.includes("wristblades")} aiming={false}
          label={`${presentation.name} · équipement de campagne · ${maskWorn ? "biomasque porté" : "visage découvert"}`}
          style={{ display: "block" }} />
      </div>
    </foreignObject>
  </g>;
}
