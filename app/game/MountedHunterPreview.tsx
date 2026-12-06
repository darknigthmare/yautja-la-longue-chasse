"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { HunterRigPreview } from "./HunterRigPreview";
import { solveMountedHunterPose } from "./hunterMountedPose";
import { mountedCompositionBounds, sampleUserMountAnimation, type MountedRiderAction, type UserMountAnimation } from "./userHunterMountAnimations";
import type { ArmorId, GearId, HunterAppearance, WeaponId } from "./types";
import styles from "./MountedHunterPreview.module.css";

export interface MountedHunterPreviewProps {
  readonly mount: UserMountAnimation;
  readonly appearance: HunterAppearance;
  readonly armorId?: ArmorId;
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
}

/** One registered composition: far rider → mount → near rider → authored foreground. */
export default function MountedHunterPreview({ mount, appearance, armorId = "hunter", weaponIds = [], gearIds = [], action = "idle", cycleMs = 0,
  seatAmount = 1, hurtAmount = 0, facing = 1, debugContacts = false, className, style, label }: MountedHunterPreviewProps) {
  const [retry, setRetry] = useState(0);
  const [load, setLoad] = useState({ key: "", status: "loading" as "loading" | "ready" | "error" });
  const assetKey = `${mount.id}:${retry}`;
  useEffect(() => {
    let active = true;
    const urls = [...new Set(mount.clips.flatMap(clip => clip.frames.flatMap(frame =>
      [frame.src, ...(frame.foregroundSrc ? [frame.foregroundSrc] : [])])))];
    const images: HTMLImageElement[] = [];
    const requests = urls.map(src => new Promise<boolean>(resolve => {
      const picture = new Image();
      images.push(picture);
      picture.onload = () => resolve(picture.naturalWidth === mount.frameWidth && picture.naturalHeight === mount.frameHeight);
      picture.onerror = () => resolve(false);
      picture.src = src;
    }));
    Promise.all(requests).then(results => {
      if (active) setLoad({ key: assetKey, status: results.every(Boolean) ? "ready" : "error" });
    });
    return () => { active = false; for (const image of images) { image.onload = null; image.onerror = null; } };
  }, [mount, assetKey]);
  const clipId = action === "walk" || action === "run" ? action : "idle";
  const sample = sampleUserMountAnimation(mount, clipId, cycleMs);
  const pose = useMemo(() => solveMountedHunterPose({ appearance, anchors: sample.anchors, riderScale: mount.riderScale,
    canvasWidth: mount.frameWidth, facing, action, phase: sample.phase, seatAmount, hurtAmount }),
  [appearance, sample.anchors, mount.riderScale, mount.frameWidth, facing, action, sample.phase, seatAmount, hurtAmount]);
  const { padX, padTop, width, height } = mountedCompositionBounds(mount, facing);
  const compositionStyle: CSSProperties = { position: "absolute", left: `${padX / width * 100}%`, top: `${padTop / height * 100}%`,
    width: `${256 / width * 100}%`, height: `${384 / height * 100}%` };
  const imageStyle: CSSProperties = { position: "absolute", left: `${padX / width * 100}%`, top: `${padTop / height * 100}%`,
    width: `${mount.frameWidth / width * 100}%`, height: `${mount.frameHeight / height * 100}%`,
    transform: `scaleX(${facing * (mount.sourceFacing === "right" ? 1 : -1)})`, objectFit: "fill" };
  const status = load.key === assetKey ? load.status : "loading";
  const contactError = Math.max(...Object.values(pose.contactError));
  // Hands hold the reins. Existing shoulder/wrist equipment and belt gadgets keep their actual registrations;
  // hand-carried weapons need authored mounted carry placements before they can be shown here.
  const mountedWeapons = weaponIds.filter(id => id === "plasma-caster" || id === "wrist-cannon" || id === "wristblades");
  // The biomechanical mount shows two real stirrups. The rhinoceros' far flank
  // hides that boot, so it must not float over an unrelated visible armor plate.
  const farFootInFront = mount.id === "series02-biomech-rider";
  return <div className={`${styles.preview}${className ? ` ${className}` : ""}`} style={{ ...style, aspectRatio: `${width} / ${height}` }}
    role="group" aria-label={label ?? `${mount.name} et cavalier modulaire`}
    data-mounted-preview={mount.id} data-mounted-status={status} data-mounted-action={action}
    data-mounted-frame={sample.frame.id} data-mounted-frame-index={sample.frameIndex} data-mounted-facing={facing}
    data-mounted-seat={pose.seatAmount.toFixed(4)} data-mounted-contact-error={contactError.toFixed(4)}
    data-mounted-rider={appearance.userVariant?.variantId ?? appearance.bodyMorphId} data-art-status="generated-unvalidated">
    {status === "ready" ? <div className={styles.layers} role="img" aria-label={label ?? `${mount.name}, ${action}, cavalier équipé`}>
      <div style={{ ...compositionStyle, zIndex: 1 }} aria-hidden="true" data-mounted-pass="far">
        <HunterRigPreview appearance={appearance} armorId={armorId} weaponIds={mountedWeapons} gearIds={gearIds} rigFrame={pose.frame}
          layerVisibility="far" mountedFarFootInFront={farFootInFront} facing={facing} size="100%" phase={sample.phase} style={{ display: "block" }} />
      </div>
      <img src={sample.frame.src} alt="" draggable={false} style={{ ...imageStyle, zIndex: 2 }} data-mounted-raster="base" />
      <div style={{ ...compositionStyle, zIndex: 3 }} aria-hidden="true" data-mounted-pass="near">
        <HunterRigPreview appearance={appearance} armorId={armorId} weaponIds={mountedWeapons} gearIds={gearIds} rigFrame={pose.frame}
          layerVisibility="near" mountedFarFootInFront={farFootInFront} facing={facing} size="100%" phase={sample.phase} style={{ display: "block" }} />
      </div>
      {sample.frame.foregroundSrc && <img src={sample.frame.foregroundSrc} alt="" draggable={false}
        style={{ ...imageStyle, zIndex: 4 }} data-mounted-raster="foreground" />}
      {debugContacts && <svg className={styles.contacts} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <g transform={`translate(${padX} ${padTop})`}>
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
        <p>Une image d’animation n’a pas pu être chargée. Les réglages sont conservés.</p>
        <button type="button" onClick={() => setRetry(value => value + 1)} data-mounted-retry>Réessayer les animations</button>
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
