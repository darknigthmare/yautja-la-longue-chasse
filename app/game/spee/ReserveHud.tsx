'use client';
import {useState, type CSSProperties} from 'react';
import {transports} from './reserveFlight';
import {RESERVES} from './exoReserve';
import {preyData, type Doctrine, type ReserveOrder, type ReserveRegister} from './reservePrey';
import type {ReserveReadout, ReserveReport} from './exoReserveSession';
import hunt from './ExoHunt.module.css';
import css from './ReserveHud.module.css';

export type ReserveCall = {type: 'begin'; order: ReserveOrder} | {type: 'home'} | {type: 'leave'};
const metres = (m: number) => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km', clock = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const states: Record<string, string> = {run: 'En fuite', hold: 'En fuite', aim: 'Vous vise', fire: 'Vous vise', stunned: 'À terre', taken: 'Captive', dead: 'Tuée', board: 'À la balise', gone: 'Échappée'};
const fill = (k: number) => ({'--fill': Math.round(Math.max(0, Math.min(1, k)) * 100) + '%'}) as CSSProperties;
const many = (n: number, one: string, more = one + 's') => n + ' ' + (n > 1 ? more : one);

/** The council of the reserve, in the great hall: which land, which prey, under which law. */
export function ReserveCouncil({call, register, warning, refusal}: {call: (c: ReserveCall) => void; register: ReserveRegister; warning: string; refusal: string}) {
  const [transport, setTransport] = useState<NonNullable<ReserveOrder['transport']>>('parachute');
  const [land, setLand] = useState(RESERVES[0].id), [prey, setPrey] = useState([preyData.prey[0].id]), [armed, setArmed] = useState(true), [doctrine, setDoctrine] = useState<Doctrine>('clan'), [head, setHead] = useState(30), [drop, setDrop] = useState('near');
  const world = RESERVES.find(w => w.id === land)!, past = register.hunts.filter(h => h.world === land), toggle = (id: string) => setPrey(p => p.includes(id) ? p.filter(x => x !== id) : p.length < preyData.most ? [...p, id] : p);
  return <section className={css.council} role="dialog" aria-label="Conseil de la réserve" data-reserve="council"><div>
    <h2>Conseil de la réserve</h2>
    <p>Le clan lâche des proies armées sur une terre qu’elles apprennent vite. Suivez leurs traces, coupez-leur l’eau et les pistes. Après {preyData.windowS / 60} minutes, leur balise s’éveille et elles peuvent partir.</p>
    <fieldset className={css.lands}><legend>Terre de chasse</legend>{RESERVES.map((w, i) => <button key={w.id} autoFocus={!i} aria-pressed={w.id === land} data-reserve-world={w.id} onClick={() => setLand(w.id)} style={{'--tone': w.accent} as CSSProperties}><strong>{w.name}</strong><small>{w.summary}</small></button>)}</fieldset>
    <fieldset className={css.prey}><legend>Proies · {prey.length} sur {preyData.most}</legend>{preyData.prey.map(p => <button key={p.id} aria-pressed={prey.includes(p.id)} data-reserve-prey={p.id} onClick={() => toggle(p.id)}><strong>{p.name}</strong><em>{p.role}</em><small>{p.text}</small></button>)}</fieldset>
    <fieldset className={css.law}><legend>Loi de la chasse</legend>{preyData.doctrines.map(d => <button key={d.id} aria-pressed={d.id === doctrine} onClick={() => setDoctrine(d.id as Doctrine)}><strong>{d.name}</strong><small>{d.text}</small></button>)}</fieldset>
    <div className={css.lines}>
      <label>Armes des proies<select value={armed ? 'oui' : 'non'} onChange={e => setArmed(e.target.value === 'oui')}><option value="oui">Les leurs</option><option value="non">Aucune · les frapper est une faute</option></select></label>
      <label>Avance laissée<select value={head} onChange={e => setHead(Number(e.target.value))}>{preyData.headStarts.map(s => <option key={s} value={s}>{s ? s + ' secondes' : 'Aucune'}</option>)}</select></label>
      <label>Point de dépose<select value={drop} onChange={e => setDrop(e.target.value)}>{world.drops.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}</select></label>
      <label>Moyen de largage<select data-reserve-transport value={transport} onChange={e => setTransport(e.target.value as typeof transport)}>
        {Object.entries(transports).map(([id,name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
    </div>
    <p className={css.past}>{warning || (past.length ? `${world.name} · ${many(past.length, 'chasse')}, ${many(past.reduce((n, h) => n + h.captured, 0), 'capture')}, ${many(past.reduce((n, h) => n + h.escaped, 0), 'évasion')}` : `${world.name} · Vous n’y avez pas encore chassé`)}</p>
    {refusal && <p role="alert" className={css.past}>{refusal}</p>}
    <div className={css.row}><button className={css.main} disabled={!prey.length} onClick={() => call({type: 'begin', order: {world: land, prey, armed, doctrine, headStart: head, drop, transport}})}>{prey.length ? 'Descendre sur ' + world.name : 'Choisissez une proie'}</button><button data-reserve-home onClick={() => call({type: 'home'})}>Descendre à la cité natale</button><button onClick={() => call({type: 'leave'})}>Revenir à la salle</button></div>
  </div></section>;
}
export function ReserveReportPanel({report: r, call}: {report: ReserveReport; call: (c: ReserveCall) => void}) {
  const world = RESERVES.find(w => w.id === r.order.world)!;
  return <section className={css.council} role="dialog" aria-label="Compte rendu de la chasse" data-reserve={r.lost ? 'lost' : 'report'}><div>
    <h2>{r.lost ? 'Chasse interrompue' : r.escaped && !r.captured && !r.killed ? 'Les proies ont gagné leur liberté' : 'La chasse est close'}</h2>
    <p>{world.name} · {clock(r.seconds)}{r.order.doctrine === 'rogue' ? ' · Sans clan' : ''}</p>
    <ul>{r.prey.map(p => <li key={p.id}><strong>{p.name}</strong> · {r.lost && !['taken', 'dead', 'gone'].includes(p.mode) ? 'Libre dans la réserve' : states[p.mode]}</li>)}</ul>
    <p>{r.order.doctrine === 'rogue' ? 'Personne ne juge cette chasse, personne ne la récompense.' : r.faults ? many(r.faults, 'faute') + ' devant le clan. Une proie sans défense ne se frappe pas.' : 'Aucune faute devant le clan.'}{r.reward.kits ? ` Le clan remet ${many(r.reward.kits, 'trousse')} de soin.` : ''}</p>
    <p className={css.past}>Une chasse de réserve ne donne pas d’honneur : aucun crâne n’y est pris.</p>
    <div className={css.row}><button className={css.main} autoFocus onClick={() => call({type: 'leave'})}>Revenir à la salle</button></div>
  </div></section>;
}
/** On the ground: who is still free, what the trail says, where to go. */
export function ReservePanel({r, hold}: {r: ReserveReadout; hold: (down: boolean) => void}) {
  const arrow = (turn: number) => <b className={css.arrow} style={{transform: `rotate(${turn}rad)`}} aria-hidden="true">↑</b>;
  return <>
    <div className={css.board} data-reserve={r.phase} data-reserve-left={Math.round(r.left)} data-reserve-faults={r.faults}>
      <div className={css.head}><strong>{r.place ?? r.world}</strong><span data-hot={r.phase === 'hunt' && !r.left || undefined}>{r.phase === 'start' ? 'Avance ' + r.start + ' s' : r.phase === 'extract' ? 'Chasse finie' : r.left ? 'Balise dans ' + clock(r.left) : 'Balise éveillée'}</span></div>
      <ul>{r.prey.map(p => <li key={p.id} data-prey={p.id} data-mode={p.mode} data-known={p.known || undefined} data-distance={p.distance.toFixed(1)} data-turn={p.turn.toFixed(3)}>
        <strong>{p.name}</strong><span>{p.known && !['taken', 'dead', 'gone', 'stunned'].includes(p.mode) ? <>{arrow(p.turn)} {metres(p.distance)}</> : states[p.mode]}</span>
        {p.known && !['taken', 'dead', 'gone'].includes(p.mode) && <i style={fill(1 - p.stun)} role="meter" aria-label={'Résistance de ' + p.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 - p.stun * 100)}/>}
      </li>)}</ul>
      {r.track && <p>{arrow(r.track.turn)} Trace de {r.track.name} · {r.track.age < 5 ? 'à l’instant' : 'il y a ' + r.track.age + ' s'}</p>}
      {r.goal && <p>{arrow(r.goal.turn)} {r.goal.label} · {metres(r.goal.distance)}
        {r.phase==='extract'&&r.goal.distance<=12&&' · E pour embarquer'}</p>}
      {r.faults > 0 && <p data-hot>{many(r.faults, 'faute')} devant le clan</p>}
    </div>
    {r.kin && !r.take && <div className={hunt.centre+' '+css.take}><button className={hunt.take} data-reserve-kin aria-label="Maintenir pour trancher les liens du captif"
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); hold(true); }} onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)} onLostPointerCapture={() => hold(false)} style={fill(r.kin.progress)}><kbd>E</kbd>Maintenir · Trancher les liens</button></div>}
    {r.take && <div className={hunt.centre+' '+css.take}><button className={hunt.take} data-reserve-take aria-label={'Maintenir pour capturer ' + r.take.name}
      onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); hold(true); }} onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)} onLostPointerCapture={() => hold(false)} style={fill(r.take.progress)}><kbd>E</kbd>Maintenir · Capturer · {r.take.left} s</button></div>}
  </>;
}

