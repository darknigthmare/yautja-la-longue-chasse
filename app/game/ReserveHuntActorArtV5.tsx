"use client";

/* Registered sprites keep their original pixels and native crop. */
/* eslint-disable @next/next/no-img-element */
import { useEffect, useId, useState, type CSSProperties } from 'react';
import { reserveHuntArtFallbackPresentationV5, reserveHuntArtGeometryV5, reserveHuntArtPresentationSourcesV5,
  reserveHuntArtRequiredSourceV5, resolveReserveHuntArtPresentationV5,
  type ReserveHuntArtPresentationInputV5 } from './systems/reserveHuntArtPresentationV5';
import { reserveCaptivityCueV6, type ReserveCaptivityCueOptionsV6 } from './systems/reserveCaptivityCueV6';

export interface ReserveHuntActorArtPropsV5 extends ReserveHuntArtPresentationInputV5, ReserveCaptivityCueOptionsV6 {
  width?: number; maxHeight?: number; className?: string; label?: string;
  deployment?: boolean; portrait?: boolean;
}

/** Preloading belongs to presentation only. The original source stays visible
 * until a new pose has loaded; no clock, replay or actor state is changed. */
export default function ReserveHuntActorArtV5({ width = 145, maxHeight = 160, className, label,
  deployment = false, portrait = false, captivityCue = true, ...input }: ReserveHuntActorArtPropsV5) {
  const instanceId = useId().replace(/:/g, ''), filterId = `reserve-captive-cue-${instanceId}`;
  const imageId = `reserve-native-body-${instanceId}`, cropId = `reserve-native-crop-${instanceId}`;
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(() => new Set());
  const request = { ...input, view: input.view ?? (portrait ? 'quarter' as const : 'side' as const) };
  const chosen = resolveReserveHuntArtPresentationV5(request);
  const sourceKey = JSON.stringify(portrait
    ? [...new Set([reserveHuntArtRequiredSourceV5(input), chosen.art.src])]
    : reserveHuntArtPresentationSourcesV5(input));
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
  const presentation = !input.art.nativeProjection && chosen.art.src === input.art.src || loaded.has(chosen.art.src)
    ? chosen : reserveHuntArtFallbackPresentationV5(request);
  const art = presentation.art, geometry = reserveHuntArtGeometryV5(presentation, width, maxHeight);
  // The cue follows only the alpha of a decoded source. No substitute outline
  // is painted while that body is unavailable; parent clipping/depth still apply.
  const cue = loaded.has(art.src) ? reserveCaptivityCueV6(presentation.pose, captivityCue) : null;
  // Only the separate alpha layer is filtered. Applying drop-shadow to the
  // original image can rerasterize its opaque pixels at mobile tile boundaries.
  // This layer draws a shadow only; the foreground source stays unfiltered.
  const portraitFrame = portrait && geometry ? geometry.frame.rect : null;
  const filter = cue && <filter id={filterId} filterUnits={portraitFrame ? 'userSpaceOnUse' : undefined}
    x={portraitFrame?.[0] ?? '-50%'} y={portraitFrame?.[1] ?? '-50%'}
    width={portraitFrame?.[2] ?? '200%'} height={portraitFrame?.[3] ?? '200%'} colorInterpolationFilters="sRGB">
    <feGaussianBlur in="SourceAlpha" stdDeviation={portrait && geometry ? cue.radius / geometry.scale : cue.radius} result="edge" />
    <feFlood floodColor={cue.color} />
    <feComposite in2="edge" operator="in" />
  </filter>;
  const filterDefinitions = filter && <svg width="0" height="0" aria-hidden="true" focusable="false"
    style={{ position: 'absolute', pointerEvents: 'none' }}><defs>{filter}</defs></svg>;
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
    'data-reserve-captive-cue': cue?.state,
  };
  const semantic = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const };
  if (!geometry) {
    const imageStyle: CSSProperties = { display: 'block', flex: 'none', width, maxWidth: portrait ? '100%' : undefined,
      height: 'auto', maxHeight, objectFit: 'contain', objectPosition: 'bottom' };
    if (!cue) return <img {...attributes} alt={label ?? ''} aria-hidden={!label || undefined} src={art.src}
      className={className} draggable={false} style={{ ...imageStyle, transform: `scaleX(${presentation.flipX})` }} />;
    return <span {...attributes} {...semantic} className={className} style={{ position: 'relative', display: 'block', flex: 'none',
      width, maxWidth: portrait ? '100%' : undefined, transform: `scaleX(${presentation.flipX})` }}>
      {filterDefinitions}<img alt="" aria-hidden="true" src={art.src} draggable={false}
        style={{ ...imageStyle, position: 'absolute', left: 0, top: 0, filter: `url(#${filterId})`, pointerEvents: 'none' }} />
      <img alt="" aria-hidden="true" src={art.src} draggable={false} style={imageStyle} />
    </span>;
  }
  const { frame, scale } = geometry;
  // Portraits use a clipped SVG viewport. Background spans in the world keep
  // the source crop separate from their stable, foot-anchored actor footprint.
  if (portrait) return <svg {...attributes} {...semantic} className={className} viewBox={frame.rect.join(' ')}
    width={geometry.spriteWidth} height={geometry.spriteHeight} overflow="hidden" preserveAspectRatio="xMidYMid meet"
    style={{ display: 'block', maxWidth: '100%', maxHeight, overflow: 'hidden', transform: `scaleX(${presentation.flipX})` }}>
    {filter && <><defs>{filter}<clipPath id={cropId}>
      <rect x={frame.rect[0]} y={frame.rect[1]} width={frame.rect[2]} height={frame.rect[3]} />
    </clipPath></defs><g filter={`url(#${filterId})`} aria-hidden="true">
      <g clipPath={`url(#${cropId})`}><use href={`#${imageId}`} /></g>
    </g></>}
    <image id={imageId} href={art.src} width={frame.sourceWidth} height={frame.sourceHeight} preserveAspectRatio="xMidYMid meet" />
  </svg>;
  const spriteStyle: CSSProperties = { position: 'absolute', left: geometry.left, top: geometry.top,
    width: geometry.spriteWidth, height: geometry.spriteHeight, backgroundImage: `url("${art.src}")`,
    backgroundRepeat: 'no-repeat', backgroundSize: `${frame.sourceWidth * scale}px ${frame.sourceHeight * scale}px`,
    backgroundPosition: `${-frame.rect[0] * scale}px ${-frame.rect[1] * scale}px` };
  return <span {...attributes} {...semantic} className={className} style={{ display: 'block', flex: 'none', position: 'relative',
    width: geometry.width, height: geometry.height, transform: `scaleX(${presentation.flipX})` }}>
    {filterDefinitions}{cue && <span aria-hidden="true" data-reserve-captive-shadow style={{ ...spriteStyle,
      filter: `url(#${filterId})`, pointerEvents: 'none' }} />}
    <span data-reserve-art-window-v5={frame.rect.join(':')} style={spriteStyle} />
  </span>;
}
