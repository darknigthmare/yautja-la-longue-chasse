import {useState} from 'react';
import {earthArgosRemainingGear,ARGOS_LOCKERS} from '../systems/earthArgosEscape';
import {PATIENT_PAGES,patientPageRecovered} from '../systems/earthPatientDossier';
import {EARTH_GIFT_IDS,EARTH_WARRIOR_GIFTS,earthWarriorGiftStatus} from '../systems/earthWarriorGifts';
import {ANCIENT_MARK_COUNT,ANCIENT_SITES,ancientMarkRecovered} from '../systems/earthAncientRegister';
import {dutyLock,dutyTrophies,dutyRights,dutyEraBlock,terrestrialRoutes} from './earthLedger';
import {earthAreas,areaOf} from './earthTraverse';
import {prideId} from './deltaPride';
import {EarthStrip} from './EarthStrip';
import type {Frame,Expedition} from './Expedition';
import base from './SpeeMode.module.css';
import css from './ExpeditionAtlas.module.css';
import s from './EarthCampaignBook.module.css';

type Props={f:Frame;game:Expedition};
const kind={blooded:'Blooded',adjutant:'Adjutant',elite:'Elite',elder:'Elder'};
const groups=['Toutes','Ouvertes','Duels','Pack','Archives'] as const;
export function EarthCampaignBook({f,game}:Props){
  const {record:r,proof}=f.earthBook!,rights=dutyRights(proof),j=r.field,log=j.archives;
  const [picked,pick]=useState(f.dutyId);
  const [region,focus]=useState('');
  const [filter,show]=useState<typeof groups[number]>('Toutes');
  const [window,slot]=useState<'night'|'dusk'>('dusk');
  const [pending,check]=useState('');
  const [query,search]=useState('');
  const flight=f.planet?.state;
  const locked=!!(flight?.operation||flight?.landing||flight?.recall||flight?.drop&&!flight.onFoot);
  const all=terrestrialRoutes.map(c=>{
    const active=f.dutyId===c.id,done=c.id===prideId?r.lion?.stage==='complete':!!log[c.id];
    const reason=active||done?null:dutyLock(r,rights,c);
    return {c,done,active,reason,code:c.hunt?'Duel':c.pack?'Pack':'Piste'};
  });
  const ready=all.filter(a=>!a.done&&!a.reason);
  const entries=all.filter(({c,done,reason})=>
    (!region||c.region===region)&&(!query||[c.region,c.title,c.id,c.hunt?.target].join(' ').toLocaleLowerCase('fr-FR').includes(query.toLocaleLowerCase('fr-FR')))&&
    (filter==='Toutes'||filter==='Duels'&&c.hunt||filter==='Pack'&&c.pack||filter==='Archives'&&done||filter==='Ouvertes'&&!reason&&!done));
  const item=entries.find(x=>x.c.id===picked)??entries.find(x=>!x.done&&!x.reason)??entries[0];
  const c=item?.c,area=c&&areaOf(c),active=item?.active,done=item?.done;
  const block=f.register.trip?'Terminez le relevé en cours.':locked?'Terminez la manœuvre.':item?.reason;
  const trophies=dutyTrophies(r),trophy=trophies.find(t=>t.id===c?.id);
  const pages=PATIENT_PAGES.filter(p=>patientPageRecovered(log,p.id));
  const signs=ANCIENT_SITES.filter(p=>ancientMarkRecovered(log,p.site));
  const era=r.era==='E1'?'E3':r.era==='E3'?'E4':null,why=era?dutyEraBlock(r,rights,era):'';
  const gifts=EARTH_GIFT_IDS.filter(id=>earthWarriorGiftStatus(j,id)==='available');
  const left=earthArgosRemainingGear(j.argos.report);
  function choose(id?:string){pick(id);check('');}
  function start(free=false){
    if(free&&f.resumeFlight&&pending!=='replace'){check('replace');return;}
    game.earthPlan(active?'resume':{kind:'begin',id:c.id,...(c.id===prideId?{window}:{})},free);
  }
  return <div className={css.split+' '+s.shell} data-earth-book="contracts">
    <div className={css.list+' '+s.index}>
      <div className={s.filters}>
        <input aria-label="Trouver une piste" placeholder="Nom, lieu ou code" value={query} maxLength={70} onChange={e=>{search(e.target.value);choose();}}/>
        <select aria-label="Région" value={region} onChange={e=>{focus(e.target.value);choose();}}>
          <option value="">21 régions</option>{earthAreas.map(a=><option key={a.region}>{a.region}</option>)}
        </select>
        <select aria-label="Nature" value={filter} onChange={e=>{show(e.target.value as typeof filter);choose();}}>
          {groups.map(x=><option key={x}>{x}</option>)}
        </select>
      </div>
      {f.dutyId&&<button className={s.resume} onClick={()=>{focus('');show('Toutes');search('');choose(f.dutyId);}}>◎ Piste engagée</button>}
      <div className={s.list}>
        {entries.map(t=><button key={t.c.id} aria-pressed={t===item} data-duty-pick={t.c.id} onClick={()=>choose(t.c.id)}>
          <span>{t.done?'✓':t.active?'◎':t.reason?'·':'◇'}</span>
          <div>{t.c.title}<small>{t.c.region} · {t.code}</small></div>
        </button>)}
        {!entries.length&&<p>Aucune piste pour ce filtre.</p>}
      </div>
    </div>
    <div className={css.page+' '+s.page} key={c?.id??'-'}>
      <div className={s.status}>
        <small>{rights.label}　/　{r.era}</small>
        <span>Indice {j.indice} / 100</span>
        <span>{ready.length} ouvertes</span>
        <span>{all.filter(x=>x.done).length} / {all.length} scellées</span>
      </div>
      {item&&<article>
        <div className={css.heading}>
          <small>{c.region}　·　{c.id}　·　{kind[c.rank]}{c.era?' / '+c.era:''}</small>
          <h2>{c.title}</h2>
          <code>{area.lat.toFixed(5)}°　{area.lon.toFixed(5)}°　/　{c.goals.length} gestes</code>
        </div>
        <p>{c.briefing.split('Parcours de chasse adapté')[0]}</p>
        {c.id===prideId&&!done&&!active&&<select aria-label="Fenêtre de départ" value={window} onChange={e=>slot(e.target.value as typeof window)}>
          <option value="dusk">Crépuscule · Gué ouvert</option><option value="night">Nuit · Levée</option>
        </select>}
        {done?<strong>{trophy?.title??log[c.id]?.hunt?.lastEvent??'Débrief consigné'}{trophy?.contested?' · Prise contestée':''}</strong>:
          block?<strong>{block}</strong>:<div className={s.launch}>
            <button className={base.primary} data-duty-start={c.id} onClick={()=>start()}>
              {active?'Reprendre la piste':flight?flight.onFoot?'Suivre la piste':'Marquer la piste':
                f.s.phase==='space'||f.s.phase==='orbit'?'Viser depuis l’orbite':'Préparer le départ au hangar'}　↗
            </button>
            {!flight&&f.s.phase!=='space'&&<button data-duty-fly={c.id} onClick={()=>start(true)}>{pending==='replace'?'Confirmer le remplacement':'Survol libre'}</button>}
            {pending==='replace'&&<small>Ce survol remplacera le vol libre enregistré. Le départ au hangar le conserve.</small>}
          </div>}
        {active&&!j.argos.operation&&<button className={css.cancel} data-duty-cancel="" onClick={()=>{
          if(pending==='withdraw')game.earthPlan({kind:'withdraw'});else check('withdraw');
        }}>{pending==='withdraw'?'Confirmer le repli sans prise':'Se replier'}</button>}
        <div className={s.map}><EarthStrip c={c} v={done?log[c.id]:active?j.active?.view:undefined}/></div>
        <small>5 m entre repères　·　◇ geste　○ sortie　△ vigilance</small>
        <ol>{c.goals.map(q=><li key={q.id}>{q.label}　<small>{c.lanes[q.at.lane]}</small></li>)}</ol>
        <p className={css.note}>Posez-vous près du signal. À pied, suivez la piste case par case. Les touches 1 à 9 correspondent aux gestes disponibles. Rejoignez une sortie, puis remontez à bord pour déposer le relevé.</p>
        {c.hunt&&<details><summary>Conduite du duel</summary><p>{c.hunt.rule}</p>
          <p>Parez une charge, feintez une garde, esquivez le danger ou coupez la fuite. Pendant l’ouverture, faites face à la cible et portez le coup à portée.</p></details>}
      </article>}
      <details data-duty-chronicle="">
        <summary>Chronique terrestre　/　{r.era}</summary>
        <p>Les épreuves de reconnaissance 06C, 12C et 18C ouvrent les rangs du registre SPEE. Une ellipse engage cette chronique pour les prochains départs. Le relief et l’imagerie restent ceux du jeu actuel.</p>
        {era&&(why?<strong>{why}</strong>:<button data-duty-era={era} disabled={!!f.register.trip||locked} onClick={()=>{
          if(pending===era){check('');game.earthPlan({kind:'era',era});}else check(era);
        }}>{pending===era?'Confirmer cette ellipse définitive':'Passer à l’époque '+era}</button>)}
        {gifts.map(k=><p key={k}>{EARTH_WARRIOR_GIFTS[k].name} · Gage disponible</p>)}
        {j.miraGift&&<p>Gage remis · {EARTH_WARRIOR_GIFTS[j.miraGift].name}</p>}
      </details>
      <details><summary>Prises　/　{trophies.length}　·　Marques　{signs.length} / {ANCIENT_MARK_COUNT}　·　Patient　{pages.length} / {PATIENT_PAGES.length}</summary>
        {trophies.map(t=><p key={t.id}>{t.region} · {t.title}{t.contested?' · Contestée':''}</p>)}
        {pages.map(p=><p key={p.id}>{p.title}</p>)}
        {j.yakutiaMineInfested&&<p>La ruche s’est répandue dans la mine voisine.</p>}
      </details>
      {j.argos.report&&<div className={css.card}>
        <b>ARGOS · Dette d’honneur {j.argos.honorLoss}</b>
        {left.length>0&&<><p>Consigne · {left.map(k=>ARGOS_LOCKERS[k]).join(' · ')}</p>
          <button disabled={!!f.dutyId||!!f.register.trip||locked} onClick={()=>game.earthPlan({kind:'recover'})}>Revenir chercher le matériel</button></>}
      </div>}
    </div>
  </div>;
}
