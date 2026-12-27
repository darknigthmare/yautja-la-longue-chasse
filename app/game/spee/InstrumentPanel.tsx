import {useState} from 'react';
import {VERDANT} from './geo';
import {VIADUCT,RIVIERA,stops,checked} from './places';
import {herdStats,wildlifeNotes} from './wildlife';
import {BODY} from './solar';
import {surfaceSun} from './worlds';
import {utc} from './SolarPanel';
import {weather, type Weather} from './weather';
import {fieldLog} from './fieldLog';
import {modes} from './fieldCamera';
import type {Expedition,Frame} from './Expedition';
import css from './SpeeMode.module.css';

type View={f:Frame;game:Expedition};
const options={auto:'Adaptatif',eco:'Économie',high:'Haute définition'};
const format=(v:number)=>Math.round(v).toLocaleString('fr-FR');
const temp=(w:Weather)=>Math.round(w.temperature-273.15)+' °C';
const wind=(w:Weather)=>Math.round(Math.hypot(w.windX,w.windZ)*3.6)+' km/h';
const directions=['N','NE','E','SE','S','SO','O','NO'];

export function Icon({id}:{id:'camera'|'system'|'sound'|'mute'|'menu'|'next'|'play'|'pause'|'marker'|'book'}) {
  const paths={
    camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    system:'M19 11a7 7 0 1 0-7 8 7 7 0 0 0 7-8 M6 12C-6 23 9 18 15 14S28 3 17 7',
    sound:'M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6M19 6q6 6 0 12',
    mute:'M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5',
    menu:'M4 6h16M4 12h16M4 18h16',next:'M4 12h16m-6-6 6 6-6 6',play:'M7 4l12 8-12 8z',
    pause:'M8 5v14M16 5v14',marker:'M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M12 1v6m0 10v6M1 12h6m10 0h6',
    book:'M4 3h15v18H4z M8 3v18m3-13h5m-5 4h4',
  };
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[id]}/></svg>;
}

function WeatherIcon({w,day}:{w:Weather;day:boolean}) {
  const rain=w.kind==='storm'||w.kind==='rain'||w.kind==='snow';
  return <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {w.kind==='clear'?day?<><circle cx="12" cy="12" r="5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></>:<path d="M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z"/>:
      w.kind==='dust'||w.kind==='haze'?<path d="M3 6h12a2 2 0 1 0-2-2M1 11h18a2 2 0 1 0-2-2M5 16h10a2 2 0 1 1-2 2"/>:
      <><path d="M7 15a4 4 0 1 1 0-8 5.2 5.2 0 0 1 10 2 3 3 0 0 1 1 6Z"/>
        {rain&&<path d={w.kind==='storm'?'M12 15l-2 4h4l-2 4':'M8 18l-1 2m5-2-1 2m5-2-1 2'}/>}</>}
  </svg>;
}
export function Forecast({game,f}:{game:Expedition;f:Frame}) {
  const [open,setOpen]=useState(false);
  if(f.spec.vacuum) return null;
  const w=f.conditions;
  return <div className={css.forecast}>
    <button aria-expanded={open} aria-label="Prévisions locales" onClick={()=>setOpen(!open)}>
      <WeatherIcon w={w} day={f.daylight}/><span>{w.name}</span><b>{temp(w)}</b>
      <span className={css.windArrow} style={{transform:'rotate('+Math.atan2(w.windX,-w.windZ)+'rad)'}}>↑</span>
      {wind(w)}<span aria-hidden="true">{open?'−':'+'}</span>
    </button>
    {open&&<div className={css.forecastTimes}>
      <small>Départ en UTC · Conditions simulées au sol</small>
      {[0,1,3,6,12,24].map(offset=>{
        const jd=f.jd+offset/24,at=weather(f.site,jd);
        return <button key={offset} disabled={!offset||!f.canPlan||jd>=2469807.5}
          onClick={()=>{game.departAt(jd);setOpen(false);}}>
          <span>{offset?'+'+offset+' h':'Actuel'}</span><span>{utc(jd).slice(11)}</span>
          <WeatherIcon w={at} day={surfaceSun(f.site,jd).y>0}/>{at.name}<b>{temp(at)}</b>
        </button>;
      })}
      <small>Rafales {format(3.6*w.gust)} km/h · Visibilité {format(w.visibility)} m</small>
    </div>}
  </div>;
}

