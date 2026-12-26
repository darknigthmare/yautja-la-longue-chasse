import type {ReactNode} from 'react';
import {capacity,fieldKit,limits,names,supplies,total} from './fieldKit';
import {portBoard,commodity,holdLimit} from './portMarket';
import {freightDesk} from './freight';
import {starInfo} from './starflight';
import type {SpaceLog} from './space';
import {cartPhase,loadTime,nearService,stopPosition,stops,terminals,type StationAction} from './stationInterior';
import css from './StationInteriorHud.module.css';

const phases={traffic:'Voie active',approach:'En route vers le stock',loading:'Chargement',delivery:'En livraison',ready:'Caisse à quai'};
const signals={depart:'Départ',yield:'Évitement',escort:'Escorte',patrol:'Patrouille'};
const range=(m:number)=>m<1000?Math.round(m)+' m':(m/1000).toFixed(1)+' km';

export function StationInteriorHud({log,pad,onAction}:{
  log:SpaceLog;pad:ReactNode;onAction:(action:StationAction)=>void;
}){
  const s=log.interior,f=log.interstellar;
  if(!s||!f)return null;
  const board=s.panel==='market'?portBoard(log):undefined;
  const {system,target,traffic}=starInfo(f),kit=fieldKit(),stock=kit.snapshot();
  const near=s.guide?null:nearService(s),phase=cartPhase(s);
  const desk=s.panel==='cargo'&&!s.order?freightDesk(log):undefined,bill=desk?.load??desk?.offer;
  const used=total(stock.bag),space=capacity(stock),canBuy=stock.ore>0&&used<space;
  const button=(action:StationAction,title:ReactNode,disabled=false)=>
    <button data-station-action={action} disabled={disabled}
      onClick={e=>{e.currentTarget.blur();onAction(action);}}>{title}</button>;
  const freight=<span data-ready={phase==='ready'}>
    {s.order&&names[s.order]+' · '}{phases[phase]}
    {phase==='loading'&&' '+Math.floor(s.loading/loadTime*100)+' %'}
  </span>;
  return <div data-station-interior={s.station} data-station-near={near??''} data-station-cart={phase}>
    <div className={css.identity}>
      <small>{system.name} · À quai</small>
      <strong>{target.name}</strong>
      <small>{freight}</small>
    </div>
    {!s.panel?<>
      <nav className={css.routes} aria-label="Guidage à pied">
        {terminals.map(key=>{
          const p=stopPosition(s,key),dx=p.x-s.x,dz=p.z-s.z;
          const angle=Math.atan2(dx,-dz)-s.yaw;
          return <div key={key} data-active={s.guide?s.target===key:near===key}>
            {button(key,<><span aria-hidden style={{transform:'rotate('+angle+'rad)'}}>{near===key?'•':'↑'}</span>
              {stops[key]}<small>{range(Math.hypot(dx,dz))}</small></>)}
          </div>;
        })}
      </nav>
      <div className={css.commands}>
        {button('view',<><kbd>V</kbd>{s.third?'Vue subjective':'Vue externe'}</>)}
        {button('guide',<><kbd>R</kbd>{s.guide?'Arrêter':'Guider'}</>)}
      </div>
      {(near||s.guide)&&<div className={css.use}>
        {near?button('interact',<><kbd>E</kbd>{near==='home'?'Remonter à bord':stops[near]}</>):
          <small>Vers {stops[s.target]}</small>}
        {near==='home'&&s.order&&<small>Retour à bord · commande annulée sans frais</small>}
      </div>}
      {pad}
    </>:<section className={css.panel} data-station-panel={s.panel} aria-label={stops[s.panel]}>
      <div className={css.heading}>
        <strong>{stops[s.panel]}</strong>{button('back',<><kbd>X</kbd>Fermer</>)}
      </div>
      {s.panel==='scope'?<>
        <p>{target.summary}</p>
        <small>Trafic à proximité · {traffic.length}</small>
        {traffic.map(t=><div key={t.id} className={css.line}>
          <b>{t.label}</b><small>{signals[t.state]} · {range(t.range)}</small>
        </div>)}
      </>:<>
        <small>Sac {used}/{space} · Minerai {stock.ore}/{limits.ore} · Cellules {stock.cells}/{limits.cells}</small>
        {s.panel==='market'?<>
          <p>Échanger deux unités du sac contre un minerai.</p>
          {supplies.map(k=><div className={css.line} key={k}>
            <b>{names[k]} × {stock.bag[k]}</b>
            {button('sell-'+k as StationAction,'Céder 2',stock.bag[k]<2||stock.ore>=limits.ore||stock.market[k]>limits.market-2)}
          </div>)}
          {button('refine','3 minerais → 1 cellule de saut',stock.ore<3||stock.cells>=limits.cells)}
          {board&&<div className={css.bill} data-exchange={board.credit} data-hold={board.used}>
            <strong>Marché de {board.port.port}</strong>
            <small>{board.credit} crédits · Soute {board.used} / {holdLimit} · Stocks toutes les 2 min</small>
            {board.lines.map(q=><div key={q.k} className={css.trade}>
              <b>{commodity[q.k]} · {q.n} en stock {q.rate===2?'↑':q.rate<0?'↓':'·'} · {q.own} à bord</b>
              <div>{button('acquire-'+q.k as StationAction,'Acheter · '+q.ask,!q.buy)}
                {button('deliver-'+q.k as StationAction,'Vendre · '+q.bid,!q.sell)}</div>
              {q.best>q.bid&&<small>Reprise à {q.best} · {q.buyer.name}</small>}
            </div>)}
            <small>Les réserves du clan acceptent les lots en soute au retour. Un envoi scellé livré rapporte aussi un crédit par unité.</small>
          </div>}
        </>:s.order?<>
          <div className={css.line}>{freight}</div>
          <p>Le chariot livre au marquage ambre. Le retrait coûte un minerai.</p>
          {button('collect','Retirer la caisse',phase!=='ready'||!canBuy||!stock.market[s.order])}
          {button('cancel','Annuler la commande')}
        </>:<>
          {desk&&<div className={css.bill} data-shipment={desk.load?'loaded':desk.offer?'offer':'closed'}>
            <small>Fret interstellaire · {desk.received} unités reçues</small>
            {bill?<>
              <b>{bill.count} {bill.item} · {bill.target.port}</b>
              <span>{bill.from} → {bill.target.name} · +{bill.count} crédits et 1 bon de recharge de 25 %</span>
              {desk.offer?button('seal','Charger la caisse scellée'):
               desk.arrival?button('unload','Livrer et prendre le bon'):
               desk.home?button('return-load','Restituer et annuler'):<small>À bord · Y pour choisir le système en vol</small>}
            </>:<span>Aucune expédition en attente</span>}
          </div>}
          <p>Commander une unité. Un minerai au retrait.</p>
          {supplies.map(k=><div className={css.line} key={k}>
            <b>{names[k]} <small>· {stock.market[k]} en stock</small></b>
            {button('order-'+k as StationAction,'Commander',!canBuy||!stock.market[k])}
          </div>)}
        </>}
        {s.panel==='cargo'&&!canBuy&&<small>{!stock.ore?'Un minerai requis · voir le comptoir.':'Sac plein · libérer une place.'}</small>}
        {kit.warning&&<small role="alert">{kit.warning}</small>}
      </>}
    </section>}
  </div>;
}
