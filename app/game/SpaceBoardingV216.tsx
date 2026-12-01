'use client';

import { useEffect, useState } from 'react';
import type { ClanShipSpaceKind } from './systems/clanShipSpaceEncounter';
import {
  SPACE_BOARDING_TUNING_V216, actSpaceBoardingV216, createSpaceBoardingV216, spaceBoardingDeckLabelV216,
  spaceBoardingGuardDeckV216, spaceBoardingObjectiveV216, type SpaceBoardingActionV216,
} from './systems/spaceBoardingV216';
import styles from './ClanShipSpaceEncounter.module.css';

const KEYS: Record<string, SpaceBoardingActionV216> = {
  ArrowRight: 'forward', d: 'forward', ArrowLeft: 'back', q: 'back', a: 'back', ArrowUp: 'up', z: 'up', w: 'up',
  ArrowDown: 'down', s: 'down', c: 'cloak', e: 'strike', f: 'take', ' ': 'wait',
};
const LABELS: [SpaceBoardingActionV216, string][] = [
  ['back', '← Reculer'], ['forward', 'Avancer →'], ['up', '↑ Pont'], ['down', '↓ Pont'],
  ['cloak', 'Camouflage (C)'], ['strike', 'Frapper (E)'], ['take', 'Prendre (F)'], ['wait', 'Attendre (Espace)'],
];

/** V216 · Abordage joué au clavier ; appelle onDone(true) quand l'équipe ressort avec l'objectif. */
export default function SpaceBoardingV216({ kind, onDone }: { kind: ClanShipSpaceKind; onDone: (success: boolean) => void }) {
  const [view, setView] = useState(() => createSpaceBoardingV216(kind));
  const T = SPACE_BOARDING_TUNING_V216;
  useEffect(() => {
    if (view.phase !== 'inside') return;
    const onKey = (e: KeyboardEvent) => {
      const a = KEYS[e.key] ?? KEYS[e.key.toLowerCase()];
      if (!a) return;
      e.preventDefault();
      setView(v => actSpaceBoardingV216(v, a));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view.phase]);
  return <div className={styles.outcome} data-space-boarding={kind} data-space-boarding-phase={view.phase}>
    <span className={styles.eyebrow}>Abordage · {spaceBoardingObjectiveV216(kind)}</span>
    <p>Alertes {view.alarms} / {T.alarmLimit} · ordres {view.turn} / {T.turnLimit} · {view.cloaked ? 'camouflé' : 'visible'}{view.taken ? ' · objectif en main' : ''}</p>
    <div role="grid" aria-label="Plan du vaisseau abordé" style={{ display: 'grid', gridTemplateColumns: `repeat(${T.length}, 2.2rem)`, gap: 2 }}>
      {[2, 1, 0].flatMap(deck => Array.from({ length: T.length }, (_, x) => {
        const me = view.x === x && view.deck === deck;
        const guard = view.guards.find(g => !g.down && g.x === x && spaceBoardingGuardDeckV216(g, view.turn) === deck);
        const goal = x === T.length - 1 && deck === 1 && !view.taken;
        return <span key={deck + '-' + x} role="gridcell" title={spaceBoardingDeckLabelV216(deck)}
          style={{ height: '2.2rem', display: 'grid', placeItems: 'center', background: x === 0 ? '#23313a' : '#1a1f22', border: '1px solid #3a4a52' }}>
          {me ? (view.cloaked ? '◌' : '◉') : guard ? '☗' : goal ? '◆' : ''}</span>;
      }))}
    </div>
    <p aria-live="polite">{view.log}</p>
    {view.phase === 'inside' ? <div>{LABELS.map(([a, l]) =>
      <button type="button" key={a} onClick={() => setView(v => actSpaceBoardingV216(v, a))}>{l}</button>)}</div>
      : <button type="button" onClick={() => onDone(view.phase === 'success')}>{view.phase === 'success' ? 'Retour à la passerelle' : 'Retraite'}</button>}
  </div>;
}