const leg = {prey:'Largage des proies',lead:'Avance des proies',cargo:'Largage du paquetage',
  fall:'Chute libre',brake:'Freinage',ground:'Dégagement'};
export function ReserveAirHud({r, command}: {r: ReserveReadout; command: (a: 'back' | 'interact') => void}) {
  const d = r.fall!;
  const height = d.focus.high, wait = d.early || d.freight, seconds = d.countdown;
  return <section className={css.air} data-reserve="deployment" data-reserve-stage={d.stage}
    data-reserve-height={height.toFixed(2)} aria-label="Largage en réserve">
    <div className={css.altimeter}>
      <div>{r.world} · {d.name}</div>
      <strong>{leg[d.stage]} <span>{seconds > 10 ? Math.ceil(seconds) : seconds.toFixed(1).replace('.', ',')} s</span></strong>
      {!wait && <i style={fill(d.progress)}/>}
      {d.stage === 'lead' ? <div>Avant le paquetage</div> :
        <div>{height.toFixed(1).replace('.', ',')} m sol{!wait && <> · Écart {metres(d.distance)} · {d.speed.toFixed(1).replace('.', ',')} m/s</>}</div>}
      {!wait && <div data-hot={d.blocked || undefined}>{d.blocked ? 'Obstacle · Corrigez la trajectoire' : d.stage === 'ground' ?
        'Libération des attaches' : 'ZQSD / WASD · Diriger'}</div>}
    </div>
    <div className={css.calls}>
      {r.withdrawing ? <><button onClick={()=>command('interact')}><kbd>E</kbd> Poursuivre</button><button onClick={()=>command('back')}><kbd>X</kbd> Abandonner la chasse</button></> :
        <>{d.early && <button aria-pressed={d.rush} onClick={()=>command('interact')}><kbd>E</kbd> {d.rush ? 'Temps réel' : 'Attente ×16'}</button>}
        <button onClick={()=>command('back')}><kbd>X</kbd> Repli</button></>}
    </div>
  </section>;
}
