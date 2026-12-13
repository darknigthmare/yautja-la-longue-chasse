"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { HunterRigPreview } from "./HunterRigPreview";
import { playerMissingArmForBoneV1, type PlayerProstheticsVisualV1 } from "./playerProstheticsVisualV1";
import { solveMountedHunterPose } from "./hunterMountedPose";
import { mountedHunterCarryLayers } from "./hunterMountedCarry";
import { goldenAngelScabbardAssetsV252 } from "./hunterGoldenAngelScabbardV252";
import { feralBackpackAssetsV253 } from "./hunterFeralBackpackV253";
import { hunterOfficialEquipmentAssetsV258 } from "./hunterOfficialEquipmentV258";
import { hunterWristComputerBlockedV258 } from "./hunterEquipmentReadinessV258";
import { hunterKneeGuardAssetsV259 } from "./hunterKneeGuardsV259";
import { hunterLasershotAssetsV258 } from "./hunterOfficialEquipmentArsenalV258";
import { producedArsenalVisualFor } from "./producedArsenal";
import { useHunterImageRecoveryV258 } from "./useHunterImageRecoveryV258";
import { mountedGripHandAssets, mountedHunterUsesGrip } from "./mountedGripHands";
import { mountedBodyProfileAssets } from "./mountedBodyProfiles";
import { preloadNativeImagesV94 } from "./systems/nativeImagePreloadV94";
import { mountedActionClipId, mountedCompositionBounds, sampleUserMountAnimation, type MountedRiderAction, type UserMountAnimation } from "./userHunterMountAnimations";
import type { ArmorId, GearId, HunterAppearance, WeaponId } from "./types";
import styles from "./MountedHunterPreview.module.css";

export interface MountedHunterPreviewProps {
  readonly mount: UserMountAnimation;
  readonly appearance: HunterAppearance;
  readonly prostheticsVisualV1?: PlayerProstheticsVisualV1 | null;
  readonly armorId?: ArmorId;
  readonly gauntletVariantId?: string;
  readonly weaponIds?: readonly WeaponId[];
  readonly gearIds?: readonly GearId[];
  readonly action?: MountedRiderAction;
  readonly cycleMs?: number;
  readonly seatAmount?: number;
  readonly hurtAmount?: number;
  readonly facing?: -1 | 1;
  readonly debugContacts?: boolean;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly label?: string;
  readonly bodyProfile?: boolean;
}

