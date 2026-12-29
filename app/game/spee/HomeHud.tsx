'use client';
import type {Street} from './CivicSession';
import type {HomeReadout} from './exoHomeSession';
import base from './ReserveHud.module.css';
import css from './ArenaHud.module.css';
import sheet from './CivicPanel.module.css';

const metres = (m: number) => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
/** In the first city: where you stand, what this door offers, what was just said, and the way to the next doors. */
export function HomePanel({r,act,street,guide,load}:{r:HomeReadout;load?:()=>void;act:()=>void;street?:Street;guide?:()=>void}){
  const depot=street?.depot;
  if(depot)return <div className={sheet.trek} data-home="depot">
    <div><small>{depot.job}</small><strong>{depot.name}</strong></div>
    <p>{depot.blocked?'Déplace ton vaisseau pour dégager l’aire.':depot.ready?'Ta machine est prête. Suis les trois balises dans l’ordre.':
      <><b className={base.arrow} style={{transform:'rotate('+depot.turn+'rad)'}} aria-hidden>↑</b> Approche à pied · {metres(depot.distance)}</>}</p>
    <nav>
      {depot.ready&&<button className={css.ask} data-home-act data-local="deposit" onClick={act}><kbd>E</kbd> Monter</button>}
      <button className={css.ask} data-civic-guide onClick={guide}><kbd>P</kbd> Territoires</button>
    </nav>
  </div>;
  const bike=street?.machine;
  if(bike)return <div className={sheet.trek} data-home="speeder">
    <div><small>Chaussée des Racines</small><strong>Hunter Speeder</strong></div>
    <p>{bike.done?'Convoi terminé':bike.goods==='sensor'?'Capteur de crue':bike.goods==='record'?'Relevé scellé':'Coffre libre'} · {metres(bike.odometer)}</p>
    <p role="status">{bike.hint}</p>
    <nav aria-label="Commandes du Speeder">
      {bike.action&&<button className={css.ask} data-home-act data-local="speeder" onClick={act}><kbd>E</kbd> {bike.action}</button>}
      {bike.cargo&&<button className={css.ask} data-cargo={bike.goods??'empty'} onClick={load}><kbd>Espace</kbd> {bike.cargo}</button>}
      <button className={css.ask} data-civic-guide onClick={guide}><kbd>P</kbd> Territoires</button>
    </nav>
  </div>;
  const door=street?.here,road=street?.road;
  if(road&&(!road.central||!door&&!r.key)){
    const a=road.alert,b=road.target;
    return <div className={sheet.trek} data-home="route" data-region={road.region}>
      <div><small>{road.name}　/　{road.subtitle}</small><strong>{road.heading}</strong></div>
      {a&&<p data-danger={a.part}><strong>{a.label} · {a.sec.toFixed(1).replace('.',',')} s</strong>　{a.name}</p>}
      <p data-region-bearing><b className={base.arrow} style={{transform:'rotate('+b.turn+'rad)'}} aria-hidden>↑</b>
        {' '}{b.name} · {b.distance<10?b.distance.toFixed(1).replace('.',',')+' m':metres(b.distance)}</p>
      {(road.note||b.hint)&&<p role="status">{b.critical?b.hint:road.note??b.hint}</p>}
      <nav aria-label="Actions du territoire">{road.key&&<button className={css.ask} data-home-act data-local={road.kind} onClick={act}><kbd>E</kbd> {road.key}</button>}
      <button className={css.ask} data-civic-guide onClick={guide}><kbd>P</kbd> Territoires</button></nav>
    </div>;
  }
  const target=street?.chosen??street?.nearest[0];
  const lines=door&&(!street?.chosen||door.id===street.chosen.id)?[]:target?[target,...r.near.slice(0,1)]:r.near;
  return <div className={base.board+' '+css.board+' '+(street?sheet.plaza:'')} data-home={r.act ?? 'street'}>
    <div className={base.head}><strong>{r.place}</strong><span>Cité des clans</span></div>
    {r.said ? <p role="status" data-home-said>{r.said.who} · {r.said.text}</p> : !door && r.note && <p>{r.note}</p>}
    {(door||r.key)&&<button className={css.ask} data-home-act data-civic-door={door?.id} onClick={act}><kbd>E</kbd> {door?'Entrer · '+door.name:r.key}</button>}
    {street&&guide&&<button className={css.ask} data-civic-guide onClick={guide}><kbd>P</kbd> Plan et enquête</button>}
    {road?.central?<p data-region-bearing><b className={base.arrow} style={{transform:'rotate('+road.target.turn+'rad)'}} aria-hidden>↑</b>
      {' '}{road.name} · {metres(road.target.distance)}</p>:lines.map(n => <p key={n.id} data-home-way={n.id}><b className={base.arrow} style={{transform: `rotate(${n.turn}rad)`}} aria-hidden="true">↑</b> {n===target?(street?.chosen?'◆ ':'Porte · '):''}{n.name} · {metres(n.distance)}</p>)}
  </div>;
}
