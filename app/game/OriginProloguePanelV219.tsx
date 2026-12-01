'use client';

import { useEffect, useRef, useState } from 'react';
import { ORIGIN_PROLOGUE_LAYOUTS_V219 } from './systems/originPrologueLayoutsV219';
import {
  PROLOGUE_LIMITS_V219, prologueActV219, prologueCurrentV219, prologueHazardActiveV219, prologueLinesV219, prologueMissionIdsV219,
  prologueMissionStateV219, prologueObjectAtV219, prologuePatrolPosV219, prologueRequiredV219, prologueSceneV219, prologueStartV219,
  type PrologueActionV219, type PrologueChoiceV219, type PrologueOriginV219, type PrologueRunV219,
} from './systems/originProloguesV219';
import type { OriginStateV151 } from './systems/originsV151';

const KEYS: Record<string, PrologueActionV219> = {
  ArrowUp: 'up', z: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', q: 'left', a: 'left',
  ArrowRight: 'right', d: 'right', e: 'act', Enter: 'act', ' ': 'wait',
};
const Lines = ({ lines }: { lines: { speaker: string; text: string }[] }) =>
  <>{lines.map((l, i) => <p key={i}><strong>{l.speaker}</strong> — « {l.text} »</p>)}</>;

/** V219 · Prologue de voie (O1 à O5) : dialogue du classeur V6, intention, terrain joué au clavier, issue inscrite. */
export default function OriginProloguePanelV219({ origin, commonPrologueDone, disabled, onRecord, initialRun = null }: {
  origin: OriginStateV151 | null | undefined; commonPrologueDone: boolean; disabled: boolean;
  onRecord: (run: PrologueRunV219, giveUp: boolean) => { ok: boolean; message: string };
  /** Recette visuelle seulement : tentative déjà engagée. */
  initialRun?: PrologueRunV219 | null;
}) {
  const missionId = prologueCurrentV219(origin, commonPrologueDone);
  const [run, setRun] = useState<PrologueRunV219 | null>(initialRun);
  const [note, setNote] = useState('');
  const gridRef = useRef<HTMLDivElement>(null);
  const active = run && run.missionId === missionId ? run : null;
  useEffect(() => {
    if (!active || active.phase !== 'play' || disabled) return;
    const onKey = (e: KeyboardEvent) => {
      const a = KEYS[e.key] ?? KEYS[e.key.toLowerCase()];
      if (!a || (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
      e.preventDefault();
      setRun(r => r && prologueActV219(r, a));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, disabled]);
  if (!origin || origin.source !== 'creation' || !['O1', 'O2', 'O3', 'O4', 'O5'].includes(origin.originId)) return null;
  const ids = prologueMissionIdsV219(origin.originId as PrologueOriginV219);
  const journal = <ol aria-label="Prologue de voie">{ids.map(id => {
    const s = prologueMissionStateV219(origin, id);
    return <li key={id} data-prologue-mission={id} data-resolved={String(s.resolved)}>{id} · {prologueSceneV219(id)?.title}
      {s.resolved ? (s.success ? ' — réussie' : ' — résolue sans succès') + (s.choice ? ` (${s.choice})` : '') : id === missionId ? ' — en cours' : ''}</li>;
  })}</ol>;
  if (!missionId) return <article data-origin-prologue-v219={origin.originId}>
    <h3>Prologue de voie · {origin.originId}</h3>
    {!commonPrologueDone ? <p>Le prologue de voie commence après le prologue commun.</p> : <p>Prologue de voie terminé.</p>}{journal}
    {note && <p aria-live="polite">{note}</p>}</article>;
  const scene = prologueSceneV219(missionId)!;
  const layout = ORIGIN_PROLOGUE_LAYOUTS_V219[missionId];
  const choose = (c: PrologueChoiceV219) => { setNote(''); setRun(prologueStartV219(missionId, c)); requestAnimationFrame(() => gridRef.current?.focus()); };
  const record = (giveUp: boolean) => { if (!active) return; const r = onRecord(active, giveUp); setNote(r.message); if (r.ok) setRun(null); };
  const required = active ? prologueRequiredV219(missionId, active.choice) : [];
  return <article data-origin-prologue-v219={origin.originId} data-mission={missionId} data-phase={active?.phase ?? 'intro'}>
    <h3>{missionId} · {scene.title}</h3>
    <p><em>{scene.participants}</em></p>
    <p>{scene.situation}</p>
    <Lines lines={prologueLinesV219(missionId, 'OUV')} />
    {!active ? <div role="group" aria-label="Ton intention">{scene.choices.map(c => {
      const say = prologueLinesV219(missionId, 'CHOIX', c.id)[0];
      return <button key={c.id} type="button" disabled={disabled} data-prologue-choice={c.id} onClick={() => choose(c.id)}>
        {c.id} · {say ? '« ' + say.text + ' »' : c.action}</button>;
    })}</div> : <>
      <Lines lines={prologueLinesV219(missionId, 'REPONSE', active.choice)} />
      <p>{layout.brief}</p>
      <p>Objectifs : {required.map(k => (active.done.includes(k) ? '✓ ' : '○ ') + layout.objects[k].label).join(' · ')} · puis ◎ arrivée</p>
      <p>Alertes {active.alarms}/{PROLOGUE_LIMITS_V219.alarms} · coups {active.hits}/{PROLOGUE_LIMITS_V219.hits} · gestes {active.turn}/{PROLOGUE_LIMITS_V219.turns}</p>
      <div ref={gridRef} tabIndex={0} role="grid" aria-label={'Terrain · ' + scene.title}
        style={{ display: 'grid', gridTemplateColumns: `repeat(${layout.rows[0].length}, 2.4rem)`, gap: 2, outline: 'none' }}>
        {layout.rows.flatMap((row, y) => [...row].map((c, x) => {
          const me = active.x === x && active.y === y;
          const patrol = Object.keys(layout.patrols ?? {}).find(id => !active.disabled.includes(id) &&
            String(prologuePatrolPosV219(layout, id, active.turn)) === String([x, y]));
          const obj = prologueObjectAtV219(layout, x, y);
          const hot = c === '~' && prologueHazardActiveV219(layout, x, active.turn);
          const closed = (c === '=' || c === '+') && !active.opened.includes(c);
          const glyph = me ? '◉' : patrol ? '☗' : obj && !active.done.includes(obj) && (required.includes(obj) || layout.objects[obj].forbidden) ? '◆'
            : c === 'G' ? '◎' : closed ? '▤' : c === '~' ? (hot ? '≈' : '·') : '';
          return <span key={x + '-' + y} role="gridcell" title={obj ? layout.objects[obj].label : patrol ? layout.patrols![patrol].label : undefined}
            style={{ height: '2.4rem', display: 'grid', placeItems: 'center', border: '1px solid #3a4a52',
              background: c === '#' ? '#0a0c0d' : hot ? '#5a2a1a' : c === '~' ? '#2a2420' : '#1a1f22' }}>{glyph}</span>;
        }))}
      </div>
      <p aria-live="polite">{active.log}</p>
      {active.phase === 'play' && <div>{(['left', 'up', 'down', 'right', 'act', 'wait'] as const).map(a =>
        <button key={a} type="button" disabled={disabled} onClick={() => setRun(r => r && prologueActV219(r, a))}>
          {{ left: '←', up: '↑', down: '↓', right: '→', act: 'Agir (E)', wait: 'Attendre (Espace)' }[a]}</button>)}</div>}
      {active.phase === 'success' && <><Lines lines={prologueLinesV219(missionId, 'SUCCES')} />
        <button type="button" disabled={disabled} data-prologue-record onClick={() => record(false)}>Conclure la mission</button></>}
      {active.phase === 'failed' && <><Lines lines={prologueLinesV219(missionId, 'ECHEC')} />
        <button type="button" disabled={disabled} onClick={() => { setRun(prologueStartV219(missionId, active.choice, active.attempts + 1)); setNote(prologueLinesV219(missionId, 'REPRISE').map(l => l.speaker + ' : « ' + l.text + ' »').join(' ')); }}>Reprendre</button>
        <button type="button" disabled={disabled} onClick={() => record(true)}>Renoncer (issue partielle)</button></>}
    </>}
    {note && <p aria-live="polite">{note}</p>}
    {journal}
  </article>;
}
