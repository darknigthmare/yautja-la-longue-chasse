'use client';
import type {HomeReadout} from './exoHomeSession';
import base from './ReserveHud.module.css';
import css from './ArenaHud.module.css';

const metres = (m: number) => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
/** In the first city: where you stand, what this door offers, what was just said, and the way to the next doors. */
export function HomePanel({r, act}: {r: HomeReadout; act: () => void}) {
  return <div className={base.board + ' ' + css.board} data-home={r.act ?? 'street'}>
    <div className={base.head}><strong>{r.place}</strong><span>Cité des clans</span></div>
    {r.said ? <p role="status" data-home-said>{r.said.who} · {r.said.text}</p> : r.note && <p>{r.note}</p>}
    {r.key && <button className={css.ask} data-home-act onClick={act}><kbd>E</kbd> {r.key}</button>}
    {r.near.map(n => <p key={n.id} data-home-way={n.id}><b className={base.arrow} style={{transform: `rotate(${n.turn}rad)`}} aria-hidden="true">↑</b> {n.name} · {metres(n.distance)}</p>)}
  </div>;
}
