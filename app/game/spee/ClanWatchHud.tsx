import {useState} from 'react';
import type {Expedition,Frame} from './Expedition';
import {newWatch,places,proofName,shiftHint,stops,type Stop} from './clanWatch';
import {availableCharge,newLife,routing,wingGravity,dutyText,fullSuit} from './shipLife';
import {canReachShip,crewName,readyPatient,wardSeconds,workName,workStage,yardSeconds} from './shipService';
import {panelChecked,panels} from './hullPanels';
import {CLAN_SHIP,partName,shipParts} from './starDamage';
import {mains,wrists} from './exoArsenal';
import {casters,rangeds} from './exoLaunchers';
import css from './ClanWatchHud.module.css';

const stock=(n:number,name:string)=>n+' '+name+(n>1?'s':'');
const route:Stop[]=['quarters','hold','vivarium','medical','forge','armory','archives','engine','lock','caisson','circle','bridge','trophies','gate'];

export function ClanWatchHud({f,game,reportName}:{f:Frame;game:Expedition;reportName:(key:string)=>string}){
  const [map,show]=useState(false);
  if(!f.aboard)return null;
  const {goal,at,options,notice,arms,damage}=f.aboard;
  const {player,watch}=f.s,w=watch??newWatch(),bins=w.bins;
  const h=f.s.shipLife??newLife(),status=routing(f.s);
  const gravity=wingGravity(f.s);
  const job=h.yard?.job,last=h.yard?.last,patient=h.ward?.patient,wait=readyPatient(h);
  const underway=job&&(h.job!==null?'Attente · forge occupée':!h.patches?'Attente · renfort requis':
    !canReachShip(f.s,job.ship)?'Attente · navette absente':workStage(job.elapsed));
  const scans=panels.filter((_,i)=>panelChecked(h,i)).length;
  const receipts=f.s.space?.charts?.freight?.delivered??[];
  const dist=(k:Stop)=>Math.ceil(Math.hypot(stops[k].x-player.x,stops[k].z-player.z));
  const hint=w.shift==='fitted'&&!w.marks.includes('watch')?'Présente la bague au cercle du retour.':shiftHint[w.shift];
  return <section className={css.deck} aria-label="Vie du bord">
    {goal?<button className={css.toggle} data-deck-going={goal} onClick={()=>game.guideDeck(null)}>
      {places[goal]} · {dist(goal)} m <span>Arrêter ×</span></button>:
      <button className={css.toggle} data-deck-map aria-expanded={map} onClick={()=>show(!map)}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <path d="M12 2v20M3 9h18M3 6v6m18-6v6M5 18l7 4 7-4M7 5l5-3 5 3"/></svg>
        Plan du bord <span>{map?'Fermer ×':'›'}</span>
      </button>}
    {status&&!goal&&<small className={css.flight} data-deck-flight>{status} · {Math.floor(availableCharge(f.s.space))} %</small>}
    {gravity!==undefined&&!goal&&<small className={css.flight} data-deck-gravity={gravity}>Gravité {gravity.toLocaleString('fr')} g · {player.y.toFixed(2)} m · Espace ↑ C ↓</small>}
    {map?<div className={css.body}>
      <strong>Guidage à pied</strong><small>Reprends la main en marchant ou en tournant la caméra.</small>
      <div className={css.grid}>{route.map(k=><button key={k} data-deck-route={k} onClick={()=>{show(false);game.guideDeck(k);}}>
        {places[k]} <small>{dist(k)} m</small>
      </button>)}</div>
      <p>{f.s.underway?'Retourne à la passerelle pour reprendre le pilotage.':hint}</p>
      <strong>Registre · {w.marks.length}</strong>
      {[...w.marks].reverse().map(k=><small key={k}>{proofName(k)}</small>)}
    </div>:!goal&&at?<div className={css.body} data-deck-near={at}>
      <strong>{places[at]}</strong>
      {at==='vivarium'?<>
        <small>{f.s.bay?.residents.length??0} / 6 enclos · {f.s.bay?.wins??0} tournois gagnés</small>
        <button data-deck-vivarium onClick={()=>game.huntBook('vivarium')}>Soins et lice · E</button>
      </>:at==='circle'?<small>Registre · {w.marks.length} {w.pending?' · '+proofName(w.pending.id):''}</small>:
        <small>{stock(bins.plate,'plaque')} · {stock(bins.aid,'soin')} · {stock(bins.cell,'cellule')}</small>}
      {notice?<p role="status">{notice}</p>:!['vivarium','armory','archives','engine','lock','caisson'].includes(at)&&<small>{hint}</small>}
      {arms&&([['main','Arme tenue',mains],['wrist','Poignets',wrists],['caster','Épaule',casters],['ranged','À distance',rangeds]] as const).map(([slot,name,list])=>
        <label key={slot}>{name}<select data-deck-arm={slot} value={arms[slot]} onChange={e=>game.arm(slot,e.currentTarget.value)}>
          {list.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
        </select></label>)}
      {job&&['engine','hold','quarters','forge','archives'].includes(at)&&<section className={css.order} data-crew-work="">
        <strong>{workName(job)}</strong>
        <span>{underway} · {Math.ceil(yardSeconds-job.elapsed)} s</span>
        <progress value={job.elapsed} max={yardSeconds} aria-label="Réparation par la relève"/>
      </section>}
      {(at==='medical'||at==='forge')&&<button data-deck-clinic onClick={()=>game.huntBook('clinic')}>
        {at==='medical'?'Examiner mes blessures':'Ajuster ma tenue'}</button>}
      {at==='medical'&&<>
        {patient?<section className={css.order} data-crew-care="">
          <strong>{crewName(patient.side)}</strong>
          <span>Soins · {Math.ceil(wardSeconds-patient.elapsed)} s</span>
          <progress value={patient.elapsed} max={wardSeconds} aria-label="Soins du bord"/>
        </section>:wait?<small>{crewName(wait)} attend sur la couchette.</small>:null}
        <small>{h.ward?.fit===3?'Deux renforts de quart · repos de l’équipe réduit de moitié.':
          'Rétablis les deux personnes ramenées des rails pour renforcer la relève.'}</small>
      </>}
      {(at==='engine'||at==='archives')&&<>
        {last&&<small data-crew-last="">{workName(last)} · {last.before} → {last.after} %</small>}
        {h.yard?.rest?<small>Relève au repos · {Math.ceil(h.yard.rest)} s</small>:null}
        <details className={css.parts} data-hull-report="">
          <summary>État des coques · {scans} / 7 diagnostics</summary>
          {[CLAN_SHIP,f.s.manifest.hull].map(id=><div key={id}>
            <strong>{id===CLAN_SHIP?'Vaisseau-mère':'Navette'}</strong>
            {shipParts.map(k=>{
              const hp=f.s.shipDamage?.ships[id]?.[k]??100;
              return <div key={k} className={css.part} data-hp={hp}>
                <span>{partName(k)}</span>
                <meter aria-label={partName(k)} min={0} max={100} low={25} high={60} optimum={100} value={hp}/>
                <b>{hp} %</b>
              </div>;
            })}
          </div>)}
          <small>Un renfort est consommé à la pose. Le vaisseau-mère retrouve 60 % avant diagnostic. Vérifie la prise en sortie pour rétablir les 100 %.</small>
        </details>
      </>}
      {at==='archives'&&<>
        <strong>Rapports · {f.s.reports.length}</strong>
        {f.s.reports.map(k=><small key={k}>{reportName(k)}</small>)}
        <strong>Livraisons · {receipts.length}</strong>
        {receipts.map(k=><small key={k}>{proofName('cargo:'+k)}</small>)}
        <strong>Cérémonies · {w.marks.length}</strong>
        {w.marks.map(k=><small key={k}>{proofName(k)}</small>)}
        {!f.s.reports.length&&!receipts.length&&!w.marks.length&&<small>Dépose un rapport au hangar, livre une cargaison ou participe au cercle du retour.</small>}
      </>}
      {(at==='engine'||at==='caisson')&&<>
        <small>Renforts · {h.patches} / 3 · {stock(h.repairs,'réparation')}</small>
        <small>{h.seal?'Joint posé · retour en 4 s':'Joint à poser dans le caisson extérieur'}{damage?' · Avarie · '+damage:''}</small>
      </>}
      {(at==='archives'||at==='caisson'||at==='engine')&&<>
        <small data-deck-rescues>Secours · Bâbord {(h.recovered??0)&1?'à bord':'sur rail'} · Tribord {(h.recovered??0)&2?'à bord':'sur rail'}</small>
        <small>Prises contrôlées · {[1,2,4,8].filter(n=>(h.flanks??0)&n).length} / 4 · Réserve {fullSuit(h)} s</small>
        {at==='caisson'&&<small>À la trappe, J passe sur la grande longe. G ou F rejoint le secouriste. Deux prises contrôlées du même côté donnent 15 s d’air en plus à la prochaine sortie.</small>}
      </>}
      {at==='quarters'&&<small>La relève prélève sur le fret libre pour maintenir deux plaques, un soin et une cellule. Elle prépare un renfort si la réserve est vide et garde une plaque pour le quart.</small>}
      {['engine','quarters','hold'].includes(at)&&<small data-deck-duty>{dutyText(h,f.s.time)} · {stock(h.crew?.deliveries??0,'tâche')}</small>}
      {at==='engine'&&<small>{h.aligned===7?'Trois relais alignés · fabrication en 10 s':'Aligne les trois relais de coque pour accélérer la fabrication.'}</small>}
      {at==='lock'&&<small data-pressure={h.pressure}>{h.cycle?'Deux portes verrouillées':h.pressure?'Porte intérieure ouverte':'Porte extérieure ouverte'} · {Math.round(h.pressure*100)} %</small>}
      {at==='circle'&&!options.length&&<small>Apporte la bague du quart, un rapport achevé, un reçu de fret ou une prise admissible déjà accrochée.</small>}
      {w.pending?.replay&&at==='circle'&&<small>Souvenir · La relecture ne change ni l’honneur ni le propriétaire.</small>}
      {at==='engine'&&h.yard?.level&&h.yard.level!=='manual'&&<small>La relève prélève un renfort par pièce. Les avaries graves passent en premier.</small>}
      {options.map(o=><button key={o.id??o.action} data-deck-action={o.action} data-deck-order={o.action==='commission'?o.id:undefined} disabled={o.disabled}
        onClick={e=>{if(e.detail)e.currentTarget.blur();game.aboard(o.action,o.id);}}>{o.title}</button>)}
      {at==='forge'&&options.some(o=>o.action==='orbital')&&<small>Ce module équipe la coque actuelle pour ce chasseur. En vol terrestre, 4 prépare un tir unique. H rappelle le treuil après l’impact.</small>}
      {at==='forge'&&<button onClick={()=>game.equipment()}>Ouvrir l’atelier</button>}
    </div>:notice?<p role="status">{notice}</p>:null}
  </section>;
}