/** Shared composition: far limbs → mount → seated body → saddle rim → hands on the grips. */
export default function MountedHunterPreview({ mount, appearance, prostheticsVisualV1, armorId = "hunter", weaponIds = [], gearIds = [], gauntletVariantId, action = "idle", cycleMs = 0,
  seatAmount = 1, hurtAmount = 0, facing = 1, debugContacts = false, className, style, label, bodyProfile = true }: MountedHunterPreviewProps) {
  const [retry, setRetry] = useState({ key: "", attempt: 0 });
  const [load, setLoad] = useState({ key: "", status: "loading" as "loading" | "ready" | "error", error: null as string | null });
  const clipId = mountedActionClipId(mount, action);
  const sample = sampleUserMountAnimation(mount, clipId, cycleMs);
  const pose = useMemo(() => solveMountedHunterPose({ appearance, anchors: sample.anchors, riderScale: mount.riderScale,
    canvasWidth: mount.frameWidth, facing, action, phase: sample.phase, seatAmount, hurtAmount, bodyProfile }),
  [appearance, sample.anchors, mount.riderScale, mount.frameWidth, facing, action, sample.phase, seatAmount, hurtAmount, bodyProfile]);
  const optionalEquipment = useHunterImageRecoveryV258([
    ...hunterOfficialEquipmentAssetsV258(appearance, { gauntletVariantId,
      showGauntlet: !playerMissingArmForBoneV1(prostheticsVisualV1, "armFrontLower"),
      blockGauntlet: hunterWristComputerBlockedV258(appearance, weaponIds) }),
    ...hunterKneeGuardAssetsV259(appearance),
  ], { preload: true });
  const optionalLasershot = useHunterImageRecoveryV258(weaponIds.includes("wristblades")
    && !playerMissingArmForBoneV1(prostheticsVisualV1, "handBack")
    ? hunterLasershotAssetsV258(producedArsenalVisualFor(appearance, "wristblades")) : [], { preload: true });
  const optionalImageRecoveryV259 = { equipment: optionalEquipment, lasershot: optionalLasershot };
  // A stable value prevents native comparison appearances, recreated each animation
  // tick, from restarting preloading. Each source retains its own real dimensions.
  const scabbardAssets = goldenAngelScabbardAssetsV252(appearance, weaponIds);
  const equipmentAssetKey = JSON.stringify([
    ...mountedHunterCarryLayers(appearance, scabbardAssets.length ? weaponIds.filter(id => id !== "sword") : weaponIds, pose.frame)
      .map(asset => ({ id: asset.assetId, src: asset.src, width: asset.placement.width, height: asset.placement.height })),
    ...scabbardAssets.map(asset => ({ id: asset.id, src: asset.src, width: asset.width, height: asset.height })),
    ...feralBackpackAssetsV253(appearance).map(asset => ({ id: asset.id, src: asset.src, width: asset.width, height: asset.height })),
    // Optional plates/computers and Lasershot have a shared independent loader.
    // Their fallbacks/retry controls never hide the healthy mounted composition.
    ...mountedGripHandAssets(appearance).map(asset => ({ id: asset.id, src: asset.src, width: asset.width, height: asset.height })),
    ...(bodyProfile ? mountedBodyProfileAssets(appearance).map(asset => ({ id: asset.sourcePartId, src: asset.src, width: asset.width, height: asset.height })) : []),
  ]);
  const mountAssetKey = JSON.stringify(mount.clips.flatMap(clip => clip.frames.flatMap(frame =>
    [frame.src, ...(frame.foregroundSrc ? [frame.foregroundSrc] : [])].map(src =>
      ({ src, width: frame.width, height: frame.height })))));
  const sourceKey = `${mount.id}:${mountAssetKey}:${equipmentAssetKey}`;
  const retryAttempt = retry.key === sourceKey ? retry.attempt : 0;
  const assetKey = `${sourceKey}:${retryAttempt}`;
  useEffect(() => {
    const carried = JSON.parse(equipmentAssetKey) as { src: string; width: number; height: number }[];
    const mountSources = JSON.parse(mountAssetKey) as typeof carried;
    const sources = [...new Map([...mountSources, ...carried].map(source => [source.src, source])).values()];
    const batch = preloadNativeImagesV94({
      sources: sources.map(source => ({ src: source.src, sourceWidth: source.width, sourceHeight: source.height })),
      reload: retryAttempt > 0,
      onProgress: progress => setLoad({ key: assetKey,
        status: progress.error ? "error" : progress.ready ? "ready" : "loading", error: progress.error }),
    });
    return () => batch.cancel();
  }, [assetKey, mountAssetKey, equipmentAssetKey, retryAttempt]);
  const { padX, padTop, width, height } = mountedCompositionBounds(mount, facing);
  const compositionStyle: CSSProperties = { position: "absolute", left: `${padX / width * 100}%`, top: `${padTop / height * 100}%`,
    width: `${256 / width * 100}%`, height: `${384 / height * 100}%` };
  const imageStyle: CSSProperties = { position: "absolute", left: `${padX / width * 100}%`, top: `${padTop / height * 100}%`,
    width: `${mount.frameWidth / width * 100}%`, height: `${mount.frameHeight / height * 100}%`,
    transform: `scaleX(${facing * (mount.sourceFacing === "right" ? 1 : -1)})`, objectFit: "fill" };
  const status = load.key === assetKey ? load.status : "loading";
  const contactError = Math.max(...Object.values(pose.contactError));
  // Hands hold the saddle; the shared rig stows the actual selected weapons.
  return <div className={`${styles.preview}${className ? ` ${className}` : ""}`} style={{ ...style, aspectRatio: `${width} / ${height}` }}
    role="group" aria-label={label ?? `${mount.name} et cavalier modulaire`}
    data-mounted-preview={mount.id} data-mounted-status={status} data-mounted-action={action}
    data-mounted-load-error={load.key === assetKey ? load.error ?? undefined : undefined}
    data-mounted-frame={sample.frame.id} data-mounted-frame-index={sample.frameIndex} data-mounted-facing={facing}
    data-mounted-seat={pose.seatAmount.toFixed(4)} data-mounted-contact-error={contactError.toFixed(4)}
    data-mounted-body-profile={pose.bodyProfileId ?? "original"} data-mounted-body-profile-amount={pose.bodyProfileAmount.toFixed(4)}
    data-mounted-rider={appearance.userVariant?.variantId ?? appearance.bodyMorphId} data-art-status="generated-unvalidated">
    {status === "ready" ? <div className={styles.layers} role="img" aria-label={label ?? `${mount.name}, ${action}, cavalier équipé`}>
      <div style={{ ...compositionStyle, zIndex: 1 }} aria-hidden="true" data-mounted-pass="far">
        <HunterRigPreview appearance={appearance} armorId={armorId} gauntletVariantId={gauntletVariantId} weaponIds={weaponIds} gearIds={gearIds} rigFrame={pose.frame} mountedCarry optionalImageRecoveryV259={optionalImageRecoveryV259}
          prostheticsVisualV1={prostheticsVisualV1}
          layerVisibility="far" mountedGripHands={mountedHunterUsesGrip(pose.seatAmount)} mountedBodyProfileAmount={pose.bodyProfileAmount}
          facing={facing} size="100%" phase={sample.phase} style={{ display: "block" }} />
      </div>
      <img src={sample.frame.src} alt="" draggable={false} style={{ ...imageStyle, zIndex: 2 }} data-mounted-raster="base" />
      <div style={{ ...compositionStyle, zIndex: 3 }} aria-hidden="true" data-mounted-pass="near">
        <HunterRigPreview appearance={appearance} armorId={armorId} gauntletVariantId={gauntletVariantId} weaponIds={weaponIds} gearIds={gearIds} rigFrame={pose.frame} mountedCarry optionalImageRecoveryV259={optionalImageRecoveryV259}
          prostheticsVisualV1={prostheticsVisualV1}
          layerVisibility="near" mountedGripHands={mountedHunterUsesGrip(pose.seatAmount)} mountedBodyProfileAmount={pose.bodyProfileAmount}
          facing={facing} size="100%" phase={sample.phase} style={{ display: "block" }} />
      </div>
      {sample.frame.foregroundSrc && <img src={sample.frame.foregroundSrc} alt="" draggable={false}
        style={{ ...imageStyle, zIndex: 4 }} data-mounted-raster="foreground" />}
      <div style={{ ...compositionStyle, zIndex: 5 }} aria-hidden="true" data-mounted-pass="grip">
        <HunterRigPreview appearance={appearance} armorId={armorId} gauntletVariantId={gauntletVariantId} weaponIds={weaponIds} gearIds={gearIds} rigFrame={pose.frame} mountedCarry optionalImageRecoveryV259={optionalImageRecoveryV259}
          prostheticsVisualV1={prostheticsVisualV1}
          layerVisibility="grip" mountedGripHands={mountedHunterUsesGrip(pose.seatAmount)} mountedBodyProfileAmount={pose.bodyProfileAmount}
          facing={facing} size="100%" phase={sample.phase} style={{ display: "block" }} />
      </div>
      {debugContacts && <svg className={styles.contacts} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <g transform={`translate(${padX} ${padTop})`}>
          {([
            ["legBackUpper", "legBackLower", "footBack"],
            ["legFrontUpper", "legFrontLower", "footFront"],
            ["armBackUpper", "armBackLower", "handBack"],
            ["armFrontUpper", "armFrontLower", "handFront"],
          ] as const).map((chain, index) => <polyline key={chain[0]} data-mounted-chain={chain[0]}
            points={chain.map(bone => `${pose.frame.bones[bone].e},${pose.frame.bones[bone].f}`).join(" ")}
            fill="none" stroke={index % 2 === 0 ? "#ffd57d" : "#8ad6ec"} strokeWidth={2}
            strokeDasharray={index % 2 === 0 ? undefined : "5 3"} />)}
          {Object.entries(pose.contacts).map(([key, point]) => {
            const target = pose.targets[key as keyof typeof pose.targets];
            return <g key={key}>
              <line x1={point.x} y1={point.y} x2={target.x} y2={target.y} stroke="#ff9875" strokeWidth={3} />
              <circle cx={target.x} cy={target.y} r={6} fill="none" stroke="#80f7de" strokeWidth={2} />
              <circle cx={point.x} cy={point.y} r={2.5} fill="#ffcf72" />
            </g>;
          })}
        </g>
      </svg>}
    </div> : <div className={styles.status} role="status">
      {status === "loading" ? "Chargement des images de la monture…" : <>
        <p>Une image de la monture ou de l’équipement n’a pas pu être chargée. Les réglages sont conservés.</p>
        <button type="button" onClick={() => setRetry(current => ({ key: sourceKey,
          attempt: current.key === sourceKey ? current.attempt + 1 : 1 }))} data-mounted-retry>Réessayer les animations</button>
      </>}
    </div>}
  </div>;
}

export function useMountedReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}
