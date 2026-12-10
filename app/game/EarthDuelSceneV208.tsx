"use client";
import { useEffect, useId, useMemo, useRef } from "react";
import { EARTH_TARGET_SPRITES } from "./earthTargetSpritesV209";
import EarthDuelHunterV6, { earthDuelHunterGeometryV6, type EarthDuelHunterPresentationV6 } from "./EarthDuelHunterV6";
import EarthDuelCaptureNetV7 from "./EarthDuelCaptureNetV7";
import EarthDuelFaunaV7 from "./EarthDuelFaunaV7";
import { earthDuelFaunaLayoutV7 } from "./earthDuelFaunaPresentationV7";
import { solveHunterNetThrowV7 } from "./hunterNetThrowV7";
import { useEarthDuelNetGestureV7 } from "./useEarthDuelNetGestureV7";
import type { EarthDuelNetWitnessV7 } from "./earthDuelNetGestureV7";
import type { EarthCueSprite, EarthFieldHuntView } from "./systems/earthFieldHunts";
import type { ReserveArtV1 } from "./systems/reserveHuntCatalogueV1";
import styles from "./EarthDuelSceneV208.module.css";

/**
 * V208 — affrontement terrestre joué : la posture de la cible est montrée (charge, garde, danger, fuite)
 * et le chasseur répond au clavier. F frapper · G parer · Espace esquiver · R feinter · T couper la fuite ·
 * E conclure / identifier / prélever · X épargner. Règles inchangées (advanceEarthHunt).
 */
export const EARTH_DUEL_KEYS_V208: Readonly<Record<string, string>> = Object.freeze({
  f: "strike", g: "parry", " ": "dodge", r: "feint", t: "pursue", x: "spare",
});
const E_ORDER = ["finish", "identify", "harvest"] as const;

