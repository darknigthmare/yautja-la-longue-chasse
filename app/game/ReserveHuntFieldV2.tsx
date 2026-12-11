"use client";

/* Native transparent sprites retain their registered atlas proportions. */
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { WeaponId } from "./types";
import type { ReserveHuntFieldPropsV1 } from "./ReserveHuntFieldV1";
import HunterRigPreview from "./HunterRigPreview";
import { playerProstheticsVisualV1 } from "./playerProstheticsVisualV1";
import ReserveHuntTacticalMapV2 from "./ReserveHuntTacticalMapV2";
import ReserveHuntHabitatLayerV1, { reserveHuntHabitatAssetsV1, reserveHuntHabitatLinkDirectionV2 } from "./ReserveHuntHabitatLayerV1";
import ReserveHuntCanopyOverlayV1 from "./ReserveHuntCanopyOverlayV1";
import ReserveHuntDeploymentSceneV1, { RESERVE_DEPLOYMENT_CARGO_ART_V1 } from "./ReserveHuntDeploymentSceneV1";
import ReserveHuntActorArtV5, { type ReserveHuntActorArtPropsV5 } from "./ReserveHuntActorArtV5";
import { reserveHuntRequiredAssetSourcesV9 } from "./systems/reserveHuntRequiredAssetsV9";
import { reserveIslesNativeWorldSizeV9 } from "./systems/reserveIslesNativeArtV9";
import { observeReserveOriginalFaunaActionsV7, reserveOriginalFaunaFieldActionV7 } from "./systems/reserveOriginalFaunaActionTimelineV7";
import { reserveOriginalFaunaActionsV7 } from "./systems/reserveOriginalFaunaActionsV7";
import { useMenuGamepad } from "./useMenuGamepad";
import { useReserveHuntDeploymentAudioV1 } from "./useReserveHuntDeploymentAudioV1";
import { HUNTER_RIG_CANVAS, type HunterRigPose } from "./hunterRig";
import { shipForId, shipProfileAssetPath } from "./shipCatalogue";
import type { ExpeditionMemberId } from "./systems/planetInsertion";
import { reserveHuntPlayerPresentationV1, reserveHuntAcolytePresentationV1, reserveHuntEquipmentReadoutV1 } from "./systems/reserveHuntPresentationV1";
import ReserveHuntEquipmentManifestV1 from "./ReserveHuntEquipmentManifestV1";
import { normalizeHuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import { RESERVE_HUNT_ACTIONS_V3 as ACTIONS, createReserveHuntGamepadV3, reserveHuntControlPromptV3,
  type ReserveHuntHeldControlV3 as HeldAction, type ReserveHuntInputModalityV3 } from "./systems/reserveHuntControlsV3";
import { reserveHuntSupportArtV7 as supportArt } from "./systems/reserveHuntSupportArtV7";
import { reservePreyV1, reservePreyLabelV1, type ReserveTransportV1 } from "./systems/reserveHuntCatalogueV1";
import { stepReserveHuntField, RESERVE_HUNT_HZ_V1, type ReserveHuntInputV1, type ReserveHuntFieldV1 as FieldState, type ReserveFieldSupportV1 } from "./systems/reserveHuntSimulationV1";
import { RESERVE_HYBRID_PHYSICS_V2, reserveHuntAttackReadoutV2, reserveHuntCanCaptureV2, skipReserveHuntDeploymentV1, type ReserveHuntAttackReadoutV2, type ReserveSquadOrderV2 } from "./systems/reserveHuntSimulationV2";
import { reserveHuntDeploymentActiveV1, reserveHuntDeploymentReadoutV1 } from "./systems/reserveHuntDeploymentV1";
import { reserveHuntPreyDimensionsV3, reserveHuntSupportDimensionsV3 } from "./systems/reserveHuntVisualScaleV3";
import { reserveOriginalIdV3 } from "./systems/reserveHuntExpanseV3";
import { reserveHuntTacticalContactsV1, reserveHuntTacticalFeedbackV1, type ReserveTacticalAttackKindV1 } from "./systems/reserveHuntTacticsV1";
import { reserveHuntHabitatReadoutV1, reserveHuntActorCoverV1 } from "./systems/reserveHuntHabitatV1";
import { reserveHuntHabitatSceneForRulesV1 } from "./systems/reserveHuntHabitatWorldsV2";
import { reserveHuntDiveReadoutV1, reserveHuntDiveFeedbackV1 } from "./systems/reserveHuntCanopyV1";
import { reserveHuntRescueReadoutV1, reserveHuntSupportEvacuatingV1, RESERVE_SUPPORT_RESCUE_RULES_V1 } from "./systems/reserveHuntRescueV1";
import { reserveHuntReturnReadoutV1, type ReserveReturnIndividualV1 } from "./systems/reserveHuntReturnReadoutV1";
import { reserveHuntWorldV2, reserveHuntSceneV2, reserveSceneProjectV2, reserveSceneBoundsV2, reserveSceneRouteV2,
  type ReserveHuntSceneV2, type ReserveHuntWorldV2, type ReserveRectV2, type ReservePointV2 } from "./systems/reserveHuntWorldsV2";
import type { ReserveHuntCommandV1 } from "./systems/reserveHuntV1";
import type { SceneAudioPort, SceneAudioSound } from "./systems/sceneAudio";
import styles from "./ReserveHuntFieldV2.module.css";

export interface ReserveHuntFieldPropsV2 extends ReserveHuntFieldPropsV1 {
  createSceneAudio?(): SceneAudioPort | null;
  /** /dev owns disposable memory and must not promise a saved campaign on exit. */
  temporary?: boolean;
}
const PULSED_ACTIONS = (Object.keys(ACTIONS) as (keyof typeof ACTIONS)[]).filter((action): action is HeldAction => action !== "pause" && action !== "order");
/** Preserve presses shorter than one physics tick. Each new press gets a true
 * frame and, when needed, a false frame before the next press. Held controls
 * remain continuous for capture; cancellation discards only unconsumed intent.
 * This buffer belongs to input, never to the campaign save. */
export function createReserveHuntControlPulseV2(previouslyHeld: Iterable<HeldAction> = []) {
  const pending = new Map<HeldAction, number>();
  let previous = new Set<HeldAction>(previouslyHeld);
  return {
    press(action: HeldAction) { pending.set(action, Math.min(4, (pending.get(action) ?? 0) + 1)); },
    cancel(action: HeldAction) { pending.delete(action); },
    // Keep the last delivered frame so a fresh press after pause still receives
    // its release edge if the last saved physics input was held.
    clear() { pending.clear(); },
    sample(held: ReadonlySet<HeldAction>): Set<HeldAction> {
      const next = new Set<HeldAction>();
      for (const action of PULSED_ACTIONS) {
        const count = pending.get(action) ?? 0;
        if (count > 0) {
          if (!previous.has(action)) { next.add(action); if (count > 1) pending.set(action, count - 1); else pending.delete(action); }
        } else if (held.has(action)) next.add(action);
      }
      previous = next;
      return next;
    },
  };
}
export function consumeReserveHuntDivePressV2(queue: ("stun" | "lethal")[], previousDive: boolean, chord?: "stun" | "lethal") {
  // The writer's recorded edge wins after reload as well as within a frame.
  // Only a new click needs a forced release: a held chord stays held and may
  // never turn into a normal shot while its dive request is unavailable.
  const requested = queue.length > 0 || !!chord;
  const dive = previousDive && queue.length > 0 ? undefined : queue.shift() ?? chord;
  return { requested, dive };
}
const MODE = { isometric: "TRAQUE ISOMÉTRIQUE", side: "PASSAGE VERTICAL", belt: "COMBAT EN PROFONDEUR" } as const;
// Same immutable atlas and source rectangles as homeworldLandscapeV75. A native
// 418×627 cell tiles at 260×390 ground units before the single scene projection.
const NATIVE_FLOOR_SRC = "/game/homeworld/v75/landscape-ground-materials-native.png";
const PLATFORM_SUPPORT_ART = {
  jungle: { src: "/game/assets/v19/biome-decor/jungle/clm/clm-buttress-trunk-01-straight.webp", width: 307, height: 768 },
  desert: { src: "/game/assets/v19/biome-decor/desert/clm/clm-canyon-rock-face-01-straight.webp", width: 361, height: 768 },
  ice: { src: "/game/assets/v19/biome-decor/ice/clm/clm-crystal-column-01-straight.webp", width: 247, height: 768 },
} as const;
const FLOOR_CROP = { jungle: { x: 836, y: 0 }, desert: { x: 418, y: 0 }, ice: { x: 0, y: 627 } } as const;
const ORDER: Record<ReserveSquadOrderV2, string> = { follow: "Me suivre", hold: "Tenir la position", track: "Traquer les proies" };
const ORDERS: readonly ReserveSquadOrderV2[] = ["follow", "hold", "track"];
const PLAYER_RIG_SIZE = 132;
const PLAYER_RIG_HEIGHT = PLAYER_RIG_SIZE * HUNTER_RIG_CANVAS.height / HUNTER_RIG_CANVAS.width;
const done = (field: FieldState) => field.phase === "returned" || field.phase === "incapacitated";
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const timeLabel = (ticks: number) => `${Math.floor(Math.max(0, ticks) / 1800)}:${String(Math.floor(Math.max(0, ticks) / 30) % 60).padStart(2, "0")}`;
const distance = (a: ReservePointV2, b: ReservePointV2) => Math.hypot(a.x - b.x, a.y - b.y);
const CUES: Record<"hit" | "miss" | "scan" | "capture" | "portal" | "hurt" | "warning", SceneAudioSound> = {
  hit: { tones: [{ frequency: 95, endFrequency: 43, duration: .12, gain: .09, type: "triangle" }], noises: [{ duration: .08, gain: .07, filterFrequency: 1500, endFilterFrequency: 350 }] },
  miss: { noises: [{ duration: .1, gain: .025, filterFrequency: 900, endFilterFrequency: 220 }] },
  scan: { tones: [{ frequency: 390, endFrequency: 780, duration: .18, gain: .025 }, { frequency: 990, duration: .08, delay: .17, gain: .018 }] },
  capture: { tones: [{ frequency: 170, endFrequency: 340, duration: .25, gain: .035 }, { frequency: 510, duration: .2, delay: .18, gain: .025 }] },
  portal: { tones: [{ frequency: 74, endFrequency: 110, duration: .3, gain: .03 }], noises: [{ duration: .32, gain: .018, filterFrequency: 800, endFilterFrequency: 230 }] },
  warning: { tones: [{ frequency: 640, endFrequency: 470, duration: .09, gain: .025 }, { frequency: 470, duration: .09, delay: .11, gain: .02 }] },
  hurt: { tones: [{ frequency: 64, endFrequency: 31, duration: .15, gain: .08, type: "triangle" }] },
};

const ENEMY_ATTACK: Record<ReserveTacticalAttackKindV1, string> = { shot: "Tir imminent", burst: "Rafale imminente", charge: "Charge imminente", slam: "Frappe lourde", net: "Filet en préparation", blade: "Assaut aux lames" };
const ENEMY_INTENT = { unaware: "Non alerté", alert: "En alerte", investigate: "Inspecte une piste", search: "Te recherche", engage: "Au contact", retreat: "Se replie", windup: "Prépare une attaque", recover: "Se reprend" } as const;
function attackReadoutLabel(readout: ReserveHuntAttackReadoutV2): string {
  switch (readout.reason) {
    case "ready": return readout.kind === "stun" ? "Neutralisation à portée" : readout.range > 150 ? "Tir dégagé" : "Frappe à portée";
    case "range": return "Rapproche-toi de la proie";
    case "depth": return "Rejoins sa ligne de combat";
    case "height": return "Rejoins son niveau";
    case "blocked": return "Un obstacle coupe la ligne";
    case "facing": return "Tourne-toi vers la proie";
    case "cooldown": return `Récupération · ${(Math.ceil(readout.cooldownTicks / 3) / 10).toFixed(1)} s`;
    case "equipment": return "Aucune arme pour cette attaque";
    case "transition": return "Prise de position";
    case "traversal": return "Appui en cours · attends la fin du mouvement";
    case "dodging": return "Esquive en cours";
    case "phase": return "Action indisponible pendant cette phase";
    default: return "Aucun contact perçu";
  }
}
function diveReadoutLabel(readout: ReturnType<typeof reserveHuntDiveReadoutV1>): string {
  if (readout.phase === "windup") return "Point engagé · mise en appui";
  if (readout.phase === "dive") return "Descente vers le point engagé";
  if (readout.phase === "recover") return "Réception · reprise d’appui";
  switch (readout.reason) {
    case "ready": return `Réception dégagée · ${readout.energyCost} énergie`;
    case "energy": return `Énergie insuffisante · ${readout.energyCost} requise`;
    case "equipment": return "Ce paquetage ne permet pas une chute létale";
    case "snared": return "Libère-toi du filet avant de plonger";
    case "range": return "La proie est trop éloignée de cette branche";
    case "depth": return "La proie est sur un autre plan";
    case "height": return "Cette cible n’est pas sous ton appui";
    case "blocked": return "Un obstacle coupe la descente";
    case "landing": return "Aucun appui sûr au point de réception";
    case "cooldown": return "Attends la fin de ta récupération";
    case "transition": return "Prise de position";
    case "traversal": return "Rejoins d’abord une branche stable";
    case "perch": return "Rejoins une branche pour préparer l’embuscade";
    default: return "Aucune proie visible pour cette embuscade";
  }
}
function rescueReadoutLabel(readout: ReturnType<typeof reserveHuntRescueReadoutV1>): string {
  switch (readout.reason) {
    case "ready": return readout.progress > 0 ? "Stabilisation en cours · garde l’appui" : "Maintiens Interagir pour stabiliser le blessé";
    case "mounted": return "Descends de la monture pour porter secours";
    case "level": return "Rejoins le blessé sur le même appui";
    case "blocked": return "Contourne l’obstacle pour rejoindre le blessé";
    case "snared": return "Romps le filet avant de porter secours";
    case "cooldown": return "Attends la fin du geste avant de soigner";
    case "traversal": return "Reprends un appui stable auprès du blessé";
    case "dodging": return "Termine l’esquive avant de porter secours";
    default: return "Rejoins le compagnon à terre";
  }
}
function ReturnDossier({ field, mode, interactPrompt, inactive = false }: {
  field: FieldState; mode: "field" | "pause"; interactPrompt: string; inactive?: boolean;
}) {
  const returnView = reserveHuntReturnReadoutV1(field), recalling = field.phase === "extraction";
  const names = (individuals: ReserveReturnIndividualV1[], risk = false) => individuals.map((individual, index) => <span key={individual.id}>
    {index > 0 ? " · " : ""}<strong data-return-risk-id={risk ? individual.id : undefined} data-return-individual-id={individual.id}>{individual.name}</strong>
  </span>);
  return <section className={styles.returnDossier} data-reserve-return-review={mode} data-return-risk-present={returnView.hasRisk}
    data-return-phase={field.phase} id={`reserve-return-${mode}`} aria-labelledby={`reserve-return-heading-${mode}`} inert={inactive}>
    <header className={styles.returnHeading}><div><h4 id={`reserve-return-heading-${mode}`}>{recalling ? "Rappel du groupe en cours" : "Avant l’embarquement"}</h4>
      <p>{returnView.securedPrey.length} en stase · {returnView.unsecuredPrey.length} hors stase{returnView.escapedPrey.length ? ` · ${returnView.escapedPrey.length} déjà évadée(s)` : ""}</p></div>
      {mode === "field" && !recalling && <div className={styles.returnProgress}><span>Embarquement · {interactPrompt}</span>
        <progress value={field.extractionTicks} max={45} aria-label="Embarquement au vaisseau" data-reserve-return-progress={field.extractionTicks} /></div>}
    </header>
    <div className={styles.returnRows} role="group" tabIndex={mode === "field" ? 0 : undefined} aria-label="Situation des individus au retour"
      onKeyDown={event => { if (["ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(event.key)) event.stopPropagation(); }}>
      {returnView.downAcolytes.length > 0 && <p className={styles.returnWarning} data-return-risk="acolytes">{names(returnView.downAcolytes, true)} · à terre.
        {recalling ? " Aucun rapatriement confirmé : statut « manquant » au bilan." : returnView.rescueEnabled
          ? " Sans secours avant l’embarquement : statut « manquant » au retour." : " Impossible de rejoindre la navette : statut « manquant » au retour."}</p>}
      {returnView.unsecuredPrey.length > 0 && <p className={styles.returnWarning} data-return-risk="prey">{names(returnView.unsecuredPrey, true)} · hors stase.
        {returnView.unsecuredPrey.length === 1 ? " Cette proie sera inscrite comme évadée au retour." : " Ces proies seront inscrites comme évadées au retour."}</p>}
      {returnView.downCompanions.length > 0 && <p className={styles.returnWarning} data-return-risk="companions">{names(returnView.downCompanions, true)} · à terre. Les blessures restent consignées au retour.</p>}
      {returnView.recalledSupports.length > 0 && <p data-return-group="recall">{names(returnView.recalledSupports)} · retour à la navette par le terrain {recalling ? "en cours" : "lors du rappel"}.</p>}
      {returnView.evacuatingSupports.length > 0 && <p data-return-group="evacuating">{names(returnView.evacuatingSupports)} · en évacuation après secours. L’arrivée à bord reste à confirmer.</p>}
      {returnView.aboardSupports.length > 0 && <p data-return-group="aboard">Déjà à bord : {names(returnView.aboardSupports)}.</p>}
      {mode === "pause" && returnView.securedPrey.length > 0 && <p data-return-group="stasis">En stase : {names(returnView.securedPrey)}.</p>}
      {mode === "pause" && returnView.escapedPrey.length > 0 && <p data-return-group="escaped">Évasions déjà constatées : {names(returnView.escapedPrey)}.</p>}
      {mode === "pause" && returnView.undeployedPrey.length > 0 && <p data-return-group="undeployed-prey">Caissons non déployés : {names(returnView.undeployedPrey)}.</p>}
      {mode === "pause" && returnView.undeployedSupports.length > 0 && <p data-return-group="undeployed-supports">Dépose non engagée : {names(returnView.undeployedSupports)}.</p>}
      {!returnView.hasRisk && !returnView.recalledSupports.length && !returnView.evacuatingSupports.length && !returnView.aboardSupports.length && <p>Aucun compagnon en attente sur le terrain.</p>}
    </div>
    <p className={styles.returnInstruction}>{recalling ? "Tu es à bord. Le rappel attend l’arrivée du groupe par ses passages habituels."
      : mode === "field" ? `Relâche ${interactPrompt} avant la fin de la jauge pour rester sur le terrain${returnView.rescueEnabled && (returnView.downAcolytes.length || returnView.downCompanions.length) ? " et porter secours" : ""}.`
      : "À la navette, maintenir Interagir engage l’embarquement. Le relâcher avant la fin du geste permet de rester sur le terrain."}</p>
  </section>;
}
function FieldArt({ pose = 'idle', tick = 0, facing = 1, ...props }:
  Omit<ReserveHuntActorArtPropsV5, 'pose' | 'tick' | 'facing'> & Partial<Pick<ReserveHuntActorArtPropsV5, 'pose' | 'tick' | 'facing'>>) {
  return <ReserveHuntActorArtV5 {...props} pose={pose} tick={tick} facing={facing}
    className={props.art.kind === 'sheet' || props.art.nativeFrame ? styles.sheet : styles.still} />;
}
function DropDevice({ transport, visible }: { transport: ReserveTransportV1; visible: boolean }) {
  if (!visible) return null;
  return <svg className={styles.dropDevice} viewBox="0 0 180 170" aria-hidden="true" data-reserve-drop={transport}>
    {transport === "parachute" ? <>
      <path d="M12 48C20-7 160-7 168 48Q145 37 128 48Q108 36 90 48Q70 36 52 48Q30 37 12 48Z" fill="#68795bdd" stroke="#c5c6a1" />
      <path d="M12 48 78 144M52 48 82 144M128 48 98 144M168 48 102 144M52 48Q57 3 90 6Q123 3 128 48" fill="none" stroke="#c5c6a1" />
      <path d="m76 142 6 19m22-19-6 19M80 152h20" fill="none" stroke="#2d3025" strokeWidth="6" />
    </> : <>
      <path d={transport === "heavy" ? "M15 107 34 49H146L165 107V155H15Z" : "M55 22 90 6 125 22 142 143 122 163H58L38 143Z"} fill="#182726dd" stroke="#819688" strokeWidth="3" />
      <path d="M65 36h50M57 132h66M45 151v14m90-14v14" fill="none" stroke="#d5ab66" strokeWidth="3" />
      <path d="m43 165 5-12 5 12m75 0 5-12 5 12" stroke="#75c8b9" fill="none" />
    </>}
  </svg>;
}
function rectPoints(scene: ReserveHuntSceneV2, rect: ReserveRectV2, z = 0) {
  return [{ x: rect.x, y: rect.y }, { x: rect.x + rect.width, y: rect.y },
    { x: rect.x + rect.width, y: rect.y + rect.height }, { x: rect.x, y: rect.y + rect.height }]
    .map(point => reserveSceneProjectV2(scene, point, z)).map(point => `${point.x},${point.y}`).join(" ");
}

/** Floor projection and visible collision ledges use the same authoring units as
 * the simulation. Native props add silhouettes; their alpha is not collision. */
function SceneGround({ scene }: { scene: ReserveHuntSceneV2 }) {
  const bounds = reserveSceneBoundsV2(scene), pattern = `reserve-floor-${scene.id}`;
  const floor = reserveSceneProjectV2(scene, { x: 0, y: scene.height / 2 }).y;
  const crop = reserveOriginalIdV3(scene.worldId) === "khar-duun" ? FLOOR_CROP.desert : reserveOriginalIdV3(scene.worldId) === "iskhel" ? FLOOR_CROP.ice : FLOOR_CROP.jungle;
  const groundOrigin = reserveSceneProjectV2(scene, { x: 0, y: 0 });
  const groundCenter = reserveSceneProjectV2(scene, { x: scene.width / 2, y: scene.height / 2 });
  const textureTransform = scene.mode === "isometric" ? `matrix(.72 .36 -.72 .36 ${groundOrigin.x} ${groundOrigin.y})`
    : scene.mode === "belt" ? `matrix(1 0 0 .48 ${groundOrigin.x} ${groundOrigin.y})` : undefined;
  const sections: { x: number; end: number }[] = [];
  let start = 0;
  for (const gap of [...scene.gaps].sort((a, b) => a.x - b.x)) { sections.push({ x: start, end: gap.x }); start = gap.x + gap.width; }
  sections.push({ x: start, end: scene.width });
  return <svg className={styles.ground} viewBox={`0 0 ${bounds.width} ${bounds.height}`} width={bounds.width} height={bounds.height} aria-hidden="true" data-terrain-mode={scene.mode}>
    <defs>
      <pattern id={pattern} width="260" height="390" patternUnits="userSpaceOnUse" patternTransform={textureTransform}>
        <svg x="0" y="0" width="260" height="390" viewBox={`${crop.x} ${crop.y} 418 627`} preserveAspectRatio="none" overflow="hidden">
          <image href={NATIVE_FLOOR_SRC} x="0" y="0" width="1254" height="1254" />
        </svg>
      </pattern>
      <radialGradient id={`${pattern}-fade`}><stop offset=".58" stopColor="white" /><stop offset=".8" stopColor="white" stopOpacity=".88" /><stop offset="1" stopColor="white" stopOpacity="0" /></radialGradient>
      <mask id={`${pattern}-natural-edge`} maskUnits="userSpaceOnUse" x="-800" y="-600" width={bounds.width + 1600} height={bounds.height + 1200}>
        <ellipse cx={groundCenter.x} cy={groundCenter.y} rx={bounds.width * .83} ry={bounds.height * .9} fill={`url(#${pattern}-fade)`} />
      </mask>
      <linearGradient id={`${pattern}-depth`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={scene.groundColor} /><stop offset="1" stopColor="#07110f" /></linearGradient>
      <pattern id={`${pattern}-hazard`} width="20" height="20" patternUnits="userSpaceOnUse"><path d="m-4 4 24 24m-4-24 24 24" stroke="#d3a668" strokeOpacity=".24" strokeWidth="4" /></pattern>
    </defs>
    {scene.mode === "side" ? <>
      {sections.map(section => <g key={section.x}><rect x={140 + section.x} y={floor} width={section.end - section.x} height={bounds.height - floor} fill={`url(#${pattern}-depth)`} /><rect x={140 + section.x} y={floor} width={section.end - section.x} height={bounds.height - floor} fill={`url(#${pattern})`} /><path d={`M${140 + section.x} ${floor}h${section.end - section.x}`} stroke="#9ca07a" strokeWidth="3" /></g>)}
      {scene.gaps.map(gap => <g key={gap.id} data-reserve-gap={gap.id}><path d={`M${140 + gap.x} ${floor}v${Math.min(gap.depth, 150)}m${gap.width} 0v-${Math.min(gap.depth, 150)}`} stroke="#647061" strokeWidth="2" /><rect x={140 + gap.x + 3} y={floor + 4} width={gap.width - 6} height="160" fill="#020807" /><path d={`m${140 + gap.x - 6} ${floor - 9} 9 0m${gap.width - 6} 0h9`} stroke="#c6a86e" strokeWidth="4" /></g>)}
      {scene.platforms.map(platform => <g key={platform.id} data-reserve-platform={platform.id}><rect x={140 + platform.x} y={floor - platform.z} width={platform.width} height="9" rx="3" fill="#91a18a" fillOpacity=".55" /><path d={`M${140 + platform.x} ${floor - platform.z}h${platform.width}`} stroke="#e1d7ad" strokeOpacity=".8" strokeWidth="2" /></g>)}
    </> : <>
      <g mask={scene.mode === "isometric" ? `url(#${pattern}-natural-edge)` : undefined}>
        <polygon points={rectPoints(scene, { x: -800, y: scene.mode === "isometric" ? -800 : 0, width: scene.width + 1600, height: scene.height + 1600 })} fill={scene.groundColor} />
        <polygon points={rectPoints(scene, { x: -800, y: scene.mode === "isometric" ? -800 : 0, width: scene.width + 1600, height: scene.height + 1600 })} fill={`url(#${pattern})`} opacity={reserveOriginalIdV3(scene.worldId) === "iskhel" ? .58 : .72} />
        <polygon points={rectPoints(scene, { x: -800, y: scene.mode === "isometric" ? -800 : 0, width: scene.width + 1600, height: scene.height + 1600 })} fill="#12231b" opacity={reserveOriginalIdV3(scene.worldId) === "khar-duun" ? .1 : .22} />
      </g>
      {scene.surfaces.map(surface => <polygon key={surface.id} points={rectPoints(scene, surface)} fill={surface.kind === "water" || surface.kind === "ice" ? "#88bbb2" : surface.kind === "sand" ? "#b3a17d" : "#687c4e"} fillOpacity=".12" stroke="#b0c1a8" strokeOpacity=".12" />)}
      {scene.obstacles.map(obstacle => <polygon key={obstacle.id} points={rectPoints(scene, obstacle)} fill="#000" fillOpacity=".3" stroke="#9da58b" strokeOpacity=".16" data-reserve-obstacle={obstacle.id} />)}
    </>}
    {scene.hazards.map(hazard => scene.mode === "side" ? <rect key={hazard.id} x={140 + hazard.x} y={floor - 5} width={hazard.width} height="18" fill={`url(#${pattern}-hazard)`} stroke="#c39b67" strokeOpacity=".5" /> : <polygon key={hazard.id} points={rectPoints(scene, hazard)} fill={`url(#${pattern}-hazard)`} stroke="#c39b67" strokeOpacity=".5" />)}
  </svg>;
}
function labelPositions(scene: ReserveHuntSceneV2, entries: { id: string; point: ReservePointV2; z: number; text: string; offset: number }[]) {
  const placed: { x: number; y: number; width: number }[] = [];
  const positions: Record<string, CSSProperties> = {};
  for (const entry of entries) {
    const foot = reserveSceneProjectV2(scene, entry.point), width = Math.min(240, Math.max(75, entry.text.length * 5.7 + 16));
    let chosen = { x: foot.x, y: foot.y - entry.z + entry.offset, width };
    search: for (const row of [0, 23, 46, -135, -158]) {
      for (const column of [0, -115, 115]) {
        const candidate = { x: foot.x + column, y: foot.y - entry.z + entry.offset + row, width };
        if (!placed.some(other => Math.abs(candidate.x - other.x) < (candidate.width + other.width) / 2 + 5 && Math.abs(candidate.y - other.y) < 21)) { chosen = candidate; break search; }
      }
    }
    placed.push(chosen); positions[entry.id] = { left: chosen.x - foot.x, top: chosen.y - foot.y };
  }
  return positions;
}
function RouteMap({ world, scene, visited }: { world: ReserveHuntWorldV2; scene: ReserveHuntSceneV2; visited: string[] }) {
  const minX = Math.min(...world.scenes.map(item => item.map.x)), maxX = Math.max(...world.scenes.map(item => item.map.x));
  const minY = Math.min(...world.scenes.map(item => item.map.y)), maxY = Math.max(...world.scenes.map(item => item.map.y));
  const at = (item: ReserveHuntSceneV2) => ({ x: 17 + (item.map.x - minX) / Math.max(1, maxX - minX) * 146, y: 14 + (item.map.y - minY) / Math.max(1, maxY - minY) * 78 });
  return <aside className={styles.routeMap} aria-label={`Territoire de ${world.name}. ${visited.length} secteurs reconnus sur ${world.scenes.length}.`}>
    <span>TERRITOIRE <b>{visited.length}/{world.scenes.length}</b></span>
    <svg viewBox="0 0 180 110" role="img" aria-label="Liaisons physiques entre secteurs, position du chasseur et retour au vaisseau">
      {world.scenes.flatMap(item => item.portals.filter(portal => item.id < portal.targetSceneId).map(portal => {
        const a = at(item), b = at(world.scenes.find(candidate => candidate.id === portal.targetSceneId)!);
        return <path key={portal.id} d={`M${a.x} ${a.y}L${b.x} ${b.y}`} fill="none" stroke={item.id === scene.id || portal.targetSceneId === scene.id ? "#b8cdb2" : "#4f6559"} strokeWidth="1.5" strokeDasharray={portal.clearance === "footOnly" ? "3 3" : undefined} />;
      }))}
      {world.scenes.map(item => { const point = at(item), current = item.id === scene.id, known = visited.includes(item.id);
        return <g key={item.id} transform={`translate(${point.x},${point.y})`}><title>{`${item.name} · ${MODE[item.mode]}${current ? " · position actuelle" : ""}`}</title>
          {current && <circle r="10" fill="#b7d4a9" fillOpacity=".12" stroke="#d1dea5" strokeWidth="1" />}
          {item.mode === "isometric" ? <path d="m0-5 6 5-6 5-6-5Z" fill={current ? "#e2d4a4" : known ? "#a5bea0" : "#233c31"} stroke="#a0b59b" /> : item.mode === "side" ? <path d="M-6 3H6V-3H0V0H-6Z" fill={known ? "#a6b0bd" : "#26343d"} stroke="#a1b1b8" /> : <rect x="-5" y="-4" width="10" height="8" fill={known ? "#c2a077" : "#40382b"} stroke="#c0a57b" />}
          {item.id === world.entrySceneId && <text x="0" y="17" textAnchor="middle" fill="#b8d5c6" fontSize="7">RETOUR</text>}
        </g>;
      })}
    </svg>
  </aside>;
}

/** One canonical input stream drives every camera. Prediction and campaign replay
 * call the same pure controller; retries retain their exact batch and command ID. */
export default function ReserveHuntFieldV2(props: ReserveHuntFieldPropsV2) {
  const clinical = useMemo(() => playerProstheticsVisualV1(props.save.prostheticsV1, props.save.createdAt),
    [props.save.prostheticsV1, props.save.createdAt]);
  const [initial] = useState(() => props.save.reserveHuntV1!.active!);
  const createSceneAudio = props.createSceneAudio;
  const latest = useRef(props), field = useRef(initial), durable = useRef(initial);
  const revision = useRef(props.save.reserveHuntV1!.revision), frames = useRef<ReserveHuntInputV1[]>([]);
  const pending = useRef<ReserveHuntCommandV1 | null>(null), pausedRef = useRef(true), audio = useRef<SceneAudioPort | null>(null);
  const deploymentStarted = useRef(false);
  const keys = useRef(new Set<string>()), held = useRef(new Set<HeldAction>()), blocked = useRef(new Set<string>());
  const savedEdges: Partial<Record<HeldAction, boolean>> = { interact: initial.hybrid!.player.previousInteract,
    jump: initial.hybrid!.player.previousJump, dodge: initial.hybrid!.player.previousDodge, scan: initial.hybrid!.player.previousScan,
    cloak: initial.player.previousCloak, mount: initial.player.previousMount };
  const controlPulses = useRef(createReserveHuntControlPulseV2(PULSED_ACTIONS.filter(action => savedEdges[action])));
  const gamepad = useRef(createReserveHuntGamepadV3());
  const divePresses = useRef<("stun" | "lethal")[]>([]);
  // Preserve distinct press events even when their releases fall between two
  // simulation ticks. This bounded UI queue never enters campaign state.
  const orderPresses = useRef(0);
  const enqueueOrder = useCallback(() => { orderPresses.current = Math.min(8, orderPresses.current + 1); }, []);
  const viewRef = useRef<HTMLDivElement>(null), firstButton = useRef<HTMLButtonElement>(null), pauseRef = useRef<HTMLDivElement>(null);
  const targetHudRef = useRef<HTMLDivElement>(null), tacticalHudRef = useRef<HTMLDivElement>(null), hintRef = useRef<HTMLDivElement>(null);
  const [snapshot, setSnapshot] = useState(initial), [paused, setPaused] = useState(true), [failure, setFailure] = useState("");
  // Visual observations follow every canonical step, including steps React
  // batches into one render. They never enter replay commands or the save.
  const [faunaTimeline, setFaunaTimeline] = useState(() => observeReserveOriginalFaunaActionsV7(null, initial));
  const faunaTimelineRef = useRef(faunaTimeline);
  const [viewport, setViewport] = useState({ width: 1200, height: 560 }), [actorSpeeds, setActorSpeeds] = useState<Record<string, number>>({});
  const [diveHudInsets, setDiveHudInsets] = useState({ top: 0, bottom: 0, tacticalTop: 0, tacticalHeight: 0 });
  const [hurtTick, setHurtTick] = useState(-100);
  const [inputModality, setInputModality] = useState<ReserveHuntInputModalityV3>("keyboard");
  const [attackIntent, setAttackIntent] = useState<"stun" | "lethal">("stun");
  const [attackStyle, setAttackStyle] = useState<"auto" | "normal" | "dive">("auto");
  const [pauseTab, setPauseTab] = useState<"hunt" | "map">("hunt");
  const [destinationSceneId, setDestinationSceneId] = useState<string | null>(null);
  const [assetsReady, setAssetsReady] = useState(false), [assetError, setAssetError] = useState(""), [assetAttempt, setAssetAttempt] = useState(0);
  const terminal = done(snapshot);
  const deployment = reserveHuntDeploymentReadoutV1(snapshot);
  const deploymentAudio = useReserveHuntDeploymentAudioV1({ createSceneAudio, runId: snapshot.runId, tick: snapshot.tick, readout: deployment,
    paused: paused || !!props.externallyPaused || !!failure,
    enabled: props.save.settings.masterVolume > 0 && props.save.settings.effectsVolume > 0 });
  useEffect(() => { latest.current = props; }, [props]);
  useEffect(() => {
    const port = createSceneAudio?.() ?? null; audio.current = port;
    return () => { port?.dispose(); if (audio.current === port) audio.current = null; };
  }, [createSceneAudio]);
  const clear = useCallback(() => {
    for (const key of keys.current) blocked.current.add(key);
    keys.current.clear(); held.current.clear(); controlPulses.current.clear(); gamepad.current.suspend(); divePresses.current = []; orderPresses.current = 0; setActorSpeeds({});
  }, []);
  const flush = useCallback((): boolean => {
    if (!frames.current.length && !pending.current) return true;
    const current = latest.current;
    const command = pending.current ?? { type: "field-advance" as const, ownerCreatedAt: current.save.createdAt,
      expectedRevision: revision.current, commandId: `field-v2:${revision.current}:${durable.current.tick}`, frames: [...frames.current] };
    pending.current = command;
    const result = current.onCommand(command);
    if (!result.ok) { pausedRef.current = true; setPaused(true); setFailure(result.message); clear(); audio.current?.stop(); deploymentAudio.stop(); return false; }
    revision.current = command.expectedRevision + 1; durable.current = field.current;
    frames.current = []; pending.current = null; setFailure(""); return true;
  }, [clear, deploymentAudio]);
  const pause = useCallback(() => { pausedRef.current = true; setPaused(true); clear(); audio.current?.stop(); deploymentAudio.stop(); flush(); }, [clear, deploymentAudio, flush]);
  // Browsers can emit blur, hidden and pagehide for the same departure. Flush
  // once through the canonical writer; a refused command waits for the user's
  // explicit retry instead of being retried by a second lifecycle event.
  const suspend = useCallback(() => {
    pausedRef.current = true; setPaused(true); clear(); audio.current?.stop(); deploymentAudio.stop();
    if (!pending.current) flush();
  }, [clear, deploymentAudio, flush]);
  const resume = useCallback(() => {
    if (latest.current.externallyPaused || !assetsReady || assetError || done(field.current) || !flush()) return;
    clear(); audio.current?.unlock(); deploymentAudio.unlock(); pausedRef.current = false; setPaused(false); firstButton.current?.blur(); requestAnimationFrame(() => viewRef.current?.focus({ preventScroll: true }));
  }, [assetError, assetsReady, clear, deploymentAudio, flush]);
  const skipDeployment = useCallback(() => {
    if (pausedRef.current || latest.current.externallyPaused || !reserveHuntDeploymentActiveV1(field.current) || !flush()) return;
    // The same pure replay is used by the command reducer. Keep the candidate
    // and command together across quota refusal and readback reconciliation.
    clear(); audio.current?.stop(); deploymentAudio.stop();
    deploymentAudio.skip();
    const candidate = skipReserveHuntDeploymentV1(field.current);
    pending.current = { type: "deployment-skip", ownerCreatedAt: latest.current.save.createdAt,
      expectedRevision: revision.current, commandId: `deployment-skip:${revision.current}:${durable.current.tick}` };
    field.current = candidate;
    faunaTimelineRef.current = observeReserveOriginalFaunaActionsV7(faunaTimelineRef.current, candidate);
    setFaunaTimeline(faunaTimelineRef.current); setSnapshot(candidate);
    if (flush()) requestAnimationFrame(() => viewRef.current?.focus({ preventScroll: true }));
  }, [clear, deploymentAudio, flush]);
  useEffect(() => {
    // A confirmed new departure starts once its real art is available. Mid-air
    // reloads retain the existing explicit pause/retry path.
    if (deploymentStarted.current || initial.tick !== 0 || !initial.deploymentV1 || !assetsReady || assetError || props.externallyPaused || document.hidden || !document.hasFocus()) return;
    deploymentStarted.current = true; resume();
  }, [initial, assetsReady, assetError, props.externallyPaused, resume]);
  const exit = useCallback(() => {
    pausedRef.current = true; setPaused(true); clear(); audio.current?.stop(); deploymentAudio.stop();
    if (flush()) void latest.current.onExit();
  }, [clear, deploymentAudio, flush]);
  useImperativeHandle(props.exitRef, () => ({ saveAndExit: exit }), [exit]);
  const openMap = useCallback(() => { pause(); setPauseTab("map"); }, [pause]);
  const pauseBack = useCallback(() => { if (pauseTab === "map") setPauseTab("hunt"); else resume(); }, [pauseTab, resume]);
  const menuButtons = normalizeHuntAccessibilityV112(props.save.settings.huntAccessibility).gamepadButtons;
  const prompt = (action: keyof typeof ACTIONS) => reserveHuntControlPromptV3(action, inputModality, props.save.settings.controlBindings, menuButtons);
  useMenuGamepad(pauseRef, paused && !props.externallyPaused && !done(snapshot), `${initial.runId}:${pauseTab}`, pauseBack,
    { confirmButton: menuButtons.jump, backButton: menuButtons.interact });
  useEffect(() => {
    if (!paused || props.externallyPaused || terminal) return;
    const request = requestAnimationFrame(() => {
      if (!pauseRef.current?.contains(document.activeElement) || document.activeElement === pauseRef.current) (firstButton.current?.disabled ? pauseRef.current : firstButton.current)?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(request);
  }, [paused, props.externallyPaused, assetsReady, terminal]);
  const trapPauseFocus = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]),[tabindex="0"]')).filter(button => button.getClientRects().length > 0);
    if (!buttons.length) { event.preventDefault(); event.currentTarget.focus(); return; }
    const first = buttons[0], last = buttons[buttons.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === event.currentTarget)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };
  const navigatePauseTabs = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation();
    const next = event.key === "Home" ? "hunt" : event.key === "End" ? "map" : pauseTab === "hunt" ? "map" : "hunt";
    setPauseTab(next);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-pause-tab="${next}"]`)?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const element = viewRef.current; if (!element) return;
    const observer = new ResizeObserver(([entry]) => setViewport({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element); return () => observer.disconnect();
  }, []);
  useEffect(() => {
    let active = true;
    const world = reserveHuntWorldV2(initial.worldId)!;
    const sources = reserveHuntRequiredAssetSourcesV9({
      preyArt: initial.prey.map(prey => reservePreyV1(prey.definitionId)!.art),
      baseUrl: document.baseURI,
      observedSources: Array.from(viewRef.current?.querySelectorAll<HTMLImageElement>("img") ?? []).map(img => img.currentSrc || img.src),
      requiredSources: [NATIVE_FLOOR_SRC, shipProfileAssetPath(initial.shipId), ...world.scenes.flatMap(scene => [scene.background, ...scene.props.map(prop => prop.art)]),
      ...(initial.deploymentV1 ? [RESERVE_DEPLOYMENT_CARGO_ART_V1] : []),
      ...(initial.hybrid?.habitat ? reserveHuntHabitatAssetsV1(world, initial.hybrid.habitat.version) : []),
      PLATFORM_SUPPORT_ART[reserveOriginalIdV3(initial.worldId) === "khar-duun" ? "desert" : reserveOriginalIdV3(initial.worldId) === "iskhel" ? "ice" : "jungle"].src,
      ...initial.supports.map(actor => supportArt(actor, latest.current.save)?.src).filter((src): src is string => !!src)],
    });
    Promise.all(sources.map(src => new Promise<void>((resolve, reject) => {
      const image = new Image(); image.onload = () => image.naturalWidth ? resolve() : reject(new Error(src));
      image.onerror = () => reject(new Error(src)); image.src = src;
    }))).then(() => { if (active) setAssetsReady(true); }, () => {
      if (active) setAssetError(latest.current.temporary
        ? "Une ressource du territoire est indisponible. Le manifeste reste dans cet essai ; recharge les visuels pour reprendre."
        : "Une ressource du territoire est indisponible. Le manifeste reste sauvegardé ; recharge les visuels pour reprendre.");
    });
    return () => { active = false; };
  }, [initial, assetAttempt]);
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (latest.current.externallyPaused) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest("input,select,textarea,[contenteditable=true]")) return;
      setInputModality("keyboard");
      if (latest.current.save.settings.controlBindings[ACTIONS.pause].includes(event.code)) {
        event.preventDefault(); if (!event.repeat) { if (pausedRef.current) resume(); else pause(); } return;
      }
      if (target?.closest("button,a,summary")) return;
      if (Object.values(ACTIONS).some(action => latest.current.save.settings.controlBindings[action].includes(event.code))) {
        event.preventDefault();
        if (reserveHuntDeploymentActiveV1(field.current)) { blocked.current.add(event.code); keys.current.delete(event.code); return; }
        // A fresh press proves the old held gesture ended, even if its keyup was
        // delivered outside the window. Repeats cannot re-arm a transition.
        if (!event.repeat) {
          blocked.current.delete(event.code); keys.current.add(event.code);
          if (!pausedRef.current && latest.current.save.settings.controlBindings[ACTIONS.order].includes(event.code)) enqueueOrder();
          if (!pausedRef.current) for (const action of PULSED_ACTIONS) {
            if (latest.current.save.settings.controlBindings[ACTIONS[action]].includes(event.code)) controlPulses.current.press(action);
          }
          if (latest.current.save.settings.controlBindings[ACTIONS.lethal].includes(event.code)) setAttackIntent("lethal");
          else if (latest.current.save.settings.controlBindings[ACTIONS.stun].includes(event.code)) setAttackIntent("stun");
        }
      }
    };
    const up = (event: KeyboardEvent) => { keys.current.delete(event.code); blocked.current.delete(event.code); };
    const hidden = () => { if (document.hidden) suspend(); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up);
    window.addEventListener("blur", suspend); window.addEventListener("pagehide", suspend); document.addEventListener("visibilitychange", hidden);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up);
      window.removeEventListener("blur", suspend); window.removeEventListener("pagehide", suspend); document.removeEventListener("visibilitychange", hidden); };
  }, [enqueueOrder, pause, resume, suspend]);
  useEffect(() => {
    let raf = 0, previous = 0, accumulator = 0, lastHurtCue = -30;
    const tick = (time: number) => {
      raf = requestAnimationFrame(tick); const p = latest.current;
      if (p.externallyPaused && !pausedRef.current) suspend();
      let pad: Gamepad | null = null;
      try { pad = Array.from(navigator.getGamepads?.() ?? []).find(value => value?.connected && value.mapping === "standard") ?? null; } catch { /* Keyboard and touch stay available. */ }
      const map = normalizeHuntAccessibilityV112(p.save.settings.huntAccessibility).gamepadButtons;
      const advancing = !pausedRef.current && !p.externallyPaused && !document.hidden && document.hasFocus()
        && assetsReady && !assetError && !pending.current && !done(field.current);
      const acceptingGameplay = advancing && !reserveHuntDeploymentActiveV1(field.current);
      const sampledPad = gamepad.current.poll(pad, map, !!acceptingGameplay);
      if (sampledPad.activity && !p.externallyPaused && !document.hidden && document.hasFocus()) setInputModality("gamepad");
      if (sampledPad.changed) suspend();
      else if (!p.externallyPaused && !document.hidden && document.hasFocus() && sampledPad.pausePressed) {
        if (pausedRef.current) resume(); else pause();
      }
      const elapsed = previous ? Math.min(120, time - previous) : 0; previous = time;
      if (!advancing || sampledPad.changed || sampledPad.pausePressed || pausedRef.current) { accumulator = 0; return; }
      // Capture fronts on every RAF, including frames with no physics tick.
      // Held buttons remain continuous; the shared pulse buffer emits each
      // short press once and preserves the release between repeated presses.
      for (const action of sampledPad.pressed) {
        if (action === "order") enqueueOrder(); else controlPulses.current.press(action);
      }
      const has = (id: HeldAction) => held.current.has(id) || p.save.settings.controlBindings[ACTIONS[id]].some(key => keys.current.has(key));
      accumulator += elapsed;
      while (accumulator >= 1000 / RESERVE_HUNT_HZ_V1) {
        accumulator -= 1000 / RESERVE_HUNT_HZ_V1;
        const before = field.current, hybrid = before.hybrid!;
        const deploying = reserveHuntDeploymentActiveV1(before);
        const cycleOrder = !deploying && orderPresses.current > 0;
        if (orderPresses.current > 0) orderPresses.current -= 1;
        const physicallyHeld = new Set(deploying ? [] : PULSED_ACTIONS.filter(action => has(action) || sampledPad.held.has(action)));
        const pressed = controlPulses.current.sample(physicallyHeld);
        const left = pressed.has("left"), right = pressed.has("right"), up = pressed.has("up"), down = pressed.has("down"), interact = pressed.has("interact");
        const chordDive = hybrid.canopy && hybrid.habitat?.actors.player.perchId && down
          ? pressed.has("lethal") ? "lethal" as const : pressed.has("stun") ? "stun" as const : undefined : undefined;
        const { dive, requested: diveIntent } = hybrid.canopy
          ? consumeReserveHuntDivePressV2(divePresses.current, hybrid.canopy.previousDive, chordDive)
          : { dive: undefined, requested: false };
        const input: ReserveHuntInputV1 = deploying ? {} : { move: left === right ? 0 : left ? -1 : 1, moveY: up === down ? 0 : up ? -1 : 1,
          ...(diveIntent ? dive ? { dive } : {} : pressed.has("lethal") ? { attack: "lethal" as const } : pressed.has("stun") ? { attack: "stun" as const } : {}),
          jump: !diveIntent && pressed.has("jump"), dodge: !diveIntent && pressed.has("dodge"), scan: pressed.has("scan"),
          capture: interact, extract: interact, interact, cloak: pressed.has("cloak"), mount: pressed.has("mount"),
          ...(hybrid.rescue ? { rescue: interact } : {}),
          ...(cycleOrder ? { order: ORDERS[(ORDERS.indexOf(hybrid.order) + 1) % ORDERS.length] } : {}) };
        if (input.attack) { setAttackIntent(input.attack); setAttackStyle("normal"); }
        if (input.dive) { setAttackIntent(input.dive); setAttackStyle("dive"); }
        field.current = stepReserveHuntField(before, input); frames.current.push(input);
        const after = field.current, next = after.hybrid!;
        faunaTimelineRef.current = observeReserveOriginalFaunaActionsV7(faunaTimelineRef.current, after);
        if (next.habitat?.actors.player.perchId && !hybrid.habitat?.actors.player.perchId) setAttackStyle("auto");
        if (after.prey.every(prey => ["captured", "dead", "escaped"].includes(prey.status)) && !before.prey.every(prey => ["captured", "dead", "escaped"].includes(prey.status))) setDestinationSceneId(null);
        const speeds: Record<string, number> = { player: distance(after.player, before.player) * 30 };
        for (const actor of after.supports) {
          const prior = before.supports.find(value => value.id === actor.id);
          speeds[actor.id] = prior && hybrid.actors[actor.id]?.sceneId === next.actors[actor.id]?.sceneId ? distance(actor, prior) * 30 : 0;
        }
        for (const actor of after.prey) {
          const prior = before.prey.find(value => value.id === actor.id);
          speeds[actor.id] = prior && hybrid.actors[actor.id]?.sceneId === next.actors[actor.id]?.sceneId ? distance(actor, prior) * 30 : 0;
        }
        setActorSpeeds(speeds);
        if (reserveHuntTacticalContactsV1(after).some(contact => contact.windup?.startedTick === after.tick)) audio.current?.play(CUES.warning);
        const diveImpact = reserveHuntDiveFeedbackV1(after);
        if (next.lastAttack?.tick === after.tick && next.lastAttack?.tick !== hybrid.lastAttack?.tick && diveImpact?.tick !== after.tick) audio.current?.play(CUES[next.lastAttack.targetId ? "hit" : "miss"]);
        if (diveImpact?.tick === after.tick) audio.current?.play(CUES[diveImpact.hit ? "hit" : "miss"]);
        if (after.player.hp < before.player.hp) {
          if (before.player.hp - after.player.hp >= 2) setHurtTick(after.tick);
          if (after.tick - lastHurtCue >= 15) { audio.current?.play(CUES.hurt); lastHurtCue = after.tick; }
        }
        if (next.scanUntil > hybrid.scanUntil) audio.current?.play(CUES.scan);
        if (after.prey.some(prey => prey.status === "captured" && before.prey.find(old => old.id === prey.id)?.status !== "captured")) audio.current?.play(CUES.capture);
        const changedScene = next.sceneId !== hybrid.sceneId;
        if (changedScene) { clear(); audio.current?.play(CUES.portal); accumulator = 0; }
        const deploymentFinished = deploying && !reserveHuntDeploymentActiveV1(after);
        if (deploymentFinished) { clear(); accumulator = 0; }
        if (frames.current.length >= 30 || changedScene || deploymentFinished || done(after)) {
          if (!flush() || done(after)) { pausedRef.current = true; setPaused(true); clear(); audio.current?.stop(); deploymentAudio.stop(); break; }
        }
        if (changedScene || deploymentFinished) break;
      }
      setFaunaTimeline(faunaTimelineRef.current); setSnapshot(field.current);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, [assetError, assetsReady, clear, deploymentAudio, enqueueOrder, flush, pause, resume, suspend]);

  const hold = (id: HeldAction, event: PointerEvent<HTMLButtonElement>) => {
    if (pausedRef.current || props.externallyPaused || reserveHuntDeploymentActiveV1(field.current)) return;
    setInputModality(event.pointerType === "touch" || event.pointerType === "pen" ? "touch" : "keyboard");
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
    if (id === "order") enqueueOrder(); else { held.current.add(id); controlPulses.current.press(id); }
    if (id === "stun" || id === "lethal") { setAttackIntent(id); setAttackStyle("normal"); }
  };
  const release = (id: HeldAction) => held.current.delete(id);
  const cancel = (id: HeldAction) => { held.current.delete(id); controlPulses.current.cancel(id); };
  const hybrid = snapshot.hybrid!, world = reserveHuntWorldV2(snapshot.worldId)!, scene = reserveHuntSceneV2(snapshot.worldId, hybrid.sceneId)!;
  const deploymentScene = reserveHuntSceneV2(snapshot.worldId, deployment.focusSceneId) ?? scene;
  const worn = reserveHuntPlayerPresentationV1(snapshot, props.save), kit = reserveHuntEquipmentReadoutV1(snapshot, worn.appearance);
  const player = snapshot.player, standard = kit.standard, scanning = snapshot.tick < hybrid.scanUntil;
  const habitat = reserveHuntHabitatReadoutV1(snapshot);
  const expandedHabitat = hybrid.habitat?.version === 3;
  const habitatScene = hybrid.habitat && reserveHuntHabitatSceneForRulesV1(scene.id, hybrid.habitat.version);
  const forestHabitat = reserveOriginalIdV3(world.id) === "vharuun" || reserveOriginalIdV3(world.id) === "avar-kesh";
  const traversing = ["climb", "leap", "descend"].includes(habitat.mode);
  const elevatedHabitat = habitat.enabled && habitat.mode !== "ground";
  const nativePlatform = expandedHabitat && scene.mode === "side" && habitat.mode === "ground" && hybrid.player.grounded && hybrid.player.z > 0;
  const canopyDirections = expandedHabitat && habitat.mode === "perch" && scene.mode !== "belt" ? [...new Set(habitat.leapTargets.flatMap(target => {
    const perch = habitatScene?.perches.find(perch => perch.id === target.perchId);
    return perch ? [reserveHuntHabitatLinkDirectionV2(scene, player, perch)] : [];
  }))] : [];
  const canopyTraversal = hybrid.habitat?.actors.player.traversal;
  const rescue = reserveHuntRescueReadoutV1(snapshot);
  const patient = snapshot.supports.find(actor => actor.id === rescue.targetId);
  const showRescue = rescue.enabled && snapshot.phase === "hunt" && hybrid.player.grounded && habitat.mode === "ground" && !hybrid.canopy?.dive
    && !!patient && distance(player, patient) <= RESERVE_SUPPORT_RESCUE_RULES_V1.range;
  const supportLabel = (actor: ReserveFieldSupportV1) => actor.status === "down" ? rescue.enabled ? " · À SECOURIR" : " · À TERRE"
    : reserveHuntSupportEvacuatingV1(snapshot, actor.id) ? " · ÉVACUATION" : "";
  const stunDive = reserveHuntDiveReadoutV1(snapshot, "stun"), lethalDive = reserveHuntDiveReadoutV1(snapshot, "lethal");
  const dive = attackIntent === "stun" ? stunDive : lethalDive;
  const diveActive = dive.enabled && dive.phase !== "idle";
  const showDiveControls = dive.enabled && (habitat.mode === "perch" || diveActive);
  const showDiveReadout = dive.enabled && (dive.locked || habitat.mode === "perch" && attackStyle !== "normal");
  const diveFeedback = reserveHuntDiveFeedbackV1(snapshot);
  const contacts = reserveHuntTacticalContactsV1(snapshot), contactById = new Map(contacts.map(contact => [contact.id, contact]));
  const localPrey = snapshot.prey.filter(prey => contactById.has(prey.id));
  const attackReadout = reserveHuntAttackReadoutV2(snapshot, attackIntent);
  const selectedPrey = localPrey.find(prey => prey.id === (showDiveReadout ? dive.targetId : attackReadout.targetId));
  const selectedContact = selectedPrey ? contactById.get(selectedPrey.id) : undefined;
  const measureTerrainHud = expandedHabitat && (elevatedHabitat || !!selectedPrey);
  useEffect(() => {
    const view = viewRef.current, hud = targetHudRef.current, tactical = tacticalHudRef.current, hint = hintRef.current;
    if ((!showDiveReadout && !showRescue && !measureTerrainHud) || !view || !hint) return;
    // HUD pixels are outside the world projection. Observe their actual layout
    // so mobile wrapping, font metrics and phase changes reserve real space.
    const measure = () => {
      const bounds = view.getBoundingClientRect();
      const top = hud ? Math.ceil(hud.getBoundingClientRect().bottom - bounds.top) : 0;
      const bottom = Math.ceil(bounds.bottom - hint.getBoundingClientRect().top);
      const tacticalBounds = tactical?.getBoundingClientRect();
      const tacticalTop = tacticalBounds ? Math.ceil(tacticalBounds.top - bounds.top) : 0;
      const tacticalHeight = tacticalBounds ? Math.ceil(tacticalBounds.height) : 0;
      setDiveHudInsets(previous => previous.top === top && previous.bottom === bottom && previous.tacticalTop === tacticalTop && previous.tacticalHeight === tacticalHeight
        ? previous : { top, bottom, tacticalTop, tacticalHeight });
    };
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(view); observer.observe(hint);
    if (hud) observer.observe(hud);
    if (tactical) observer.observe(tactical);
    return () => observer.disconnect();
  }, [showDiveReadout, showRescue, rescue.targetId, dive.targetId, dive.locked, snapshot.phase, measureTerrainHud, selectedPrey?.id]);
  const tacticalHudTop = viewport.width <= 720 && (showRescue || expandedHabitat && !!selectedPrey) ? Math.max(145, diveHudInsets.top + 8) : undefined;
  const bounds = reserveSceneBoundsV2(scene), playerFoot = reserveSceneProjectV2(scene, player);
  const baseScale = scene.mode === "isometric" ? clamp(viewport.height / 600, .6, 1.1) : clamp(viewport.height / 620, .43, 1.1);
  const cameraLanding = showDiveReadout && (dive.canStart || dive.locked) && dive.targetPoint?.sceneId === scene.id ? reserveSceneProjectV2(scene, dive.targetPoint, dive.targetPoint.z) : null;
  const safeTop = (diveHudInsets.top || (viewport.width <= 720 ? 135 : 130)) + 12;
  const safeBottom = viewport.height - (diveHudInsets.bottom || 52) - 12;
  const actionTop = cameraLanding ? Math.min(playerFoot.y - hybrid.player.z - PLAYER_RIG_HEIGHT, cameraLanding.y - 160) : 0;
  const actionBottom = cameraLanding ? Math.max(playerFoot.y - hybrid.player.z + 40, cameraLanding.y + 56) : 0;
  // New terrain frames the actual elevated body and both ends of a traversal.
  // The target panel drives its own inset; the tactical panel's measured height
  // is added separately, so moving that panel cannot feed back into its top.
  const canopyFocus = expandedHabitat && elevatedHabitat && !cameraLanding ? [reserveSceneProjectV2(scene, player, hybrid.player.z),
    ...(canopyTraversal ? [reserveSceneProjectV2(scene, canopyTraversal.from, canopyTraversal.from.z), reserveSceneProjectV2(scene, canopyTraversal.to, canopyTraversal.to.z)] : [])] : null;
  const canopyFrame = canopyFocus && { left: Math.min(...canopyFocus.map(point => point.x)) - 100, right: Math.max(...canopyFocus.map(point => point.x)) + 100,
    top: Math.min(...canopyFocus.map(point => point.y)) - PLAYER_RIG_HEIGHT - 18, bottom: Math.max(...canopyFocus.map(point => point.y)) + 48 };
  const canopySafeTop = Math.max(safeTop, (tacticalHudTop ?? diveHudInsets.tacticalTop) + diveHudInsets.tacticalHeight + 12);
  const scale = cameraLanding ? Math.min(baseScale, viewport.width / (Math.abs(cameraLanding.x - playerFoot.x) + 230),
    Math.max(.1, (safeBottom - safeTop) / (actionBottom - actionTop))) : canopyFrame ? Math.min(baseScale, viewport.width / (canopyFrame.right - canopyFrame.left + 24),
      Math.max(.1, (safeBottom - canopySafeTop) / (canopyFrame.bottom - canopyFrame.top))) : baseScale;
  const camera = { x: clamp((cameraLanding ? (playerFoot.x + cameraLanding.x) / 2 : canopyFrame ? (canopyFrame.left + canopyFrame.right) / 2 : playerFoot.x)
      - viewport.width / scale * (scene.mode === "side" && !canopyFrame ? player.facing > 0 ? .4 : .6 : .5), 0, Math.max(0, bounds.width - viewport.width / scale)),
    y: cameraLanding ? (actionTop + actionBottom) / 2 - (safeTop + safeBottom) / (2 * scale)
      : canopyFrame ? (canopyFrame.top + canopyFrame.bottom) / 2 - (canopySafeTop + safeBottom) / (2 * scale)
      : clamp(playerFoot.y - (elevatedHabitat ? hybrid.player.z * .82 : 0) - viewport.height / scale * .64,
        elevatedHabitat ? -Math.min(220, hybrid.player.z * .85) : 0, Math.max(0, bounds.height - viewport.height / scale)) };
  const shake = props.save.settings.screenShake && !props.reducedMotion && !paused && snapshot.tick - hurtTick < 7 ? Math.sin(snapshot.tick * 2.7) * 2 * (1 - (snapshot.tick - hurtTick) / 7) : 0;
  const stageStyle: CSSProperties = { width: bounds.width, height: bounds.height, transform: `translate(${-camera.x * scale + shake}px,${-camera.y * scale}px) scale(${scale})` };
  const weaponIds: readonly WeaponId[] = kit.weaponIds;
  const speed = actorSpeeds.player ?? 0;
  const pose: HunterRigPose = diveActive ? dive.phase === "windup" ? "jump" : dive.phase === "dive" ? "fall" : "idle"
    : habitat.mode === "climb" || habitat.mode === "descend" ? "climb"
    : habitat.mode === "leap" && canopyTraversal ? snapshot.tick < (canopyTraversal.startedTick + canopyTraversal.finishTick) / 2 ? "jump" : "fall"
    : !hybrid.player.grounded ? hybrid.player.vz > 0 ? "jump" : "fall" : player.mounted ? "mounted" : speed > 1 ? "run" : "idle";
  const captured = snapshot.prey.filter(prey => prey.status === "captured").length;
  const allResolved = snapshot.prey.every(prey => ["captured", "dead", "escaped"].includes(prey.status));
  const destination = destinationSceneId ?? (allResolved ? world.extraction.sceneId : null);
  const route = destination ? reserveSceneRouteV2(world, scene.id, destination, player.mounted) : null;
  const feedback = reserveHuntTacticalFeedbackV1(snapshot).filter(event => contactById.has(event.preyId) || event.hitPlayer);
  const localSupports = snapshot.supports.filter(actor => hybrid.actors[actor.id]?.sceneId === scene.id && actor.status !== "extracted");
  const labels = labelPositions(scene, [
    { id: "player", point: player, z: hybrid.player.z, text: worn.name, offset: 26 },
    ...localPrey.map(prey => ({ id: prey.id, point: prey, z: hybrid.actors[prey.id].z,
      text: reservePreyLabelV1(prey.definitionId, prey.id) + (prey.status === "stunned" ? " · IMMOBILISÉ" : ""), offset: 14 })),
    ...localSupports.map(actor => ({ id: actor.id, point: actor, z: hybrid.actors[actor.id].z,
      text: actor.name + supportLabel(actor), offset: 14 })),
  ]);
  const supportArtSrc = PLATFORM_SUPPORT_ART[reserveOriginalIdV3(scene.worldId) === "khar-duun" ? "desert" : reserveOriginalIdV3(scene.worldId) === "iskhel" ? "ice" : "jungle"];
  const nearPortal = !elevatedHabitat && hybrid.player.grounded && hybrid.player.z < 1 ? scene.portals.find(portal => distance(player, portal) <= portal.radius) : undefined;
  const suggestedPortal = route && route.length > 1 ? scene.portals.find(portal => portal.targetSceneId === route[1]) : destination ? undefined : [...scene.portals].filter(portal => !player.mounted || portal.clearance === "wide")
    .sort((a, b) => Number(hybrid.visitedSceneIds.includes(a.targetSceneId)) - Number(hybrid.visitedSceneIds.includes(b.targetSceneId))
      || Number(a.route !== "main") - Number(b.route !== "main") || distance(a, player) - distance(b, player))[0];
  const returnCap = destination === world.entrySceneId && scene.id === world.entrySceneId;
  const suggestedLabel = returnCap ? "Point de retour" : suggestedPortal?.label;
  const suggestedPoint = returnCap ? reserveSceneProjectV2(scene, world.extraction) : suggestedPortal ? reserveSceneProjectV2(scene, suggestedPortal) : null;
  const suggestedScreen = suggestedPoint ? { x: (suggestedPoint.x - camera.x) * scale, y: (suggestedPoint.y - camera.y) * scale } : null;
  const showCompass = suggestedScreen && (suggestedScreen.x < 45 || suggestedScreen.x > viewport.width - 45 || suggestedScreen.y < 30 || suggestedScreen.y > viewport.height - 35);
  // These framing masses live OUTSIDE navigable coordinates. They describe the
  // forest/rock boundary without introducing invisible collisions inside a route.
  const framingSource = scene.props.filter(prop => /(?:root-wall|buttress-trunk|glass-fin|ice-pillar|crystal-column)/.test(prop.art));
  const framing = scene.mode === "isometric" && framingSource.length ? Array.from({ length: 14 }, (_, index) => {
    const side = index % 4, fraction = (.14 + Math.floor(index / 4) * .26);
    const point = side === 0 ? { x: scene.width * fraction, y: -82 } : side === 1 ? { x: scene.width + 82, y: scene.height * fraction }
      : side === 2 ? { x: scene.width * (1 - fraction), y: scene.height + 82 } : { x: -82, y: scene.height * (1 - fraction) };
    const prop = framingSource[index % framingSource.length], factor = 1.1 + (index % 3) * .16;
    return { ...point, id: `framing-${index}`, art: prop.art, width: prop.width * factor, height: prop.height * factor };
  }) : [];
  const nearStunned = !traversing && snapshot.phase === "hunt" ? localPrey.find(prey => reserveHuntCanCaptureV2(snapshot, prey.id)) : undefined;
  const nearReturn = !elevatedHabitat && hybrid.player.grounded && scene.id === world.extraction.sceneId && distance(player, world.extraction) <= world.extraction.radius;
  const showReturnDossier = !deployment.active && (snapshot.phase === "hunt" && nearReturn || snapshot.phase === "extraction");
  const descentBlocked = habitat.mode === "perch" && !habitat.canInteract && !nearStunned && !nearReturn && !rescue.canRescue;
  const recentAttack = hybrid.lastAttack && snapshot.tick - hybrid.lastAttack.tick < 6 && hybrid.lastAttack.tick !== diveFeedback?.tick ? hybrid.lastAttack : null;
  const rangedAttack = !!recentAttack && reserveHuntAttackReadoutV2(snapshot, recentAttack.kind).range > 150;
  const projectileTarget = rangedAttack && recentAttack?.targetId ? localPrey.find(prey => prey.id === recentAttack.targetId) : undefined;
  const shotFrom = reserveSceneProjectV2(scene, player, hybrid.player.z + 108);
  const shotTo = projectileTarget ? reserveSceneProjectV2(scene, projectileTarget, hybrid.actors[projectileTarget.id].z + 70) : null;
  const rangedKind = recentAttack?.kind === "stun" ? "net" : weaponIds.includes("plasma-caster") ? "plasma" : weaponIds.includes("smart-disc") ? "disc" : "arrow";
  const escapeRemaining = hybrid.preyEscapeTick - snapshot.tick;
  const transitionAge = hybrid.transition ? snapshot.tick - hybrid.transition.tick : Infinity;
  const transition = hybrid.transition && transitionAge < 54;
  const snared = !!hybrid.tactics && hybrid.tactics.snaredUntil > snapshot.tick;
  const urgentHint = !diveActive && (snared || !!selectedContact?.windup);
  const hint = snapshot.phase === "insertion" ? `Largage en cours · arrivée dans ${Math.max(0, Math.ceil((player.landTick - snapshot.tick) / 30))} s`
    : snapshot.phase === "extraction" ? "À bord · rappel du groupe. Les alliés rejoignent le vaisseau par le terrain."
    : done(snapshot) ? snapshot.lastEvent
    : snared && !diveActive ? "Pris dans un filet · Sauter pour rompre les liens"
    : selectedContact?.windup && !diveActive ? `${ENEMY_ATTACK[selectedContact.windup.kind]} · change de ligne ou esquive`
    : diveActive ? dive.phase === "recover" && diveFeedback ? diveFeedback.hit ? "Impact confirmé · reprends ton appui avant d’agir" : "Point atteint, proie manquée · reprends ton appui" : diveReadoutLabel(dive)
    : showRescue && (rescue.canRescue || rescue.progress > 0) ? rescueReadoutLabel(rescue)
    : nearStunned ? "Maintiens Interagir pour sécuriser cette proie vivante en stase"
    : nearReturn ? "Maintiens Interagir pour rappeler le groupe et repartir"
    : traversing ? habitat.prompt ?? "Rejoins ton prochain appui"
    : showDiveReadout && dive.targetPoint ? dive.canStart ? "Réception repérée · Neutraliser en chute ou Frapper en chute" : diveReadoutLabel(dive)
    : descentBlocked && habitat.prompt ? habitat.prompt
    : habitat.mode === "perch" && habitat.leapTargets.length ? "Interagir pour descendre · Sauter + direction vers une branche reliée"
    : elevatedHabitat && habitat.prompt ? habitat.prompt
    : nearPortal ? player.mounted && nearPortal.clearance === "footOnly" ? `Passage à pied · descends de ta monture ou emprunte le contournement` : `Interagir · ${nearPortal.label}${nearPortal.clearance === "footOnly" ? " · passage à pied" : ""}`
    : habitat.prompt ? habitat.prompt
    : selectedPrey && !attackReadout.canHit && !["phase", "cooldown", "transition"].includes(attackReadout.reason) ? attackReadoutLabel(attackReadout)
    : allResolved ? "Manifeste résolu · suis le cap de retour pour rappeler ton groupe."
    : scene.mode === "side" ? "Sauter pour prendre les rebords et franchir les brèches. Interagir aux entrées."
    : scene.mode === "belt" ? habitat.enabled ? "Change de plan pour contourner. Dans les couverts, immobilise-toi pour rompre la vue." : "Aligne ta profondeur sur l’adversaire. Saut, esquive et neutralisation restent disponibles."
    : "Suis les traces et les repères du terrain. Le scanner révèle les pistes proches.";
  const depth = (point: ReservePointV2) => 100 + Math.round(reserveSceneProjectV2(scene, point).depth);
  const actorStyle = (point: ReservePointV2): CSSProperties => { const foot = reserveSceneProjectV2(scene, point); return { left: foot.x, top: foot.y, zIndex: depth(point) }; };
  const canAct = !paused && !props.externallyPaused && !done(snapshot) && !deployment.active;
  const control = (action: HeldAction, label: string, extraClass = "") => {
    const cooldown = action === "scan" ? Math.max(0, hybrid.scanCooldownUntil - snapshot.tick) : action === "dodge" ? Math.max(0, hybrid.dodgeCooldownUntil - snapshot.tick) : 0;
    const disabled = !canAct || action === "lethal" && snapshot.draft.equipment === "unarmed" || (action === "cloak" || action === "scan") && !standard
      || action === "mount" && !player.mounted && !localSupports.some(actor => actor.kind === "mount" && actor.status === "active" && distance(actor, player) <= 95)
      || (action === "jump" || action === "dodge") && player.mounted || action === "order" && snapshot.supports.length === 0 || (action === "up" || action === "down") && scene.mode === "side"
      || traversing && ["jump", "dodge", "interact", "stun", "lethal", "mount"].includes(action)
      || elevatedHabitat && action === "mount" || diveActive;
    return <button key={action} type="button" className={extraClass} aria-label={action === "left" ? "Se déplacer à gauche" : action === "right" ? "Se déplacer à droite" : action === "up" ? "Se déplacer vers le haut" : action === "down" ? "Se déplacer vers le bas" : label} disabled={disabled || action === "interact" && descentBlocked} data-reserve-control={action} data-control-cooldown={cooldown > 0}
      aria-describedby={action === "interact" && showReturnDossier ? "reserve-return-field" : undefined}
      title={action === "interact" && descentBlocked ? habitat.prompt ?? "Rejoins le tronc pour descendre." : cooldown > 0 ? `Disponible dans ${Math.ceil(cooldown / 30)} s` : undefined}
      onPointerDown={event => hold(action, event)} onPointerUp={() => release(action)} onPointerCancel={() => cancel(action)}
      onLostPointerCapture={() => { if (held.current.has(action)) cancel(action); }}
      onClick={event => {
        // Assistive activation can emit only click(detail=0). Pointer clicks are
        // already buffered above; Enter/Space prevent their native click below.
        if (event.detail !== 0 || pausedRef.current || latest.current.externallyPaused || reserveHuntDeploymentActiveV1(field.current)) return;
        if (action === "order") enqueueOrder(); else controlPulses.current.press(action);
        if (action === "stun" || action === "lethal") { setAttackIntent(action); setAttackStyle("normal"); }
      }}
      onKeyDown={event => { if ((event.key === " " || event.key === "Enter") && !pausedRef.current && !reserveHuntDeploymentActiveV1(field.current)) {
        event.preventDefault();
        if (action === "order") { if (!event.repeat) enqueueOrder(); } else { held.current.add(action); if (!event.repeat) controlPulses.current.press(action); }
        if (action === "stun" || action === "lethal") { setAttackIntent(action); setAttackStyle("normal"); }
      } }}
      onKeyUp={event => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); release(action); } }} onBlur={() => cancel(action)}>
      <span>{label}</span>{(inputModality !== "touch" || cooldown > 0) && <kbd data-control-prompt={action}>{cooldown > 0 ? `${(Math.ceil(cooldown / 3) / 10).toFixed(1)} s` : prompt(action)}</kbd>}
      {cooldown > 0 && <i className={styles.cooldownLine} style={{ width: `${clamp(cooldown / (action === "scan" ? RESERVE_HYBRID_PHYSICS_V2.scanCooldownTicks : RESERVE_HYBRID_PHYSICS_V2.dodgeCooldownTicks), 0, 1) * 100}%` }} /> }
    </button>;
  };
  const diveControl = (kind: "stun" | "lethal") => {
    const readout = kind === "stun" ? stunDive : lethalDive;
    const label = kind === "stun" ? "Neutraliser en chute" : "Frapper en chute";
    return <button type="button" className={styles.diveButton} data-reserve-dive-control={kind} data-reserve-dive={kind} aria-label={label}
      disabled={!canAct || !readout.canStart || kind === "lethal" && snapshot.draft.equipment === "unarmed"}
      title={`${label} · ${diveReadoutLabel(readout)}`} onFocus={() => { setAttackIntent(kind); setAttackStyle("dive"); }}
      onClick={() => {
        if (pausedRef.current || latest.current.externallyPaused || reserveHuntDeploymentActiveV1(field.current) || !field.current.hybrid?.canopy || !reserveHuntDiveReadoutV1(field.current, kind).canStart) return;
        setAttackIntent(kind); setAttackStyle("dive"); divePresses.current = [...divePresses.current, kind].slice(-2);
      }}>
      <span>{kind === "stun" ? "Chute · neutraliser" : "Chute létale"}</span>
      {inputModality !== "touch" && <kbd data-control-prompt={`dive-${kind}`}>{prompt("down")} + {prompt(kind)}</kbd>}
    </button>;
  };
  return <section className={styles.field} aria-label={`Chasse préparée · ${world.name}`} data-reserve-managed-field data-reserve-hybrid-field
    data-run-id={snapshot.runId} data-field-tick={snapshot.tick} data-field-phase={snapshot.phase} data-field-x={Math.round(player.x)} data-field-y={Math.round(player.y)}
    data-field-z={Math.round(hybrid.player.z)} data-field-scene={scene.id} data-field-mode={scene.mode} data-field-paused={paused || !!props.externallyPaused}
    data-field-captured={captured} data-reduced-motion={!!props.reducedMotion} data-field-order={hybrid.order} data-field-tactics={!!hybrid.tactics} data-field-contact={!!selectedPrey || showRescue}
    data-field-habitat={habitat.enabled} data-habitat-rules={hybrid.habitat?.version ?? 0} data-canopy-mode={habitat.mode} data-canopy-perch={habitat.perchId ?? ""}
    data-field-focus={deployment.active ? "deployment" : cameraLanding ? "dive" : canopyFrame ? "canopy" : "hunt"} data-field-scale={scale} data-field-camera-x={camera.x} data-field-camera-y={camera.y}
    data-field-deployment={deployment.enabled} data-field-deployment-active={deployment.active} data-return-review-visible={showReturnDossier}
    data-field-cover={habitat.cover?.id ?? ""} data-field-cover-reason={habitat.cover?.reason ?? "none"}
    data-rescue-enabled={rescue.enabled} data-rescue-target={rescue.targetId ?? ""} data-rescue-progress={rescue.progress} data-rescue-reason={rescue.reason}
    data-field-canopy={dive.enabled} data-dive-phase={dive.phase} data-dive-locked={dive.locked} data-dive-target={dive.targetId ?? ""}
    data-dive-ready={dive.canStart} data-dive-reason={dive.reason}
    data-high-contrast={props.save.settings.highContrastVision} data-input-modality={inputModality} data-gamepad-scene-v1 data-reserve-play-surface
    onPointerDownCapture={event => setInputModality(event.pointerType === "touch" || event.pointerType === "pen" ? "touch" : "keyboard")}>
    <header className={styles.header} inert={paused && !terminal || !!props.externallyPaused}>
      <div className={styles.heading}><span className={styles.eyebrow}>{world.name.toUpperCase()} / {deployment.active ? "LARGAGE CONFIRMÉ" : snapshot.phase === "extraction" ? "À BORD · RAPPEL DU GROUPE" : "LIEN DE CHASSE"}</span><strong>{deployment.active ? deploymentScene.name : scene.name}</strong></div>
      <div className={styles.vitals}><label>Intégrité <meter value={player.hp} min={0} max={100} /> <b>{Math.ceil(player.hp)}</b></label><label>Énergie <meter value={player.energy} min={0} max={100} /> <b>{Math.floor(player.energy)}</b></label></div>
      <div className={styles.headerActions}><button type="button" onClick={openMap} disabled={done(snapshot)} aria-label="Carte du territoire">Carte</button><button type="button" onClick={() => { setPauseTab("hunt"); pause(); }} disabled={done(snapshot)} aria-label="Mettre la chasse en pause">Pause</button><button type="button" onClick={exit} aria-label="Retour">Retour</button></div>
    </header>
    <div ref={viewRef} className={styles.viewport} tabIndex={-1} inert={paused || !!props.externallyPaused} data-reserve-terrain-viewport aria-label={deployment.active ? "Déploiement en cours. Pause, carte et retour restent accessibles." : `${MODE[scene.mode]}. Commandes disponibles sous le terrain.`}
      style={{ backgroundColor: scene.ambientColor, backgroundImage: `linear-gradient(180deg,${scene.ambientColor}33,${scene.ambientColor}77),url("${scene.background}")`, backgroundPosition: `${45 + camera.x / bounds.width * 20}% ${40 + camera.y / bounds.height * 15}%` }}>
      {deployment.active ? <ReserveHuntDeploymentSceneV1 field={snapshot} save={props.save} readout={deployment} viewport={viewport}
        paused={paused || !!props.externallyPaused || !!failure} reducedMotion={!!props.reducedMotion} handoff={{ ...camera, scale, sceneId: scene.id }}
        ground={<SceneGround scene={deploymentScene} />} actorSpeeds={actorSpeeds} onSkip={skipDeployment} /> : <>
      <div className={styles.stage} style={stageStyle} data-reserve-projection={scene.mode} data-camera-cut={!!transition}>
        <SceneGround scene={scene} />
        <ReserveHuntHabitatLayerV1 field={snapshot} scene={scene} readout={habitat} interactionAvailable={!diveActive} viewScale={scale} />
        {scene.mode === "side" && scene.platforms.filter(platform => platform.z >= 116).map(platform => {
          const point = reserveSceneProjectV2(scene, { x: platform.x + platform.width * .54, y: scene.height / 2 });
          // Registered native proportions, drawn behind the branch/deck. Its
          // footing reaches the floor; this is scenery behind the traversable lane.
          const height = platform.z + 24, width = height * supportArtSrc.width / supportArtSrc.height;
          return <img key={`support-${platform.id}`} className={styles.platformSupport} data-reserve-platform-support={platform.id}
            src={supportArtSrc.src} alt="" draggable={false} style={{ left: point.x - width / 2, top: point.y - height + 8, width, height }} />;
        })}
        {framing.map(prop => { const point = reserveSceneProjectV2(scene, prop); return <img key={prop.id} className={styles.framing} src={prop.art} alt="" draggable={false}
          style={{ left: point.x - prop.width / 2, top: point.y - prop.height, width: prop.width, height: prop.height, zIndex: depth(prop), opacity: point.y > playerFoot.y && Math.abs(point.x - playerFoot.x) < prop.width * .5 ? .25 : .66 }} />; })}
        {scene.props.map(prop => {
          const point = reserveSceneProjectV2(scene, prop, prop.z), occludes = prop.layer === "depth" && depth(prop) > depth(player)
            && Math.abs(point.x - playerFoot.x) < prop.width * .42 && playerFoot.y > point.y - prop.height && playerFoot.y < point.y + 20;
          return <img key={prop.id} className={`${styles.prop} ${styles[prop.layer]}`} src={prop.art} alt="" draggable={false} data-reserve-prop={prop.id}
            style={{ left: point.x - prop.width / 2, top: point.y - prop.height, width: prop.width, height: prop.height,
              zIndex: prop.layer === "front" ? 5000 : prop.layer === "back" ? 2 : prop.layer === "ground" ? 3 : depth(prop), opacity: occludes ? .38 : undefined }} />;
        })}
        {(hybrid.tactics?.knownTracks ?? hybrid.tracks).filter(track => track.sceneId === scene.id && (scanning && distance(track, player) <= 620 || distance(track, player) < 190)).map((track, index) => {
          const point = reserveSceneProjectV2(scene, track); return <svg key={`${track.actorId}:${track.tick}:${index}`} className={styles.track} viewBox="0 0 30 18" aria-hidden="true"
            data-reserve-track={track.actorId} style={{ left: point.x - 15, top: point.y - 9, zIndex: 4, opacity: scanning ? .85 : .45, transform: `scaleX(${track.facing})` }}>
            <path d="m5 5 5-2 4 3-2 3-6 1Zm10 8 5-3 5 2-1 3-6 1Z" fill="currentColor" />
          </svg>;
        })}
        {scene.portals.map(portal => { const point = reserveSceneProjectV2(scene, portal), target = reserveHuntSceneV2(world.id, portal.targetSceneId)!;
          return <div key={portal.id} className={styles.portal} style={{ left: point.x, top: point.y, zIndex: depth(portal) - 1 }} data-reserve-portal={portal.id} data-portal-target={portal.targetSceneId} data-portal-near={nearPortal?.id === portal.id} data-portal-cap={suggestedPortal?.id === portal.id} data-portal-clearance={portal.clearance}>
            <i /><span><b>{portal.label}</b><small>{MODE[target.mode]}{portal.clearance === "footOnly" ? " · À PIED" : ""}</small></span><em>⌁</em>
          </div>;
        })}
        {scene.id === world.extraction.sceneId && (() => { const point = reserveSceneProjectV2(scene, world.extraction); return <div className={styles.extraction} data-return-cap={returnCap} style={{ left: point.x, top: point.y, zIndex: depth(world.extraction) - 2 }}>
          <img src={shipProfileAssetPath(snapshot.shipId)} alt={`Transport de retour · ${shipForId(snapshot.shipId).name}`} draggable={false} /><span>POINT DE RETOUR</span><i />
        </div>; })()}
        {scene.id === world.escape.sceneId && (() => { const point = reserveSceneProjectV2(scene, world.escape); return <div className={styles.escape} style={{ left: point.x, top: point.y }}><i /><span>VOIE D’ÉVASION</span></div>; })()}
        {localPrey.map(prey => {
          const definition = reservePreyV1(prey.definitionId)!, motion = hybrid.actors[prey.id], contact = contactById.get(prey.id)!;
          const nativeSize = reserveIslesNativeWorldSizeV9(definition.art);
          // Registered fauna keep their authored world scale; other actors use the V3 envelopes.
          const preyDimensions = nativeSize ?? reserveHuntPreyDimensionsV3(definition);
          const originalFauna = reserveOriginalFaunaActionsV7(definition.art.src, definition.art.nativeFrame?.rect);
          const faunaAction = originalFauna ? reserveOriginalFaunaFieldActionV7(snapshot, faunaTimeline, prey.id) : null;
          const hit = originalFauna ? faunaAction?.pose === 'hurt'
            : hybrid.lastAttack?.targetId === prey.id && snapshot.tick - hybrid.lastAttack.tick < 5;
          const tactical = hybrid.tactics?.prey[prey.id], attack = tactical?.attack ?? contact.windup;
          const pose = faunaAction?.pose ?? (originalFauna
            ? prey.status === 'active' && (actorSpeeds[prey.id] ?? 0) > 1 ? 'walk' : 'idle'
            : prey.status === 'dead' ? 'dead' : prey.status === 'stunned' ? 'restrained' : prey.status === 'captured' ? 'stasis'
            : hit ? 'hurt' : attack || !hybrid.tactics && prey.cooldown > (definition.species === 'alien' ? 30 : 50) ? 'attack'
              : prey.status === 'active' && (actorSpeeds[prey.id] ?? 0) > 1 ? 'walk' : 'idle');
          const direction = tactical ? scene.mode === 'isometric'
            ? { x: (tactical.lookX - tactical.lookY) * .72, y: (tactical.lookX + tactical.lookY) * .36 }
            : { x: tactical.lookX, y: scene.mode === 'belt' ? tactical.lookY * .48 : 0 } : undefined;
          const cover = reserveHuntActorCoverV1(snapshot, prey.id);
          return <div key={prey.id} className={`${styles.actor} ${styles.prey} ${contact.visibility === "outline" ? styles.outlineContact : ""}`} style={{ ...actorStyle(prey), ...(contact.visibility === "outline" ? { zIndex: 5100 } : {}) }} data-prey-id={prey.id} data-prey-status={prey.status} data-prey-scene={motion.sceneId} data-enemy-intent={contact.intent} data-contact-visibility={contact.visibility} data-enemy-windup={contact.windup?.kind ?? "none"} data-actor-elevation={Math.round(motion.z)} data-prey-cover={contact.visibility === "visible" ? cover?.id : undefined}>
            <i className={styles.shadow} style={{ opacity: 1 - clamp(motion.z / 700, 0, .8) }} />
            <div className={styles.actorArt} style={{ bottom: motion.z, opacity: prey.status === "dead" ? .45 : 1, filter: hit ? "brightness(1.7)" : undefined }}>
              <FieldArt art={definition.art} definitionId={definition.id} tick={snapshot.tick} reducedMotion={props.reducedMotion}
                view={scene.mode === 'isometric' ? 'quarter' : 'side'}
                facing={prey.facing} direction={direction} captivityCue={contact.visibility === "visible"} attackKind={attack?.kind} attackAgeTicks={attack ? snapshot.tick - attack.startedTick : 0}
                {...(faunaAction ?? {})} pose={pose} width={preyDimensions.width}
                maxHeight={preyDimensions.maxHeight} />
              <DropDevice transport={prey.transport} visible={prey.status === "descending"} />
              {prey.status === "captured" && <div className={styles.stasisCage}><span>STASE</span></div>}
              {hit && <span className={styles.impact} data-reserve-impact={hybrid.lastAttack?.kind} />}
              {prey.id === selectedPrey?.id && <svg className={styles.targetBracket} viewBox="0 0 170 150" aria-hidden="true" data-target-can-hit={showDiveReadout ? dive.canStart : attackReadout.canHit}><path d="M4 35V5H35M135 5h31v30M166 115v30h-31M35 145H4v-30" /></svg>}
              {contact.windup && <span className={styles.windupLabel}>{ENEMY_ATTACK[contact.windup.kind]}<i style={{ width: `${clamp((snapshot.tick - contact.windup.startedTick) / Math.max(1, contact.windup.resolveTick - contact.windup.startedTick), 0, 1) * 100}%` }} /></span>}
            </div>
            <span className={styles.actorName} style={labels[prey.id]} data-actor-label={prey.id}>{contact.visibility === "outline" ? "Signature partielle" : reservePreyLabelV1(prey.definitionId, prey.id)}{prey.status === "stunned" ? " · IMMOBILISÉ" : ""}</span>
            {prey.status === "active" && contact.visibility === "visible" && <div className={styles.actorMeter} style={{ top: 5 - motion.z }}><i style={{ width: `${prey.hp / definition.maxHealth * 100}%` }} /></div>}
            {prey.stun > 0 && prey.status === "active" && contact.visibility === "visible" && <div className={styles.stunMeter} style={{ top: 10 - motion.z }} data-prey-stun={prey.stun}><i style={{ width: `${prey.stun}%` }} /></div>}
            {prey.captureTicks > 0 && prey.status !== "captured" && <div className={styles.captureMeter} style={{ top: -125 - motion.z }} data-capture-progress={prey.captureTicks}><i style={{ width: `${prey.captureTicks / 45 * 100}%` }} /></div>}
          </div>;
        })}
        {localSupports.map(actor => {
          const motion = hybrid.actors[actor.id], acolyte = actor.kind === "acolyte", art = supportArt(actor, props.save);
          const member = acolyte ? reserveHuntAcolytePresentationV1(snapshot, actor.id as ExpeditionMemberId) : null;
          const loadout = member?.loadout, actorSpeed = actorSpeeds[actor.id] ?? 0;
          const actorPose: HunterRigPose = !motion.grounded ? motion.vz > 0 ? "jump" : "fall" : actor.status === "active" && actorSpeed > 1 ? "run" : "idle";
          return <div key={actor.id} className={`${styles.actor} ${styles.support}`} data-support-id={actor.id} data-support-status={actor.status} data-support-evacuating={reserveHuntSupportEvacuatingV1(snapshot, actor.id)} data-support-scene={motion.sceneId} style={actorStyle(actor)} data-actor-elevation={Math.round(motion.z)}>
            <i className={styles.shadow} /><div className={styles.actorArt} style={{ bottom: motion.z, opacity: actor.status === "down" ? .45 : 1, transform: actor.status === "down" ? "translateX(-50%) rotate(72deg)" : undefined, transformOrigin: "50% 100%" }}>
              {member && loadout ? <HunterRigPreview appearance={member.appearance} armorId={loadout.armorId} weaponIds={loadout.weaponIds} gearIds={loadout.gearIds} size={122} facing={actor.facing} pose={actorPose}
                phase={props.reducedMotion ? 0 : snapshot.tick / 18} speed={props.reducedMotion ? 0 : actorSpeed} aiming={actor.status === "active" && actor.cooldown > 25} bladesExtended={actor.status === "active" && actor.cooldown > 25} />
                : art ? <FieldArt art={art} facing={actor.facing} {...reserveHuntSupportDimensionsV3(actor.kind)} /> : <div className={styles.telemetry}>Signal de {actor.name}</div>}
              <DropDevice transport={actor.transport} visible={actor.status === "descending"} />
            </div><span className={styles.actorName} style={labels[actor.id]} data-actor-label={actor.id}>{actor.name}{supportLabel(actor)}</span>
            {actor.status === "down" && rescue.enabled && <svg className={styles.rescueSignal} viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="18" /><path d="M21 11v20M11 21h20" /></svg>}
          </div>;
        })}
        <div className={`${styles.actor} ${styles.player}`} style={{ ...actorStyle(player), opacity: snapshot.phase === "extraction" ? 0 : player.cloak ? .32 : 1 }} data-reserve-hunter data-mounted={player.mounted} data-actor-elevation={Math.round(hybrid.player.z)} data-hunter-cover={!!habitat.cover?.concealed} data-hunter-canopy={habitat.mode}>
          <i className={styles.playerRing} /><i className={styles.shadow} style={{ opacity: 1 - clamp(hybrid.player.z / 700, 0, .8) }} />
          {scanning && <i className={styles.scanRing} style={{ width: props.reducedMotion ? 360 : 160 + ((snapshot.tick % 45) / 45) * 340, height: props.reducedMotion ? 140 : 65 + ((snapshot.tick % 45) / 45) * 130 }} />}
          <div className={styles.actorArt} style={{ bottom: hybrid.player.z + (player.mounted ? 26 : 0), filter: hybrid.dodgeUntil > snapshot.tick ? "drop-shadow(-12px 0 2px #c6d6ad66)" : undefined }}>
            <HunterRigPreview appearance={worn.appearance} prostheticsVisualV1={clinical} armorId={snapshot.loadout.armorId} weaponIds={weaponIds} gearIds={kit.gearIds} size={PLAYER_RIG_SIZE} facing={player.facing} pose={pose}
              showArmor={standard} showGauntlet={standard} maskWorn={kit.maskWorn}
              label={`${worn.name} · ${standard ? "équipement personnel" : snapshot.draft.equipment === "blades" ? "lames seules" : "sans armes, armure ni appareils"}`}
              gauntletVariantId={worn.gauntletVariantId} heavyWearV146={standard ? worn.heavyWear : undefined}
              phase={props.reducedMotion ? 0 : snapshot.tick / 18} speed={props.reducedMotion ? 0 : speed} verticalVelocity={hybrid.player.vz}
              aiming={player.cooldown > 12 && standard} aimAngle={shotTo ? Math.atan2(shotTo.y - shotFrom.y, shotTo.x - shotFrom.x) : undefined} bladesExtended={player.cooldown > 0 && weaponIds.includes("wristblades")} />
            <DropDevice transport="pod" visible={snapshot.phase === "insertion" && !hybrid.player.grounded} />
            {recentAttack && !rangedAttack && <i className={styles.attackArc} style={{ transform: `scaleX(${player.facing})` }} data-reserve-attack={recentAttack.kind} />}
          </div><span className={styles.actorName} style={labels.player} data-actor-label="player">{worn.name}</span>
        </div>
        <ReserveHuntCanopyOverlayV1 scene={scene} player={player} z={hybrid.player.z} readout={dive} preview={showDiveReadout} expandedHabitat={expandedHabitat} viewScale={scale}
          feedback={diveFeedback} tick={snapshot.tick} reducedMotion={!!props.reducedMotion} />
        <svg className={styles.enemyTelegraphs} width={bounds.width} height={bounds.height} viewBox={`0 0 ${bounds.width} ${bounds.height}`} aria-hidden="true">
          {contacts.filter(contact => contact.windup?.target.sceneId === scene.id).map(contact => {
            const prey = localPrey.find(candidate => candidate.id === contact.id)!, attack = contact.windup!;
            const from = reserveSceneProjectV2(scene, prey, hybrid.actors[prey.id].z + 70), target = reserveSceneProjectV2(scene, attack.target);
            const aim = reserveSceneProjectV2(scene, attack.target, attack.target.z + 60), progress = clamp((snapshot.tick - attack.startedTick) / Math.max(1, attack.resolveTick - attack.startedTick), 0, 1);
            return <g key={contact.id} data-enemy-telegraph={attack.kind} data-telegraph-prey={contact.id} opacity={props.reducedMotion ? .8 : .55 + progress * .35}>
              <path d={`M${from.x} ${from.y}L${aim.x} ${aim.y}`} stroke="#dfb46f" strokeWidth="1.5" strokeDasharray="7 8" />
              <ellipse cx={target.x} cy={target.y} rx="30" ry="13" stroke="#e7b46b" strokeWidth="2" fill="#db9b391a" />
              <path d={`M${target.x - 12} ${target.y - 7}l24 14m0-14-24 14`} stroke="#efc58a" strokeWidth="2" />
            </g>;
          })}
          {feedback.filter(event => snapshot.tick - event.tick < 7).map(event => {
            const target = reserveSceneProjectV2(scene, event.target, event.target.z + 64), origin = contactById.has(event.preyId) ? localPrey.find(prey => prey.id === event.preyId) : undefined;
            const from = origin ? reserveSceneProjectV2(scene, origin, hybrid.actors[origin.id].z + 70) : null;
            return <g key={event.id} data-enemy-impact={event.kind} data-hit-player={event.hitPlayer} opacity={props.reducedMotion ? .7 : 1 - (snapshot.tick - event.tick) / 8}>
              {from && ["shot", "burst", "net"].includes(event.kind) && <path d={`M${from.x} ${from.y}L${target.x} ${target.y}`} stroke="#f5cb92" strokeWidth={event.kind === "burst" ? 3 : 2} />}
              <circle cx={target.x} cy={target.y} r={event.hitPlayer ? 17 : 10} fill="none" stroke={event.hitPlayer ? "#f4af7b" : "#d8c99e"} strokeWidth="3" />
              <path d={`M${target.x - 9} ${target.y}h18m-9-9v18`} stroke="#f4d0a6" strokeWidth="2" />
            </g>;
          })}
        </svg>
        {projectileTarget && shotTo && <svg className={styles.combatFx} width={bounds.width} height={bounds.height} viewBox={`0 0 ${bounds.width} ${bounds.height}`} aria-hidden="true" data-reserve-projectile={rangedKind}>
          <path d={`M${shotFrom.x} ${shotFrom.y}L${shotTo.x} ${shotTo.y}`} fill="none" stroke={rangedKind === "net" ? "#b4d8c6" : rangedKind === "plasma" ? "#9de9fa" : "#d8d6b7"} strokeWidth={rangedKind === "plasma" ? 4 : 1.5} strokeOpacity=".72" />
          {rangedKind === "net" ? <g transform={`translate(${shotTo.x},${shotTo.y})`} stroke="#bee1d0" strokeWidth="1" fill="none"><path d="M-30-30H30V30H-30ZM-30-15H30M-30 0H30M-30 15H30M-15-30V30M0-30V30M15-30V30" /><path d="m-30-30 60 60m0-60-60 60" strokeOpacity=".5" /></g>
            : rangedKind === "disc" ? <ellipse cx={shotTo.x} cy={shotTo.y} rx="16" ry="6" fill="#dcdcbf" stroke="#fff7d9" />
            : <circle cx={shotTo.x} cy={shotTo.y} r={rangedKind === "plasma" ? 8 : 3} fill={rangedKind === "plasma" ? "#e4faff" : "#f2dfb6"} />}
        </svg>}
      </div>
      <div className={styles.atmosphere} aria-hidden="true" />
      <div className={styles.topHud}><span className={styles.mode}>{MODE[scene.mode]}</span><span>{captured} / {snapshot.prey.length} EN STASE</span>
        <span className={escapeRemaining < 3600 && !allResolved ? styles.urgent : ""}>{snapshot.phase === "extraction" ? "À BORD · RAPPEL" : allResolved ? "RETOUR AU VAISSEAU" : escapeRemaining > 0 ? `ÉVASION · ${timeLabel(escapeRemaining)}` : "ÉVASION POSSIBLE"}</span>
        {player.cloak && <span>CAMOUFLAGE ACTIF</span>}</div>
      <RouteMap world={world} scene={scene} visited={hybrid.visitedSceneIds} />
      {!showRescue && (selectedPrey || showDiveReadout && dive.locked) && snapshot.phase === "hunt" && <div ref={targetHudRef} className={styles.targetHud} data-dive-active={diveActive} data-reserve-target={selectedPrey?.id ?? "locked-point"} data-target-reason={showDiveReadout ? dive.reason : attackReadout.reason}
        data-target-can-hit={showDiveReadout ? dive.canStart : attackReadout.canHit} data-target-visibility={selectedContact?.visibility ?? "lost"} data-target-mode={showDiveReadout ? "dive" : "normal"} aria-label="Contact de chasse">
        <div className={styles.targetIdentity}><span>{showDiveReadout ? dive.kind === "stun" ? "EMBUSCADE · NEUTRALISATION" : "EMBUSCADE · LÉTALE" : selectedContact?.visibility === "outline" ? "SIGNATURE PARTIELLE" : attackIntent === "stun" ? "NEUTRALISATION" : "ATTAQUE LÉTALE"}{selectedContact?.visibility === "visible" ? ` · ${ENEMY_INTENT[selectedContact.intent]}` : ""}</span><strong>{selectedContact?.visibility === "outline" ? "Contact masqué" : selectedPrey ? reservePreyLabelV1(selectedPrey.definitionId, selectedPrey.id) : "Point engagé · contact perdu"}</strong>
          <small>{diveActive ? diveReadoutLabel(dive) : selectedContact?.windup ? ENEMY_ATTACK[selectedContact.windup.kind] : showDiveReadout ? diveReadoutLabel(dive) : selectedPrey?.status === "stunned" ? "Immobilisé · approche pour la stase" : attackReadoutLabel(attackReadout)}</small></div>
        {!diveActive && selectedPrey && selectedContact?.visibility === "visible" && <div className={styles.targetBars}><label>Vitalité<meter min={0} max={reservePreyV1(selectedPrey.definitionId)!.maxHealth} value={selectedPrey.hp} aria-label="Vitalité du contact" /></label>
          <label>Neutralisation<progress value={selectedPrey.stun} max={100} aria-label="Progression de neutralisation" data-target-stun={selectedPrey.stun} /></label></div>}
        {showDiveReadout && <div className={styles.diveCommitment} data-reserve-dive-readout={dive.phase}>{!diveActive && <span>{dive.energyCost} ÉNERGIE · POINT FIXÉ AU DÉPART</span>}{diveActive && <progress max={1} value={dive.progress} aria-label={dive.phase === "windup" ? "Préparation de la chute" : dive.phase === "dive" ? "Progression de la descente" : "Récupération après réception"} />}</div>}
        {!diveActive && selectedPrey?.status === "stunned" && selectedContact?.visibility === "visible" && <div className={styles.targetCapture}><span>{selectedPrey.captureTicks > 0 ? "Caisson en fermeture" : `Reprise possible dans ${Math.max(0, Math.ceil((selectedPrey.stunnedUntil - snapshot.tick) / 30))} s`}</span>
          <progress value={selectedPrey.captureTicks} max={45} aria-label="Fermeture du caisson" data-capture-progress={selectedPrey.captureTicks} /></div>}
      </div>}
      {showRescue && <div ref={targetHudRef} className={`${styles.targetHud} ${styles.rescueHud}`} data-reserve-rescue-hud data-rescue-ready={rescue.canRescue} aria-label={`Secours de ${rescue.name}`}>
        <div className={styles.targetIdentity}><span>COMPAGNON À TERRE</span><strong>{rescue.name}</strong><small>{rescueReadoutLabel(rescue)}</small></div>
        <div className={styles.rescueProgress}><progress value={rescue.progress} max={rescue.requiredTicks} aria-label="Stabilisation du compagnon" /><span>{rescue.progress > 0 ? `${Math.ceil((rescue.requiredTicks - rescue.progress) / 3) / 10} s` : "MAINTENIR · 2 s"}</span></div>
        <p>Un mouvement ou un coup interrompt le soin. Après stabilisation, couvre sa retraite jusqu’à la navette.</p>
      </div>}
      <div ref={tacticalHudRef} className={styles.tacticalReadout} data-reserve-tactical-readout style={tacticalHudTop === undefined ? undefined : { top: tacticalHudTop }} data-hud-contact={!!selectedPrey || showRescue} data-readout-quiet={snapshot.tick - Math.max(player.landTick, hybrid.transition?.tick ?? 0) > 180}><span>{scene.landmark}</span>
        {habitat.enabled && (habitat.cover || elevatedHabitat || nativePlatform) && <div className={styles.habitatReadout} data-reserve-habitat-readout data-habitat-mode={nativePlatform ? "platform" : habitat.mode} data-habitat-cover={habitat.cover?.reason ?? "none"}>
          {(elevatedHabitat || nativePlatform) && <strong><i aria-hidden="true">↟</i>{nativePlatform ? "Palier" : habitat.mode === "climb" ? "Ascension" : habitat.mode === "descend" ? "Descente" : habitat.mode === "leap" ? "Bond de branche" : "Poste de canopée"}<small>{scene.mode === "side" ? nativePlatform ? "APPUI STABLE" : "AU-DESSUS DU PASSAGE" : scene.mode === "isometric" ? "AU-DESSUS DU TERRAIN" : player.y < scene.height / 3 ? "PLAN ARRIÈRE" : player.y > scene.height * 2 / 3 ? "PLAN AVANT" : "PLAN CENTRAL"}</small></strong>}
          {canopyDirections.length > 0 && <span className={styles.canopyDirections} aria-label="Directions des branches reliées">Bondir · {canopyDirections.join(" · ")}</span>}
          {habitat.cover && <span><i aria-hidden="true">◒</i>{habitat.cover.reason === "hidden" ? "Couvert · immobile" : habitat.cover.reason === "moving" ? "Couvert · mouvement perceptible" : habitat.cover.reason === "exposed" ? `Position exposée · ${Math.max(1, Math.ceil(habitat.cover.revealTicks / 30))} s` : "Au-dessus du couvert"}<small>{habitat.cover.label}</small></span>}
        </div>}
        <small>{snapshot.supports.length ? `GROUPE · ${ORDER[hybrid.order]}` : "CHASSE EN SOLITAIRE"}</small>
        {snapshot.supports.some(actor => actor.status === "active" && !rescue.evacuatingIds.includes(actor.id) && hybrid.actors[actor.id]?.sceneId !== scene.id) && <small>{hybrid.order === "hold" && snapshot.phase !== "extraction" ? "Position tenue dans un autre secteur" : "Alliés en route par le territoire"}</small>}
        {snapshot.supports.some(actor => actor.status === "down") && <strong className={styles.groupWarning}>{snapshot.supports.filter(actor => actor.status === "down").map(actor => actor.name).join(" · ")} à terre</strong>}
        {rescue.evacuatingIds.length > 0 && <strong className={styles.evacuationReadout} data-reserve-evacuating>{snapshot.supports.filter(actor => rescue.evacuatingIds.includes(actor.id)).map(actor => actor.name).join(" · ")} rejoint la navette</strong>}
        {hybrid.combo > 1 && snapshot.tick < hybrid.comboUntil && <b>ENCHAÎNEMENT ×{hybrid.combo}</b>}
      </div>
      {showCompass && suggestedLabel && suggestedScreen && <div className={styles.compass} style={{ left: clamp(suggestedScreen.x, 70, viewport.width - 70), top: clamp(suggestedScreen.y, 135, viewport.height - 65) }} aria-label={`Accès hors champ : ${suggestedLabel}`} data-reserve-waypoint={returnCap ? "return" : suggestedPortal?.id}>
        <i style={{ transform: `rotate(${Math.atan2(suggestedScreen.y - viewport.height * .5, suggestedScreen.x - viewport.width * .5)}rad)` }}>➜</i><span>{suggestedLabel}</span>
      </div>}
      <div ref={hintRef} className={styles.hint} data-context-action={urgentHint ? snared ? "snared" : "threat" : diveActive || showDiveReadout && dive.targetPoint ? "dive" : rescue.canRescue ? "rescue" : nearStunned ? "capture" : nearReturn ? "extract" : traversing ? "traversal" : descentBlocked ? "descent-blocked" : habitat.canInteract && habitat.prompt ? habitat.mode === "perch" ? "descend" : "climb" : nearPortal ? "portal" : "hunt"}>
        {(rescue.canRescue || nearStunned || nearReturn || nearPortal || habitat.canInteract) && !traversing && !diveActive && !urgentHint && !(showDiveReadout && dive.targetPoint) && <kbd>{prompt("interact")}</kbd>}<span>{hint}</span>
      </div>
      {transition && <div className={styles.transition} aria-live="polite" style={{ opacity: props.reducedMotion ? 1 : clamp((54 - transitionAge) / 15, 0, 1) }}><small>{MODE[scene.mode]}</small><strong>{scene.name}</strong></div>}
      </>}
    </div>
    {showReturnDossier && <ReturnDossier field={snapshot} mode="field" interactPrompt={prompt("interact")} inactive={paused || !!props.externallyPaused} />}
    <div className={styles.events} role="status" aria-live="polite"><span>{failure || (deployment.active ? deployment.label : snapshot.lastEvent)}</span><time aria-hidden="true">{timeLabel(snapshot.tick)}</time></div>
    <div className={styles.controls} aria-label="Commandes tactiles de chasse" inert={paused || !!props.externallyPaused || deployment.active} data-deployment-controls-locked={deployment.active}>
      <div className={styles.dpad}>{control("up", "↑", styles.up)}{control("left", "←", styles.left)}{control("down", "↓", styles.down)}{control("right", "→", styles.right)}</div>
      <div className={styles.primaryControls} data-canopy-actions={showDiveControls}>{control("stun", "Neutraliser")}{control("lethal", "Attaquer")}{control("jump", snared ? "Rompre le filet" : habitat.mode === "perch" ? "Bondir" : "Sauter")}{showDiveControls ? <>{diveControl("stun")}{diveControl("lethal")}</> : control("dodge", "Esquiver")}{control("interact", rescue.canRescue ? "Secourir" : nearStunned || nearReturn ? "Interagir" : descentBlocked ? "Descente bloquée" : habitat.canInteract ? habitat.mode === "perch" ? "Descendre" : "Grimper" : nearPortal ? "Entrer" : "Interagir")}</div>
      <div className={styles.utilityControls}>{control("scan", "Scanner")}{control("cloak", "Camouflage")}{control("mount", player.mounted ? "Descendre" : "Monter")}{control("order", "Ordre")}</div>
    </div>
    {(paused || props.externallyPaused || assetError || failure) && !done(snapshot) && <div className={styles.pause}>
      <div ref={pauseRef} className={styles.pausePanel} role="dialog" aria-modal="true" aria-label="Pause de chasse" tabIndex={-1} onKeyDown={trapPauseFocus} data-reserve-pause-tab={pauseTab}>
        <div className={styles.pauseHeader}><div><span className={styles.eyebrow}>{props.temporary ? "POSITIONS CONSERVÉES DANS CET ESSAI" : "POSITIONS ET MANIFESTE CONSERVÉS"}</span><h3>{failure ? props.temporary ? "Confirmation en attente" : "Sauvegarde en attente" : assetError ? "Territoire en attente" : deployment.active ? "Déploiement en pause" : "Chasse en pause"}</h3></div><span className={styles.pauseClock}>{timeLabel(snapshot.tick)}</span></div>
        {props.temporary && <p className={styles.pauseError}>Quitter cet essai abandonne son état temporaire. Ta campagne reste conservée.</p>}
        <div className={styles.pauseTabs} role="tablist" aria-label="Dossier de terrain" onKeyDown={navigatePauseTabs}><button id="reserve-pause-hunt" type="button" role="tab" tabIndex={pauseTab === "hunt" ? 0 : -1} aria-controls="reserve-pause-content" aria-selected={pauseTab === "hunt"} onClick={() => setPauseTab("hunt")} data-pause-tab="hunt">Chasse</button><button id="reserve-pause-map" type="button" role="tab" tabIndex={pauseTab === "map" ? 0 : -1} aria-controls="reserve-pause-content" aria-selected={pauseTab === "map"} onClick={() => setPauseTab("map")} data-pause-tab="map">Territoire</button></div>
        {(failure || assetError) && <p className={styles.pauseError} role="alert">{failure || assetError}</p>}
        <div id="reserve-pause-content" className={styles.pauseBody} role="tabpanel" aria-labelledby={pauseTab === "map" ? "reserve-pause-map" : "reserve-pause-hunt"}>
          {pauseTab === "map" ? <ReserveHuntTacticalMapV2 field={snapshot} world={world} destinationSceneId={destinationSceneId} onDestination={setDestinationSceneId} /> : <>
            <div className={styles.pauseBrief} style={{ backgroundImage: `linear-gradient(90deg,#08160ff2,#08160f88),url("${scene.background}")` }}><span>{world.name.toUpperCase()}</span><h4>{scene.name}</h4><p>{deployment.active ? deployment.label : scene.landmark}</p><small>{deployment.active ? "DÉPLOIEMENT AVANT LA CHASSE" : MODE[scene.mode]}</small></div>
            <div className={styles.pauseObjective}><div><span>{snapshot.phase === "extraction" ? "À BORD" : allResolved ? "RETOUR" : "OBJECTIF DE CHASSE"}</span><h4>{snapshot.phase === "extraction" ? "Rappeler le groupe" : allResolved ? "Rejoindre le vaisseau" : "Traquer les proies du manifeste"}</h4><p>{snapshot.phase === "extraction" ? "Tu es protégé à bord. Les alliés restent sur le terrain jusqu’à leur arrivée au point de retour." : allResolved ? "Les rencontres du manifeste sont résolues. Le retour confirme les prises et l’état du groupe." : "Observe les pistes, neutralise une proie puis maintiens Interagir près d’elle pour fermer le caisson."}</p></div><strong>{captured}<small>EN STASE / {snapshot.prey.length}</small></strong></div>
            <ReserveHuntEquipmentManifestV1 field={snapshot} appearance={worn.appearance} />
            {!deployment.active && (snapshot.phase === "hunt" || snapshot.phase === "extraction") && <ReturnDossier field={snapshot} mode="pause" interactPrompt={prompt("interact")} />}
            <div className={styles.pauseGuide}><p><b>{prompt("stun")}</b> Neutraliser · la jauge claire montre la perte de résistance.</p><p><b>{prompt("interact")}</b> Capturer, extraire ou franchir une entrée selon ta position.</p><p><b>{prompt("dodge")}</b> Esquiver · déplace-toi hors de la ligne d’une attaque annoncée.</p></div>
            {habitat.enabled && <section className={styles.habitatGuide} aria-label={expandedHabitat && !forestHabitat ? "Couverts du territoire" : "Arbres et couverts"}><h4>{expandedHabitat && !forestHabitat ? "Rompre la ligne de vue" : "Prendre la hauteur, perdre la trace"}</h4>
              {expandedHabitat && !forestHabitat ? <p>Les roches et les débris offrent des refuges. Rejoins leur appui avant de t’y immobiliser ; les rebords se gagnent en sautant.</p>
                : <p>{expandedHabitat ? "Approche un tronc marqué depuis le sol ou un palier. " : "Les arbres marqués se rejoignent à pied. "}<b>{prompt("interact")}</b> monte au tronc ou redescend ; <b>{prompt("jump")} + direction</b> rejoint une branche reliée. {expandedHabitat ? "La flèche du bond indique la direction à tenir à l’écran." : "Le plan du sol et la hauteur restent distincts."}</p>}
              <p>{expandedHabitat && !forestHabitat ? "Immobilise-toi dans un couvert pour réduire la détection visuelle. " : "Immobilise-toi dans les herbes, les fourrés ou la ramure pour réduire la détection visuelle. "}Les proies utilisent aussi ces refuges. Un tir ou un mouvement révèle ta présence ; le flair, le scanner et la proximité peuvent encore te trahir.</p>
              <p>{expandedHabitat && !forestHabitat ? "Ces refuges masquent une silhouette sans arrêter les projectiles. Repère les obstacles solides pour te protéger des tirs." : "La végétation ne bloque pas les projectiles. Une branche protège des attaques au sol, mais un tireur peut viser en hauteur."}</p></section>}
            {dive.enabled && (!expandedHabitat || forestHabitat) && <section className={styles.habitatGuide} aria-label="Embuscade depuis une branche"><h4>Choisir sa réception avant de fondre</h4><p>Depuis un appui stable, le repère au sol montre la réception possible sur une proie visible. Maintiens <b>{prompt("down")}</b>, puis <b>{prompt("stun")}</b> pour neutraliser en chute, ou <b>{prompt("lethal")}</b> pour une frappe létale. Les deux boutons de chute exécutent directement le même geste.</p><p>Le point est fixé dès l’engagement et coûte <b>{dive.energyCost} énergie</b>. Une proie qui s’écarte peut faire manquer l’attaque. La descente et la reprise d’appui doivent se terminer avant une nouvelle action ; une neutralisation réussie demande encore de fermer le caisson.</p></section>}
            {rescue.enabled && snapshot.supports.length > 0 && <section className={styles.habitatGuide} aria-label="Secourir le groupe"><h4>Stabiliser puis couvrir la retraite</h4><p>Rejoins le blessé à pied, sur le même appui, puis maintiens <b>{prompt("interact")}</b> pendant deux secondes. Le secours prend la priorité sur une entrée ou une capture voisine. Bouger, attaquer ou recevoir un coup interrompt le geste.</p><p>Le compagnon retrouve seulement de quoi se déplacer et regagne la navette. Il ne combat plus et ignore les ordres de traque pendant sa retraite. Ses blessures restent inscrites pour les soins au retour ; garde sa route dégagée.</p></section>}
            {snapshot.supports.length > 0 && <p className={styles.pauseSquad}>Groupe · {ORDER[hybrid.order]}<span>{snapshot.supports.map(actor => `${actor.name}${actor.status === "extracted" ? " · à bord" : actor.status === "down" ? " · à terre" : reserveHuntSupportEvacuatingV1(snapshot, actor.id) ? " · en évacuation" : ""}`).join(" / ")}</span></p>}
          </>}
        </div>
        <div className={styles.pauseActions}><button ref={firstButton} type="button" disabled={!!props.externallyPaused || !assetsReady || !!assetError} onClick={resume}>{failure ? "Réessayer et reprendre" : assetsReady ? deployment.active ? "Continuer le déploiement" : "Reprendre la chasse" : "Chargement du territoire…"}</button>
          {!!assetError && <button type="button" onClick={() => { setAssetsReady(false); setAssetError(""); setAssetAttempt(value => value + 1); }}>Recharger les visuels</button>}
          {props.onSettings && <button type="button" onClick={() => { if (flush()) props.onSettings?.(); }}>Commandes et réglages</button>}
          <button type="button" onClick={exit} disabled={!!props.externallyPaused}>{props.temporary ? "Quitter l’essai" : "Sauvegarder et quitter"}</button></div>
      </div>
    </div>}
    {done(snapshot) && <p className={styles.terminal}>Le territoire est clos. Le bilan conserve les captures, les pertes et l’état du groupe avant la prochaine sortie.</p>}
  </section>;
}
