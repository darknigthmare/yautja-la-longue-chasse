"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { paintedUserHunterPartV251, type UserHunterPaintAppearanceV251 } from './userHunterPartCanvasV251';
import { prepareMaterialV113 } from './hunterChromaticCanvasV113';
import { maskChromaticsForAppearanceV131 } from './hunterChromaticsV113';
import { chromaticsForPieceV146 } from './hunterPiecesV146';
import { userHunterPartChromaticsV250 } from './userHunterPartChromaticsV250';
import type { UserHunterPart } from './userHunterVariants';
import type { HunterAppearance } from './types';

/** Replace the original cutout with a single composed surface. A second SVG
 * over that cutout would add its alpha again and thicken transparent edges. */
export default function UserHunterPaintedSurfaceV251({ appearance, part, style, base, slot }: {
  appearance: HunterAppearance;
  part: Pick<UserHunterPart, 'src' | 'slot' | 'placement'>;
  style: CSSProperties;
  base: ReactNode;
  slot: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [rendered, setRendered] = useState('');
  const { src, slot: partSlot, placement: { x, y, width, height } } = part;
  // Homeworld recreates the full appearance while its pose advances. Painting
  // depends on this content snapshot, not that object's per-frame identity.
  // Mask identity must remain in it because it gates some material choices.
  const paintKey = JSON.stringify({ presetId: appearance.presetId, biomaskId: appearance.biomaskId,
    chromaticsV113: appearance.chromaticsV113, piecesV146: appearance.piecesV146,
    skinPatternIdV146: appearance.skinPatternIdV146 } satisfies UserHunterPaintAppearanceV251);
  const key = JSON.stringify([src, partSlot, x, y, width, height, paintKey]);
  const ready = rendered === key;
  useEffect(() => {
    let active = true;
    const paintAppearance: UserHunterPaintAppearanceV251 = JSON.parse(paintKey);
    const image = new Image(); image.decoding = 'async';
    image.onload = async () => {
      const tint = userHunterPartChromaticsV250(partSlot, paintAppearance);
      if (tint) await prepareMaterialV113(tint.channel === 'biomask' ? maskChromaticsForAppearanceV131(paintAppearance)
        : chromaticsForPieceV146(paintAppearance, tint.piece), tint.channel);
      if (!active || !canvas.current) return;
      const painted = paintedUserHunterPartV251(image, { slot: partSlot, placement: { x, y, width, height } }, paintAppearance);
      const context = canvas.current.getContext('2d');
      if (!painted || !context) return;
      context.clearRect(0, 0, 256, 384); context.drawImage(painted, 0, 0);
      setRendered(key);
    };
    // The existing registered image remains visible until ready and retains
    // the parent's asset-error/retry behavior if this source cannot load.
    image.src = src;
    return () => { active = false; image.onload = null; };
  }, [src, partSlot, x, y, width, height, paintKey, key]);
  return <>
    {!ready && base}
    <canvas ref={canvas} width={256} height={384} aria-hidden="true"
      data-user-painted-surface-v251={ready ? 'ready' : 'loading'}
      data-skin-pattern-v146={appearance.skinPatternIdV146 ?? undefined}
      data-rig-slot={ready ? slot : undefined}
      style={{ ...style, display: ready ? undefined : 'none', pointerEvents: 'none' }} />
  </>;
}
