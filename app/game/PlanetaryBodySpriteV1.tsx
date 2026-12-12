"use client";

/**
 * One explicit atlas cell per original body. Selection, discovery, flight and
 * access remain owned by the map/campaign; this component only presents art.
 */
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import styles from "./PlanetaryBodySpriteV1.module.css";
import type { GalaxyBodyType } from "./galaxyRegistry";
import {
  planetaryBodyArtV1,
  planetaryArtEllipseV1,
  planetaryBodyVisualKindV1,
  type PlanetaryArtEllipseV1,
} from "./systems/planetaryArtV1";

export interface PlanetaryBodySpriteV1Props {
  bodyId: string;
  /** Unknown original auxiliaries use an honest chart symbol, not a borrowed portrait. */
  bodyKind?: GalaxyBodyType;
  /** Omit for decoration already described by the containing button/card. */
  label?: string;
  className?: string;
  style?: CSSProperties;
  /** Pass the existing galaxyBodyVisualPath image to preserve historical art. */
  fallback?: ReactNode;
  /** Omission uses the measured silhouette; null deliberately disables it. */
  ellipse?: PlanetaryArtEllipseV1 | null;
}

export default function PlanetaryBodySpriteV1({
  bodyId,
  bodyKind,
  label,
  className,
  style,
  fallback = null,
  ellipse,
}: PlanetaryBodySpriteV1Props) {
  const instanceId = useId();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const art = planetaryBodyArtV1(bodyId);
  if (!art || failedSrc === art.src) {
    if (bodyKind && planetaryBodyVisualKindV1(bodyId) !== 'historical-portrait') {
      return <PlanetaryBodySchematicV1 bodyId={bodyId} bodyKind={bodyKind} label={label}
        className={className} style={style} />;
    }
    return <>{fallback}</>;
  }

  const rect = art.sourceRect;
  const viewport = art.viewport;
  const mask = planetaryArtEllipseV1(art, ellipse);
  const ringMask = ellipse === null ? null : art.ringMask;
  const clipped = !!mask || !!ringMask;
  const clipId = "planetary-body-" + instanceId.replace(/:/g, "");
  const title = label?.trim();
  const viewportStyle: CSSProperties = {
    aspectRatio: String(viewport.width) + " / " + String(viewport.height),
    ...style,
  };

  return (
    <span
      className={[styles.viewport, className].filter(Boolean).join(" ")}
      style={viewportStyle}
      data-planetary-body-art={bodyId}
      data-planetary-art-atlas={art.atlasId}
    >
      <svg
        className={styles.image}
        viewBox={[viewport.x, viewport.y, viewport.width, viewport.height].join(" ")}
        preserveAspectRatio="xMidYMid meet"
        role={title ? "img" : undefined}
        aria-label={title || undefined}
        aria-hidden={title ? undefined : true}
        focusable="false"
      >
        {title ? <title>{title}</title> : null}
        {clipped ? (
          <defs>
            <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
              {mask && <ellipse
                cx={mask.centerX * rect.width}
                cy={mask.centerY * rect.height}
                rx={mask.radiusX * rect.width}
                ry={mask.radiusY * rect.height}
              />}
              {ringMask && <>
                <ellipse cx={ringMask.disc.centerX * rect.width} cy={ringMask.disc.centerY * rect.height}
                  rx={ringMask.disc.radiusX * rect.width} ry={ringMask.disc.radiusY * rect.height} />
                <ellipse cx={ringMask.ring.centerX * rect.width} cy={ringMask.ring.centerY * rect.height}
                  rx={ringMask.ring.radiusX * rect.width} ry={ringMask.ring.radiusY * rect.height}
                  transform={`rotate(${ringMask.ring.rotationDegrees} ${ringMask.ring.centerX * rect.width} ${ringMask.ring.centerY * rect.height})`} />
              </>}
            </clipPath>
          </defs>
        ) : null}
        <g clipPath={clipped ? "url(#" + clipId + ")" : undefined}>
          <image
            href={art.src}
            x={-rect.x}
            y={-rect.y}
            width={art.atlasWidth}
            height={art.atlasHeight}
            preserveAspectRatio="none"
            onError={() => setFailedSrc(art.src)}
          />
        </g>
      </svg>
    </span>
  );
}

function PlanetaryBodySchematicV1({ bodyId, bodyKind, label, className, style }: Pick<PlanetaryBodySpriteV1Props,
  'bodyId' | 'bodyKind' | 'label' | 'className' | 'style'>) {
  const title = label?.trim();
  return <span className={[styles.viewport, styles.schematic, className].filter(Boolean).join(' ')}
    style={{ aspectRatio: '1', ...style }} data-planetary-body-schematic={bodyId} data-body-kind={bodyKind}>
    <svg className={styles.image} viewBox="0 0 100 100" role={title ? 'img' : undefined}
      aria-label={title ? `Schéma orbital · ${title}` : undefined} aria-hidden={title ? undefined : true} focusable="false">
      {title && <title>{`Schéma orbital · ${title}`}</title>}
      <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {bodyKind === 'station' ? <>
          <path d="M37 34h26v32H37z M17 40h14v20H17z M69 40h14v20H69z M31 50h6 M63 50h6 M50 20v14 M44 20h12 M50 66v13" />
          <circle cx="50" cy="50" r="7" />
        </> : bodyKind === 'asteroid-belt' ? <>
          <ellipse cx="50" cy="50" rx="37" ry="17" transform="rotate(-25 50 50)" strokeDasharray="4 8" />
          <path d="m22 57 7-5 5 7-6 7z m37-31 6-4 5 7-8 4z m4 40 7-3 5 5-4 8-8-3z" />
          <circle cx="42" cy="39" r="3" /><circle cx="77" cy="43" r="4" />
        </> : bodyKind === 'anomaly' ? <>
          <path d="M77 46c-1-23-33-36-51-16-19 21 0 53 24 48 20-4 31-31 12-42-13-8-30 4-25 16 4 9 18 10 22 0" />
          <circle cx="50" cy="50" r="34" strokeDasharray="2 10" opacity=".55" />
        </> : bodyKind === 'gas-giant' ? <>
          <circle cx="50" cy="50" r="26" />
          <ellipse cx="50" cy="50" rx="42" ry="11" transform="rotate(-25 50 50)" />
          <path d="M29 36c13 7 28 7 42 0 M26 55c16 8 33 8 48 0 M34 70c10 3 22 3 32 0" opacity=".6" />
        </> : <>
          <circle cx="50" cy="50" r="32" />
          {bodyKind === 'moon' ? <><circle cx="38" cy="38" r="8" /><circle cx="61" cy="58" r="11" /><circle cx="37" cy="66" r="4" /></>
            : <><ellipse cx="50" cy="50" rx="14" ry="32" /><path d="M20 40h60 M20 60h60" /></>}
        </>}
      </g>
    </svg>
  </span>;
}
