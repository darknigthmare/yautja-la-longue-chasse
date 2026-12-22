"use client";

import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import HunterRigPreview from "./HunterRigPreview";
import { processHunterSpriteTransparency } from "./hunterSpriteAtlas";
import { HOMEWORLD_PROP_ART_V64 } from "./systems/homeworldArtV64";
import type { SaveGame } from "./types";
import styles from "./HunterSpeeder.module.css";

interface HunterSpeederProps {
  /** Presented look of the rider, already resolved by the scene. */
  appearance: SaveGame["appearance"];
  armorId: SaveGame["loadout"]["armorId"];
  facing: -1 | 1;
  speed: number;
  braking?: boolean;
  mounted: boolean;
  loaded: boolean;
  water: boolean;
  ignition: number;
  tick: number;
}

const ROOT = "/game/vehicles/v34/hunter-speeder/";
// Native alpha bounds and key from docs/v34-vehicles-production-manifest.json.
// The second row is separately drawn. Never mirror the hull to change direction.
const PAGES = {
  start: {
    src: "antigrav-activation-r1.png", width: 1983, height: 793,
    cells: [
      [27, 152, 450, 176], [516, 147, 450, 177], [1006, 140, 450, 177], [1497, 151, 451, 175],
      [33, 474, 453, 176], [524, 474, 452, 175], [1015, 472, 451, 175], [1504, 475, 452, 174],
    ],
  },
  drive: {
    src: "drive-tilt-r1.png", width: 1774, height: 887,
    cells: [
      [21, 181, 408, 170], [464, 174, 410, 164], [909, 153, 399, 191], [1341, 172, 410, 162],
      [28, 554, 406, 165], [463, 534, 411, 164], [905, 523, 402, 186], [1342, 536, 410, 162],
    ],
  },
} as const;

async function decodeSheet(page: typeof PAGES[keyof typeof PAGES], signal: AbortSignal) {
  const img = new Image();
  img.src = ROOT + page.src;
  await img.decode();
  if (signal.aborted || img.naturalWidth !== page.width || img.naturalHeight !== page.height) return null;
  const canvas = document.createElement("canvas");
  canvas.width = page.width;
  canvas.height = page.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(img, 0, 0);
  const image = context.getImageData(0, 0, page.width, page.height);
  image.data.set(processHunterSpriteTransparency(image.data, page.width, page.height, {
    mode: "color-key", rgb: [255, 0, 255], tolerance: 48,
    fringe: { mode: "connected-magenta", radius: 2, minExcess: 16, strength: 1 },
  }).pixels);
  context.putImageData(image, 0, 0);
  return canvas;
}

// Keep decoded pages only for the lifetime of the scene. The native transparent
// identity plate also covers devices where canvas readback is unavailable.
const Hull = memo(function Hull({ facing, sheet, frame }: {
  facing: -1 | 1; sheet: keyof typeof PAGES; frame: number;
}) {
  const target = useRef<HTMLCanvasElement>(null);
  const [pages, setPages] = useState<Partial<Record<keyof typeof PAGES, HTMLCanvasElement>>>({});
  useEffect(() => {
    const controller = new AbortController();
    for (const id of ["start", "drive"] as const) {
      void decodeSheet(PAGES[id], controller.signal).then(page => {
        if (!controller.signal.aborted && page) setPages(current => ({ ...current, [id]: page }));
      }).catch(() => { /* Keep the native identity plate. */ });
    }
    return () => controller.abort();
  }, []);
  const source = pages[sheet];
  useLayoutEffect(() => {
    const context = target.current?.getContext("2d");
    if (!source || !context) return;
    const rect = PAGES[sheet].cells[frame + (facing < 0 ? 4 : 0)];
    const width = sheet === "drive" ? rect[2] * .48 : rect[2] * .435;
    const height = width * rect[3] / rect[2];
    context.clearRect(0, 0, 480, 340);
    context.drawImage(source, rect[0], rect[1], rect[2], rect[3], 240 - width, 232 - height, width * 2, height * 2);
  }, [facing, frame, sheet, source]);
  return source
    ? <canvas ref={target} width={480} height={340} className={styles.hull} />
    : <span className={styles.identity} style={{ backgroundPositionX: facing > 0 ? -10 : -220 }} />;
});

