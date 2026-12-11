"use client";

/* Registered game art keeps its native atlas framing and transparent edges. */
/* eslint-disable @next/next/no-img-element */

import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import HunterRigPreview from "./HunterRigPreview";
import { shipForId, shipProfileAssetPath } from "./shipCatalogue";
import { reserveHuntOrbitalShotV3 } from "./systems/reserveHuntOrbitalShotV3";
import { reserveHuntPreyDimensionsV3, reserveHuntSupportDimensionsV3 } from "./systems/reserveHuntVisualScaleV3";
import { playerProstheticsVisualV1, type PlayerProstheticsVisualV1 } from "./playerProstheticsVisualV1";
import { solveHunterRig, type HunterRigFrame } from "./hunterRig";
import { sampleYautjaFaceV267 } from "./facialPerformanceV267";
import { reserveArtNativeFrameStyleV1 } from "./reserveArtFrameV1";
import ReserveHuntActorArtV5, { type ReserveHuntActorArtPropsV5 } from "./ReserveHuntActorArtV5";
import { reserveIslesNativeWorldSizeV9 } from "./systems/reserveIslesNativeArtV9";
import { reserveHuntArtGeometryV5, reserveHuntArtSourceFrameV5, resolveReserveHuntArtPresentationV5 } from "./systems/reserveHuntArtPresentationV5";
import type { SaveGame } from "./types";
import type { ExpeditionMemberId } from "./systems/planetInsertion";
import { reserveHuntPlayerPresentationV1, reserveHuntAcolytePresentationV1, reserveHuntEquipmentReadoutV1 } from "./systems/reserveHuntPresentationV1";
import ReserveHuntEquipmentManifestV1 from "./ReserveHuntEquipmentManifestV1";
import { mobilitySourceArt } from "./systems/mobility/sourceArt";
import companions from "./data/companionCatalogueV56.json";
import { COMPANION_PILOT_ART } from "./companionPilotArt";
import { reservePreyV1, type ReserveArtV1 } from "./systems/reserveHuntCatalogueV1";
import type { ReserveHuntFieldV1, ReserveFieldSupportV1 } from "./systems/reserveHuntSimulationV1";
import { reserveHuntDeploymentHeightV1, type ReserveHuntDeploymentReadoutV1, type ReserveHuntDeploymentEventReadoutV1 } from "./systems/reserveHuntDeploymentV1";
import { reserveHuntSceneV2, reserveSceneBoundsV2, reserveSceneProjectV2 } from "./systems/reserveHuntWorldsV2";
import { reserveDeploymentBodyBoundsV2, reserveDeploymentCalloutsV2, reserveDeploymentFocusCutoutV2,
  reserveDeploymentScreenRectV2, type DeploymentBodyV2, type DeploymentRectV2 } from "./systems/reserveHuntDeploymentCompositionV2";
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

/** Measure only the HUD, on resize/content change. Actor motion remains a pure
 * projection of the existing tick; no animation clock or per-frame DOM polling. */