export function Logbook({game,f}:View) {
  const log=fieldLog(f.s.reports);
  const herd=herdStats(f.s);
  return <div className={css.logbook}>
    <div className={css.counters}>{log.counters.map(({label,value,total})=><div key={label}>
      <small>{label}</small><strong>{value}<em> / {total}</em></strong>
      <progress aria-label={label} value={value} max={total}/>
    </div>)}</div>
    <small>{log.sampleCount} échantillon{log.sampleCount!==1?'s':''} · {log.countTracked} piste{log.countTracked!==1?'s':''} complète{log.countTracked!==1?'s':''} · {log.withdrawals} retrait{log.withdrawals!==1?'s':''}</small>
    <div className={css.expeditions}>
      <button className={css.viaductOffer} disabled={!f.canSwitch||!!f.problem} onClick={()=>game.recommend(VIADUCT)}>
        <span>Sous le viaduc<small>Larvotto · Deux relevés puis le treuil</small></span><b>{log.levels} / 2</b>
      </button>
      <button disabled={!f.canSwitch||!!f.problem} onClick={()=>game.recommend(RIVIERA)}>
        <span>Trois escales<small>Riviera · Balises en une sortie</small></span><b>{log.regional} / 3</b>
      </button>
      <button disabled={!f.canSwitch||!!f.problem} onClick={()=>game.recommend(VERDANT)}>
        <span>Pistes croisées<small>Verdant · Identifications par indice</small></span><b>{log.matched.size} / 2</b>
      </button>
    </div>
    {(f.s.herd||f.s.wildlife)&&<details data-spee-herd={herd.total}>
      <summary>Verdant · Mémoire du troupeau</summary>
      {!!herd.total&&<p>{herd.total} individus · {herd.near} détaillés · {herd.far} simplifiés</p>}
      <p>Sorties archivées · {herd.visits} · Observations · {herd.observations} · Fuites · {herd.flights}</p>
      <p>Les deux brouteurs suivis laissent les empreintes lisibles. Les autres poursuivent leur parcours autour de la clairière.</p>
    </details>}
    {f.s.wildlife&&<details><summary>Lectures de terrain · {f.s.wildlife.evidence.length}</summary>
      {wildlifeNotes(f.s.wildlife).map(note=><p key={note}>{note}</p>)}
      {!f.s.wildlife.evidence.length&&<p>Active le pisteur avec P. Regarde une trace à moins de 7 m et analyse-la avec E.</p>}
    </details>}
    {f.canSwitch&&log.recommendations.length>0&&<details>
      <summary>Prochaines expéditions</summary>
      {log.recommendations.map(({site,goal})=><button key={site.id} data-spee-recommend={site.id} disabled={!!f.problem} onClick={()=>game.recommend(site)}>
        <span>{site.bodyId?BODY[site.bodyId].name+' · ':''}{site.name}<small>{goal}</small></span><Icon id="next"/>
      </button>)}
    </details>}
  </div>;
}
export function Preferences({game,f}:View) {
  const b=f.stats.blocks,v=f.visibility;
  const mib=(bytes:number)=>(bytes/1048576).toFixed(1).replace('.',',');
  return <details>
    <summary>Affichage et performances</summary>
    <div className={css.quality}>{modes.map(mode=>
      <button key={mode} aria-pressed={mode===f.quality} data-quality={mode} onClick={()=>game.setQuality(mode)}>{options[mode]}</button>)}
    </div>
    <p>Le mode adaptatif ajuste la résolution et le niveau de détail sur Terre selon la cadence. Le réglage est conservé dans ce navigateur.</p>
    <button aria-pressed={f.metrics} onClick={()=>game.metrics()}>Compteur de performances</button>
    {v&&<p data-spee-visibility={v.cover.mode}>
      Relief · {v.terrain.drawn} / {v.terrain.tiles} tuiles · {v.terrain.resident} anneaux en mémoire<br/>
      {v.terrain.resident>0&&<span data-spee-prefetch={v.terrain.warm}>
        Relief · RAM {mib(v.terrain.cpuBytes)} / {mib(v.terrain.cpuLimit)} Mio · VRAM {mib(v.terrain.gpuBytes)} / {mib(v.terrain.gpuLimit)} Mio<br/>
        Anticipation · {v.terrain.warm} points préparés · {v.terrain.reused} réutilisés
        {v.terrain.lead>0&&' · niveau plus fin dans '+v.terrain.lead.toLocaleString('fr-FR',{maximumFractionDigits:1})+' s'}<br/>
      </span>}
      {v.stars.stars>0&&<span data-spee-indirect={v.stars.active}>
        Étoiles · {v.stars.active?'WebGPU indirect':'WebGL'} · {v.stars.draws} calculs · {v.stars.reused} réutilisations · {mib(v.stars.bytes)} Mio<br/>
      </span>}
      {(v.surface.draws>0||v.surface.overBudget>0||v.surface.failures>0)&&<span data-spee-surface-gpu={v.surface.active}>
        Surfaces · {v.surface.active?'WebGPU indirect':'WebGL'} · {v.surface.draws} dessins · {v.surface.reused} images composées<br/>
        Lots urbains {v.surface.buildings} · Arbres {v.surface.trees} · Segments animaux {v.surface.creatures}<br/>
        Véhicules {v.surface.traffic} · Quais {v.surface.quays} · Prairie {v.surface.pasture}<br/>
        Atlas · {v.surface.imports} imports · Dernier envoi {v.surface.importMs.toLocaleString('fr-FR',{maximumFractionDigits:2})} ms<br/>
        Lots hors budget · {v.surface.overBudget} · Erreurs {v.surface.failures}<br/>
        Surfaces · RAM {mib(v.surface.ram)} Mio · VRAM {mib(v.surface.bytes)} / {mib(v.surface.budget)} Mio<br/>
      </span>}
      Quartiers · {v.city.drawn} / {v.city.resident} · {mib(v.city.bytes)} / {mib(v.city.budget)} Mio<br/>
      Végétation · {v.cover.mode} · {format(v.cover.visible)} / {format(v.cover.tested)} dans le champ<br/>
      Détail · portée à {Math.round(100/v.view.detailScale)} % · {v.view.uploadBudget/1024} Kio de préparation<br/>
      Occlusion · {v.gpu.occluded} masqués · {v.gpu.pending} requêtes en attente<br/>
      {v.gpu.depth.boxes>0&&<span data-spee-hiz={v.gpu.depth.boxes}>
        Hi-Z · {v.gpu.depth.covered} candidats sur {v.gpu.depth.boxes} · {v.gpu.confirmed} confirmés · {mib(v.gpu.depth.bytes)} Mio
        {v.gpu.depth.timing.measurements>0&&' · '+v.gpu.depth.timing.gpuMs.toLocaleString('fr-FR',{maximumFractionDigits:2})+' ms GPU'}<br/>
      </span>}
      Nuages · {v.weather.width} × {v.weather.height} · {v.weather.steps} pas · {v.weather.reused} réutilisations
      {v.weather.timing.measurements>0&&' · '+v.weather.timing.gpuMs.toLocaleString('fr-FR',{maximumFractionDigits:2})+' ms GPU'}<br/>
      Arbres · {format(v.woodland.drawn)} / {format(v.woodland.trees)} · {v.woodland.sectors} secteurs<br/>
      {v.scans.resident>0&&<>Relevés PLY · {v.scans.drawn} / {v.scans.resident} · {mib(v.scans.bytes)} / 20 Mio · {format(v.scans.collisionFaces)} triangles actifs<br/></>}
      Faune · {v.fauna.drawn} / {v.fauna.resident} · {v.fauna.detailed} détaillés
    </p>}
    {b&&<p data-spee-cells={b.loaded}>Bâti · {b.loaded} / {b.cells} cellules détaillées · {b.queued} en attente · {b.evicted} libérées<br/>
      Maillages · {mib(b.baseBytes)} Mio de silhouettes · {mib(b.detailBytes+b.trimBytes)} Mio de détails</p>}
    <p>Dernière passe WebGL · {format(f.stats.calls)} appels · {format(f.stats.triangles)} triangles · Échelle ×{f.stats.ratio.toFixed(2)}</p>
  </details>;
}
export function PhotoControls({f,game}:View){
  const [grid,setGrid]=useState(false);
  return <div className={css.camera} data-spee-photo="">
    {grid&&<svg aria-hidden="true" viewBox="0 0 300 300" preserveAspectRatio="none">
      <path d="M100 0V300M200 0V300M0 100H300M0 200H300" stroke="white" opacity=".34" strokeWidth=".5"/>
    </svg>}
    <div><small>{f.photoStatus||'Glisser ou utiliser les flèches pour cadrer'}</small>
      <div className={css.row}>
        <button onClick={()=>game.command('view')}>Vue</button>
        <button onClick={()=>setGrid(!grid)} aria-pressed={grid}>Grille</button>
        <button className={css.primary} onClick={()=>game.shoot()}><Icon id="camera"/>Photo PNG</button>
        <button onClick={()=>game.photo()}>Revenir</button>
      </div>
    </div>
  </div>;
}
export function Compass({f}:{f:Frame}) {
  const angle=(360+f.s.yaw*180/Math.PI)%360;
  const nearest=Math.round(angle/5);
  const offset=(angle-nearest*5)*3.5;
  const bearing=f.bearing*180/Math.PI;
  const pickupAngle=(f.pickupBearing-angle+540)%360-180;
  return <div className={css.compass} aria-hidden="true">
    <svg viewBox="-150 0 300 47">
      {Array.from({length:19},(_,i)=>{
        const degree=((nearest+i-9)*5+360)%360;
        const x=(i-9)*17.5-offset;
        return <g key={i}>
          <path stroke="currentColor" d={`M${x} 23v${degree%15===0?-8:-4}`} opacity={degree%15===0?1:.52}/>
          {degree%15===0&&<text x={x} y="11" fill="currentColor" textAnchor="middle">{directions[degree/45]??degree}</text>}
        </g>;
      })}
      <path d="M-4 26h8l-4 5Z" fill="#9affed"/>
      {f.distance!==null&&<path transform={`translate(${Math.min(140,Math.max(-140,bearing*3.5))} 22)`} d="M0 -5l5 5-5 5-5-5Z" fill="#ffca77" stroke="#351705"/>}
      {f.pickup&&<g data-spee-winch-heading={f.pickupBearing%360} transform={`translate(${Math.min(126,Math.max(-126,pickupAngle*3.5))} 22)`} stroke="#042229" strokeWidth="1.5" fill="#86ffdd">
        {Math.abs(pickupAngle)>36?<path transform={`scale(${Math.sign(pickupAngle)} 1)`} d="M-5 -6L5 0L-5 6Z"/>:<circle r="5"/>}
      </g>}
      <text y="44" textAnchor="middle" fill="#fff">{String(Math.round(angle)%360).padStart(3,'0')}°</text>
    </svg>
  </div>;
}
export function Sensor({f}:{f:Frame}) {
  const {s}=f;
  if(!s.mask||s.phase!=='foot') return null;
  const last=f.clues[s.traces-1];
  const cue=f.cue;
  const bearing=cue?.bearing===null||!cue?null:cue.bearing-s.yaw;
  return <>
    {s.tracker&&<div className={css.scope} aria-hidden="true">
      <svg viewBox="0 0 180 180" fill="none">
        <circle cx="90" cy="90" r="66" stroke="currentColor" strokeDasharray="1 5" opacity=".68"/>
        <path stroke="currentColor" d="M57 35h-16v16m0 78v16h16m66-110h16v16m0 78v16h-16M90 10v17M10 90h17m136 0h-17m-56 56v17"/>
        <circle cx="90" cy="90" r="16" stroke="currentColor" opacity={f.enabled?1:.4}/>
      </svg>
    </div>}
    {cue&&<div className={css.wildPanel} data-spee-evidence={cue.count}>
      <span>{s.observed?cue.label:'Pistes croisées'} <b>{cue.count}</b></span>
      {s.tracker&&bearing!==null&&<div className={css.sector}>
        <svg viewBox="-25 -25 50 50" role="img" aria-label="Direction probable du passage">
          <circle r="23" fill="none" stroke="#90cdbc" strokeDasharray="1 3"/>
          <path d="M-3 -17L0 -23L3 -17" fill="#d6fff5"/>
          <path transform={'rotate('+bearing*180/Math.PI+')'}
            d={'M0 0 L'+(-21*Math.sin(cue.spread))+' '+(-21*Math.cos(cue.spread))+' A21 21 0 0 1 '+(21*Math.sin(cue.spread))+' '+(-21*Math.cos(cue.spread))+' Z'}
            fill="#ffc47070" stroke="#ffce88" strokeWidth=".8"/>
          <circle r="2" fill="#acffe9"/>
        </svg>
        <span>Passage estimé<br/>± {Math.round(cue.spread*180/Math.PI)}°</span>
      </div>}
      {cue.detail&&<small>{cue.detail}</small>}
      {s.observed&&s.wildlife&&<small>Indices concordants · {s.wildlife.evidence.filter(t=>t.animal===s.wildlife!.observed).length}</small>}
    </div>}
    {!cue&&(s.tracker||last&&!s.observed)&&<div className={css.clue} data-spee-traces={s.traces}>
      <div><span>{s.tracker?f.seen?.name??'Recherche de traces':'Piste reconstituée'}</span>
        {[1,2,3].map(n=><i key={n} data-lit={n<=s.traces}/>)}</div>
      {last&&<small key={s.traces}>{last.detail}</small>}
    </div>}
  </>;
}

