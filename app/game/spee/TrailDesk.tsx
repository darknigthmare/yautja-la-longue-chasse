import {useState} from 'react';
import {MISSIONS,MISSION_BY_ID} from '../data';
import {huntPlanetCodeV1} from '../systems/huntPlanetCodeV1';
import type {MissionId} from '../types';
import type {Expedition,Frame} from './Expedition';
import {ARC_COST} from './orbitalArc';
import {readyFor} from './trailHost';
import {trailTotals,qualityName} from './trailRewards';
import {stamped} from './trailState';
import base from './SpeeMode.module.css';
import css from './ExpeditionAtlas.module.css';
import sheet from './FieldDesk.module.css';

type Props={game:Expedition;f:Frame};

export function TrailDesk({game,f,mission:id}:{mission?:MissionId}&Props){
  const [leaving,leave]=useState(false),[message,warn]=useState('');
  const b=f.s.provinces?.trails,t=b?.active;
  const {last,completed}=trailTotals(b);
  const current=t?.mission??id;
  if(!current)return null;
  const m=MISSION_BY_ID[current],code=huntPlanetCodeV1(current);
  const previous=m.prerequisiteMissionId&&MISSION_BY_ID[m.prerequisiteMissionId];
  const locked=!readyFor(b,current),hit=completed.get(current);
  const ready=t?.mission===id;
  return <section className={sheet.brief} data-trail={current}>
    <header>
      <small>Chasse {m.order} / {MISSIONS.length}　·　Danger {m.threatLevel}</small>
      <h3>{m.title}</h3>
      <span>{m.targetName}　·　{m.planetName}</span>
    </header>
    {message&&<strong role="status">{message}</strong>}
    <div className={sheet.pads}>
      {t?<>{ready?
        <button data-order="fly" className={base.primary} onClick={()=>warn(game.fieldOrder({do:'fly',run:t.run}))}>
          Survoler l’aire de pose · {ARC_COST} %
        </button>:<button data-order="trace" onClick={()=>game.directoryMode('galaxy')}>Retrouver la planète dans les routes</button>}
        {leaving?<><button data-order="stand-down" onClick={()=>warn(game.fieldOrder({do:'stand-down',run:t.run}))}>
          Abandonner cette sortie</button>
          <button onClick={()=>leave(false)}>Garder la piste</button></>:<button onClick={()=>leave(true)}>Se replier</button>}
      </>:locked&&previous?<span>Après « {previous.title} » sur {previous.planetName}</span>:
        <button data-order="enlist" className={base.primary} onClick={()=>warn(game.fieldOrder({do:'enlist',mission:current}))}>
          {hit?'Rejouer la chasse':'Engager la chasse'}
        </button>}
    </div>
    {t&&ready&&<p className={css.note}>Depuis le survol, descendez avec N puis posez-vous avec E. À pied, X analyse les indices et E récupère les objets. La prise revient au clan à votre retour en orbite.</p>}
    {hit&&!t&&<div className={sheet.reward}>
      <strong>{m.trophy.name} · {qualityName[hit.best.quality]}　·　Record {hit.score} / 100</strong>
      {b?.result==='success'&&last?.record.mission===current&&<>
        <span>+{last.honor} honneur　·　+{last.marks} marques　·　{last.score} / 100</span>
        <p>{m.debrief.success}</p>
        <div>{last.rules.map(r=><small key={r.ruleId} data-missed={!r.honored||undefined}>{r.label}　{r.value>0?'+':''}{r.value}</small>)}</div>
        <p>{m.debrief.nextLead}</p>
      </>}
    </div>}
    {!t&&b?.result==='failed'&&<p>{m.debrief.failureHint}</p>}
    <details open={!!t}><summary>{t?'Objectifs de la sortie':'Ordres de chasse'}</summary>
      <p>{m.briefing}</p>
      <ol className={sheet.steps}>{m.objectives.map(o=>{
        const count=!t?0:o.kind==='scan'?stamped(t.traces):o.kind==='recover'?stamped(t.relics):
          o.kind==='hunt'?t.kills.length:o.kind==='boss'?Number(t.death!==null):Number(t.aboard!==null);
        return <li key={o.id} data-done={count>=o.targetCount||undefined}>
          {o.label}<small>{Math.min(count,o.targetCount)} / {o.targetCount}</small>
          <div>{o.description}</div>
        </li>;
      })}</ol>
    </details>
    <details><summary>Honneur et trophée · {m.trophy.name}</summary>
      {m.honorRules.map(r=><p key={r.id}><b>{r.label}</b> · +{r.bonus}<br/>{r.description}</p>)}
      {code&&<p><b>{code.label}</b> · +{code.bonus}<br/>{code.description}</p>}
      <p>{m.trophy.description}</p>
    </details>
  </section>;
}

export function TrailLog({f}:{f:Frame}){
  const {completed,honor,marks}=trailTotals(f.s.provinces?.trails);
  return <div className={css.page}>
    <div className={css.heading}><small>Campagne · {completed.size} / {MISSIONS.length}</small>
      <h2>Retour au clan</h2><code>{honor} honneur　·　{marks} marques gagnées</code></div>
    {MISSIONS.map(m=>{
      const row=completed.get(m.id),known=readyFor(f.s.provinces?.trails,m.id);
      return <details key={m.id} open={known&&!row}>
        <summary>{m.order}　{known?m.planetName:'Piste verrouillée'}{row?'　·　'+qualityName[row.best.quality]:''}</summary>
        {row?<><p><b>{m.trophy.name}</b>　·　{row.times} retours　·　{row.score} / 100</p>
          <p>{m.debrief.success}</p><p>{m.debrief.nextLead}</p></>:
          known?<p>{m.briefing}</p>:<p>Terminez la chasse précédente pour ouvrir cette piste.</p>}
      </details>;
    })}
  </div>;
}
