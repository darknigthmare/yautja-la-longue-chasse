import type {CSSProperties, ReactNode} from 'react';
import {SIEGE_CONFIG_V1 as rules} from '../systems/clanWarSiegeV1';
import type {WarCall, WarReadout} from './warSiege';
import css from './SiegeHud.module.css';

const phases = {approche: 'Approche des murs', breche: 'Tenir la brèche', donjon: 'Le brasier du donjon', fin: 'Siège résolu'} as Record<string, string>;
const modes = {camp: 'Au camp', advance: 'En marche', hold: 'Tient', down: 'Hors de combat'} as Record<string, string>;
const ends = {victory: 'Le brasier est pris', defeat: 'L’assaut est brisé', retreat: 'La retraite est sonnée'} as Record<string, string>;
/** The war council says « vous »; SPEE speaks to one hunter. */
const why = {victory: 'Le brasier du donjon est à toi : la cité rivale reconnaît ta victoire.', retreat: 'Le parti de guerre se replie en emportant ses morts.'} as Record<string, string>;
const many = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`, fill = (n: number) => ({'--fill': Math.round(Math.min(1, Math.max(0, n)) * 100) + '%'}) as CSSProperties;

/** Orders and state of the siege, read on the mask. The words are those of the 2D war council. */
export function SiegeHud({s, act, pad}: {s: WarReadout & {begun: boolean}; act: (c: WarCall | 'begin' | 'leave') => void; pad: ReactNode}) {
  const lane = s.lanes.find(l => l.id === s.lane)!, squad = s.squads[s.picked], left = Math.ceil(s.left), open = s.lanes.some(l => l.breached);
  const order = (c: WarCall, key: string, name: string, off = false, on?: boolean) => <button data-war={c} disabled={off} aria-pressed={on} onClick={e => { act(c); e.currentTarget.blur(); }}><kbd>{key}</kbd>{name}</button>;
  if (!s.begun) return <section className={css.council} role="dialog" aria-label="Conseil de guerre" data-siege="briefing"><div>
    <h2>Conseil de guerre</h2>
    <p>Ouvre une brèche dans l’enceinte du clan rival, tiens-la contre les contre-vagues, puis prends le brasier du donjon avant l’arrivée des renforts. Les escouades suivent tes ordres ; tu te bats parmi elles.</p>
    <ul>{rules.lanes.map(l => <li key={l.id}><strong>{l.label}</strong> · {l.barrierLabel}, {many(l.wallShooters, 'tireur')}{l.capacity === 1 ? ', passage pour une seule escouade' : ''}</li>)}</ul>
    <h3>Code d’honneur</h3>
    <ul>{rules.honourCode.map(t => <li key={t}>{t}</li>)}</ul>
    <div className={css.row}><button className={css.main} autoFocus onClick={() => act('begin')}>Lancer l’assaut</button><button onClick={() => act('leave')}>Revenir au vaisseau</button></div>
  </div></section>;
  if (s.outcome) return <section className={css.council} role="dialog" aria-label="Compte rendu du siège" data-siege={s.outcome}><div>
    <h2>{ends[s.outcome]}</h2><p>{why[s.outcome] ?? s.reason}</p>
    <ul>
      <li>Durée : {Math.round(rules.timeLimitSeconds - s.left)} s · brèches : {s.lanes.filter(l => l.breached).length}</li>
      <li>Escouades hors de combat : {s.fallen.length ? s.fallen.join(', ') + '. Leurs morts ont été emportés' : 'aucune'}</li>
      <li>Adversaires épargnés : {s.honour.spared} · tirs refusés par le code : {s.honour.refusedShots}</li>
      <li>{s.falls ? 'Tu es tombé ' + s.falls + ' fois' : 'Tu es resté debout'}</li>
    </ul>
    <div className={css.row}><button className={css.main} autoFocus onClick={() => act('leave')}>Revenir au vaisseau</button></div>
  </div></section>;
  return <div className={css.hud} data-siege={s.phase} data-war-lane={s.lane} data-war-foes={s.foes} data-war-down={s.down || undefined}>
    <div className={css.top}>
      <strong>{phases[s.phase] ?? s.phase}</strong><span data-urgent={left <= 60 || undefined}>Renforts rivaux {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
      <small>{s.capture > 0 ? 'Brasier ' + Math.round(s.capture * 100) + ' %' : open ? many(s.foes, 'adversaire') + (s.waves ? ' · ' + many(s.waves, 'vague') + ' à venir' : '') : 'Ouvre une brèche'}</small>
    </div>
    <ul className={css.lanes} aria-label="Secteurs">{s.lanes.map(l => <li key={l.id} data-here={l.id === s.lane || undefined} data-open={l.breached || undefined}>
      <strong>{l.label}</strong><i style={fill(l.breached ? 0 : l.share)}/>
      <small>{l.breached ? 'Brèche ouverte' : l.barrier + ' ' + Math.round(l.share * 100) + ' %'} · {many(l.shooters, 'tireur')}</small>
      <small data-shelter={l.unarmed === null ? 'unread' : l.unarmed}>{l.unarmed === null ? 'Balayage requis avant de tirer' : l.unarmed ? many(l.unarmed, 'désarmé') + ' · tir interdit' : 'Aucun désarmé'}</small>
    </li>)}</ul>
    <div className={css.squads} role="group" aria-label="Escouades">{s.squads.map((q, i) => <button key={q.id} aria-pressed={i === s.picked} data-mode={q.mode} data-squad={q.id} disabled={q.mode === 'down'} onClick={e => { act(`squad${i + 1}`); e.currentTarget.blur(); }}>
      <span><kbd>{i + 1}</kbd><strong>{q.label}</strong></span><small>{many(q.members, 'chasseur')} · {q.reserve ? 'Réserve' : q.engaged ? 'Au combat' : modes[q.mode]}{q.cloaked ? ' · camouflés' : ''}</small><i style={fill(q.share)}/>
    </button>)}</div>
    {!s.down && <svg className={css.sight} data-locked={s.aim ? true : undefined} viewBox="-13 -13 26 26" aria-hidden="true">{[0, 120, 240].map(a => <path key={a} d="M0-6l-3-5h6z" transform={`rotate(${a})`}/>)}</svg>}
    <div className={css.vital}><label>Santé<i style={fill(s.life)} data-low={s.life < .3 || undefined}/></label><label>Énergie<i style={fill(s.energy)}/></label></div>
    {s.down > 0 ? <p className={css.word} role="status">Les tiens te portent au camp · {Math.ceil(s.down)} s</p> : s.word ? <p className={css.word} role="status" data-good={s.word.good || undefined}>{s.word.text}</p> : s.events.length > 0 && <p className={css.last}>{s.events[s.events.length - 1].text}</p>}
    <div className={css.orders} role="group" aria-label="Ordres">
      {order('blade', 'F', 'Lames')}{order('plasma', 'R', 'Plasma')}{order('guard', 'Espace', 'Garde')}{order('cloak', 'G', 'Camouflage', false, s.cloaked)}
      {order('advance', 'E', squad.mode === 'advance' ? 'Tenir' : 'Avancer', squad.mode === 'down' || squad.reserve)}{order('lane', 'V', 'Vers ' + lane.label, squad.mode === 'down')}{order('veil', 'C', 'Voiler l’escouade', squad.mode === 'down', squad.cloaked)}
      {order('thermal', 'T', 'Balayage' + (s.thermal ? ' ' + Math.ceil(s.thermal) + ' s' : ''), s.thermal > 0)}{order('barrage', 'B', 'Barrage ' + (s.barrage ? Math.ceil(s.barrage) + ' s' : '×' + s.charges), !s.charges || s.barrage > 0)}{order('reserve', 'H', open ? 'Réserve dans la brèche' : 'Engager la réserve', !s.squads.some(q => q.reserve))}{order('retreat', 'X', 'Retraite')}
    </div>
    {pad}
  </div>;
}