export function Itinerary({f,game}:View) {
  const {s}=f;
  return <div className={css.itinerary} data-spee-verified={s.verified}>
    {stops.map((name,i)=><button key={i} data-stop={i} disabled={s.phase!=='flight'}
      aria-pressed={i===s.waypoint} aria-label={name+(checked(s.verified,i)?' · relevé':' · à relever')}
      onClick={e=>{game.stop(i);e.currentTarget.blur();}}>
        <b>{checked(s.verified,i)?'✓':i+1}</b><span>{name}</span>
      </button>)}
  </div>;
}

export function LevelSurvey({f}:{f:Frame}) {
  const {s,bridge}=f;
  if(!bridge) return null;
  const onTop=f.level==='upper';
  const overhead=bridge.ceiling(s.player.x,s.player.z,s.player.y);
  return <section className={css.levels} data-spee-viaduc={s.verified} aria-label="Coupe du viaduc">
    <svg viewBox="0 0 42 70" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M1 22h40v4H1zM8 26v28m5 0V26m16 0v28m5 0V26M1 55h40M1 61h40" opacity=".8"/>
      <path d="M2 32v17m-2-2 2 3 2-3M0 34l2-3 2 3"/>
      <circle cx="21" cy={onTop?14:46} r="5" stroke="none" fill="#86fbe3"/>
    </svg>
    <div>
      <strong>{onTop?'Sur le pont':Number.isFinite(overhead)?'Sous le pont':'Ciel ouvert'}</strong>
      <small>{Number.isFinite(overhead)?'Plafond '+(overhead-s.player.y).toFixed(1)+' m':'Écart '+(bridge.deck.y-bridge.beacon.y).toFixed(1)+' m'}</small>
      <span>{s.verified?'✓':'○'} Tablier</span>
      <span>{s.observed?'✓':'○'} Passage bas</span>
    </div>
  </section>;
}
