'use client';

import {TownSearch} from './TownSearch';
import { useState, type KeyboardEvent } from 'react';
import { earthAsset } from './Orbit';
import { OSM_SITES, wrapLongitude } from './geo';
import { migrationDestinations,speciesNames } from './planetEcology';
import { advanceGeo, inverseGeo, type LatLon } from './planetGeodesy';
import { surfacePoint } from './planetSurface';
import { landingPad } from './planetFlight';
import { PlanetApproach,approachPoint } from './PlanetApproach';
import { surveyPad } from './planetSurvey';
import css from './PlanetChart.module.css';

type Props = {
  hull?:import('../systems/flagshipHulls').FlagshipHullSpec;
  here:LatLon & {manual?:boolean;jd:number;heading:number;target:LatLon|null};
  onGo:(p:LatLon)=>void;
  onClose:()=>void;
};
const landmarks=[
  {name:'Sahara',lat:24.3,lon:9.5},
  {name:'Polynésie',lat:-17.65,lon:-149.425},
  {name:'Amazonie',lat:-3.4,lon:-61.7},
  {name:'Himalaya',lat:27.988,lon:86.925},
  {name:'Antarctique',lat:-79.7,lon:85.6},
  {name:'Alpes',lat:45.83,lon:6.865},
  {name:'Léman',lat:46.45,lon:6.53},
  {name:'Seine',lat:48.8585,lon:2.34893},
  {name:'Titicaca',lat:-15.85,lon:-69.35},
  {...OSM_SITES.find(site=>site.id==='new-york')!,name:'New York'},
  {...OSM_SITES.find(site=>site.id==='singapore')!,name:'Singapour'},
];
const background={backgroundImage:'url("'+earthAsset('blue-marble-200405.jpg')+'")'};
const number=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:0});
const decimal=new Intl.NumberFormat('en-US',{useGrouping:false,maximumFractionDigits:5});
const bearing=(angle:number)=>String(Math.round(angle*180/Math.PI+360)%360).padStart(3,'0')+'°';
const formatDistance=(m:number)=>m<1000?number.format(m)+' m':number.format(m/1000)+' km';
const place=(p:LatLon)=>({left:((p.lon+180)/360*100)+'%',top:((90-p.lat)/180*100)+'%'});
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(v,hi));
function degrees(raw:string,max:number) {
  const clean=raw.trim().replace(',','.');
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(clean)) return;
  const n=Number(clean);
  if(Math.abs(n)<=max) return n;
}
function trace(start:LatLon,end:LatLon,path:ReturnType<typeof inverseGeo>) {
  const steps=Math.max(2,Math.ceil(path.metres/75000));
  let x=start.lon+180,y=90-start.lat;
  let d='M'+x+' '+y;
  for(let i=1;i<=steps;i++) {
    const next=i===steps?end:advanceGeo(start,path.heading,path.metres*i/steps);
    const nx=next.lon+180,ny=90-next.lat;
    const jump=nx-x;
    if(i===1&&Math.abs(start.lat)===90) {
      d+=' M'+nx+' '+y;
    } else if(i===steps&&Math.abs(end.lat)===90) {
      d+=' L'+x+' '+ny+' M'+nx+' '+ny;
    } else if(Math.abs(Math.abs(jump)-180)<1e-8 && (y<1||y>179)) {
      // The shortest polar track leaves the map at one meridian and
      // resumes at another. A horizontal segment would cross unrelated land.
      const pole=y<90?0:180;
      d+=' L'+x+' '+pole+' M'+nx+' '+pole;
    } else if(Math.abs(jump)>180) {
      const border=jump<0?360:0;
      const wrapped=jump<0?jump+360:jump-360;
      const at=wrapped?y+(ny-y)*(border-x)/wrapped:y;
      d+=' L'+border+' '+at+' M'+(360-border)+' '+at;
    }
    d+=' L'+nx+' '+ny;
    x=nx;y=ny;
  }
  return d;
}

