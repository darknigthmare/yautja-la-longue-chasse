import {costText} from './exoCampSession';
import {exoHuntBody} from './exoBestiary';
import type {BannedRegister} from './exoBanned';
import {mandateOffers, mandateTuning, mandateWords, outlaw, type MandateRegister} from './exoMandates';
import type {MandateAction} from './exoMandateSession';
import {starSystem} from './starCatalog';
import calls from './ClanCalls.module.css';
import css from './MissionHud.module.css';

export type MandateBook = {register: MandateRegister; met: BannedRegister; order: string; warning: string; locked: boolean};
/** The outlaws that the elders want back. Offered from the second rank on. */
export function MandateBoard({book: {register: r, met, order, warning, locked}, open, aboard, act}: {book: MandateBook; open: boolean; aboard: boolean; act: (a: MandateAction) => void}) {
  const m = r.active, back = r.done.filter(d => d.alive).length;
  return <section className={calls.calls + ' ' + css.board} aria-label="Mandats" data-mandates={r.done.length}>
    <h3>Mandats{r.done.length > 0 && <span>{back} ramené{back > 1 ? 's' : ''} sur {r.done.length}</span>}</h3>
    {warning && <p className={calls.broken} role="alert">{warning}</p>}
    {m ? <article className={calls.active} data-mandate-active={m.step}>
      <h3>{outlaw(m).name}</h3>
      <blockquote>{m.step === 'report' ? mandateTuning[m.alive ? 'alive' : 'dead'] : mandateWords(m)}</blockquote>
      <p>{order}</p>
      <footer>{m.step !== 'report' ? <button data-mandate-drop onClick={() => act({type: 'drop'})}>Rendre le mandat</button> :
        aboard ? <button className={calls.primary} data-mandate-report onClick={() => act({type: 'report'})}>{m.alive ? 'Remettre le prisonnier' : 'Rendre compte'}</button> : <small>Rentrez à bord.</small>}</footer>
    </article> : locked ? null : !open ? <p className={calls.note}>Les anciens ne confient un mandat qu’à un Blooded dont le nom est propre.</p> : <ul>{mandateOffers(r, met).map(w => <li key={w.system + w.body} data-mandate-offer={w.body}>
      <h3>{outlaw(w).name}</h3><blockquote>{mandateWords(w)}</blockquote>
      <p>Sa capsule est tombée sur <b>{exoHuntBody({system: w.system, body: w.trace})!.name} · {starSystem(w.system)!.name}</b>. Elle dira où il se cache.<br/>Vivant : {costText(mandateTuning.gain.alive)}</p>
      <button onClick={() => act({type: 'accept', world: w})}>Prendre le mandat</button></li>)}</ul>}
  </section>;
}
