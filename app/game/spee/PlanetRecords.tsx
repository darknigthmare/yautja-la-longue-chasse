'use client';

import {useState,type ChangeEvent} from 'react';
import {planetStreets,streetCredits} from './planetStreets';
import {utc} from './SolarPanel';
import type {Frame,Expedition} from './Expedition';
import css from './PlanetHud.module.css';

export function PlanetRecords({planet,game}:{planet:NonNullable<Frame['planet']>;game:Expedition}){
  const [open,setOpen]=useState(planet.journalOpen);
  const items=planet.journal;
  const individuals=new Set(items.filter(r=>r.kind==='animal'&&r.individual).map(r=>r.individual));
  const matched=new Set(items.filter(r=>r.kind==='track'&&individuals.has(r.individual)).map(r=>r.individual));
  return <details className={css.log} open={open} onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary data-testid="planet-journal">Carnet du chasseur · {items.length}/24</summary>
    {planet.recordWarning&&<p role="alert">Stockage indisponible. Le carnet reste en mémoire pendant la session.</p>}
    <p>{individuals.size===1?'1 individu identifié':individuals.size+' individus identifiés'} · {matched.size===1?'1 piste recoupée':matched.size+' pistes recoupées'}</p>
    <p>Vise un animal ou son empreinte et presse L. Le masque enregistre aussi les relevés de mission et les photos du mode I. Les 24 dernières entrées restent dans ce navigateur.</p>
    {items.map((item,index)=><article key={index} data-record={item.kind}>
      {item.photo&&<a href={item.photo} download={'SPEE-terrain-'+item.lat.toFixed(5)+'_'+item.lon.toFixed(5)+'.jpg'}
        aria-label="Télécharger la vignette" className={css.thumb} style={{backgroundImage:'url('+item.photo+')'}}/>}
      <div>
        <strong>{item.label}</strong>
        <small>{utc(item.jd).replace('T',' ')} UTC · {Math.round(item.heading*180/Math.PI%360+360)%360}° · {item.thermal?'Thermique':'Optique'}</small>
        <small>{item.lat.toFixed(5)}°, {item.lon.toFixed(5)}° · {Math.round(item.altitude)} m</small>
        {item.individual&&<small>{matched.has(item.individual)?'Piste recoupée':'Individu'} · {item.individual}</small>}
        {!planet.state.onFoot&&!planet.info.operation.active&&
          <button type="button" onClick={()=>game.guideToRecord(index)}>Guider vers ce point ↗</button>}
      </div>
    </article>)}
    {items.length>0&&<p>Les repères indiquent le lieu de l’observation. Un animal peut s’être déplacé. Images du jeu · NASA, NOAA, Natural Earth, {streetCredits}.</p>}
  </details>;
}

export function PlanetStreetPanel({locked}:{locked:boolean}){
  const [status,setStatus]=useState(()=>planetStreets.status());
  const [error,setError]=useState('');
  function select(files:'world'|FileList|null){
    if(locked)return;
    try{
      planetStreets.select(files);
      setStatus(planetStreets.status());
      setError('');
    }catch(e){setError(e instanceof Error?e.message:'Sélection indisponible');}
  }
  function change(event:ChangeEvent<HTMLInputElement>){
    const files=event.currentTarget.files;
    if(files?.length)select(files);
    event.currentTarget.value='';
  }
  const label=status.mode==='world'?'OpenFreeMap':status.mode==='local'?(status.files===1?'1 tuile locale':status.files+' tuiles locales'):'Cartes embarquées';
  return <details className={css.streets}>
    <summary data-testid="planet-streets">Routes et bâtiments · {label}</summary>
    <p>En vol libre, les extraits OSM intégrés et importés ont priorité. Choisis des tuiles vectorielles OpenMapTiles aux niveaux 14 à 17, au format z/x/y.pbf ou z-x-y.mvt. Le jeu retient le niveau le plus fin disponible au centre de la zone.</p>
    <div><label>Dossier <input data-testid="planet-street-folder" type="file" disabled={locked} multiple {...{webkitdirectory:''}} onChange={change}/></label>
    <label>Tuiles <input data-testid="planet-street-files" type="file" accept=".pbf,.mvt,.gz" multiple disabled={locked} onChange={change}/></label></div>
    <p>En activant le service en ligne, ton navigateur demande à OpenFreeMap les tuiles de ta position ou de ta destination. Les coordonnées de ces tuiles et ton adresse IP sont alors visibles par ce service. Ce choix dure jusqu’à la sortie du vol.</p>
    <div><button disabled={locked} aria-pressed={status.mode==='world'} onClick={()=>select('world')}>Activer OpenFreeMap</button>
    <button disabled={locked||status.mode==='off'} onClick={()=>select(null)}>Cartes embarquées</button></div>
    <p role="status">{locked?'Reviens à bord pour changer de source.':status.unavailable?'Service inaccessible. Les extraits intégrés restent disponibles.':(status.loaded===1?'1 tuile active':status.loaded+' tuiles actives')+' · '+(status.errors===1?'1 erreur':status.errors+' erreurs')}</p>
    {error&&<p role="alert">{error}</p>}
    <p>{streetCredits} · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">Licence des données</a></p>
  </details>;
}
