'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import HunterOfficialPartArtPreviewV215 from '../game/HunterOfficialPartArtPreviewV215';
import { HUNTER_OFFICIAL_PART_ART_STUDIES_V215 } from '../game/hunterOfficialPartArtV215';
import styles from './reference-parts-exercise.module.css';

export default function ReferencePartsExercise() {
  const titleId = useId(), closeButton = useRef<HTMLButtonElement>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = HUNTER_OFFICIAL_PART_ART_STUDIES_V215.find(entry => entry.referenceId === selectedId);
  useEffect(() => {
    if (!selected) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    return () => { document.body.style.overflow = overflow; if (previous?.isConnected) previous.focus(); };
  }, [selected]);
  return <div className={styles.exercise} data-dev-reference-parts-v215>
    <section className={styles.catalogue} inert={selected ? true : undefined}>
      <header className={styles.heading}>
        <p>RÉFÉRENCES D’ÉQUIPEMENT · AHAB</p>
        <h2>Pièces et assemblages</h2>
        <span>{HUNTER_OFFICIAL_PART_ART_STUDIES_V215.length} études visuelles</span>
      </header>
      <p className={styles.intro}>Comparez les études d’équipement aux références de la figurine. Ouvrez une pièce pour l’examiner en grand.</p>
      <div className={styles.grid}>{HUNTER_OFFICIAL_PART_ART_STUDIES_V215.map(entry => <article key={entry.referenceId} className={styles.card}>
        <h3>{entry.label}</h3>
        <HunterOfficialPartArtPreviewV215 referenceId={entry.referenceId} />
        <button type="button" aria-haspopup="dialog" aria-controls={titleId + '-dialog'}
          data-reference-part-open={entry.referenceId} onClick={() => setSelectedId(entry.referenceId)}>Agrandir l’étude</button>
      </article>)}</div>
    </section>
    {selected && createPortal(<div className={`${styles.exercise} ${styles.overlay}`} onClick={event => {
      if (event.currentTarget === event.target) setSelectedId(null);
    }}><section id={titleId + '-dialog'} className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby={titleId}
      data-reference-part-dialog={selected.referenceId} onKeyDown={event => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setSelectedId(null); }
        if (event.key !== 'Tab') return;
        const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]),a[href]'))
          .filter(control => control.getClientRects().length > 0);
        const first = controls[0], last = controls.at(-1);
        if (first && last && event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (first && last && !event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }}>
      <header className={styles.dialogHeader}><h3 id={titleId}>{selected.label}</h3>
        <button ref={closeButton} type="button" onClick={() => setSelectedId(null)} aria-label="Fermer l’agrandissement">Fermer</button></header>
      <div className={styles.zoom}><HunterOfficialPartArtPreviewV215 referenceId={selected.referenceId} /></div>
    </section></div>, document.body)}
  </div>;
}
