import { AU, BODIES, BODY, transfer, type SolarBody } from './solar';
import type { Expedition, Frame } from './Expedition';
import { SOLID_IDS } from './worlds';
import css from './SpeeMode.module.css';

export const utc=(jd:number)=>new Date(Math.round((jd-2440587.5)*86400000)).toISOString().slice(0,16);
const number=(n:number,digits=1)=>n.toLocaleString('fr-FR',{maximumFractionDigits:digits});
const distance=(n:number)=>n>=AU*.1 ? number(n/AU,4)+' UA' : n>1e3?number(n/1000)+' km':number(n)+' m';
const bodyTypes={star:'Étoile',planet:'Planète',dwarf:'Planète naine',moon:'Satellite naturel'};
const groups=['star','planet','dwarf','moon'] as const;
function options() {
  return groups.map(kind=><optgroup key={kind} label={bodyTypes[kind]}>
    {BODIES.filter(b=>b.kind===kind).map(b=><option key={b.id} value={b.id}>{b.name}{b.kind==='moon'?' · '+BODY[b.parent!].name:''}</option>)}
  </optgroup>);
}
function Properties({body,game,solar}:{body:SolarBody;game:Expedition;solar:NonNullable<Frame['solar']>}) {
  const {jd,from}=solar;
  const route=transfer(from,body.id,jd);
  const satellites=BODIES.filter(b=>b.parent===body.id&&b.kind==='moon');
  return <>
    <dl className={css.metrics}>
      <dt>Diamètre moyen</dt><dd>{distance(2*body.radius)}</dd>
      <dt>Gravité</dt><dd>{number(body.gravity,3)} m/s²</dd>
      {body.parent&&<><dt>Période orbitale</dt><dd>{number(body.periodDays,2)} j</dd></>}
      <dt>Rotation</dt><dd>{number(Math.abs(body.rotationHours),2)} h{body.rotationHours<0?' ↺':''}</dd>
    </dl>
    {satellites.length>0&&<div className={css.chips}>{satellites.map(b=>
      <button key={b.id} onClick={()=>game.planet(b.id)}>{b.name}</button>)}</div>}
    {body.id==='earth'&&<>
      <div className={css.chips}>{[['earth','Terre'],['station','Station'],['clan-ship','Clan Ship'],['geo-relay','Relais']].map(([id,label])=>
        <button key={id} onClick={()=>game.planet(id)}>{label}</button>)}</div>
      <small>{solar.orbiter??'Orbites terrestres'} · Simulation</small>
    </>}
    <details className={css.details}><summary>Orbite et propriétés</summary>
      <dl className={css.metrics}>
        <dt>Masse</dt><dd>{body.mass.toExponential(4)} kg</dd>
        <dt>Obliquité</dt><dd>{number(body.tilt,3)}°</dd>
        {body.parent&&<>
          <dt>Demi-grand axe</dt><dd>{distance(body.distance)}</dd>
          <dt>Excentricité</dt><dd>{number(body.eccentricity,5)}</dd>
          <dt>Inclinaison</dt><dd>{number(body.inclination,3)}°</dd>
        </>}
      </dl>
      {body.note&&<small>{body.note}</small>}
      {body.parent&&<button onClick={()=>game.planet(body.parent!)}>Voir {BODY[body.parent].name}</button>}
    </details>
    <details className={css.details}>
      <summary>Trajet depuis {BODY[from].name} · {distance(route.distance)}</summary>
    <div className={css.origin}><label htmlFor="spee-origin">Depuis</label>
      <select id="spee-origin" value={from} onChange={e=>{game.reference(e.target.value);e.target.blur();}}>{options()}</select>
    </div>
    <dl className={css.metrics}>

      <dt>Temps lumière</dt><dd>{number(route.lightSeconds,2)} s</dd>
      {route.occluder&&<><dt>Occultation</dt><dd>{BODY[route.occluder].name}</dd></>}
      {!!route.days&&route.deltaV!==null&&<>
        <dt>Transfert idéal</dt><dd>{number(route.days)} j</dd>
        <dt>Δv coplanaire</dt><dd>{number(route.deltaV/1000,3)} km/s</dd>
      </>}
    </dl>
    {route.days!==null&&route.days>0&&<small>Hohmann théorique, hors attente et échappement.</small>}
    </details>
  </>;
}

