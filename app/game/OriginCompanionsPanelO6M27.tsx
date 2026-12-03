'use client';

import { useState } from 'react';
import {
  O6_M27_CHOICE_LABELS, O6_M27_STEPS, O6_M27_STEP_LABELS, o6M27OpenV217, o6M27ViewV217,
  type O6M27Choice, type O6M27Step,
} from './systems/originCompanionsO6M27';
import type { OriginStateV151 } from './systems/originsV151';

export type O6M27ActionV217 = { kind: 'step'; step: O6M27Step } | { kind: 'choose'; choice: O6M27Choice };

/** V217 · O6-M27 « Les compagnons à leurs places », à l'atelier de trophées. */
export default function OriginCompanionsPanelO6M27({ origin, eliteReached, disabled, onAction }: {
  origin: OriginStateV151 | null | undefined; eliteReached: boolean; disabled: boolean;
  onAction: (action: O6M27ActionV217) => { ok: boolean; message: string };
}) {
  const [note, setNote] = useState('');
  if (!origin || origin.originId !== 'O6' || origin.source !== 'creation') return null;
  const view = o6M27ViewV217(origin);
  if (view.resolved) return null;
  const open = o6M27OpenV217(origin, eliteReached);
  const run = (action: O6M27ActionV217) => setNote(onAction(action).message);
  return <article data-origin-o6-m27 aria-label="O6-M27 · Les compagnons à leurs places">
    <h3>O6-M27 · Les compagnons à leurs places</h3>
    <p>Yena et Tov présentent leurs projets. Accompagne-les, puis dis ce que tu leur proposes. Saar n’ouvrira les préparatifs (O6-M28) qu’après cette scène.</p>
    {!open ? <p>Scène ouverte après l’épreuve solitaire Elite.</p> : <>
      <div>{O6_M27_STEPS.map(step => <button type="button" key={step} data-o6-m27-step={step}
        disabled={disabled || view.steps.includes(step)} onClick={() => run({ kind: 'step', step })}>
        {O6_M27_STEP_LABELS[step]}{view.steps.includes(step) ? ' ✓' : ''}</button>)}</div>
      <div>{(['A', 'B'] as const).map(choice => <button type="button" key={choice} data-o6-m27-choice={choice}
        disabled={disabled || !view.steps.includes('yena')} onClick={() => run({ kind: 'choose', choice })}>
        « {O6_M27_CHOICE_LABELS[choice]} »</button>)}</div>
    </>}
    {note && <p aria-live="polite">{note}</p>}
  </article>;
}
