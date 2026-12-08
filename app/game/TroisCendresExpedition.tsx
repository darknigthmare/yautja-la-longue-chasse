'use client';

import { useEffect, useRef, useState } from 'react';
import type { CinderVerdict } from './systems/warpEpochsV165';
import styles from './TroisCendresExpedition.module.css';

export const TROIS_CENDRES_URL = '/dlc/serment-des-trois-cendres/index.html';

interface Props {
  owner: string;
  available: boolean;
  verdict?: CinderVerdict;
  chapter: number;
  onProgress(chapter: number, verdict?: CinderVerdict): boolean;
}

export default function TroisCendresExpedition({ owner, available, chapter, verdict, onProgress }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [expeditionUrl, setExpeditionUrl] = useState<string | null>(null);
  const open = expeditionUrl !== null;
  const [pending, setPending] = useState<CinderVerdict | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    const panel = dialog.current;
    if (!panel) return;
    panel.showModal();
    return () => { if (panel.open) panel.close(); };
  }, [open]);

  useEffect(() => {
    if (!open || !available) return;
    function receive(event: MessageEvent) {
      const message: unknown = event.data;
      if (event.origin !== window.location.origin || !frame.current || event.source !== frame.current.contentWindow ||
          !message || typeof message !== 'object' || !('type' in message) ) return;
      if (message.type === 'trois-cendres:chapitre' && 'chapitre' in message && typeof message.chapitre === 'number' &&
          Number.isInteger(message.chapitre) && message.chapitre > chapter && message.chapitre <= 8 && !verdict) {
        onProgress(message.chapitre);
        return;
      }
      if (message.type !== 'trois-cendres:verdict' ||
          !('verdict' in message) || (message.verdict !== 'mercy' && message.verdict !== 'enforcers')) return;
      if (verdict) return;
      const ok = onProgress(8, message.verdict);
      setFailed(!ok);
      setPending(ok ? null : message.verdict);
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [available, chapter, onProgress, open, verdict]);

  function retry() {
    if (!pending || verdict || !available) return;
    const ok = onProgress(8, pending);
    setFailed(!ok);
    if (ok) setPending(null);
  }

  function embark() {
    const params = new URLSearchParams({ chronique: owner, chapitre: String(chapter) });
    if (verdict) params.set('verdict', verdict);
    setExpeditionUrl(TROIS_CENDRES_URL + '?' + params.toString());
  }

  return <article className={styles.card} data-trois-cendres>
    <h3>Le Serment des Trois Cendres</h3>
    <p>Un biomask de convoi transmet depuis Orun-Kel. Le garant du passage, un Yautja vêtu d’une bure Jedi, demande à être entendu.</p>
    {chapter > 0 && !verdict && <p>Registre du vaisseau · chapitre {chapter + 1} sur 9.</p>}
    {verdict && <p data-cinder-verdict={verdict}><strong>Anneau des trois cendres</strong> · {verdict === 'mercy' ? 'Déposition de Keshra sous la garde de Sa’ren.' : 'Sceau de comparution devant les Enforcers.'}</p>}
    <button type="button" disabled={!available} onClick={embark}>Ouvrir la chronique du convoi</button>
    {!available && <p>Remplissez les conditions de départ du Warp et revenez de tout voyage en cours.</p>}
    {open && <dialog ref={dialog} className={styles.dialog} aria-label="Expédition des Trois Cendres"
      onCancel={event => { event.preventDefault(); setExpeditionUrl(null); }}>
      <div className={styles.toolbar}>
        <button type="button" onClick={() => setExpeditionUrl(null)}>Retour au vaisseau</button>
        <span role="status">{verdict ? 'Verdict consigné au registre du vaisseau.' : failed ? 'Le registre du vaisseau a refusé l’écriture.' : 'Chronique du convoi'}</span>
        {failed && !verdict && <button type="button" onClick={retry}>Réinscrire le verdict</button>}
      </div>
      <iframe title="Le Serment des Trois Cendres" ref={frame} src={expeditionUrl} />
    </dialog>}
  </article>;
}