export default function SolarPanel({game,f}:{game:Expedition;f:Frame}) {
  const solar=f.solar!;
  const {id,jd,speed}=solar;
  const body=id?BODY[id]:null;
  return <>
    <section key={id??'system'} className={css.planner+' '+css.solar} aria-label="Exploration du système solaire">
      <div className={css.eyebrow}>{body?bodyTypes[body.kind]:'Voie lactée'} <i/> {body?.parent?BODY[body.parent].name:'Sol'}</div>
      <h1>{body?.name??'Système solaire'}</h1>
      <div className={css.scale}>{solar.close?'Inspection 3D':'Carte orbitale'} · J2000</div>
      <select aria-label="Astre à explorer" value={id??'home'} onChange={e=>{game.planet(e.target.value);e.target.blur();}}>
        <option value="home">Vue d’ensemble</option>{options()}
      </select>
      {body&&f.canSwitch&&f.s.phase!=='orbit'&&<button className={css.primary} data-spee-plot={body.id} onClick={()=>game.plot(body.id)}>
        Piloter vers {body.name}<span>›</span></button>}
      {body&&(id==='earth'||SOLID_IDS.includes(body.id)?f.canSwitch?
        <button className={css.secondary} data-spee-world={body.id} onClick={()=>game.prepare(body.id)}>Préparer une mission<span>›</span></button>:
        <small>Choix de la destination disponible au retour sur Terre.</small>:
        <small>Observation en orbite · Aucune surface accessible</small>)}
      {body?<Properties body={body} solar={solar} game={game}/>:<>
        <p>8 planètes, 5 planètes naines et 21 lunes. Sélectionne un astre pour t’en approcher.</p>
        <div className={css.chips}>{BODIES.filter(b=>b.kind==='planet'||b.kind==='star'||b.id==='moon').map(b=>
          <button key={b.id} onClick={()=>game.planet(b.id)}>{b.name}</button>)}</div>
      </>}
      <div className={css.clock}>
        <div className={css.siteHeading}><label htmlFor="spee-utc">Simulation UTC</label>
          <button onClick={()=>game.preview()}>Heure de mission</button></div>
        <input id="spee-utc" type="datetime-local" value={utc(jd)} min="2000-01-01T00:00" max="2049-12-31T23:59"
          onChange={e=>game.preview(new Date(e.target.value+'Z'))}/>
        <div className={css.chips}>{[[-1,'−1 j/s'],[0,'Pause temps'],[1,'1 j/s'],[30,'30 j/s']].map(([value,label])=>
          <button key={value} aria-pressed={speed===value} onClick={()=>game.setSpeed(Number(value))}>{label}</button>)}</div>
        {f.canPlan&&Math.abs(jd-f.jd)>.00001&&<button className={css.secondary} onClick={()=>game.schedule()}>{f.id==='earth'?'Appliquer à la mission terrestre':'Appliquer à la mission'}</button>}
      </div>
      <button className={css.secondary} onClick={()=>game.system(false)}><kbd>E</kbd>{f.id==='earth'?'Retour à la Terre':'Retour au globe · '+BODY[f.id].name}</button>
    </section>
    <div className={css.zoom}>
      <button aria-label="Rapprocher" onClick={()=>game.zoom(.5)}>+</button>
      <button aria-label="Éloigner" onClick={()=>game.zoom(2)}>−</button>
      <button aria-label="Vue d’ensemble du système" onClick={()=>game.planet('home')}>◎</button>
    </div>
    <footer className={css.orbitFooter}>
      <div><small>Échelle au centre</small><strong>{distance(solar.scale)}/px</strong></div>
      <span>Distances physiques · Repères agrandis · Orbites approchées</span>
      <small>NASA / JPL</small>
    </footer>
  </>;
}