function useDeploymentHudBounds(active: boolean, width: number, height: number) {
  const sequence = useRef<HTMLDivElement>(null), heading = useRef<HTMLElement>(null);
  const manifest = useRef<HTMLDivElement>(null), readout = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<DeploymentRectV2[]>([]);
  useLayoutEffect(() => {
    const root = sequence.current;
    if (!active || !root) return;
    const elements = [heading.current, manifest.current, readout.current].filter((element): element is HTMLElement => !!element);
    const measure = () => {
      const bounds = root.getBoundingClientRect();
      const next = elements.map(element => {
        const rect = element.getBoundingClientRect();
        return { x: rect.left - bounds.left, y: rect.top - bounds.top, width: rect.width, height: rect.height };
      });
      setRects(previous => previous.length === next.length && previous.every((rect, index) =>
        (Object.keys(rect) as (keyof DeploymentRectV2)[]).every(key => Math.abs(rect[key] - next[index][key]) < .1)) ? previous : next);
    };
    measure();
    if (typeof ResizeObserver === "undefined") { window.addEventListener("resize", measure); return () => window.removeEventListener("resize", measure); }
    const observer = new ResizeObserver(measure);
    [root, ...elements].forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, [active, width, height]);
  return { sequenceRef: sequence, headingRef: heading, manifestRef: manifest, readoutRef: readout, rects };
}

type BodySize = { width: number; height: number; nativeBounds?: DeploymentRectV2 };
function bodySize(event: Event, field: ReserveHuntFieldV1, save: SaveGame): BodySize {
  if (event.kind === "player") return { width: 132, height: 198 };
  if (event.kind === "cargo") return { width: 118, height: 132 };
  const support = event.kind === "support" ? field.supports.find(actor => actor.id === event.id) : undefined;
  if (support?.kind === "acolyte") return { width: 122, height: 183 };
  const prey = event.kind === "prey" ? field.prey.find(actor => actor.id === event.id) : undefined;
  const definition = prey && reservePreyV1(prey.definitionId);
  const art = support ? supportArt(support, save) : definition?.art;
  const nativeSize = definition && reserveIslesNativeWorldSizeV9(definition.art);
  if (nativeSize && prey && definition) {
    const scene = reserveHuntSceneV2(field.worldId, field.hybrid?.actors[prey.id]?.sceneId);
    const presentation = resolveReserveHuntArtPresentationV5({ art: definition.art, definitionId: definition.id,
      view: scene?.mode === 'isometric' ? 'quarter' : 'side', facing: prey.facing, pose: 'idle', tick: field.tick });
    const geometry = reserveHuntArtGeometryV5(presentation, nativeSize.width, nativeSize.maxHeight);
    return { width: nativeSize.width, height: nativeSize.maxHeight, nativeBounds: geometry ? {
      x: (presentation.flipX < 0 ? geometry.width - geometry.left - geometry.spriteWidth : geometry.left) - geometry.width / 2,
      y: geometry.top - geometry.height, width: geometry.spriteWidth, height: geometry.spriteHeight,
    } : undefined };
  }
  const dimensions = support ? reserveHuntSupportDimensionsV3(support.kind)
    : definition ? reserveHuntPreyDimensionsV3(definition) : { width: 168, maxHeight: 160 };
  const width = dimensions.width;
  const nativeFrame = art && reserveArtNativeFrameStyleV1(art, width, dimensions.maxHeight);
  const frame = art && reserveHuntArtSourceFrameV5(art);
  const scale = frame ? Math.min(width / frame.rect[2], dimensions.maxHeight / frame.rect[3]) : 1;
  return nativeFrame ? { width: Number(nativeFrame.width), height: Number(nativeFrame.height) }
    : frame ? { width: frame.rect[2] * scale, height: frame.rect[3] * scale } : { width, height: dimensions.maxHeight };
}

/** Native quarter views extend below the projected ground origin. Reserve
 * their real crop as well as the stable footprint, rotated around the existing
 * CSS pivot; this changes only callouts and foreign transport cutouts. */
function visualBodyBounds(body: DeploymentBodyV2 & BodySize): DeploymentRectV2 {
  const bounds = reserveDeploymentBodyBoundsV2(body), frame = body.nativeBounds;
  if (!frame) return bounds;
  const radians = body.sway * Math.PI / 180, cosine = Math.cos(radians), sine = Math.sin(radians);
  const points = [frame.x, frame.x + frame.width].flatMap(x => [frame.y, frame.y + frame.height].map(y => {
    const fromPivot = y + body.height * .1;
    return { x: body.x + x * cosine - fromPivot * sine,
      y: body.feetY - body.height * .1 + x * sine + fromPivot * cosine };
  }));
  const left = Math.min(bounds.x, ...points.map(point => point.x)), top = Math.min(bounds.y, ...points.map(point => point.y));
  return { x: left, y: top, width: Math.max(bounds.x + bounds.width, ...points.map(point => point.x)) - left,
    height: Math.max(bounds.y + bounds.height, ...points.map(point => point.y)) - top };
}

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

function NativeArt({ pose = 'idle', tick = 0, facing = 1, ...props }:
  Omit<ReserveHuntActorArtPropsV5, 'pose' | 'tick' | 'facing'> & Partial<Pick<ReserveHuntActorArtPropsV5, 'pose' | 'tick' | 'facing'>>) {
  return <ReserveHuntActorArtV5 {...props} pose={pose} tick={tick} facing={facing} deployment
    className={props.art.kind === 'sheet' || props.art.nativeFrame ? styles.sheet : styles.nativeArt} />;
}
function supportArt(actor: ReserveFieldSupportV1, save: SaveGame): ReserveArtV1 | null {
  if (actor.kind === "mount") { const art = mobilitySourceArt(actor.id); return art ? { src: art.src, kind: "image" } : null; }
  const hound = save.houndsV147?.hounds.find(item => item.id === actor.id), nativeId = hound?.catalogueId ?? actor.id;
  const original = Object.hasOwn(COMPANION_PILOT_ART, nativeId) ? COMPANION_PILOT_ART[nativeId as keyof typeof COMPANION_PILOT_ART] : null;
  const entry = companions.entries.find(item => item.id === hound?.catalogueId);
  return original ? { src: original.src, kind: "image" } : entry ? { src: entry.imagePath, kind: "image" } : null;
}

function ActorBody({ event, field, save, reducedMotion, speed, prostheticsVisualV1 }: {
  event: Event; field: ReserveHuntFieldV1; save: SaveGame; reducedMotion: boolean; speed: number;
  prostheticsVisualV1?: PlayerProstheticsVisualV1 | null;
}) {
  const airborne = event.phase === "waiting" || event.phase === "freefall" || event.phase === "braking";
  const age = field.tick - event.landTick;
  const verticalVelocity = Math.max(0, (reserveHuntDeploymentHeightV1(event, field.tick - 1) - event.height) * 30);
  if (event.kind === "player") {
    const worn = reserveHuntPlayerPresentationV1(field, save), kit = reserveHuntEquipmentReadoutV1(field, worn.appearance);
    const { standard, weaponIds, gearIds, maskWorn } = kit;
    const landing = !airborne && age < 36 && !reducedMotion;
    return <HunterRigPreview appearance={worn.appearance} prostheticsVisualV1={prostheticsVisualV1} armorId={field.loadout.armorId} weaponIds={weaponIds}
      gearIds={gearIds} size={132} facing={field.player.facing}
      showArmor={standard} showGauntlet={standard} maskWorn={maskWorn}
      label={`${worn.name} · ${standard ? "équipement personnel" : field.draft.equipment === "blades" ? "lames seules" : "sans armes, armure ni appareils"}`}
      gauntletVariantId={worn.gauntletVariantId} heavyWearV146={standard ? worn.heavyWear : undefined}
      pose={airborne ? "fall" : "idle"} phase={reducedMotion || landing ? 0 : field.tick / 18} speed={0}
      verticalVelocity={verticalVelocity} bladesExtended={false} aiming={false}
      gauntletOpen={standard && landing && age >= 15 && age < 28}
      facePerformance={sampleYautjaFaceV267({ morph: worn.appearance.bodyMorphId, now: field.tick / 30, reduceMotion: reducedMotion })}
      rigFrame={landing ? reserveDeploymentLandingFrameV1(age, field.player.facing, standard) : undefined}
      rigFrameSource={landing ? "locomotion" : undefined} />;
  }
  if (event.kind === "prey") {
    const actor = field.prey.find(item => item.id === event.id), definition = actor && reservePreyV1(actor.definitionId);
    if (!actor || !definition) return null;
    const dimensions = reserveIslesNativeWorldSizeV9(definition.art) ?? reserveHuntPreyDimensionsV3(definition);
    const moving = !airborne && actor.status === "active" && speed > 1;
    const pose = actor.status === 'dead' ? 'dead' : actor.status === 'stunned' ? 'restrained' : actor.status === 'captured' ? 'stasis' : moving ? 'walk' : 'idle';
    const look = field.hybrid?.tactics?.prey[actor.id], scene = reserveHuntSceneV2(field.worldId, field.hybrid?.actors[actor.id]?.sceneId);
    const direction = look && scene ? scene.mode === 'isometric'
      ? { x: (look.lookX - look.lookY) * .72, y: (look.lookX + look.lookY) * .36 }
      : { x: look.lookX, y: scene.mode === 'belt' ? look.lookY * .48 : 0 } : undefined;
    return <NativeArt art={definition.art} definitionId={definition.id} facing={actor.facing} pose={pose} tick={field.tick}
      view={scene?.mode === 'isometric' ? 'quarter' : 'side'} reducedMotion={reducedMotion} direction={direction}
      width={dimensions.width} maxHeight={dimensions.maxHeight} />;
  }
  if (event.kind === "support") {
    const actor = field.supports.find(item => item.id === event.id);
    if (!actor) return null;
    if (actor.kind === "acolyte") {
      const { loadout, appearance } = reserveHuntAcolytePresentationV1(field, actor.id as ExpeditionMemberId);
      const landing = !airborne && age < 26 && speed <= 1 && !reducedMotion;
      return <HunterRigPreview appearance={appearance} armorId={loadout.armorId}
        weaponIds={loadout.weaponIds} gearIds={loadout.gearIds} size={122} facing={actor.facing}
        pose={airborne ? "fall" : speed > 1 ? "run" : "idle"} phase={reducedMotion || landing ? 0 : field.tick / 18}
        speed={reducedMotion ? 0 : speed} verticalVelocity={verticalVelocity} aiming={false} bladesExtended={false}
        facePerformance={sampleYautjaFaceV267({ morph: appearance.bodyMorphId, now: field.tick / 30, reduceMotion: reducedMotion })}
        rigFrame={landing ? reserveDeploymentLandingFrameV1(age, actor.facing, false) : undefined} rigFrameSource={landing ? "locomotion" : undefined} />;
    }
    const art = supportArt(actor, save);
    return art ? <NativeArt art={art} facing={actor.facing} {...reserveHuntSupportDimensionsV3(actor.kind)} /> : <span className={styles.telemetry}>Signal de {actor.name}</span>;
  }
  return <img className={styles.cargo} src={RESERVE_DEPLOYMENT_CARGO_ART_V1} alt="Caisse du paquetage déjà préparé" draggable={false}
    data-deployment-native-art={RESERVE_DEPLOYMENT_CARGO_ART_V1} data-deployment-cargo-equipment={field.draft.equipment} />;
}

/** These transport outlines and impact particles are original vector effects.
 * The passenger, crate and landscape remain their registered native artwork. */
function Transport({ event, tick, reducedMotion, cutout }: {
  event: Event; tick: number; reducedMotion: boolean; cutout: ReturnType<typeof reserveDeploymentFocusCutoutV2>;
}) {
  const maskId = `deployment-focus-${useId()}`;
  if (event.phase === "waiting" || tick >= event.landTick + 18) return null;
  const opening = event.canopyOpen ? reducedMotion ? 1 : smooth((tick - event.openTick + 1) / 13) : 0;
  const grounded = tick >= event.landTick;
  const fade = grounded ? 1 - clamp((tick - event.landTick) / 18) : 1;
  return <svg className={styles.transport} viewBox="0 0 220 220" aria-hidden="true" data-deployment-transport={event.transport}
    data-deployment-canopy-open={event.canopyOpen} data-deployment-opening={opening}
    data-deployment-obscures-focus={cutout?.focusId} data-deployment-focus-overlap={cutout?.overlap ?? 0}
    style={{ opacity: fade, transform: `translateX(-50%) rotate(${grounded && !reducedMotion ? (tick - event.landTick) * 2 : 0}deg)` }}>
    {cutout && <defs><filter id={`${maskId}-edge`}><feGaussianBlur stdDeviation="3" /></filter>
      <mask id={maskId} maskUnits="userSpaceOnUse" x="-60" y="-60" width="340" height="340">
        <rect x="-60" y="-60" width="340" height="340" fill="white" />
        <polygon data-deployment-focus-cutout={cutout.focusId} points={cutout.points.map(point => `${point.x},${point.y}`).join(" ")}
          fill="black" opacity=".94" filter={`url(#${maskId}-edge)`} />
      </mask></defs>}
    <g mask={cutout ? `url(#${maskId})` : undefined}>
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
    </g>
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

/** A side-on exterior establishes the actual departing ship and the roster
 * leaving its bay. The horizon, clouds and speed trails are original VFX. */
function Stratosphere({ field, save, readout, viewport, reducedMotion, clinical }: {
  field: ReserveHuntFieldV1; save: SaveGame; readout: ReserveHuntDeploymentReadoutV1;
  viewport: { width: number; height: number }; reducedMotion: boolean; clinical: PlayerProstheticsVisualV1 | null;
}) {
  const shot = reserveHuntOrbitalShotV3(field, readout);
  if (!shot) return null;
  const narrow = viewport.width < 700, shipWidth = Math.min(820, viewport.width * (narrow ? .88 : .78));
  const skyHeight = viewport.height, tick = field.tick;
  return <div className={styles.stratosphere} aria-hidden="true" data-reserve-stratosphere-v3={shot.phase}
    data-stratosphere-group={shot.group} data-stratosphere-opacity={shot.opacity}
    style={{ opacity: shot.opacity }}>
    <div className={styles.orbitalStars} />
    <div className={styles.planetLimb} />
    <div className={styles.stratoShip} data-stratosphere-ship={field.shipId} style={{
      width: shipWidth, left: viewport.width * .43, top: skyHeight * (narrow ? .4 : .28),
      transform: `translate(-50%,-50%) rotate(-3deg) translateX(${reducedMotion ? 0 : Math.max(0, tick - shot.first) * .18}px)`,
    }}><img src={shipProfileAssetPath(field.shipId)} alt="" draggable={false} />
      <span className={styles.bayGlow} />
      <span className={styles.shipTrail} />
    </div>
    <div className={styles.stratoCaption}><span>STRATOSPHÈRE</span><strong>{shipForId(field.shipId).name}</strong>
      <small>{shot.phase === 'bay' ? 'Sas de dépose ouvert' : shot.phase === 'clouds' ? 'Traversée des nuages · freinage' : 'Chute libre · séparation du groupe'}</small></div>
    {shot.events.map((event, index) => {
      if (event.phase === 'waiting') return null;
      const age = Math.max(0, tick - event.releaseTick), fall = clamp(age / Math.max(1, event.openTick - event.releaseTick));
      const crowdScale = Math.min(1, (narrow ? 3 : 4) / shot.events.length);
      const scale = (narrow ? .34 : .5) * crowdScale;
      const lane = shot.events.length === 1 ? 0 : index / (shot.events.length - 1) - .5;
      const x = viewport.width * (.43 + lane * .46 * (.2 + fall * .8));
      const y = skyHeight * (narrow ? .52 + fall * .3 : .46 + fall * .3);
      return <div className={styles.stratoActor} key={event.id} data-stratosphere-actor={event.id}
        data-stratosphere-phase={event.phase} data-stratosphere-kind={event.kind} data-stratosphere-release-tick={event.releaseTick}
        style={{ left: x, top: y, transform: `translate(-50%,-100%) scale(${scale}) rotate(${reducedMotion ? 0 : event.phase === 'freefall' ? Math.sin(age / 17 + index) * 8 : Math.sin(age / 23) * 2}deg)` }}>
        <Transport event={event} tick={tick} reducedMotion={reducedMotion} cutout={null} />
        <ActorBody event={event} field={field} save={save} reducedMotion={reducedMotion} speed={0}
          prostheticsVisualV1={event.kind === 'player' ? clinical : undefined} />
        {event.phase === 'freefall' && !reducedMotion && <span className={styles.fallTrail} />}
      </div>;
    })}
    <div className={styles.cloudBank} style={{ transform: `translateY(${reducedMotion ? 0 : -(tick - shot.start) * .18}px)` }} />
    <div className={styles.orbitalFrame} />
  </div>;
}

export default function ReserveHuntDeploymentSceneV1({ field, save, readout, viewport, paused, reducedMotion, handoff, ground, actorSpeeds = {}, onSkip }: ReserveHuntDeploymentScenePropsV1) {
  const clinical = useMemo(() => playerProstheticsVisualV1(save.prostheticsV1, save.createdAt),
    [save.prostheticsV1, save.createdAt]);
  const { sequenceRef, headingRef, manifestRef, readoutRef, rects: hudRects } =
    useDeploymentHudBounds(readout.enabled && readout.active, viewport.width, viewport.height);
  const scene = reserveHuntSceneV2(field.worldId, readout.focusSceneId);
  if (!readout.enabled || !readout.active || !scene || !field.hybrid) return null;
  const bounds = reserveSceneBoundsV2(scene), tick = field.tick;
  const worn = reserveHuntPlayerPresentationV1(field, save);
  const actors = readout.events.map((event, order) => {
    const prey = event.kind === "prey" ? field.prey.find(actor => actor.id === event.id) : undefined;
    const support = event.kind === "support" ? field.supports.find(actor => actor.id === event.id) : undefined;
    const actor = prey ?? support, motion = field.hybrid!.actors[event.id];
    const grounded = tick >= event.landTick;
    const point = grounded && actor ? actor : event;
    const sceneId = grounded && motion ? motion.sceneId : event.sceneId;
    const hidden = event.phase === "waiting" || sceneId !== scene.id || prey?.status === "escaped" || support?.status === "extracted";
    const visualHeight = reducedMotion && event.height > 0 ? 48 : event.height;
    const projected = reserveSceneProjectV2(scene, point);
    const sway = event.height > 0 && !reducedMotion ? Math.sin((tick - event.releaseTick) / 15) * (event.phase === "braking" ? 2.2 : 4) : 0;
    const body = { id: event.id, x: projected.x, feetY: projected.y - visualHeight, ...bodySize(event, field, save),
      sway, depth: Math.round(projected.depth) + 105, order };
    const visualBounds = visualBodyBounds(body);
    const protectedBody = body.nativeBounds ? { ...body, x: visualBounds.x + visualBounds.width / 2,
      feetY: visualBounds.y + visualBounds.height, width: visualBounds.width, height: visualBounds.height, sway: 0 } : body;
    return { event, point: projected, landing: reserveSceneProjectV2(scene, event), sceneId, hidden, visualHeight, body, visualBounds, protectedBody };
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
  const visibleName = active?.event.kind === "player" ? worn.name : active?.event.name;
  const remaining = Math.max(0, Math.ceil((readout.readyTick - tick) / 30));
  const freefall = actors.some(actor => !actor.hidden && actor.event.phase === "freefall");
  const visibleActors = actors.filter(actor => !actor.hidden);
  const composition = reserveDeploymentCalloutsV2({ viewport, actors: visibleActors.map(actor => {
    const body = reserveDeploymentScreenRectV2(actor.visualBounds, { ...camera, shake });
    return { id: actor.event.id, body, anchor: { x: body.x + body.width / 2, y: body.y + body.height * .42 },
      focal: actor.event.id === active?.event.id, priority: actor.event.kind === "player" ? 0
        : actor.event.kind === "support" ? 1 : actor.event.kind === "cargo" ? 2 : 3 };
  }), blocked: hudRects.length ? hudRects : [
    { x: 12, y: 12, width: viewport.width - 24, height: 88 },
    { x: 12, y: viewport.height - 98, width: viewport.width - 24, height: 86 },
    { x: viewport.width <= 720 ? 13 : Math.max(13, viewport.width - 392), y: 102,
      width: viewport.width <= 720 ? viewport.width - 26 : Math.min(370, viewport.width - 26), height: 34 },
  ] });
  return <div ref={sequenceRef} className={styles.sequence} role="region" aria-label="Déploiement aérien de la Réserve" data-reserve-deployment-v1
    data-deployment-stage={readout.stage} data-deployment-tick={tick} data-deployment-scene={scene.id}
    data-deployment-paused={paused} data-deployment-reduced-motion={reducedMotion} data-deployment-camera-x={camera.x}
    data-deployment-camera-y={camera.y} data-deployment-scale={camera.scale} data-deployment-handoff={handoffAmount}
    data-deployment-focus-actor={active?.event.id} data-deployment-callout-hidden-count={composition.omittedIds.length}
    style={{ backgroundColor: scene.ambientColor, backgroundImage: `linear-gradient(180deg,${scene.ambientColor}33,${scene.ambientColor}77),url("${scene.background}")`,
      backgroundPosition: `${45 + camera.x / bounds.width * 20}% ${40 + camera.y / bounds.height * 15}%` }}>
    <div className={styles.stage} style={stageStyle} aria-hidden="true">
      {ground}
      {scene.props.map(prop => { const point = reserveSceneProjectV2(scene, prop, prop.z); return <img key={prop.id} className={styles.prop} src={prop.art} alt="" draggable={false}
        style={{ left: point.x - prop.width / 2, top: point.y - prop.height, width: prop.width, height: prop.height,
          zIndex: prop.layer === "front" ? 5000 : prop.layer === "back" ? 2 : prop.layer === "ground" ? 3 : Math.round(point.depth) + 100,
          opacity: prop.layer === "front" ? .4 : undefined }} />; })}
      {actors.map(({ event, point, landing, sceneId, hidden, visualHeight, body }) => {
        const age = tick - event.landTick, airborne = event.height > 0;
        const opening = event.canopyOpen ? reducedMotion ? 1 : smooth((tick - event.openTick + 1) / 13) : 0;
        const cutout = hidden ? null : reserveDeploymentFocusCutoutV2({ ...body, transport: event.transport,
          bottom: event.transport !== "parachute" ? -5 : event.kind === "cargo" ? 42 : 63, opening,
          drift: age >= 0 && !reducedMotion ? age * 2 : 0 }, active?.protectedBody);
        return <div key={event.id} className={styles.actor} hidden={hidden} data-deployment-actor={event.id} data-deployment-kind={event.kind}
          data-deployment-phase={event.phase} data-deployment-actor-scene={sceneId} data-deployment-height={event.height}
          data-deployment-visual-height={visualHeight} data-deployment-actor-x={point.x} data-deployment-actor-y={point.y}
          data-deployment-focal={event.id === active?.event.id}
          style={{ left: point.x, top: point.y, zIndex: Math.round(point.depth) + 105 }}>
          <i className={styles.shadow} style={{ opacity: .8 - clamp(event.height / 700, 0, .65), transform: `translate(-50%,-50%) scale(${1 - clamp(event.height / 1000, 0, .5)})` }} />
          <span className={styles.landingPoint} style={{ opacity: airborne ? .4 : 0 }} />
          <div className={styles.body} data-deployment-body={event.id} style={{ bottom: visualHeight, transform: `translateX(-50%) rotate(${body.sway}deg)` }}>
            <Transport event={event} tick={tick} reducedMotion={reducedMotion} cutout={cutout} />
            <ActorBody event={event} field={field} save={save} reducedMotion={reducedMotion} speed={actorSpeeds[event.id] ?? 0}
              prostheticsVisualV1={event.kind === "player" ? clinical : undefined} />
          </div>
          <div className={styles.impactOrigin} style={{ left: landing.x - point.x, top: landing.y - point.y }}><LandingDust age={age} reducedMotion={reducedMotion} heavy={event.transport === "heavy"} /></div>
        </div>;
      })}
    </div>
    {freefall && !reducedMotion && <svg className={styles.wind} viewBox="0 0 1000 600" preserveAspectRatio="none" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5, 6].map(index => { const y = ((tick * 17 + index * 91) % 720) - 120; return <path key={index} d={`M${55 + index * 149} ${y}v${32 + index % 3 * 24}`} />; })}
    </svg>}
    <Stratosphere field={field} save={save} readout={readout} viewport={viewport} reducedMotion={reducedMotion} clinical={clinical} />
    <div className={styles.topShade} />
    <div className={styles.callouts} data-deployment-callouts aria-hidden="true" style={{ opacity: 1 - (reserveHuntOrbitalShotV3(field, readout)?.opacity ?? 0) }}>
      <svg className={styles.calloutLeaders} viewBox={`0 0 ${viewport.width} ${viewport.height}`} preserveAspectRatio="none">
        {composition.callouts.map(label => <g key={label.id} data-deployment-leader={label.id} data-focal={label.focal}>
          <path d={`M${label.anchor.x} ${label.anchor.y}L${label.end.x} ${label.end.y}`} />
          <circle cx={label.anchor.x} cy={label.anchor.y} r={label.focal ? 3 : 2} />
        </g>)}
      </svg>
      {composition.callouts.map(label => {
        const actor = visibleActors.find(item => item.event.id === label.id)!;
        const name = actor.event.kind === "player" ? worn.name : actor.event.name;
        return <div key={label.id} className={styles.actorName} data-deployment-callout={label.id} data-focal={label.focal}
          data-compact={label.compact} data-deployment-callout-anchor-x={label.anchor.x} data-deployment-callout-anchor-y={label.anchor.y}
          title={`${name} · ${PHASE_NAMES[actor.event.phase]}`} style={{ left: label.x, top: label.y, width: label.width, height: label.height }}>
          <strong>{name}</strong><small>{actor.event.kind === "player" ? "Vous · " : actor.event.kind === "support" ? "Allié · " : ""}{PHASE_NAMES[actor.event.phase]}</small>
        </div>;
      })}
    </div>
    <ul className={styles.accessibleRoster} aria-label="Acteurs visibles du déploiement">{visibleActors.map(actor =>
      <li key={actor.event.id}>{actor.event.kind === "player" ? worn.name : actor.event.name} · {PHASE_NAMES[actor.event.phase]}</li>)}</ul>
    <header ref={headingRef} className={styles.heading} data-deployment-ui="heading"><span>DÉPLOIEMENT · {scene.name}</span><strong>{readout.label}</strong>
      <ol aria-label="Étapes du déploiement">{STAGES.map((stage, index) => <li key={stage} aria-current={index === currentStage ? "step" : undefined}
        data-complete={index < currentStage}><i />{STAGE_NAMES[index]}</li>)}</ol>
    </header>
    <div ref={manifestRef} className={styles.packManifest} data-deployment-ui="manifest"><ReserveHuntEquipmentManifestV1 field={field} appearance={worn.appearance} compact /></div>
    <div ref={readoutRef} className={styles.readout} data-deployment-ui="readout">
      <div role="status" aria-live="polite"><span>{visibleName ?? "Manifeste confirmé"}</span><strong>{active ? PHASE_NAMES[active.event.phase] : "Ouverture du sas"}</strong>
        <small>{readout.stage === "head-start" ? "Les proies prennent l’avance choisie." : readout.stage === "cargo" ? "Le paquetage préparé rejoint le point d’insertion." : readout.stage === "ready" ? "Reprise d’appui · préparation du chasseur." : "La chasse commence après la réception du groupe."}</small></div>
      <div className={styles.actions}><span>{remaining} s avant la chasse</span>{onSkip && <button type="button" onClick={onSkip} disabled={paused} data-reserve-deployment-skip>Passer le déploiement</button>}</div>
    </div>
    <div className={styles.progress} role="progressbar" aria-label="Déploiement avant la chasse" aria-valuemin={0} aria-valuemax={readout.readyTick} aria-valuenow={tick}>
      <i style={{ width: `${clamp(tick / readout.readyTick) * 100}%` }} />
    </div>
  </div>;
}
