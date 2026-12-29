'use client';
import type {CSSProperties} from 'react';
import type {BannedReadout} from './exoBannedSession';
import {banishedAt} from './starDuel';
import {starSystem} from './starCatalog';
import type {BannedRegister} from './exoBanned';
import hunt from './ExoHunt.module.css';
import css from './ExoBanned.module.css';

const percent = (k: number) => Math.round(Math.max(0, Math.min(1, k)) * 100);
const signs: Record<string, string> = {
  aim: 'Il vise · Esquivez au tir', close: 'Il vient au contact', circle: 'Garde haute · Frappez lourd', tell: 'Il va frapper · Parez ou esquivez', strike: 'Il frappe', recover: 'Ouvert · Frappez', reel: 'Déséquilibré · Frappez', swear: 'Serment du duel', shadow: 'Sous son voile',
};
/** What the mask knows of the banished hunter: nothing while their veil holds. */
export function BannedPanel({foe: f, hold, call}: {foe: BannedReadout; hold: (down: boolean) => void; call: () => void}) {
  const g = f.gather;
  return <>
    {f.known && f.mode !== 'down' && <div className={css.card} data-banned={f.mode} data-banned-oath={f.oath} data-banned-hp={f.hp.toFixed(3)} data-banned-distance={f.distance.toFixed(1)} data-banned-turn={f.turn.toFixed(3)}>
      <div><strong>{f.name}</strong><span>{Math.round(f.distance)} m</span></div>
      <i role="meter" aria-label={'Vie de ' + f.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent(f.hp)} style={{'--fill': percent(f.hp) + '%'} as CSSProperties}/>
      <small data-hot={f.mode === 'tell' || f.mode === 'aim' || undefined}>{f.oath === 'sworn' && f.mode !== 'swear' ? 'Duel · ' : ''}{signs[f.mode] ?? ''}</small>
      {f.oath==='sworn'&&<small>Remettre le masque rompt le serment.</small>}
    </div>}
    {!f.known && <i hidden data-banned={f.mode} data-banned-veiled data-banned-distance={f.distance.toFixed(1)} data-banned-turn={f.turn.toFixed(3)}/>}
    {f.mode === 'down' && <div className={css.card} data-banned="down" data-banned-oath={f.oath} data-banned-left={f.left ?? undefined}>
      <strong>{f.name}</strong>{f.left !== null ? <b role="alert">Autodestruction · {f.left} s</b> : <small>À genoux</small>}</div>}
    {(f.call || g) && <div className={hunt.centre+' '+css.act}>
      {f.call && <button className={css.call} data-banned-call onClick={e => { call(); e.currentTarget.blur(); }}><kbd>E</kbd>Défier · Masques bas</button>}
      {g && <button className={hunt.take} data-banned-gather aria-label={'Maintenir · ' + g.label}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); hold(true); }} onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)} onLostPointerCapture={() => hold(false)}
        style={{'--fill': percent(g.progress) + '%'} as CSSProperties}><kbd>E</kbd>Maintenir · {g.label}</button>}
    </div>}
  </>;
}
/** Banished hunters met on foot. Never counted as trophies. */
export function BannedBook({register: r, warning}: {register: BannedRegister; warning: string}) {
  if (warning) return <p role="alert" className={hunt.tally}>{warning}</p>;
  if (!r.marks.length) return null;
  return <p className={hunt.tally} data-book-banned={r.marks.length}>Bannis tombés au sol {r.marks.length} · Duels tenus {r.marks.filter(m => m.duel).length} · Masques {r.marks.filter(m => m.mask).length} · {r.marks.slice(-4).map(m => (banishedAt(m.system, m.body)?.name ?? 'Banni') + ' (' + (starSystem(m.system)?.bodies.find(b => b.id === m.body)?.name ?? m.body) + ')').join(', ')}</p>;
}