export default function EarthDuelSceneV208({ sourceId, phase, target, cue, cueSprite, opening, actions, blocked, onAction, spareLabel, finishLabel, defenselessAtDecision, unarmedAtDecision, captureMethod, captureWitness, hasBiomask = true, targetArt, playerPresentation, exchange = 0, reducedMotion = false }: {
  sourceId?: string; cueSprite?: EarthCueSprite; phase?: EarthFieldHuntView["phase"];
  target: string; cue: "charge" | "guard" | "danger" | "escape" | null; opening: boolean;
  actions: readonly string[]; blocked: boolean; onAction: (action: string) => void; spareLabel?: string;
  finishLabel?: string; defenselessAtDecision?: boolean; unarmedAtDecision?: boolean; captureMethod?: "net"; hasBiomask?: boolean;
  targetArt?: Omit<ReserveArtV1, 'kind'> & { kind?: 'image' | 'sheet'; width: number; height: number; groundY: number };
  playerPresentation?: EarthDuelHunterPresentationV6;
  exchange?: number; reducedMotion?: boolean;
  /** Read-only proof of the already accepted source action; never a command. */
  captureWitness?: EarthDuelNetWitnessV7 | null;
}) {
  const targetClipId = `earth-duel-target-clip-${useId().replace(/:/g, '')}`;
  const onGround = phase === "down" || phase === "identified" || phase === "secured";
  const carverSurrenders = sourceId === "T-CT-04A" && phase === "decision";
  const recordedSurrender = (defenselessAtDecision || unarmedAtDecision) && phase === "decision";
  const heldInNet = captureMethod === "net" && phase === "decision" && !unarmedAtDecision;
  const kneeling = sourceId === "T-CT-19A";
  const pose = carverSurrenders ? "reddition" : onGround ? "a-terre" : phase === "escaped" ? "fuite" : cueSprite ?? (cue === "guard" ? "garde" : cue === "escape" ? "fuite" : cue ?? "idle");
  const hasSprite = sourceId && EARTH_TARGET_SPRITES.has(sourceId);
  const targetFrame = targetArt?.nativeFrame ?? (targetArt?.kind === 'sheet' ? (() => {
    const columns = Math.max(1, targetArt.columns ?? 1), rows = Math.max(1, targetArt.rows ?? 1);
    const width = targetArt.frameWidth ?? 256, height = targetArt.frameHeight ?? 192;
    const frame = Math.max(0, Math.min(columns * rows - 1, Math.floor(targetArt.frame ?? 0)));
    return { sourceWidth: columns * width, sourceHeight: rows * height,
      rect: [(frame % columns) * width, Math.floor(frame / columns) * height, width, height] };
  })() : undefined);
  const targetScale = targetFrame && targetArt
    ? Math.min(targetArt.width / targetFrame.rect[2], targetArt.height / targetFrame.rect[3]) : 1;
  const netPresentation = useEarthDuelNetGestureV7(captureMethod === "net" && !unarmedAtDecision
    ? captureWitness ?? null : null, blocked, reducedMotion);
  // A changed capture or a civilian is masked immediately, before the visual
  // observer's effect synchronizes its next snapshot.
  const validNet = captureMethod === "net" && !unarmedAtDecision && captureWitness
    && netPresentation.token.startsWith(`${captureWitness.encounterId}:`) ? netPresentation : undefined;
  const netRig = useMemo(() => playerPresentation && validNet?.enabled
    ? solveHunterNetThrowV7(playerPresentation.appearance, validNet) : undefined, [playerPresentation, validNet]);
  const showTargetNet = netRig?.showTargetNet ?? !(validNet?.active && validNet.event === "throw" && validNet.progress < .72);
  const faunaArt = useMemo<ReserveArtV1 | null>(() => targetArt ? { ...targetArt, kind: targetArt.kind ?? "image" } : null, [targetArt]);
  const faunaLayout = useMemo(() => faunaArt ? earthDuelFaunaLayoutV7(faunaArt, targetArt?.width, targetArt?.height) : null,
    [faunaArt, targetArt?.width, targetArt?.height]);
  const netTarget = faunaLayout ? { x: 420 + faunaLayout.net.centerX, bottom: 150 + faunaLayout.net.bottom,
    width: faunaLayout.net.width, height: faunaLayout.net.height }
    : { x: 420, bottom: 150 + (targetFrame && targetArt ? targetArt.height - targetArt.groundY : 0),
    width: targetFrame && targetArt ? targetFrame.rect[2] * targetScale + 8 : targetArt ? 240 : 80,
    height: targetFrame && targetArt ? targetFrame.rect[3] * targetScale + 8 : targetArt ? 106 : 86 };
  const live = useRef({ actions, blocked, onAction });
  useEffect(() => { live.current = { actions, blocked, onAction }; });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const c = live.current, t = e.target as HTMLElement | null;
      if (c.blocked || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (t && /INPUT|TEXTAREA|SELECT|BUTTON/.test(t.tagName))) return;
      const k = e.key.toLowerCase();
      const action = k === "e" ? E_ORDER.find(a => c.actions.includes(a)) : EARTH_DUEL_KEYS_V208[k];
      if (action && c.actions.includes(action)) { e.preventDefault(); c.onAction(action); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return <div className={styles.stage} data-earth-duel-v208={cue ?? "none"} data-opening={opening}>
    <svg viewBox="0 0 600 180" role="img" aria-label={carverSurrenders ? "Carver désarmé, les mains levées"
      : heldInNet ? "Filet de capture autour de " + target + ", toujours en vie"
      : unarmedAtDecision && phase === "decision" ? target + " ne porte aucune arme ; aucun combat n’a eu lieu"
      : recordedSurrender ? target + " a abandonné son arme ; les mains sont ouvertes" : "Affrontement avec " + target}>
      <rect width="600" height="180" className={styles.bg} /><path d="M0 150 L600 150 L600 180 L0 180 Z" className={styles.ground} />
      {playerPresentation ? <EarthDuelHunterV6 presentation={playerPresentation} hasBiomask={hasBiomask}
        phase={phase} exchange={exchange} captureMethod={captureMethod} reducedMotion={reducedMotion} blocked={blocked}
        netPresentation={validNet} netRig={netRig} />
        : <g transform="translate(170 150)" className={styles.hunter}
          data-earth-duel-hunter="schematic" data-earth-duel-hunter-limit="presentation-not-supplied"><path d="M-11 0 L-8 -44 L-15 -78 Q0 -94 15 -78 L8 -44 L11 0 Z" />
        {hasBiomask && <>
          <path data-earth-duel-biomask d="M-14 -78 Q0 -104 14 -78 Z" className={styles.mask} />
          <circle cx="-5" cy="-84" r="2" className={styles.laser} /><circle cx="1" cy="-87" r="2" className={styles.laser} /><circle cx="7" cy="-84" r="2" className={styles.laser} />
        </>}</g>}
      <g transform="translate(420 150)" className={styles.target}>{recordedSurrender
          ? <g className={styles.surrendered} data-earth-duel-surrendered={sourceId}>
            <circle cy={kneeling ? -54 : -84} r="9" />
            <path d={kneeling ? "M-9 -42 L9 -42 L10 -22 L26 -7 L18 0 L0 -15 L-18 0 L-26 -7 L-10 -22 Z"
              : "M-9 -72 L9 -72 L12 -31 L15 0 L5 0 L0 -28 L-5 0 L-15 0 L-12 -31 Z"} />
            <path className={styles.openHands} d={kneeling ? "M-9 -38 L-25 -29 L-31 -40 M9 -38 L25 -29 L31 -40"
              : "M-9 -66 L-25 -52 L-31 -63 M9 -66 L25 -52 L31 -63"} />
            {!unarmedAtDecision && <path className={styles.droppedWeapon} d={kneeling ? "M37 -4 L58 -4 L70 -7 L58 -10 L37 -10 Z"
              : "M36 -5 L81 -5 L81 -9 L59 -9 L59 -12 L46 -12 L46 -9 L36 -9 Z"} />}
          </g> : faunaArt && faunaLayout
          ? <EarthDuelFaunaV7 art={faunaArt} layout={faunaLayout}
            state={{ phase, cue, opening, showTargetNet, reducedMotion, net: validNet }} /> : targetArt
          ? targetFrame ? <svg className={styles.body} data-earth-duel-native-target={targetArt.src}
            data-earth-duel-art-origin={targetArt.origin ?? 'native'} data-earth-duel-art-review={targetArt.artisticStatus}
            x={-targetArt.width / 2} y={-targetArt.groundY} width={targetArt.width} height={targetArt.height}
            viewBox={targetFrame.rect.join(' ')} overflow="hidden" preserveAspectRatio="xMidYMax meet">
              {/* A fitted SVG viewport can include side margins outside its
                  viewBox. Clip the source cell itself so a neighbouring sheet
                  frame cannot appear in those margins. Pixels and scale stay
                  native; the same clip encloses the mirrored drawing. */}
              <defs><clipPath id={targetClipId} clipPathUnits="userSpaceOnUse">
                <rect x={targetFrame.rect[0]} y={targetFrame.rect[1]} width={targetFrame.rect[2]} height={targetFrame.rect[3]} />
              </clipPath></defs>
              <g clipPath={`url(#${targetClipId})`}>
              <g data-earth-duel-art-flip={targetArt.nativeFacing === 1 ? -1 : 1}
                transform={targetArt.nativeFacing === 1 ? `translate(${2 * targetFrame.rect[0] + targetFrame.rect[2]} 0) scale(-1 1)` : undefined}>
                <image href={targetArt.src} width={targetFrame.sourceWidth} height={targetFrame.sourceHeight} preserveAspectRatio="xMidYMid meet" />
              </g>
              </g>
            </svg> : <image className={styles.body} data-earth-duel-native-target={targetArt.src} href={targetArt.src} x={-targetArt.width / 2} y={-targetArt.groundY}
              data-earth-duel-art-origin={targetArt.origin ?? 'native'} data-earth-duel-art-review={targetArt.artisticStatus}
              width={targetArt.width} height={targetArt.height} preserveAspectRatio="xMidYMid meet" />
          : hasSprite
          ? <image href={`/game/earth/hunts/${sourceId}/${pose}.webp`} x="-89" y="-116" width="178" height="120" preserveAspectRatio="xMidYMax meet" />
          : <g className={styles.body}><path d="M-20 0 L-16 -60 Q0 -80 16 -60 L20 0 Z" /></g>}
        {heldInNet && showTargetNet && <g data-earth-duel-net fill="none" stroke="currentColor" strokeWidth="1.5">
          <path style={{ fill: "none", stroke: "#d2b988" }} vectorEffect="non-scaling-stroke"
            transform={faunaLayout ? `translate(${faunaLayout.net.centerX} ${faunaLayout.net.bottom}) scale(${faunaLayout.net.width / 240} ${faunaLayout.net.height / 106})`
              : targetFrame && targetArt ? `translate(0 ${targetArt.height - targetArt.groundY}) scale(${(targetFrame.rect[2] * targetScale + 8) / 240} ${(targetFrame.rect[3] * targetScale + 8) / 106})` : undefined}
            d={targetArt
            ? "M-117 1 L-120 -105 L119 -105 L115 1 Z M-119 -80 L-37 1 M-119 -105 L-12 1 M-92 -105 L15 1 M-65 -105 L42 1 M-38 -105 L69 1 M-11 -105 L96 1 M16 -105 L116 -5 M43 -105 L117 -31 M70 -105 L118 -57 M97 -105 L119 -83 M-117 1 L-11 -105 M-90 1 L16 -105 M-63 1 L43 -105 M-36 1 L70 -105 M-9 1 L97 -105 M18 1 L118 -99 M45 1 L117 -71 M72 1 L116 -43 M99 1 L115 -15 M-118 -26 L-39 -105 M-119 -54 L-68 -105 M-120 -82 L-97 -105"
            : "M-36 0 L-42 -86 L38 -86 L34 0 Z M-40 -70 L34 0 M-41 -86 L35 -16 M-20 -86 L37 -33 M0 -86 L38 -51 M21 -86 L38 -70 M-36 0 L38 -70 M-38 -18 L38 -86 M-39 -37 L17 -86 M-40 -57 L-3 -86"} />
        </g>}
        {cue === "danger" && <path d="M-20 -50 L-260 -50" className={styles.line} />}
        {cue === "guard" && <rect x="-30" y="-70" width="10" height="60" className={styles.shield} />}</g>
      {playerPresentation && netRig && <EarthDuelCaptureNetV7 presentation={netPresentation} rig={netRig}
        geometry={earthDuelHunterGeometryV6(playerPresentation.appearance)} target={netTarget} />}
      {opening && <circle cx="420" cy="110" r="40" className={styles.opening} />}
    </svg>
    <p className={styles.keys} aria-hidden="true">{phase === "decision"
      ? (actions.includes("finish") ? "E " + (finishLabel ?? "conclure") + " · " : "") + "X " + (spareLabel ?? "épargner")
      : captureMethod === "net" ? "F filet · G détourner · Espace esquiver · R feinter · T couper la fuite"
      : "F frapper · G parer · Espace esquiver · R feinter · T couper la fuite · E conclure/prélever · X épargner"}</p>
  </div>;
}
