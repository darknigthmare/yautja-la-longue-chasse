"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { paintedUserHunterPartV251, userHunterPartNeedsComposedSurfaceV251, userHunterPartSkinPatternV251,
  type UserHunterPaintAppearanceV251, type UserHunterPaintPartV251 } from './userHunterPartCanvasV251';
import { prepareNativeHunterColorMaterial } from './hunterNativeColorCanvas';
import { userHunterColorDescriptor, userHunterHasColors } from './userHunterColors';
import type { HunterAppearance } from './types';

interface Props {
  appearance: HunterAppearance;
  part: UserHunterPaintPartV251 & { readonly src: string; readonly id?: string };
  style: CSSProperties;
  base: ReactNode;
  slot: string;
}

/** Untouched references use the registered base without a second image load,
 * effect or hidden canvas. Custom surfaces replace, rather than overlay, it. */
export default function UserHunterPaintedSurfaceV251(props: Props) {
  if (!userHunterPartNeedsComposedSurfaceV251(props.part, props.appearance)) return props.base;
  return <PaintedSurface {...props} />;
}

function PaintedSurface({ appearance, part, style, base, slot }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [rendered, setRendered] = useState('');
  const { src, slot: partSlot, carriedWeaponEntryId, placement: { x, y, width, height } } = part;
  // Homeworld recreates appearance while advancing the pose. Only paint
  // content invalidates these pixels; local original/custom states belong here.
  const paintKey = JSON.stringify({ presetId: appearance.presetId, biomaskId: appearance.biomaskId, skinId: appearance.skinId, dreadTintId: appearance.dreadTintId,
    chromaticsV113: appearance.chromaticsV113, piecesV146: appearance.piecesV146,
    skinPatternIdV146: appearance.skinPatternIdV146, userVariant: appearance.userVariant } satisfies UserHunterPaintAppearanceV251);
  const sourceRectKey = JSON.stringify(part.sourceRect ?? null);
  const key = JSON.stringify([src, partSlot, carriedWeaponEntryId, x, y, width, height, sourceRectKey, paintKey]);
  const ready = rendered === key;
  const descriptor = userHunterColorDescriptor(appearance, part);
  const pattern = userHunterPartSkinPatternV251(part, appearance, descriptor);
  useEffect(() => {
    let active = true;
    const paintAppearance: UserHunterPaintAppearanceV251 = JSON.parse(paintKey);
    const paintPart: UserHunterPaintPartV251 = { slot: partSlot, carriedWeaponEntryId, placement: { x, y, width, height },
      ...(sourceRectKey !== 'null' ? { sourceRect: JSON.parse(sourceRectKey) } : {}) };
    const image = new Image(); image.decoding = 'async';
    image.onload = async () => {
      const options = userHunterColorDescriptor(paintAppearance, paintPart);
      await prepareNativeHunterColorMaterial(options.chromatics, options.channel);
      if (!active || !canvas.current) return;
      const painted = paintedUserHunterPartV251(image, paintPart, paintAppearance);
      const context = canvas.current.getContext('2d');
      if (!painted || !context) return;
      canvas.current.width = painted.width; canvas.current.height = painted.height;
      context.drawImage(painted, 0, 0);
      setRendered(key);
    };
    // The parent's registered image retains its asset-error/retry behavior.
    image.src = src;
    return () => { active = false; image.onload = null; };
  }, [src, partSlot, carriedWeaponEntryId, x, y, width, height, sourceRectKey, paintKey, key]);
  return <>
    {!ready && base}
    <span aria-hidden="true" data-rig-placement={ready ? slot : undefined}
      data-user-part-color-mode={descriptor.mode} data-user-part-color-channel={descriptor.channel}
      data-user-part-colored={ready && userHunterHasColors(descriptor) ? part.id ?? slot : undefined}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transformOrigin: '0 0',
        ...style, display: ready ? style.display : 'none', pointerEvents: 'none' }}>
      <canvas ref={canvas} aria-hidden="true"
        data-user-painted-surface-v251={ready ? 'ready' : 'loading'}
        data-skin-pattern-v146={pattern ?? undefined}
        data-rig-canvas-source-v7={ready ? src : undefined}
        data-rig-slot={ready ? slot : undefined}
        style={{ position: 'absolute', pointerEvents: 'none', left: `${x / 256 * 100}%`, top: `${y / 384 * 100}%`,
          width: `${width / 256 * 100}%`, height: `${height / 384 * 100}%` }} />
    </span>
  </>;
}
