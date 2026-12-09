'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { pageActivitySnapshotV94, serverPageActivityV94, subscribePageActivityV94 } from './systems/pageActivityV94';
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
export default function SpaceBoardingV216({ kind, suspended = false, onDone }: { kind: ClanShipSpaceKind; suspended?: boolean; onDone: (success: boolean) => void }) {
  const [view, setView] = useState(() => createSpaceBoardingV216(kind));
  const T = SPACE_BOARDING_TUNING_V216;
  const host = useRef<HTMLDivElement>(null);
  const pageActive = useSyncExternalStore(subscribePageActivityV94, pageActivitySnapshotV94, serverPageActivityV94);
  const paused = suspended || !pageActive;
  const act = (action: SpaceBoardingActionV216) => {
    if (!suspended && pageActivitySnapshotV94()) setView(v => actSpaceBoardingV216(v, action));
  };
  useEffect(() => {
    if (paused || !host.current || document.activeElement !== document.body) return;
    host.current.focus({ preventScroll: true });
  }, [paused]);
  useEffect(() => {
    if (paused || view.phase !== 'inside') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.repeat || e.altKey || e.ctrlKey || e.metaKey || !pageActivitySnapshotV94()) return;
      const target = e.target;
      if (!(target instanceof Element) || !host.current?.contains(target)) return;
      if (target.closest('input,textarea,select,button,a,[contenteditable="true"]')) return;
      const modal = target.closest('dialog,[role="dialog"]');
      if (modal && !modal.contains(host.current)) return;
      const a = KEYS[e.key] ?? KEYS[e.key.toLowerCase()];
      if (!a) return;
      e.preventDefault();
      setView(v => actSpaceBoardingV216(v, a));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paused, view.phase]);
  return <div ref={host} tabIndex={paused ? -1 : 0} className={styles.outcome} data-space-boarding={kind} data-space-boarding-phase={view.phase}
    data-space-boarding-paused={paused} data-space-boarding-turn={view.turn} data-space-boarding-x={view.x} data-space-boarding-deck={view.deck}
    aria-label="Abordage du vaisseau">
    <span className={styles.eyebrow}>Abordage · {spaceBoardingObjectiveV216(kind)}</span>
    <p>Alertes {view.alarms} / {T.alarmLimit} · ordres {view.turn} / {T.turnLimit} · {view.cloaked ? 'camouflé' : 'visible'}{view.taken ? ' · objectif en main' : ''}</p>
    {paused && <p role="status">Abordage suspendu. Reviens à cette scène pour reprendre les ordres.</p>}
    <div role="grid" aria-label="Plan du vaisseau abordé" onPointerDown={() => { if (!paused) host.current?.focus({ preventScroll: true }); }}
      style={{ display: 'grid', gridTemplateColumns: `repeat(${T.length}, minmax(0, 1fr))`, width: '100%', maxWidth: '20rem', gap: 2 }}>
      {[2, 1, 0].flatMap(deck => Array.from({ length: T.length }, (_, x) => {
        const me = view.x === x && view.deck === deck;
        const guard = view.guards.find(g => !g.down && g.x === x && spaceBoardingGuardDeckV216(g, view.turn) === deck);
        const goal = x === T.length - 1 && deck === T.objectiveDeck && !view.taken;
        const airlock = x === 0 && deck === T.airlockDeck;
        return <span key={deck + '-' + x} role="gridcell" title={spaceBoardingDeckLabelV216(deck)}
          data-space-boarding-cell-x={x} data-space-boarding-cell-deck={deck}
          data-space-boarding-goal={goal ? 'true' : 'false'} data-space-boarding-airlock={airlock ? 'true' : 'false'}
          aria-label={`${spaceBoardingDeckLabelV216(deck)}, section ${x + 1}${airlock ? ', sas de retour' : goal ? ', objectif' : ''}${me ? ', position du chasseur' : ''}`}
          style={{ height: '2.2rem', display: 'grid', placeItems: 'center', background: airlock ? '#23313a' : '#1a1f22', border: '1px solid #3a4a52' }}>
          {me ? (view.cloaked ? '◌' : '◉') : guard ? '☗' : goal ? '◆' : airlock ? '▣' : ''}</span>;
      }))}
    </div>
    <p>◆ Objectif · ▣ Sas de retour · rejoins la coursive centrale pour prendre l’objectif et rentrer.</p>
    <p aria-live="polite">{view.log}</p>
    {view.phase === 'inside' ? <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{LABELS.map(([a, l]) =>
      <button type="button" key={a} data-space-boarding-action={a} disabled={paused} onClick={() => act(a)}>{l}</button>)}</div>
      : <button type="button" disabled={paused} onClick={() => { if (!paused) onDone(view.phase === 'success'); }}>{view.phase === 'success' ? 'Retour à la passerelle' : 'Retraite'}</button>}
  </div>;
}
