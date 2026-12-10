'use client';

/* eslint-disable @next/next/no-img-element -- authored native game props */
import { useState } from 'react';
import art from './data/fieldSupplyArtV3.json';
import type { FieldSupplyV3 } from './systems/fieldSupplyV3';
import styles from './FieldSupplyCaseV3.module.css';

/** Both authored states share one visible length and a measured base anchor.
 * Gadgets are separate occupants, never painted permanently into the case. */
export default function FieldSupplyCaseV3({ state, open, x, y, depth }: {
  state: FieldSupplyV3; open: boolean; x: number; y: number; depth: number;
}) {
  const [failed, setFailed] = useState(false);
  const id = open ? 'wolf-cleaner-case-open' : 'wolf-cleaner-case-closed';
  const asset = art.assets.find(item => item.id === id)!;
  const width = 218, scale = width / asset.alphaBounds.width, height = asset.alphaBounds.height * scale;
  const syringe = state.supplies['wolf-trace-syringe'], cleaner = state.supplies['wolf-cleaner'];
  return <div className={styles.case} data-field-supply-case={open ? 'open' : 'closed'}
    data-field-supply-syringe={syringe} data-field-supply-cleaner={cleaner}
    data-art-unavailable={failed || undefined} style={{ left: x, top: y, zIndex: depth }}>
    <span className={styles.bitmap} style={{ left: -width / 2, top: -height, width, height }}>
      {!failed && <img key={id} src={asset.src} alt={open ? 'Mallette de Wolf ouverte' : 'Mallette de Wolf fermée'} draggable={false}
        onError={() => setFailed(true)} style={{ left: -asset.alphaBounds.x * scale, top: -asset.alphaBounds.y * scale,
          width: asset.sourceWidth * scale, height: asset.sourceHeight * scale }} />}
    </span>
    {open && !failed && <span className={styles.contents} aria-label={`${syringe} prélèvements et ${cleaner} doses de dissolvant au dépôt`}>
      {syringe > 0 && <span className={styles.syringe} data-field-supply-case-item="wolf-trace-syringe">
        <img src="/assets/hunt-support-v1/wolf-trace-syringe.png" alt="" draggable={false} /><b>×{syringe}</b></span>}
      {cleaner > 0 && <span className={styles.cleaner} data-field-supply-case-item="wolf-cleaner">
        <img src="/assets/hunt-support-v1/wolf-cleaner.png" alt="" draggable={false} /><b>×{cleaner}</b></span>}
    </span>}
  </div>;
}
