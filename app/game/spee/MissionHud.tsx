import {missionCard, missionOffers, missionSteps, type MissionRegister} from './exoMissions';
import {exoHuntBody} from './exoBestiary';
import {costText} from './exoCampSession';
import {kilometres, type MissionAction, type MissionReadout} from './exoMissionSession';
import {starSystem} from './starCatalog';
import calls from './ClanCalls.module.css';
import camp from './ExoCamp.module.css';
import css from './MissionHud.module.css';

/** Which way, and what is asked. */
export function MissionBearing({mission: m}: {mission: MissionReadout}) {
  if (!m.bearing) return null;
  return <div className={camp.bearings}><div className={css.bearing} data-mission-range={Math.round(m.bearing.distance)} data-mission-turn={m.bearing.turn.toFixed(3)}>
    <span>{m.step === 'find' ? m.signal : m.step === 'charge' ? 'Cœur de l’épave' : m.step === 'read' ? 'Le corps' : 'Le blessé'} · {kilometres(m.bearing.distance)}</span>
    <b aria-hidden="true" style={{transform: 'rotate(' + m.bearing.turn + 'rad)'}}>↑</b></div></div>;
}
/** One line under the name of the world. */
export function MissionLine({mission: m}: {mission: MissionReadout}) { return <small className={css.line} data-mission-step={m.step}>{m.order}</small>; }

/** What the mask of the dead kept, the charge that counts, and what the wounded says. */
export function MissionPanel({mission: m, next, close}: {mission: MissionReadout; next: () => void; close: () => void}) {
  if (m.memory) return <section className={css.memory} aria-label="Mémoire du masque" data-mission-memory={m.memory.index}>
    <i aria-hidden="true"><b style={{transform: 'scaleX(' + m.memory.share + ')'}}/></i>
    <p key={m.memory.index} role="status">{m.memory.line}</p>
    <div><button data-mission-next onClick={next}><kbd>E</kbd>Suite</button><button data-mission-close onClick={close}>Retirer la main</button></div>
  </section>;
  if (m.fuse) return <div className={css.fuse} role="timer" data-mission-fuse={m.fuse.left} data-safe={m.fuse.safe || undefined}><strong>{m.fuse.left}</strong><span>{m.fuse.safe ? 'Hors de portée' : 'Éloignez-vous'}</span></div>;
  if (m.plea) return <p className={css.plea} data-mission-plea>« {m.plea} »</p>;
  return null;
}

type Props = {register: MissionRegister; order: string; warning: string; locked: boolean; aboard: boolean; act: (a: MissionAction) => void};
/** Signals heard from the ship: a wreck, someone gone quiet, someone who holds on. */
export function MissionBoard({register, order, warning, locked, aboard, act}: Props) {
  const m = register.active, where = (q: {system: string; body: string}) => exoHuntBody(q)!.name + ' · ' + starSystem(q.system)!.name;
  return <section className={calls.calls + ' ' + css.board} data-mission-done={register.done.length} aria-label="Signaux de détresse">
    <h3>Signaux de détresse{register.done.length > 0 && <span>{register.done.length} répondu{register.done.length > 1 ? 's' : ''}</span>}</h3>
    {warning && <p className={calls.broken} role="alert">{warning}</p>}
    {m ? <article className={calls.active} data-mission-active={m.kind} data-mission-at={m.step}>
      <h3>{missionCard(m.kind).name}<span>{missionSteps[m.kind].indexOf(m.step)} / {missionSteps[m.kind].length - 1}</span></h3>
      <blockquote>{missionCard(m.kind).words}</blockquote>
      <p>{order}</p>
      <footer>{m.step !== 'report' ? <button data-mission-drop onClick={() => act({type: 'drop'})}>Laisser ce signal</button> :
        aboard ? <button className={calls.primary} data-mission-report onClick={() => act({type: 'report'})}>Rendre compte</button> : <small>Rentrez à bord pour rendre compte.</small>}</footer>
    </article> : !locked && <ul>{missionOffers(register).map(q => {
      const c = missionCard(q.kind);
      return <li key={q.kind} data-mission-offer={q.kind}><h3>{c.name}</h3><blockquote>{c.words}</blockquote><p>{c.task}<br/><b>{where(q)}</b><br/>Le bord donne {costText(c.gain)}</p>
        <button onClick={() => act({type: 'accept', kind: q.kind})}>Répondre au signal</button></li>;
    })}</ul>}
  </section>;
}
