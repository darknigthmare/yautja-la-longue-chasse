"use client";
import { resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";
import { normalizeHunterAppearanceV146 } from "./save";

/* Registered game art keeps its native atlas framing and transparent edges. */
/* eslint-disable @next/next/no-img-element */

import { useMemo, type CSSProperties, type ReactNode } from "react";
import HunterRigPreview from "./HunterRigPreview";
import { solveHunterRig, type HunterRigFrame } from "./hunterRig";
import { sampleYautjaFaceV267 } from "./facialPerformanceV267";
import { reserveArtNativeFrameStyleV1 } from "./reserveArtFrameV1";
import type { HunterAppearance, SaveGame, WeaponId } from "./types";
import { expeditionMemberAppearance, expeditionMemberLoadout, type ExpeditionMemberId } from "./systems/planetInsertion";
import { mobilitySourceArt } from "./systems/mobility/sourceArt";
import companions from "./data/companionCatalogueV56.json";
import { COMPANION_PILOT_ART } from "./companionPilotArt";
import { reservePreyV1, type ReserveArtV1 } from "./systems/reserveHuntCatalogueV1";
import type { ReserveHuntFieldV1, ReserveFieldSupportV1 } from "./systems/reserveHuntSimulationV1";
import { reserveHuntDeploymentHeightV1, type ReserveHuntDeploymentReadoutV1, type ReserveHuntDeploymentEventReadoutV1 } from "./systems/reserveHuntDeploymentV1";
import { reserveHuntSceneV2, reserveSceneBoundsV2, reserveSceneProjectV2 } from "./systems/reserveHuntWorldsV2";
import styles from "./ReserveHuntDeploymentSceneV1.module.css";

export const RESERVE_DEPLOYMENT_CARGO_ART_V1 = "/game/clan-war/v240/terrain/mission-cargo-crate-ground.png";
type Event = ReserveHuntDeploymentEventReadoutV1;
type Camera = { x: number; y: number; scale: number; sceneId: string };
export interface ReserveHuntDeploymentScenePropsV1 {
  field: ReserveHuntFieldV1;
  save: SaveGame;
  readout: ReserveHuntDeploymentReadoutV1;
  viewport: { width: number; height: number };
  paused: boolean;
  reducedMotion: boolean;
  handoff: Camera;
  ground?: ReactNode;
  actorSpeeds?: Readonly<Record<string, number>>;
  onSkip?(): void;
}
const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const smooth = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const STAGES = ["prey", "head-start", "cargo", "hunter", "ready"] as const;
const STAGE_NAMES = ["Dépose", "Avance", "Paquetage", "Chasseur", "Prêt"];
const PHASE_NAMES = { waiting: "À bord", freefall: "Chute libre", braking: "Freinage", landed: "Réception", ready: "Au sol" } as const;

/** A brief authored landing uses the existing bones and registered equipment.
 * Both feet retain the same lowest contact as the idle rig; no body part is
 * resized, no collision moves, and the final frame is the normal idle pose. */
export function reserveDeploymentLandingFrameV1(age: number, facing: -1 | 1, checkEquipment: boolean): HunterRigFrame {
  const idle = solveHunterRig({ pose: "idle", facing, phase: 0 });
  if (age >= 36) return idle;
  const settle = (1 - smooth((age - 4) / 22)) * (.65 + .35 * smooth(age / 4));
  const check = checkEquipment && age > 13 && age < 32 ? Math.sin(Math.PI * (age - 13) / 19) * .34 : 0;
  const jointRotations = {
    torso: -.17 * settle, head: .11 * settle,
    legFrontUpper: -.35 * settle, legFrontLower: .64 * settle,
    legBackUpper: .22 * settle, legBackLower: .43 * settle,
    armFrontUpper: -.2 * settle - check, armFrontLower: -.25 * settle - check,
    armBackUpper: .16 * settle, armBackLower: .15 * settle,
  };
  const bent = solveHunterRig({ pose: "idle", facing, phase: 0, jointRotations });
  const contact = (frame: HunterRigFrame) => Math.max(frame.bones.footFront.f, frame.bones.footBack.f);
  return solveHunterRig({ pose: "idle", facing, phase: 0, jointRotations, worldY: contact(idle) - contact(bent) });
}

function NativeArt({ art, facing = 1, frame = 0, width = 145 }: { art: ReserveArtV1; facing?: number; frame?: number; width?: number }) {
  const nativeFrame = reserveArtNativeFrameStyleV1(art, width);
  if (nativeFrame) return <span className={styles.sheet} aria-hidden="true" data-deployment-native-art={art.src}
    data-deployment-art-source="native" data-reserve-native-frame={art.nativeFrame!.rect.join(":")}
    style={{ ...nativeFrame, transform: `scaleX(${facing})` }} />;
  const columns = art.columns ?? 1;
  return art.kind === "sheet" ? <span className={styles.sheet} aria-hidden="true" data-deployment-native-art={art.src} style={{
    width, height: width * .75, backgroundImage: `url("${art.src}")`, backgroundSize: `${columns * 100}% 100%`,
    backgroundPosition: `${columns === 1 ? 0 : Math.min(columns - 1, frame) / (columns - 1) * 100}% 0`, transform: `scaleX(${facing})`,
  }} /> : <img alt="" className={styles.nativeArt} data-deployment-art-source={art.src.startsWith("data:image/svg+xml") ? "procedural" : "native"}
    data-deployment-native-art={art.src.startsWith("data:") ? undefined : art.src} src={art.src} draggable={false} style={{ width, transform: `scaleX(${facing})` }} />;
}
function supportArt(actor: ReserveFieldSupportV1, save: SaveGame): ReserveArtV1 | null {
  if (actor.kind === "mount") { const art = mobilitySourceArt(actor.id); return art ? { src: art.src, kind: "image" } : null; }
  const hound = save.houndsV147?.hounds.find(item => item.id === actor.id), nativeId = hound?.catalogueId ?? actor.id;
  const original = Object.hasOwn(COMPANION_PILOT_ART, nativeId) ? COMPANION_PILOT_ART[nativeId as keyof typeof COMPANION_PILOT_ART] : null;
  const entry = companions.entries.find(item => item.id === hound?.catalogueId);
  return original ? { src: original.src, kind: "image" } : entry ? { src: entry.imagePath, kind: "image" } : null;
}

function ActorBody({ event, field, save, appearance, reducedMotion, speed }: { event: Event; field: ReserveHuntFieldV1; save: SaveGame; appearance: HunterAppearance; reducedMotion: boolean; speed: number }) {
  const airborne = event.phase === "waiting" || event.phase === "freefall" || event.phase === "braking";
  const age = field.tick - event.landTick;
  const verticalVelocity = Math.max(0, (reserveHuntDeploymentHeightV1(event, field.tick - 1) - event.height) * 30);
  if (event.kind === "player") {
    const standard = field.draft.equipment === "standard";
    const weaponIds: readonly WeaponId[] = standard ? field.loadout.weaponIds : field.draft.equipment === "blades" ? ["wristblades"] : [];
    const landing = !airborne && age < 36 && !reducedMotion;
    return <HunterRigPreview appearance={appearance} armorId={field.loadout.armorId} weaponIds={weaponIds}
      gearIds={standard ? field.loadout.gearIds : []} size={132} facing={field.player.facing}
      showArmor={standard} showGauntlet={standard} maskWorn={standard && appearance.biomaskId !== null}
      label={`${save.profile.hunterName} · ${standard ? "équipement personnel" : field.draft.equipment === "blades" ? "lames seules" : "sans armes, armure ni appareils"}`}
      pose={airborne ? "fall" : "idle"} phase={reducedMotion || landing ? 0 : field.tick / 18} speed={0}
      verticalVelocity={verticalVelocity} bladesExtended={false} aiming={false}
      gauntletOpen={standard && landing && age >= 15 && age < 28}
      facePerformance={sampleYautjaFaceV267({ morph: appearance.bodyMorphId, now: field.tick / 30, reduceMotion: reducedMotion })}
      rigFrame={landing ? reserveDeploymentLandingFrameV1(age, field.player.facing, standard) : undefined}
      rigFrameSource={landing ? "locomotion" : undefined} />;
  }
  if (event.kind === "prey") {
    const actor = field.prey.find(item => item.id === event.id), definition = actor && reservePreyV1(actor.definitionId);
    if (!actor || !definition) return null;
    const moving = !airborne && actor.status === "active" && speed > 1;
    const frame = actor.status === "dead" || actor.status === "stunned" ? 5 : !reducedMotion && moving ? 1 + Math.floor(field.tick / 5) % 2 : 0;
    return <NativeArt art={definition.art} facing={actor.facing} frame={frame} width={definition.species === "human" ? 145 : 168} />;
  }
  if (event.kind === "support") {
    const actor = field.supports.find(item => item.id === event.id);
    if (!actor) return null;
    if (actor.kind === "acolyte") {
      const loadout = expeditionMemberLoadout(actor.id as ExpeditionMemberId), appearance = expeditionMemberAppearance(actor.id as ExpeditionMemberId);
      const landing = !airborne && age < 26 && speed <= 1 && !reducedMotion;
      return <HunterRigPreview appearance={appearance} armorId={loadout.armorId}
        weaponIds={loadout.weaponIds} gearIds={loadout.gearIds} size={122} facing={actor.facing}
        pose={airborne ? "fall" : speed > 1 ? "run" : "idle"} phase={reducedMotion || landing ? 0 : field.tick / 18}
        speed={reducedMotion ? 0 : speed} verticalVelocity={verticalVelocity} aiming={false} bladesExtended={false}
        facePerformance={sampleYautjaFaceV267({ morph: appearance.bodyMorphId, now: field.tick / 30, reduceMotion: reducedMotion })}
        rigFrame={landing ? reserveDeploymentLandingFrameV1(age, actor.facing, false) : undefined} rigFrameSource={landing ? "locomotion" : undefined} />;
    }
    const art = supportArt(actor, save);
    return art ? <NativeArt art={art} facing={actor.facing} width={actor.kind === "mount" ? 220 : 135} /> : <span className={styles.telemetry}>Signal de {actor.name}</span>;
  }
  return <img className={styles.cargo} src={RESERVE_DEPLOYMENT_CARGO_ART_V1} alt="Caisse du paquetage déjà préparé" draggable={false}
    data-deployment-native-art={RESERVE_DEPLOYMENT_CARGO_ART_V1} data-deployment-cargo-equipment={field.draft.equipment} />;
}

/** These transport outlines and impact particles are original vector effects.
 * The passenger, crate and landscape remain their registered native artwork. */
function Transport({ event, tick, reducedMotion }: { event: Event; tick: number; reducedMotion: boolean }) {
  if (event.phase === "waiting" || tick >= event.landTick + 18) return null;
  const opening = event.canopyOpen ? reducedMotion ? 1 : smooth((tick - event.openTick + 1) / 13) : 0;
  const grounded = tick >= event.landTick;
  const fade = grounded ? 1 - clamp((tick - event.landTick) / 18) : 1;
  return <svg className={styles.transport} viewBox="0 0 220 220" aria-hidden="true" data-deployment-transport={event.transport}
    data-deployment-canopy-open={event.canopyOpen} data-deployment-opening={opening}
    style={{ opacity: fade, transform: `translateX(-50%) rotate(${grounded && !reducedMotion ? (tick - event.landTick) * 2 : 0}deg)` }}>
    {event.transport === "parachute" ? <g style={{ transform: `translate(${110 * (1 - (.12 + opening * .88))}px,${190 * (1 - (.08 + opening * .92))}px) scale(${.12 + opening * .88},${.08 + opening * .92})` }}>
      <path d="M8 68C20 1 199 1 212 68Q190 55 170 69Q149 55 130 69Q110 56 90 69Q69 55 50 69Q29 55 8 68Z" fill="#617361" stroke="#cbd1b2" strokeWidth="1.7" />
      <path d="M50 69Q51 11 110 17Q168 11 170 69M90 69Q84 16 110 17Q136 16 130 69" fill="none" stroke="#bec8a8" strokeWidth="1.4" />
      <path d="M8 68 98 196M50 69 102 196M90 69 106 196M130 69 114 196M170 69 118 196M212 68 122 196" fill="none" stroke="#d7d2b5" strokeWidth="1.1" />
      <path d="m99 192 4 22m18-22-4 22m-14-10h14" fill="none" stroke="#323d31" strokeWidth="5" />
    </g> : <>
      <path d={event.transport === "heavy" ? "m21 91 25-42h128l25 42v108H21Z" : "m64 40 46-23 46 23 19 147-21 22H66l-21-22Z"} fill="#152b2bc9" stroke="#93aaa1" strokeWidth="3" />
      <path d="M69 54h82M48 174h124M68 193h84M48 91v72m124-72v72" fill="none" stroke="#c8ae77" strokeWidth="3" />
      {event.phase === "braking" && <g data-deployment-braking-jets opacity={reducedMotion ? .6 : .7 + Math.sin(tick * .8) * .15}>
        <path d="m44 200 11 19 8-19m94 0 8 19 11-19" fill="#b7d2b5" /><path d="m50 200 5 12 4-12m104 0 3 12 4-12" fill="#f2d2a0" />
      </g>}
    </>}
  </svg>;
}
function LandingDust({ age, reducedMotion, heavy }: { age: number; reducedMotion: boolean; heavy: boolean }) {
  if (age < 0 || age > 24) return null;
  const amount = clamp(age / 24), width = heavy ? 160 : 120;
  return <svg className={styles.dust} viewBox="0 0 180 72" width={width} height={width * .4} aria-hidden="true" data-deployment-impact
    style={{ opacity: reducedMotion ? .28 : (1 - amount) * .72, transform: `translate(-50%,-50%) scale(${reducedMotion ? 1 : .55 + amount * 1.15})` }}>
    <ellipse cx="90" cy="40" rx="68" ry="17" fill="none" stroke="#c6b898" strokeWidth={reducedMotion ? 1 : 3 * (1 - amount) + 1} />
    {!reducedMotion && [0, 1, 2, 3, 4, 5].map(index => <ellipse key={index} cx={29 + index * 24} cy={38 - Math.sin(index * 2.1) * 8 - amount * 12}
      rx={13 + index % 3 * 3} ry={8 + index % 2 * 4} fill="#b8b19b" opacity=".55" />)}
  </svg>;
}

export default function ReserveHuntDeploymentSceneV1({ field, save, readout, viewport, paused, reducedMotion, handoff, ground, actorSpeeds = {}, onSkip }: ReserveHuntDeploymentScenePropsV1) {
  const wornAppearance = useMemo(() => resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146).appearance, [save]);
  const scene = reserveHuntSceneV2(field.worldId, readout.focusSceneId);
  if (!readout.enabled || !readout.active || !scene || !field.hybrid) return null;
  const bounds = reserveSceneBoundsV2(scene), tick = field.tick;
  const actors = readout.events.map(event => {
    const prey = event.kind === "prey" ? field.prey.find(actor => actor.id === event.id) : undefined;
    const support = event.kind === "support" ? field.supports.find(actor => actor.id === event.id) : undefined;
    const actor = prey ?? support, motion = field.hybrid!.actors[event.id];
    const grounded = tick >= event.landTick;
    const point = grounded && actor ? actor : event;
    const sceneId = grounded && motion ? motion.sceneId : event.sceneId;
    const hidden = event.phase === "waiting" || sceneId !== scene.id || prey?.status === "escaped" || support?.status === "extracted";
    const visualHeight = reducedMotion && event.height > 0 ? 48 : event.height;
    return { event, point: reserveSceneProjectV2(scene, point), landing: reserveSceneProjectV2(scene, event), sceneId, hidden, visualHeight };
  });
  const preyStage = readout.stage === "prey" || readout.stage === "head-start";
  const desired = actors.filter(actor => readout.focusActorIds.includes(actor.event.id) && actor.sceneId === scene.id
    && (preyStage ? actor.event.kind === "prey" : readout.stage === "cargo" ? actor.event.kind === "cargo" : actor.event.kind === "player" || actor.event.kind === "support"));
  const released = desired.filter(actor => !actor.hidden), focus = released.length ? released : desired;
  const points = focus.length ? focus.map(actor => ({
    x: reducedMotion ? actor.landing.x : actor.point.x,
    y: (reducedMotion ? actor.landing.y : actor.point.y) - actor.visualHeight,
  })) : [{ x: bounds.width / 2, y: bounds.height / 2 }];
  const left = Math.min(...points.map(point => point.x)), right = Math.max(...points.map(point => point.x));
  const top = Math.min(...points.map(point => point.y)) - 275, bottom = Math.max(...points.map(point => point.y)) + 48;
  const baseScale = Math.min(clamp(viewport.height / 540, .5, 1.1), Math.max(.25, (viewport.width - 30) / (right - left + 240)),
    Math.max(.25, (viewport.height - 114) / (bottom - top)));
  const x = clamp((left + right) / 2 - viewport.width / baseScale / 2, 0, Math.max(0, bounds.width - viewport.width / baseScale));
  const y = (top + bottom) / 2 - (viewport.height * .52) / baseScale;
  const hunter = readout.events.find(event => event.kind === "player")!;
  const handoffAmount = handoff.sceneId === scene.id && reducedMotion && !preyStage ? 1
    : handoff.sceneId === scene.id && tick >= hunter.landTick ? smooth((tick - hunter.landTick) / Math.max(1, readout.readyTick - hunter.landTick)) : 0;
  const camera = { x: x + (handoff.x - x) * handoffAmount, y: y + (handoff.y - y) * handoffAmount,
    scale: baseScale + (handoff.scale - baseScale) * handoffAmount };
  const focusedImpact = focus.find(actor => tick >= actor.event.landTick && tick < actor.event.landTick + 8);
  const shake = save.settings.screenShake && !reducedMotion && focusedImpact
    ? Math.sin((tick - focusedImpact.event.landTick) * 2.2) * (1 - (tick - focusedImpact.event.landTick) / 8) * 2 : 0;
  const stageStyle: CSSProperties = { width: bounds.width, height: bounds.height,
    transform: `translate(${-camera.x * camera.scale + shake}px,${-camera.y * camera.scale}px) scale(${camera.scale})` };
  const currentStage = STAGES.indexOf(readout.stage as typeof STAGES[number]);
  const active = released.find(actor => actor.event.kind === "player") ?? released.find(actor => actor.event.phase !== "ready") ?? released[0];
  const visibleName = active?.event.kind === "player" ? save.profile.hunterName : active?.event.name;
  const remaining = Math.max(0, Math.ceil((readout.readyTick - tick) / 30));
  const freefall = actors.some(actor => !actor.hidden && actor.event.phase === "freefall");
  return <div className={styles.sequence} role="region" aria-label="Déploiement aérien de la Réserve" data-reserve-deployment-v1
    data-deployment-stage={readout.stage} data-deployment-tick={tick} data-deployment-scene={scene.id}
    data-deployment-paused={paused} data-deployment-reduced-motion={reducedMotion} data-deployment-camera-x={camera.x}
    data-deployment-camera-y={camera.y} data-deployment-scale={camera.scale} data-deployment-handoff={handoffAmount}
    style={{ backgroundColor: scene.ambientColor, backgroundImage: `linear-gradient(180deg,${scene.ambientColor}33,${scene.ambientColor}77),url("${scene.background}")`,
      backgroundPosition: `${45 + camera.x / bounds.width * 20}% ${40 + camera.y / bounds.height * 15}%` }}>
    <div className={styles.stage} style={stageStyle} aria-hidden="true">
      {ground}
      {scene.props.map(prop => { const point = reserveSceneProjectV2(scene, prop, prop.z); return <img key={prop.id} className={styles.prop} src={prop.art} alt="" draggable={false}
        style={{ left: point.x - prop.width / 2, top: point.y - prop.height, width: prop.width, height: prop.height,
          zIndex: prop.layer === "front" ? 5000 : prop.layer === "back" ? 2 : prop.layer === "ground" ? 3 : Math.round(point.depth) + 100,
          opacity: prop.layer === "front" ? .4 : undefined }} />; })}
      {actors.map(({ event, point, landing, sceneId, hidden, visualHeight }) => {
        const age = tick - event.landTick, airborne = event.height > 0;
        const sway = airborne && !reducedMotion ? Math.sin((tick - event.releaseTick) / 15) * (event.phase === "braking" ? 2.2 : 4) : 0;
        const name = event.kind === "player" ? save.profile.hunterName : event.name;
        return <div key={event.id} className={styles.actor} hidden={hidden} data-deployment-actor={event.id} data-deployment-kind={event.kind}
          data-deployment-phase={event.phase} data-deployment-actor-scene={sceneId} data-deployment-height={event.height}
          data-deployment-visual-height={visualHeight} data-deployment-actor-x={point.x} data-deployment-actor-y={point.y}
          style={{ left: point.x, top: point.y, zIndex: Math.round(point.depth) + 105 }}>
          <i className={styles.shadow} style={{ opacity: .8 - clamp(event.height / 700, 0, .65), transform: `translate(-50%,-50%) scale(${1 - clamp(event.height / 1000, 0, .5)})` }} />
          <span className={styles.landingPoint} style={{ opacity: airborne ? .4 : 0 }} />
          <div className={styles.body} data-deployment-body={event.id} style={{ bottom: visualHeight, transform: `translateX(-50%) rotate(${sway}deg)` }}>
            <Transport event={event} tick={tick} reducedMotion={reducedMotion} />
            <ActorBody event={event} field={field} save={save} appearance={wornAppearance} reducedMotion={reducedMotion} speed={actorSpeeds[event.id] ?? 0} />
          </div>
          <span className={styles.actorName} style={{ top: 13 - visualHeight }}>{name}<small>{PHASE_NAMES[event.phase]}</small></span>
          <div className={styles.impactOrigin} style={{ left: landing.x - point.x, top: landing.y - point.y }}><LandingDust age={age} reducedMotion={reducedMotion} heavy={event.transport === "heavy"} /></div>
        </div>;
      })}
    </div>
    {freefall && !reducedMotion && <svg className={styles.wind} viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5, 6].map(index => { const y = ((tick * 17 + index * 91) % 720) - 120; return <path key={index} d={`M${55 + index * 149} ${y}v${32 + index % 3 * 24}`} />; })}
    </svg>}
    <div className={styles.topShade} />
    <header className={styles.heading}><span>DÉPLOIEMENT · {scene.name}</span><strong>{readout.label}</strong>
      <ol aria-label="Étapes du déploiement">{STAGES.map((stage, index) => <li key={stage} aria-current={index === currentStage ? "step" : undefined}
        data-complete={index < currentStage}><i />{STAGE_NAMES[index]}</li>)}</ol>
    </header>
    <div className={styles.readout}>
      <div role="status" aria-live="polite"><span>{visibleName ?? "Manifeste confirmé"}</span><strong>{active ? PHASE_NAMES[active.event.phase] : "Ouverture du sas"}</strong>
        <small>{readout.stage === "head-start" ? "Les proies prennent l’avance choisie." : readout.stage === "cargo" ? "Le paquetage préparé rejoint le point d’insertion." : readout.stage === "ready" ? "Reprise d’appui · préparation du chasseur." : "La chasse commence après la réception du groupe."}</small></div>
      <div className={styles.actions}><span>{remaining} s avant la chasse</span>{onSkip && <button type="button" onClick={onSkip} disabled={paused} data-reserve-deployment-skip>Passer le déploiement</button>}</div>
    </div>
    <div className={styles.progress} role="progressbar" aria-label="Déploiement avant la chasse" aria-valuemin={0} aria-valuemax={readout.readyTick} aria-valuenow={tick}>
      <i style={{ width: `${clamp(tick / readout.readyTick) * 100}%` }} />
    </div>
  </div>;
}
