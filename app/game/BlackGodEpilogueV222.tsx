'use client';

import { useEffect, useState } from 'react';
import PrologueTerrainV224 from './PrologueTerrainV224';
import { ORIGIN_PROLOGUE_LAYOUTS_V219 } from './systems/originPrologueLayoutsV219';
import {
  prologueActV219, prologueRequiredV219, prologueStartV219,
  type PrologueActionV219, type PrologueRunV219,
} from './systems/originProloguesV219';
import type { BlackGodGestureV162 } from './systems/blackGodV162';

const KEYS: Record<string, PrologueActionV219> = {
  ArrowUp: 'up', z: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', q: 'left', a: 'left',
  ArrowRight: 'right', d: 'right', e: 'act', Enter: 'act', ' ': 'wait',
};
const CLOSING: Record<BlackGodGestureV162, string> = {
  partir: 'Le chasseur franchit le seuil. Dans le récit que garde son clan, le Black Warrior le réclame ; la longue chasse demeure.',
  accueillir: 'Le jeune chasseur entre au foyer. Le clan raconte que le Black Warrior réclame l’ancien ; la longue chasse demeure.',
  transmettre: 'L’arme change de mains. Selon la tradition du clan, le Black Warrior réclame celui qui l’a portée ; la longue chasse demeure.',
};

/** V222 · Épilogue R2-M060 joué après le sacrifice (hors canon) : traverser son lieu, un dernier geste. Rien n’est écrit. */
export default function BlackGodEpilogueV222({ gesture, initialRun = null }: { gesture: BlackGodGestureV162; initialRun?: PrologueRunV219 | null }) {
  const id = 'R2-M060-' + gesture;
  const layout = ORIGIN_PROLOGUE_LAYOUTS_V219[id];
  const [run, setRun] = useState<PrologueRunV219 | null>(initialRun);
  useEffect(() => {
    if (!run || run.phase !== 'play') return;
    const onKey = (e: KeyboardEvent) => {
      const a = KEYS[e.key] ?? KEYS[e.key.toLowerCase()];
      if (!a) return;
      e.preventDefault();
      setRun(r => r && prologueActV219(r, a));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [run]);
  if (!layout) return null;
  if (!run) return <div data-black-god-epilogue="intro"><p>R2-M060 · La longue chasse demeure. {layout.brief}</p>
    <button type="button" onClick={() => setRun(prologueStartV219(id, 'A'))}>Jouer l’épilogue</button></div>;
  const required = prologueRequiredV219(id, 'A');
  return <div data-black-god-epilogue={run.phase}>
    <p>{layout.brief}</p>
    <p>{required.map(k => (run.done.includes(k) ? '✓ ' : '○ ') + layout.objects[k].label).join(' · ')} · puis ◎</p>
    <PrologueTerrainV224 id={id} layout={layout} run={run} required={required} label="Épilogue" showAllObjects />
    <p aria-live="polite">{run.phase === 'success' ? CLOSING[gesture] : run.log}</p>
    {run.phase === 'play' && <div>{(['left', 'up', 'down', 'right', 'act'] as const).map(a =>
      <button key={a} type="button" onClick={() => setRun(r => r && prologueActV219(r, a))}>{{ left: '←', up: '↑', down: '↓', right: '→', act: 'Geste (E)' }[a]}</button>)}</div>}
    {run.phase === 'failed' && <button type="button" onClick={() => setRun(prologueStartV219(id, 'A'))}>Reprendre</button>}
  </div>;
}
