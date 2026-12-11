"use client";

/* Registered sprites keep their original pixels and native crop. */
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState, type CSSProperties } from 'react';
import { reserveHuntArtFallbackPresentationV5, reserveHuntArtGeometryV5, reserveHuntArtPresentationSourcesV5,
  resolveReserveHuntArtPresentationV5, type ReserveHuntArtPresentationInputV5 } from './systems/reserveHuntArtPresentationV5';

export interface ReserveHuntActorArtPropsV5 extends ReserveHuntArtPresentationInputV5 {
  width?: number; maxHeight?: number; className?: string; label?: string;
  deployment?: boolean; portrait?: boolean;
}

/** Preloading belongs to presentation only. The original source stays visible
 * until a new pose has loaded; no clock, replay or actor state is changed. */
export default function ReserveHuntActorArtV5({ width = 145, maxHeight = 160, className, label,
  deployment = false, portrait = false, ...input }: ReserveHuntActorArtPropsV5) {
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(() => new Set());
  const chosen = resolveReserveHuntArtPresentationV5(input);
  const sourceKey = JSON.stringify(portrait ? [...new Set([input.art.src, chosen.art.src])] : reserveHuntArtPresentationSourcesV5(input));
  useEffect(() => {
    let active = true;
    const images = (JSON.parse(sourceKey) as string[]).map(src => {
      const image = new window.Image();
      image.onload = () => { if (active) setLoaded(previous => previous.has(src) ? previous : new Set([...previous, src])); };
      image.src = src;
      return image;
    });
    return () => { active = false; images.forEach(image => { image.onload = null; }); };
  }, [sourceKey]);
  const presentation = chosen.art.src === input.art.src || loaded.has(chosen.art.src)
    ? chosen : reserveHuntArtFallbackPresentationV5(input);
  const art = presentation.art, geometry = reserveHuntArtGeometryV5(presentation, width, maxHeight);
  const attributes = {
    'data-reserve-art-v5': presentation.pose,
    'data-reserve-art-source': presentation.origin,
    'data-reserve-art-review': presentation.artisticStatus,
    'data-reserve-art-src': art.src.startsWith('data:') ? undefined : art.src,
    'data-reserve-art-clip': presentation.clipId,
    'data-reserve-art-frame': presentation.frameIndex,
    'data-reserve-art-fallback': presentation.fallback ?? undefined,
    'data-reserve-art-native-facing': input.art.nativeFacing ?? 1,
    'data-reserve-art-flip': presentation.flipX,
    'data-deployment-native-art': deployment && presentation.origin === 'native' ? art.src : undefined,
    'data-deployment-art-source': deployment ? presentation.origin : undefined,
    'data-reserve-native-frame': art.nativeFrame?.rect.join(':'),
  };
  const semantic = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const };
  if (!geometry) return <img {...attributes} alt={label ?? ''} aria-hidden={!label || undefined} src={art.src}
    className={className} draggable={false} style={{ display: 'block', flex: 'none', width, maxWidth: portrait ? '100%' : undefined,
      height: 'auto', maxHeight, objectFit: 'contain', objectPosition: 'bottom', transform: `scaleX(${presentation.flipX})` }} />;
  const { frame, scale } = geometry;
  // Portraits use a clipped SVG viewport. Background spans in the world keep
  // the source crop separate from their stable, foot-anchored actor footprint.
  if (portrait) return <svg {...attributes} {...semantic} className={className} viewBox={frame.rect.join(' ')}
    width={geometry.spriteWidth} height={geometry.spriteHeight} overflow="hidden" preserveAspectRatio="xMidYMid meet"
    style={{ display: 'block', maxWidth: '100%', maxHeight, overflow: 'hidden', transform: `scaleX(${presentation.flipX})` }}>
    <image href={art.src} width={frame.sourceWidth} height={frame.sourceHeight} preserveAspectRatio="xMidYMid meet" />
  </svg>;
  const spriteStyle: CSSProperties = { position: 'absolute', left: geometry.left, top: geometry.top,
    width: geometry.spriteWidth, height: geometry.spriteHeight, backgroundImage: `url("${art.src}")`,
    backgroundRepeat: 'no-repeat', backgroundSize: `${frame.sourceWidth * scale}px ${frame.sourceHeight * scale}px`,
    backgroundPosition: `${-frame.rect[0] * scale}px ${-frame.rect[1] * scale}px` };
  return <span {...attributes} {...semantic} className={className} style={{ display: 'block', flex: 'none', position: 'relative',
    width: geometry.width, height: geometry.height, transform: `scaleX(${presentation.flipX})` }}>
    <span data-reserve-art-window-v5={frame.rect.join(':')} style={spriteStyle} />
  </span>;
}