export function PlanetChart({here,hull,onGo,onClose}:Props) {
  // Use the herd’s scheduled position at the chart epoch, never a live lock.
  const herds=migrationDestinations(here.jd);
  const destinations=[...landmarks,...herds];
  const [span,setSpan]=useState(0);
  const [advice,setAdvice]=useState('');
  // Keep the unrounded surveyed position for the autopilot until the first edit.
  const [fix,setFix]=useState<LatLon|null>(here.target);
  const [values,changeValues]=useState(()=>{
    const initial=here.target??destinations.find(p=>inverseGeo(here,p).metres>100000)!;
    return {lat:decimal.format(initial.lat),lon:decimal.format(initial.lon)};
  });
  const lat=degrees(values.lat,90),lon=degrees(values.lon,180);
  const target=lat===undefined||lon===undefined?null:fix??{lat,lon};
  const selected=destinations.find(p=>p.lat===lat&&p.lon===lon);
  const path=target&&inverseGeo(here,target);
  const line=target&&path?trace(here,target,path):'';
  const sample=target&&surfacePoint(target.lat,target.lon);
  const canGo=!!path&&path.metres>.01;
  const arrival=path&&canGo?advanceGeo(here,path.heading,path.metres).heading:here.heading;
  const pad=target&&!sample?.wet?landingPad({...target,heading:arrival},false,hull):null;
  const search=sample&&(sample.shore<85||sample.wet||pad?.block);
  function setValues(next:typeof values){
    setAdvice('');
    setFix(null);
    changeValues(next);
  }
  function findBank(){
    if(!target)return;
    const result=surveyPad(target,arrival,hull);
    if(!result)return setAdvice('Aucune aire repérée à 250 km');
    if(!result.distance)return setAdvice('Pose possible ici');
    centre(result);
    setAdvice('Aire à '+formatDistance(result.distance)+' du repère');
  }
  function centre(point:LatLon) {
    setSpan(800);
    setAdvice('');
    setFix({lat:point.lat,lon:point.lon});
    changeValues({lat:decimal.format(point.lat),lon:decimal.format(point.lon)});
  }
  function select(point:LatLon,local=false) {
    if(local)return centre(point);
    setSpan(0);
    setValues({lat:String(+point.lat.toFixed(6)),lon:String(+point.lon.toFixed(6))});
  }
  function move(event:KeyboardEvent<HTMLButtonElement>) {
    const dx=Number(event.key==='ArrowRight')-Number(event.key==='ArrowLeft');
    const dy=Number(event.key==='ArrowUp')-Number(event.key==='ArrowDown');
    if(!dx&&!dy) return;
    event.preventDefault();
    if(span&&target){
      const f=event.shiftKey?1/128:1/8;
      select(approachPoint(target,span,.5+dx*f,.5-dy*2*f),true);
      return;
    }
    const step=event.shiftKey?.1:1;
    select({lat:clamp((lat??here.lat)+dy*step,-90,90),lon:wrapLongitude((lon??here.lon)+dx*step)});
  }
  function field(axis:'lat'|'lon',name:string,n:number|undefined) {
    const negative=values[axis].trim().startsWith('-');
    const hemisphere=axis==='lat'?(negative?'S':'N'):(negative?'O':'E');
    return <div>
      <label htmlFor={'planet-chart-'+axis}>{name}</label>
      <div className={css.input} data-invalid={n===undefined}>
        <input id={'planet-chart-'+axis} data-testid={'planet-chart-'+axis} autoComplete="off"
          inputMode="decimal" value={values[axis]} aria-invalid={n===undefined} spellCheck={false}
          onChange={event=>setValues({...values,[axis]:event.target.value})}/>
        <button type="button" aria-label={'Inverser le signe de la '+name.toLowerCase()}
          onClick={()=>setValues({...values,[axis]:(negative?'':'-')+values[axis].trim().replace(/^[+-]/,'')})}>
          {hemisphere}
        </button>
      </div>
    </div>;
  }
  return <section className={css.chart} data-testid="planet-chart" role="dialog" aria-modal="true"
    aria-labelledby="planet-chart-title" onKeyDown={event=>{if(event.key!=='Escape') event.stopPropagation();}}>
    <div className={css.body}>
      <header className={css.head}>
        <div>
          <div className={css.overline}>Terre · Navigation</div>
          <h2 id="planet-chart-title">Plan de vol</h2>
        </div>
        <button type="button" onClick={onClose} data-testid="planet-chart-close">
          <span aria-hidden="true">×</span> Fermer
        </button>
      </header>
      <div className={css.layout}>
        <div className={css.world}>
          <div className={css.legend}>
            <button type="button" className={css.locate} aria-label="Centrer sur ma position" onClick={()=>centre(here)}>
              <span>{span&&target?'Approche · '+formatDistance(span):'Position · '+bearing(here.heading)}</span>
            </button>
            <span>{selected?.name??'Destination'}</span>
          </div>
          <button type="button" className={css.map} data-testid="planet-chart-map"
            aria-label={span&&target?'Relief local, nord en haut. Les flèches déplacent la cible.':'Choisir la destination sur la carte du monde. Les flèches déplacent la cible.'}
            style={span&&target?undefined:background} onKeyDown={move}
            onClick={event=>{
              if(!event.detail) return;
              const bounds=event.currentTarget.getBoundingClientRect();
              if(span&&target){
                select(approachPoint(target,span,(event.clientX-bounds.left)/bounds.width,(event.clientY-bounds.top)/bounds.height),true);
                return;
              }
              select({lon:360*clamp((event.clientX-bounds.left)/bounds.width,0,1)-180,
                lat:90-180*clamp((event.clientY-bounds.top)/bounds.height,0,1)});
            }}>
            {span&&target?<PlanetApproach lat={target.lat} lon={target.lon} span={span}/>:<>
            <svg viewBox="0 0 360 180" preserveAspectRatio="none" aria-hidden="true">
              {Array.from({length:11},(_,i)=><path key={'x'+i} d={'M'+(i+1)*30+' 0v180'}/>)}
              {Array.from({length:5},(_,i)=><path key={'y'+i} d={'M0 '+(i+1)*30+'h360'}/>)}
              <path className={css.shadow} d={line}/>
              <path className={css.track} data-testid="planet-chart-path" d={line}/>
            </svg>
            <span className={css.origin} style={{...place(here),transform:'translate(-50%,-50%) rotate('+here.heading+'rad)'}}/>
            {target&&<span className={css.marker} style={place(target)}/>}
            </>}
          </button>
          <div className={css.caption}>
            {advice?<strong role="status">{advice}</strong>:search?
              <button type="button" className={css.bank} data-testid="planet-chart-bank" onClick={findBank}>
                {sample?.wet?'Trouver une rive':'Chercher une aire'} ↗
              </button>:<span>{span&&target?'Relief simulé · WGS84':'NASA · Blue Marble'}</span>}
            <span className={css.zoom}>
              {span>0&&target&&<>
                <button type="button" aria-label="Élargir la vue" disabled={span>=12800} onClick={()=>setSpan(span*4)}>−</button>
                <button type="button" aria-label="Rapprocher la vue" disabled={span<=200} onClick={()=>setSpan(span/4)}>+</button>
              </>}
              <button type="button" data-testid="planet-chart-zoom" disabled={!target}
                onClick={()=>setSpan(span?0:800)}>{span&&target?'Monde':'Approche'}</button>
            </span>
          </div>
        </div>
        <form className={css.controls} onSubmit={event=>{
          event.preventDefault();
          if(target&&canGo) onGo({lat:target.lat,lon:wrapLongitude(target.lon)});
        }}>
          <TownSearch point={target} onPick={p=>select(p)}/>
          <div className={css.presets}>
            {destinations.map(p=><button type="button" key={p.name} aria-pressed={p===selected}
              onClick={()=>{
                select(p);
                const herd=herds.find(h=>h===p);
                if(herd)setAdvice((herd.species==='reindeer'?'Rennes':speciesNames[herd.species])+
                  (herd.held?' · passage bloqué, dernier camp accessible.':' · repère à l’ouverture de la carte.')+
                  ' Approche à pied depuis 55 m.');
              }}>{p.name}</button>)}
          </div>
          <div className={css.coordinates}>
            {field('lat','Latitude',lat)}
            {field('lon','Longitude',lon)}
          </div>
          <div className={css.summary} data-testid="planet-chart-summary" role="status">
            {path&&sample?<><div>
              <strong>{formatDistance(path.metres)}</strong>
              <span>{canGo?'Cap '+bearing(path.heading):'Sur place'}</span>
            </div>
            <p>{sample.wet?sample.inland?
              (sample.name||'Cours d’eau')+' · '+(sample.estimated?'≈ ':'')+number.format(sample.referenceLevel??sample.height)+' m · Survol':
              'Océan · surface à 0 m':'Terre · ≈ '+number.format(sample.height)+' m · '+(pad?.block||'Pente '+(pad?.slope??0).toFixed(1)+'°')}</p></>
            :<p className={css.warning}>{lat===undefined?'Latitude de −90° à 90°':'Longitude de −180° à 180°'}</p>}
          </div>
          <button type="submit" className={css.go} data-testid="planet-chart-go" disabled={!canGo}>
            {here.manual?'Marquer le point':'Lancer le guidage'} <span aria-hidden="true">→</span>
          </button>
        </form>
      </div>
    </div>
  </section>;
}
