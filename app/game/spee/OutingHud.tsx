import type {OutingReadout} from './exoFirstOuting';
import css from './OutingHud.module.css';

/** The guided first hunt: one voice, one thing to do. */
export function OutingLine({o, skip}: {o: OutingReadout; skip?: () => void}) {
  return <div className={css.outing} data-outing={o.phase} data-outing-read={o.read} role="status">
    <b>{o.who}{o.phase === 'read' && <i aria-label={o.read + ' sur ' + o.goal}>{Array.from({length: o.goal}, (_, n) => <u key={n} data-on={n < o.read || undefined}/>)}</i>}</b>
    <p>{o.key && <kbd>{o.key}</kbd>}{o.words}</p>
    {o.phase === 'report' && <p>Charges lues {o.read} / {o.goal} · Coups reçus {o.hurt}</p>}
    {o.warning && <p>Progression non enregistrée</p>}
    {skip && o.phase !== 'report' && <button onClick={e => { skip(); e.currentTarget.blur(); }}>Je connais la chasse</button>}
  </div>;
}
