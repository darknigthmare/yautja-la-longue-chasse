'use client';
/* eslint-disable @next/next/no-img-element -- preserved generated original addressed by its measured crop */
import { useState, type CSSProperties } from 'react';
import { hunterOfficialPartArtStudyV215 } from './hunterOfficialPartArtV215';
import styles from './HunterOfficialPartArtPreviewV215.module.css';

export function HunterOfficialPartArtPreviewV215({ referenceId }: { referenceId: string }) {
  const entry = hunterOfficialPartArtStudyV215(referenceId);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  if (!entry || failedSource === entry.src) return null;
  const { crop } = entry;
  const frame: CSSProperties = { aspectRatio: crop.width + ' / ' + crop.height };
  const image: CSSProperties = {
    left: (-crop.x / crop.width * 100) + '%', top: (-crop.y / crop.height * 100) + '%',
    width: (entry.sourceWidth / crop.width * 100) + '%', height: (entry.sourceHeight / crop.height * 100) + '%',
    transformOrigin: (entry.previewPivot.x / crop.width * 100) + '% ' + (entry.previewPivot.y / crop.height * 100) + '%',
  };
  return <figure className={styles.study} data-official-art-study-v215={referenceId}>
    <span className={styles.frame} style={frame}>
      <img src={entry.src} alt={entry.label} draggable={false} loading="lazy" decoding="async"
        width={entry.sourceWidth} height={entry.sourceHeight} style={image}
        onError={() => setFailedSource(entry.src)}
        onLoad={event => {
          const loaded = event.currentTarget;
          if (loaded.naturalWidth !== entry.sourceWidth || loaded.naturalHeight !== entry.sourceHeight) setFailedSource(entry.src);
        }} />
    </span>
    <figcaption>Étude visuelle <a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">Voir la référence</a></figcaption>
    {entry.studyNote && <p className={styles.note}>{entry.studyNote}</p>}
  </figure>;
}
export default HunterOfficialPartArtPreviewV215;
