'use client';
import type {CSSProperties} from 'react';
import {battleKind, warIssue, warMode, warWorld, warWords, WAR_CLANS, campaignOf, type ConquestRegister} from './exoWar';
import type {WarFieldReadout, WarReport} from './exoWarSession';
import {exoHuntBody} from './exoBestiary';
import {sealPath} from './warSigils';
import council from './ReserveHud.module.css';
import css from './WarHud.module.css';

export type WarTableCall = {type: 'clan' | 'point'; id: string} | {type: 'declare' | 'go' | 'siege' | 'leave' | 'read'};
export type WarTable = {clan: string; point?: string; register: ConquestRegister; warning: string; refusal: string; report: WarReport | null};
const ends = {victory: 'Victoire', defeat: 'Défaite', retreat: 'Repli'}, threat = ['', 'Faible', 'Sérieuse', 'Mortelle'], fill = (k: number) => ({'--fill': Math.round(Math.max(0, Math.min(1, k)) * 100) + '%'}) as CSSProperties;
const clock = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'), metres = (m: number) => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
const Seal = ({id, mask}: {id: string; mask: string}) => <svg className={css.seal} viewBox="-1.05 -1.05 2.1 2.1" aria-hidden="true"><mask id={mask}><rect x="-2" y="-2" width="4" height="4" fill="#000"/>{sealPath(id).map((p, i) => <path key={i} d={p.d} fill={p.cut ? '#000' : '#fff'}/>)}</mask><rect x="-1.05" y="-1.05" width="2.1" height="2.1" fill="currentColor" mask={`url(#${mask})`}/></svg>;

/** The council of war: whose land, which place, and what the last battle changed. */
export function WarCouncil({t, call}: {t: WarTable; call: (c: WarTableCall) => void}) {
  const c = campaignOf(t.register, t.clan), clan = WAR_CLANS.find(w => w.id === t.clan)!, world = c && warWorld(c), chosen = c?.regions.flatMap(r => r.points.map(point => ({region: r, point}))).find(q => q.point.id === t.point), issue = c && t.point ? warIssue(c, t.point) : null, r = t.report;
  if (r) return <section className={css.table} role="dialog" aria-label="Compte rendu de la bataille" data-conquest={r.outcome}><div>
    <h2>{ends[r.outcome]} · {r.mode}</h2><p>{r.region}. Terres tenues par : {r.clan}.</p><p>{r.why}</p>
    <ul>{r.seconds > 0 && <li>Durée : {clock(r.seconds)}</li>}{r.beaten > 0 && <li>Adversaires vaincus : {r.beaten}</li>}{r.saved > 0 && <li>Blessés sauvés : {r.saved}</li>}</ul>
    <p className={css.word}>{r.words}</p>
    <div className={css.row}><button className={css.main} autoFocus onClick={() => call({type: 'read'})}>Revenir à la carte</button></div>
  </div></section>;
  return <section className={css.table} role="dialog" aria-label="Conseil de guerre" data-conquest="council" data-conquest-clan={t.clan} data-conquest-point={t.point}><div>
    <h2>Conseil de guerre</h2>
    <label className={css.pick}>Clan rival<select value={t.clan} onChange={e => call({type: 'clan', id: e.target.value})}>{WAR_CLANS.map(w => { const o = campaignOf(t.register, w.id); return <option key={w.id} value={w.id}>{w.name}{o ? o.status === 'victory' ? ' · soumis' : ' · en guerre' : ''}</option>; })}</select></label>
    <div className={css.clan}><Seal id={t.clan} mask="war-seal"/><p><strong>{clan.chief}</strong><br/>{clan.title}{world && <><br/>Monde disputé : {exoHuntBody(world)!.name}</>}</p></div>
    {!c ? <p>Aucune guerre n’est ouverte contre ce clan. La déclarer désigne un monde à prendre, région par région. Le chef ne se bat qu’une fois ses terres perdues.</p> : <>
      {c.status === 'victory' && <p className={css.word}>Ce monde est à vous. Une nouvelle guerre désignerait d’autres terres.</p>}
      <ul className={css.regions}>{c.regions.map(g => <li key={g.id} data-held={g.owner === 'player' || undefined}>
        <span>{g.name}{g.capital ? ' · capitale' : ''}</span><b>{g.controlPercent} %</b><i style={fill(g.controlPercent / 100)}/>
        <div>{g.points.map(p => <button key={p.id} data-war-point={p.id} data-war-kind={battleKind(p)} data-done={p.status === 'done' || undefined} aria-pressed={p.id === t.point} onClick={() => call({type: 'point', id: p.id})}>{warMode(p)}</button>)}</div>
      </li>)}</ul>
      {chosen && <p className={css.word} data-war-chosen>{warMode(chosen.point)} · {chosen.region.name} · Menace {threat[Math.min(3, chosen.point.difficulty)].toLowerCase()}{chosen.point.attempts > 0 && ` · ${chosen.point.attempts} tentative${chosen.point.attempts > 1 ? 's' : ''}`}{issue && <><br/>{issue}</>}</p>}
      {!chosen && <p className={css.last}>{warWords(c.log[c.log.length - 1]?.text ?? '', t.clan)}</p>}
    </>}
    {(t.refusal || t.warning) && <p className={css.alert} role="status">{t.refusal || t.warning}</p>}
    <div className={css.row}>
      {c?.status === 'active' ? <button className={css.main} disabled={!chosen || !!issue} onClick={() => call({type: 'go'})}>{chosen && battleKind(chosen.point) === 'siege' ? 'Mener le siège' : 'Débarquer'}</button> : <button className={css.main} autoFocus onClick={() => call({type: 'declare'})}>Déclarer la guerre</button>}
      <button onClick={() => call({type: 'siege'})}>Siège d’entraînement</button><button onClick={() => call({type: 'leave'})}>Revenir au vaisseau</button>
    </div>
  </div></section>;
}

