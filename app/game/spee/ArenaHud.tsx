'use client';
import {useState, type CSSProperties} from 'react';
import {ARENA_EVENTS, ARENA_RIVALS, arenaRival, arenaTitle, arenaTuning, beaten, LESSONS, type ArenaOrder, type ArenaRegister} from './exoArena';
import {arenaLaws, type ArenaReadout, type ArenaResult} from './exoArenaSession';
import base from './ReserveHud.module.css';
import css from './ArenaHud.module.css';

export type ArenaCall = {type: 'begin'; order: ArenaOrder} | {type: 'stay'} | {type: 'leave'};
import {pitPortrait} from './localMedia';
const ranks = ['I', 'II', 'III', 'IV', 'V', 'VI'], nature = {duel: 'Duel', relay: 'Relais', melee: 'Mêlée', champion: 'Champion'} as Record<string, string>;
const fill = (k: number) => ({'--fill': Math.round(Math.max(0, Math.min(1, k)) * 100) + '%'}) as CSSProperties;
const names = (ids: readonly string[]) => ids.map(id => arenaRival(id)!.name).join(', ');
/** The same campaign plates as on the cube. Guests have no rank. */
function Face({id, dim}: {id: string; dim?: boolean}) {
  const r = arenaRival(id)!;
  if(!ARENA_RIVALS.includes(r))return <b className={css.face} aria-hidden="true">{r.name[0]}</b>;
  // eslint-disable-next-line @next/next/no-img-element -- a small local plate, already compressed
  return !pitPortrait(id) ? <b className={css.face} data-dim={dim || undefined} aria-hidden="true">{r.name[0]}</b> : <img className={css.face} data-dim={dim || undefined} src={pitPortrait(id)} alt="" loading="lazy"/>;
}
type Tab = 'career' | 'train' | 'free';
/** The council of the arena, on the sand: tonight's bout, the training ring, those already beaten. */
export function ArenaCouncil({call, register: g, warning}: {call: (c: ArenaCall) => void; register: ArenaRegister; warning: string}) {
  const [tab, setTab] = useState<Tab>('career'), next = ARENA_EVENTS[g.won], [rank, setRank] = useState(Math.min(5, next?.tier ?? 5)), known = ARENA_RIVALS.filter(r => beaten(g, r.id));
  const [pick, setPick] = useState(next?.id ?? ''), event = ARENA_EVENTS.find(e => e.id === pick), open = event && ARENA_EVENTS.indexOf(event) <= g.won, begin = (order: ArenaOrder) => call({type: 'begin', order});
  return <section className={base.council} role="dialog" aria-label="Conseil de la Fosse" data-arena="council"><div>
    <h2>Conseil de la Fosse</h2>
    <p>{arenaTitle(g)} · {g.won} soirées gagnées sur {ARENA_EVENTS.length}. Lames seules, voile tombé. Le cercle ne donne pas d’honneur : il donne un nom.</p>
    <div className={css.tabs} role="tablist">{([['career', 'Carrière'], ['train', 'Entraînement'], ['free', 'Duels libres']] as const).map(([id, label], i) => <button key={id} role="tab" autoFocus={!i} aria-selected={tab === id} data-arena-tab={id} onClick={() => setTab(id)}>{label}</button>)}</div>
    {tab === 'career' && <>
      <div className={css.ranks} role="group" aria-label="Rang">{ranks.map((r, i) => <button key={r} aria-pressed={rank === i} data-rank={i} onClick={() => setRank(i)}><strong>{r}</strong><small>{g.won >= i * 3 + 3 ? 'Tenu' : g.won >= i * 3 ? 'En cours' : 'Fermé'}</small></button>)}</div>
      <fieldset className={css.events}><legend>{arenaTuning.milieux[rank]}</legend>{ARENA_EVENTS.slice(rank * 3, rank * 3 + 3).map((e, i) => { const n = rank * 3 + i; return <button key={e.id} aria-pressed={pick === e.id} data-event={e.id} data-state={n < g.won ? 'won' : n === g.won ? 'next' : 'shut'} disabled={n > g.won} onClick={() => setPick(e.id)}>
        <span className={css.faces}>{e.rivals.map(id => <Face key={id} id={id} dim={n < g.won}/>)}</span><strong>{nature[e.kind]}</strong><small>{names(e.rivals)}</small><em>{n < g.won ? 'Gagné' : n === g.won ? 'À disputer' : 'Après la soirée précédente'}</em></button>; })}</fieldset>
      {event && open && <p className={css.entry}>{event.rivals.length === 1 ? ARENA_RIVALS.find(r => r.id === event.rivals[0])!.entry : event.kind === 'melee' ? 'Tous entrent ensemble. Un seul frappe à la fois ; aucun ne vous attend.' : 'L’un après l’autre. Vos blessures restent entre deux combats.'}</p>}
      <div className={base.row}><button className={base.main} disabled={!event || !open} data-arena-begin onClick={() => event && begin({kind: 'event', id: event.id})}>{event ? 'Entrer dans le cercle' : 'Choisissez une soirée'}</button>{g.won >= rank * 3 + 3 && <button data-arena-series onClick={() => begin({kind: 'series', tier: rank})}>Série du rang {ranks[rank]} · cinq à la suite</button>}<button onClick={() => call({type: 'stay'})}>Rester sur le sable</button><button data-arena-leave onClick={() => call({type: 'leave'})}>Remonter au vaisseau</button></div>
    </>}
    {tab === 'train' && <>
      <fieldset className={css.lessons}><legend>Cercle d’entraînement · {ARENA_RIVALS.find(r => r.id === arenaTuning.training.partner)!.name} retient ses coups</legend>{LESSONS.map(l => <button key={l.id} data-lesson={l.id} onClick={() => begin({kind: 'lesson', id: l.id})}><strong>{l.name}</strong><small>{l.text}</small><em>{g.lessons.includes(l.id) ? 'Retenue' : 'À travailler'}</em></button>)}</fieldset>
      <div className={base.row}><button onClick={() => call({type: 'stay'})}>Rester sur le sable</button><button onClick={() => call({type: 'leave'})}>Remonter au vaisseau</button></div>
    </>}
    {tab === 'free' && <>
      <fieldset className={css.free}><legend>{known.length ? 'Ceux que vous avez battus acceptent de revenir' : 'Personne ne vous doit encore de revanche'}</legend>{known.map(r => <button key={r.id} data-free={r.id} onClick={() => begin({kind: 'free', id: r.id})}><Face id={r.id}/><span><strong>{r.name}</strong><small>{r.style}</small></span></button>)}</fieldset>
      <p className={base.past}>{g.free ? g.free + (g.free > 1 ? ' duels libres gagnés' : ' duel libre gagné') : 'Aucun duel libre gagné'}</p>
      <div className={base.row}><button onClick={() => call({type: 'stay'})}>Rester sur le sable</button><button onClick={() => call({type: 'leave'})}>Remonter au vaisseau</button></div>
    </>}
    {warning && <p role="alert" className={base.past}>{warning}</p>}
  </div></section>;
}
export function ArenaResultPanel({result: r, call}: {result: ArenaResult; call: (c: ArenaCall) => void}) {
  return <section className={base.council} role="dialog" aria-label="Fin du combat" data-arena={r.won ? 'won' : 'lost'}><div className={css.result}>
    <h2>{r.lesson ? r.won ? 'Leçon retenue' : 'Leçon à reprendre' : r.won ? 'Le cercle est à vous' : arenaLaws[r.by!]}</h2>
    {!r.lesson && <span className={css.faces}>{r.rivals.map(id => <Face key={id} id={id} dim={r.won}/>)}</span>}
    <p>{r.name}{r.lesson ? '' : ' · ' + names(r.rivals)}</p>
    {r.title && <p className={css.title}>{r.title}</p>}
    {r.reward && <p>Le clan remet {r.reward.kits > 1 ? r.reward.kits + ' trousses' : 'une trousse'} de soin et recharge votre plasma.</p>}
    {!r.won && !r.lesson && <p>Les soigneurs vous ont relevé. Cette soirée seule est à refaire.</p>}
    <div className={base.row}><button className={base.main} autoFocus onClick={() => call({type: 'stay'})}>Revenir au conseil</button>{!r.won && <button data-arena-again onClick={() => call({type: 'begin', order: r.order})}>Recommencer</button>}<button onClick={() => call({type: 'leave'})}>Remonter au vaisseau</button></div>
  </div></section>;
}
/** On the sand: who faces you, what is left of the clock, and what the ring forbids. */
export function ArenaPanel({r, ask}: {r: ArenaReadout; ask: (alternate?:boolean) => void}) {
  const arrow = (turn: number) => <b className={base.arrow} style={{transform: `rotate(${turn}rad)`}} aria-hidden="true">↑</b>, b = r.bout;
  const guest=r.guest;
  if(!b&&guest&&!r.pyramid)return <div className={base.board+' '+css.board+' '+css.nave} data-arena="ground" data-guest={guest.id} data-guest-state={guest.stage}>
    <div className={base.head}><strong>Nef des captifs</strong><span>Départs · {guest.free}/{guest.total}</span></div>
    <p data-captive={guest.id}>
      <strong>{guest.name}</strong> · {guest.stage==='sleep'?guest.what:<>{arrow(guest.bearing)} {Math.round(guest.metres)} m</>}
    </p>
    <p>{guest.message}{guest.remaining>0&&<> · {Math.ceil(guest.remaining)} m</>}</p>
    <div>
      {guest.action&&<button className={css.ask} data-guest-action="main" onClick={()=>ask()}><kbd>E</kbd> {guest.action}</button>}
      {guest.extra&&<button className={css.ask} data-guest-action="other" onClick={()=>ask(true)}>{guest.extra}</button>}
    </div>
  </div>;
  if (!b) return <div className={base.board + ' ' + css.board} data-arena="ground" data-arena-hears={r.hears || undefined}><div className={base.head}><strong>La Fosse</strong><span>{r.title}</span></div>
    {r.pyramid ? <><p data-pyramid={r.pyramid.id}><strong>{r.pyramid.name}</strong></p><p>{r.pyramid.text}</p>{r.pyramid.moving && <p data-hot={r.pyramid.next < 6 || undefined} data-pyramid-next={r.pyramid.next}>Les murs bougent dans {r.pyramid.next} s</p>}{r.pyramid.seal && <button className={css.ask} onClick={()=>ask()}><kbd>E</kbd> {r.pyramid.moving ? 'Calmer les murs' : 'Presser le sceau'}</button>}</> : r.hears ? <button className={css.ask} onClick={()=>ask()}><kbd>E</kbd> Parler au conseil</button> : <p>{arrow(r.stone.turn)} Conseil de la Fosse · {Math.round(r.stone.distance)} m</p>}</div>;
  const lesson = b.kind === 'lesson', alarm = b.outside ? 'Revenez dans le cercle' : b.trap?.on ? 'Quittez la grille' : b.trap?.state === 'fire' ? 'La grille brûle' : b.trap ? 'Une grille chauffe' : '';
  return <div className={base.board + ' ' + css.board} data-arena={b.phase} data-arena-kind={b.kind} data-arena-left={b.left} data-arena-faults={b.faults} data-arena-stage={b.stage}>
    <div className={base.head}><strong>{b.name}{b.of > 1 && ` · ${b.stage + 1} sur ${b.of}`}</strong><span data-hot={b.left < 11 && b.phase === 'fight' || undefined}>{b.phase === 'fight' ? b.left + ' s' : b.phase === 'won' ? 'Gagné' : b.phase === 'lost' ? 'Perdu' : 'Attendez'}</span></div>
    <ul>{b.foes.map(f => <li key={f.id} data-foe={f.id} data-mode={f.mode} data-hp={f.hp.toFixed(3)} data-distance={f.distance.toFixed(2)} data-turn={f.turn.toFixed(3)}><Face id={f.id} dim={f.mode === 'down'}/><strong>{f.name}</strong><span>{f.mode === 'down' ? 'Hors du cercle' : f.mode === 'tell' || f.mode === 'strike' ? 'Frappe' : f.mode === 'recover' || f.mode === 'reel' ? 'Ouvert' : <>{arrow(f.turn)} {Math.round(f.distance)} m</>}</span>
      <i style={fill(f.hp)} role="meter" aria-label={'Souffle de ' + f.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(f.hp * 100)}/></li>)}</ul>
    {lesson && <p>{LESSONS.find(l => l.name === b.name)?.text} {b.done} sur {b.goal}</p>}
    {alarm && <p data-hot role="status">{alarm}</p>}{b.faults > 0 && !lesson && <p data-hot>Une faute · la prochaine vous disqualifie</p>}
  </div>;
}
