"use client";

/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from 'react';
import type { UserHunterSourceRectV1 } from './userHunterSourceRectV1';
import { userHunterSourceRectMatchesImageV1 } from './userHunterSourceRectV1';

interface Props {
  src: string;
  sourceRect?: UserHunterSourceRectV1;
  style?: CSSProperties;
  slot?: string;
  onLoad?: () => void;
  onError?: () => void;
}

/** CSS uses exactly the same source viewport as the mission's nine-argument drawImage. */
export default function UserHunterSourceImageV1({ src, sourceRect: rect, style, slot, onLoad, onError }: Props) {
  if (!rect) return <img alt="" aria-hidden="true" draggable={false} src={src} data-rig-slot={slot}
    onError={onError} onLoad={onLoad} style={style} />;
  return <span aria-hidden="true" data-rig-slot={slot} data-user-source-rect-v1={`${rect.x},${rect.y},${rect.width},${rect.height}`}
    style={{ ...style, overflow: 'hidden', pointerEvents: 'none' }}>
    <img alt="" draggable={false} src={src} onError={onError} onLoad={event => {
      if (userHunterSourceRectMatchesImageV1(rect, event.currentTarget)) onLoad?.();
      else onError?.();
    }} style={{ position: 'absolute', display: 'block', maxWidth: 'none', maxHeight: 'none',
      left: `${-rect.x / rect.width * 100}%`, top: `${-rect.y / rect.height * 100}%`,
      width: `${rect.imageWidth / rect.width * 100}%`, height: `${rect.imageHeight / rect.height * 100}%`,
      inlineSize: `${rect.imageWidth / rect.width * 100}%`, blockSize: `${rect.imageHeight / rect.height * 100}%`,
      objectFit: 'fill', pointerEvents: 'none', userSelect: 'none' }} />
  </span>;
}

/** Fit a source viewport inside the equipment picker without showing neighboring cells. */
export function UserHunterPartThumbnailV1({ src, sourceRect }: Pick<Props, 'src' | 'sourceRect'>) {
  if (!sourceRect) return <img src={src} alt="" loading="lazy" />;
  const aspect = sourceRect.width / sourceRect.height;
  const width = aspect > 1 ? 100 : aspect * 100, height = aspect > 1 ? 100 / aspect : 100;
  return <span aria-hidden="true" style={{ position: 'relative', display: 'block', inlineSize: '3rem', blockSize: '3rem' }}>
    <UserHunterSourceImageV1 src={src} sourceRect={sourceRect} style={{ position: 'absolute',
      width: `${width}%`, height: `${height}%`, left: `${(100 - width) / 2}%`, top: `${(100 - height) / 2}%` }} />
  </span>;
}