const states = {wait: 'Le convoi vous attend', halt: 'Convoi arrêté sous le feu', roll: 'Convoi en route', done: ''};
/** The battle on the mask: what is asked, which way, and what presses. */
export function WarPanel({w, hold, retreat}: {w: WarFieldReadout; hold: (down: boolean) => void; retreat: () => void}) {
  return <>
    <div className={council.board + ' ' + css.board} data-battle={w.over ?? w.kind} data-battle-step={w.step} data-battle-count={w.count} data-battle-foes={w.foes} data-battle-goal={w.goal ? Math.round(w.goal.distance) : undefined} data-battle-turn={w.goal?.turn.toFixed(3)} data-battle-x={w.flat.x.toFixed(1)} data-battle-z={w.flat.z.toFixed(1)}>
      <div className={council.head}><strong>{w.title}</strong>{w.left !== null && !w.over ? <span data-hot={w.hurry || undefined}>{clock(w.left)}</span> : <span>{w.step + 1} / {w.steps}</span>}</div>
      <p data-over={w.over ?? undefined}>{w.over ? w.why : w.label}{!w.over && w.of > 1 && ` · ${w.count} / ${w.of}`}</p>
      {!w.over && <>
        {w.goal && <p className={css.way}><span className={council.arrow} style={{transform: `rotate(${w.goal.turn}rad)`}} aria-hidden="true">↑</span> {w.goal.name} · {metres(w.goal.distance)}</p>}
        {w.boss && <><p>{w.boss.name}</p><i className={css.bar} style={fill(w.boss.hp)}/></>}
        {w.sled && <><p data-hot={w.sled.state === 'halt' || undefined}>{states[w.sled.state]}</p><i className={css.bar} style={fill(w.sled.health / 100)}/></>}
        {w.hold && <><p>{w.hold.place} sur {w.hold.of} · Tenez le cercle</p><i className={css.bar} style={fill(w.hold.k)}/></>}
        {w.scan > 0 && <><p>Relevé en cours</p><i className={css.bar} style={fill(w.scan)}/></>}
        {w.alarm && (w.alarm.on ? <p data-hot>Alerte · verrouillage dans {w.alarm.left} s</p> : w.alarm.k > 0 && <p data-hot>Une sentinelle vous devine</p>)}
        {w.casualties > 0 && <p data-hot>Blessés perdus : {w.casualties}</p>}
        {w.allies.length > 0 && <ul className={css.allies} aria-label="Votre parti">{w.allies.map(a => <li key={a.name} data-down={a.down || undefined} style={fill(a.hp)}/>)}</ul>}
        {w.far && <p data-hot>Vous quittez le champ de bataille</p>}
        <button className={css.back} onClick={e => { retreat(); e.currentTarget.blur(); }}>Sonner le repli</button>
      </>}
    </div>
    {w.work && !w.over && <button className={css.work} data-battle-work style={fill(w.work.k)} onPointerDown={() => hold(true)} onPointerUp={() => hold(false)} onPointerLeave={() => hold(false)} onPointerCancel={() => hold(false)}><kbd>E</kbd> {w.work.text}</button>}
  </>;
}