// Additive angles around the registered V3 joints, in radians. The pelvis
// follows the saddle. The near hand reaches forward to the short grips.
const RIDING_POSE = {
  torso: .36, head: -.3,
  armFrontUpper: -1.11, armFrontLower: -.52, handFront: .27,
  armBackUpper: -2.04, armBackLower: -.05,
  legFrontUpper: -1.22, legFrontLower: 1.77, footFront: -.56,
  legBackUpper: -1.54, legBackLower: 1.64,
};
const Rider = memo(function Rider({ appearance, armorId, facing, moving }: {
  appearance: SaveGame["appearance"]; armorId: SaveGame["loadout"]["armorId"];
  facing: -1 | 1; moving: boolean;
}) {
  return <HunterRigPreview className={styles.rider} appearance={appearance} armorId={armorId}
    weaponIds={[]} jointRotations={RIDING_POSE} facing={facing} speed={moving ? 310 : 0}
    size={76} style={{ position: "absolute", left: -38, top: -59 }} />;
});

const chest = HOMEWORLD_PROP_ART_V64.chest;
const cargoScale = 42 / chest.alphaBounds.width;
const cargoImage = {
  backgroundImage: `url("${chest.src}")`,
  backgroundSize: `${chest.sourceWidth * cargoScale}px ${chest.sourceHeight * cargoScale}px`,
  backgroundPosition: `${-(chest.sourceRect.x + chest.alphaBounds.x) * cargoScale}px ${-(chest.sourceRect.y + chest.alphaBounds.y) * cargoScale}px`,
};

/** Draw the hull, its load and, when mounted, the posed rider. */
export default function HunterSpeeder({ appearance, armorId, facing, speed, braking, mounted, loaded, water, ignition, tick }: HunterSpeederProps) {
  const velocity = Math.abs(speed);
  const moving = mounted && ignition >= 30 && velocity > 8;
  const frame = moving ? braking ? 0 : velocity < 320 ? 2 : velocity < 435 ? 3 : 1
    : !mounted || ignition < 5 ? 0 : ignition < 18 ? 1 : 2;
  const pitch = moving && frame === 2 ? -13 : moving && frame === 0 ? 7 : 0;
  const lift = mounted ? Math.min(1, ignition / 30) : 0;
  return <div className={styles.speeder} role="img" aria-label={`Hunter Speeder${mounted ? " piloté" : " stationné"}${loaded ? ", colis arrimé" : ""}`}>
    <span className={styles.shadow} />
    {mounted && <span className={styles.glow} style={{ opacity: lift }} />}
    {moving && <svg className={styles.wake} viewBox="0 0 240 170" aria-hidden="true"
      style={{ transform: `scaleX(${facing})`, opacity: Math.min(.95, velocity / 680) }}
      fill="none" stroke={water ? "#afeee5" : "#c5af89"} strokeLinecap="round">
      <path d="M170 160Q80 171 -55 154M75 157Q30 154 -22 130" opacity=".28" strokeWidth="5" />
      <path d="M166 159Q100 174 -58 160M81 154Q28 163 -30 138M42 146L-14 122"
        strokeWidth="2" strokeDasharray={water ? "14 9 2 6" : "3 10 1 4"} strokeDashoffset={-tick * 2} />
    </svg>}
    <div className={styles.assembly} style={{ transform: `translateY(${12 * (1 - lift)}px)` }}>
      <Hull facing={facing} sheet={moving ? "drive" : "start"} frame={frame} />
      <div className={styles.mount} style={{
        left: 120 - (pitch > 0 ? 27 : 31) * facing, top: 96 - pitch * .6, transform: `rotate(${pitch * facing}deg)`,
      }}>
        {loaded && <span className={styles.cargo} style={{ ...cargoImage, left: -21 - 32 * facing }} />}
        {mounted && <Rider appearance={appearance} armorId={armorId} facing={facing} moving={moving} />}
      </div>
    </div>
  </div>;
}
