'use client';

import {useState,type ChangeEvent} from 'react';
import {chooseStreets} from './earthSources';
import {individualKey} from './planetJournal';
import {mammalRange,occurrences,rangeCell,rangeCredit,type RegionalKind} from './regionalSpecies';
import {fabricCredit} from './earthFabric';
import {planetStreets,streetCredits} from './planetStreets';
import {utc} from './SolarPanel';
import type {Frame,Expedition} from './Expedition';
import css from './PlanetHud.module.css';

function SpeciesNote({animal,lat,lon}:{animal:RegionalKind;lat:number;lon:number}){
  const n=occurrences(animal,rangeCell(lat,lon));
  return <small data-species={animal}><i lang="la">{mammalRange[animal].name}</i> · {n
    ? n.toLocaleString('fr-FR')+(n===1?' observation GBIF':' observations GBIF')+' dans la maille'
    : 'Habitat simulé · aucun relevé CC0 dans la maille'}</small>;
}

export function PlanetRecords({planet,game}:{planet:NonNullable<Frame['planet']>;game:Expedition}){
  const [open,setOpen]=useState(planet.journalOpen);
  const items=planet.journal;
  const individuals=new Set(items.filter(r=>r.kind==='animal'&&r.individual).map(individualKey));
  const matched=new Set(items.filter(r=>r.kind==='track'&&individuals.has(individualKey(r))).map(individualKey));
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
        {item.species&&<SpeciesNote animal={item.species} lat={item.lat} lon={item.lon}/>}
        {item.individual&&<small>{matched.has(individualKey(item))?'Piste recoupée':'Individu'} · {item.individual}</small>}
        {!planet.state.onFoot&&!planet.info.operation.active&&
          <button type="button" onClick={()=>game.guideToRecord(index)}>Guider vers ce point ↗</button>}
      </div>
    </article>)}
    {items.some(p=>p.species)&&<p>{rangeCredit}. Les mailles de 1,40625° orientent les rencontres simulées. Les relevés ne donnent ni l’effectif ni la position d’un animal.</p>}
    {items.length>0&&<p>Les repères indiquent le lieu de l’observation. Un animal peut s’être déplacé. Images du jeu · NASA, NOAA, Natural Earth, {streetCredits}.</p>}
  </details>;
}

export function PlanetStreetPanel({locked}:{locked:boolean}){
  const [status,setStatus]=useState(()=>planetStreets.status());
  const extra=planetStreets.buildingStatus();
  const preview=planetStreets.estimateStatus();
  const [error,setError]=useState('');
  function select(files:'world'|FileList|null){
    if(locked)return;
    try{
      chooseStreets(files);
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
    <p>Les bâtiments Overture complètent les zones sans contours OSM. Les hauteurs manquantes sont estimées, les intérieurs sont simulés. Les nouvelles collisions prennent effet en vol avant la pose.</p>
    {status.mode==='world'&&extra&&<p data-building-infill={extra.additional}>Overture {extra.release} · {extra.additional.toLocaleString('fr-FR')} emprises supplémentaires{extra.loading?' · Lecture…':''}{extra.failed?' · Certaines zones restent sur les seules cartes OSM.':''}</p>}
    <p>Par défaut, OpenFreeMap et Overture reçoivent ton adresse IP et les demandes de données correspondant aux secteurs proches du vaisseau ou de la destination. Cartes embarquées coupe ces requêtes. Le navigateur mémorise ce choix.</p>
    <div><button disabled={locked} aria-pressed={status.mode==='world'} onClick={()=>select('world')}>OpenFreeMap automatique</button>
    <button disabled={locked||status.mode==='off'} onClick={()=>select(null)}>Cartes embarquées</button></div>
    <p role="status">{locked?'Reviens à bord pour changer de source.':status.unavailable?'Service inaccessible. Les extraits intégrés restent disponibles.':(status.loaded===1?'1 tuile active':status.loaded+' tuiles actives')+' · '+(status.errors===1?'1 erreur':status.errors+' erreurs')}</p>
    {error&&<p role="alert">{error}</p>}
    <p>© OpenStreetMap contributors, Overture Maps Foundation · <a href="https://docs.overturemaps.org/attribution/" target="_blank" rel="noreferrer">Sources du bâti et ODbL 1.0</a></p>
    {status.mode==='world'&&<details><summary>Bâti reconstitué · {preview?.houses.toLocaleString('fr-FR')??0} volumes</summary>
      <p>En attendant les cartes, le jeu reconstitue des rues et des bâtiments à partir de la densité et de la hauteur moyenne du quartier. Les tracés et les intérieurs sont simulés. Les contours relevés ont priorité.</p>
      <p>{fabricCredit.credit}</p><p>{fabricCredit.reference}</p>
    </details>}
    <p>{streetCredits} · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">Licence des données</a></p>
  </details>;
}
