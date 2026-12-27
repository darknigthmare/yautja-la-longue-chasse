'use client';
import {useState} from 'react';
import {codeStanding, elder, evidence, heldCodes, ranks, repair, wayBack, honorRank, worldCode, type HearingAct, type HearingRegister} from './exoHonor';
import {exoSpecies, sameExoWorld, type ExoWorld} from './exoBestiary';
import type {ExoHuntState} from './exoHuntState';
import {worldName} from './ExoHuntHud';
import calls from './ClanCalls.module.css';
import css from './HonorPage.module.css';

export type HonorBook = {register: HearingRegister; locked: boolean; marks: number};
type Props = {book: HonorBook; hunt: ExoHuntState; aboard: boolean; here?: ExoWorld; act: (a: HearingAct) => void};
const arms = {blade: 'lames', plasma: 'plasma', lance: 'lance'}, many = (n: number, word: string) => n + ' ' + word + (n > 1 ? 's' : '');

/** Where the hunter stands: the elder first when something must be answered, then the rank, then the code of each world. */
export function HonorPage({book: {register, locked, marks}, hunt, aboard, here, act}: Props) {
  const [sure, setSure] = useState(false);
  if (locked) return <p className={calls.note} role="alert">Registre du tribunal illisible par cette version. Il est conservé tel quel.</p>;
  const acts = evidence(register, hunt), mend = repair(register, hunt), road = wayBack(register, hunt), rank = honorRank(register, hunt, marks), last = register.verdicts.at(-1);
  const worlds = [...new Map([...(here ? [here] : []), ...hunt.takes].map(w => [w.system + '/' + w.body, {system: w.system, body: w.body}])).values()];
  return <div className={calls.calls} data-honor-rank={rank.index} data-honor-frozen={rank.frozen || undefined}>
    {acts.length > 0 && <article className={css.hearing} data-hearing={acts.length}>
      <h3>Audience devant l’ancien</h3>
      <blockquote>{elder.call}</blockquote>
      <ul className={css.record} aria-label="Ce que le masque a gardé">{acts.map(a => <li key={a.take.id} data-act={a.take.style}>
        <strong>{a.charge}</strong>
        <span>{exoSpecies(a.take, a.take.niche)?.name} · {worldName(a.take)} · {arms[a.take.weapon]}</span>
        {a.take.style === 'massacre' && <span>{a.excused ? 'Le masque montre les premières bêtes de face, en pleine charge.' : 'Le masque ne montre aucune charge avant vos coups.'}</span>}
      </li>)}</ul>
      {aboard ? <footer><button className={calls.primary} data-plea="admit" onClick={() => act('admit')}>Reconnaître les faits</button>
        <button data-plea="deny" onClick={() => act('deny')}>Demander la lecture du masque</button></footer>
        : <small>L’ancien vous attend à bord.</small>}
    </article>}
    {!acts.length && last && (mend || last.outcome === 'cleared') && <article className={css.hearing} data-sentence={mend?.goal ?? 0}>
      <h3>{mend ? 'Réparation' : 'Affaire close'}{mend && <span>{mend.value} / {mend.goal}</span>}</h3>
      <blockquote>{!mend ? elder.cleared : mend.met ? elder.mended : last.plea === 'deny' ? elder.lied : elder.admitted}</blockquote>
      {mend && <p>Rapporter {many(mend.goal, 'trophée')} pris de face, ou sans être vu. Jusque-là, votre rang ne monte plus et les anciens ne vous confient rien.</p>}
      {mend?.met && (aboard ? <footer><button className={calls.primary} data-redeem onClick={() => act('redeem')}>Montrer les prises</button></footer> : <small>Rentrez à bord pour les montrer.</small>)}
    </article>}
    {road && <article className={css.hearing} data-exile={road.value}>
      <h3>Sans clan<span>{road.value} / {road.goal}</span></h3>
      <blockquote>{elder[last?.outcome === 'left' ? 'left' : 'exiled']}</blockquote>
      <p>Les bannis vous laissent passer. Les anciens ne vous confient plus rien, et un justicier suit votre piste sur chaque monde.</p>
      <p>Pour revenir : {many(road.goal, 'trophée')} pris de face ou sans être vu, et {road.faced ? 'le justicier, que vous avez affronté.' : 'affronter un justicier, quelle que soit l’issue.'}</p>
      {road.met && (aboard ? <footer><button className={calls.primary} data-back onClick={() => act('back')}>Revenir au clan</button></footer> : <small>L’ancien vous attend à bord.</small>)}
    </article>}
    {!road && last?.outcome === 'back' && !acts.length && <article className={css.hearing} data-returned><blockquote>{elder.back}</blockquote></article>}
    <section className={css.ranks} aria-label="Rang">
      <ol>{ranks.map((r, i) => <li key={r.id} data-reached={i <= rank.index || undefined} aria-current={i === rank.index ? 'step' : undefined}><strong>{r.name}</strong><small>{r.honor || ''}</small></li>)}</ol>
      {rank.frozen ? <p className={calls.broken}>{road ? 'Ancien rang : ' + ranks[rank.index].name : 'Rang gelé'}</p> : rank.next && <p>{rank.next.name} · Honneur {Math.min(hunt.honor, rank.next.honor)} / {rank.next.honor} · {rank.next.text} {rank.next.value} / {rank.next.goal}</p>}
    </section>
    <section className={css.codes} aria-label="Code des mondes">
      <h3>Code des mondes<span>{heldCodes(hunt)}</span></h3>
      {!worlds.length && <p>Chaque monde a le sien. Vous le lirez en y posant le pied.</p>}
      <ul>{worlds.map(w => {
        const code = worldCode(w), c = codeStanding(hunt, w);
        return <li key={w.system + w.body} data-code={code.id} data-held={c.held || undefined} data-here={!!here && sameExoWorld(w, here) || undefined}>
          <span>{worldName(w)}</span><strong>{code.name}</strong><p>{code.text}</p><small>{c.held ? 'Code tenu' : c.value + ' / ' + c.goal + ' trophées de suite'}</small></li>;
      })}</ul>
    </section>
    {aboard && !road && (sure ? <div className={css.leave}><p>Vous perdrez les appels et les mandats. Vos trophées et votre honneur restent.</p><button data-leave-sure onClick={() => { act('leave'); setSure(false); }}>Partir</button><button onClick={() => setSure(false)}>Rester</button></div>
      : <div className={css.leave}><button data-leave onClick={() => setSure(true)}>Quitter le clan</button></div>)}
    <p className={calls.note}>Le rang et le code ne donnent ni ne retirent aucun honneur. Il ne vient que des trophées.</p>
  </div>;
}
