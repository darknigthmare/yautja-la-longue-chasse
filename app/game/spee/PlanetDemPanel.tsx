'use client';

import {useState,type ChangeEvent} from 'react';
import {planetDemStatus,selectPlanetDEM,setPlanetDEMOnline} from './planetDEM';
import css from './PlanetDemPanel.module.css';

export function PlanetDemPanel({locked=false}:{locked?:boolean}) {
  const [status,setStatus]=useState(planetDemStatus);
  const [error,setError]=useState('');
  function select(event?:ChangeEvent<HTMLInputElement>) {
    const input=event?.currentTarget;
    if(locked||(input&&!input.files?.length))return;
    try {
      selectPlanetDEM(input?.files??null);
      setStatus(planetDemStatus());
      setError('');
    } catch(reason) {
      setError(reason instanceof Error?reason.message:'Dossier illisible.');
    } finally {
      if(input)input.value='';
    }
  }
  return <details className={css.panel}>
    <summary data-testid="planet-dem-toggle">Relief local · {status.total?status.total+' HGT':'Dalles HGT'}{status.online?' · Mapzen actif':''}</summary>
    <p>Choisis un dossier ou plusieurs fichiers .hgt décompressés, à 1 ou 3 secondes d’arc. Un nom valide suit le modèle N43E007.hgt.</p>
    <p>Les données restent sur ton appareil. La lecture suit ta position en vol. La sélection remplace le lot précédent et dure jusqu’au retour à l’atlas.</p>
    <div className={css.tools}>
      <label data-locked={locked}>
        Dossier
        <input type="file" data-testid="planet-dem-files" disabled={locked} multiple
          {...{webkitdirectory:''}} onChange={select}/>
      </label>
      <label data-locked={locked}>
        Fichiers
        <input type="file" data-testid="planet-dem-single" disabled={locked} multiple accept=".hgt" onChange={select}/>
      </label>
      {!!status.total&&<button type="button" disabled={locked} data-testid="planet-dem-clear" onClick={()=>select()}>Retirer</button>}
    </div>
    <p role="status" data-testid="planet-dem-status">
      {locked?'Reviens à bord pour modifier le relief.':status.total?
        status.total+' dalle'+(status.total>1?'s':'')+' sélectionnée'+(status.total>1?'s':'')+
          (status.loading?' · Lecture en cours':status.pending?' · Activation à la reprise':
          ' · '+status.active+' dans la zone de vol'):'Relief intégré'}
    </p>
    {error&&<p role="alert">{error}</p>}
    {!!status.errors&&<p role="alert">Lecture incomplète. Le relief intégré couvre les dalles inaccessibles. Sélectionne à nouveau les fichiers pour réessayer.</p>}
    <p>Relief en ligne facultatif. En vol sous 30 km, Mapzen sur AWS reçoit ton adresse IP et les numéros des tuiles proches de ta position dans le jeu. Les dalles locales gardent la priorité.</p>
    <div className={css.tools}>
      <button type="button" disabled={locked} aria-pressed={status.online} data-testid="planet-dem-online"
        onClick={()=>{
          setPlanetDEMOnline(!status.online);
          setStatus(planetDemStatus());
        }}>{status.online?'Désactiver Mapzen':'Activer Mapzen'}</button>
      {status.online&&<span>{status.tiles===1?'1 tuile':status.tiles+' tuiles'} · {status.loading?'Lecture en cours':'Mapzen'}</span>}
    </div>
    {!!status.networkErrors&&<p role="alert">Relief en ligne incomplet. Les grilles embarquées couvrent les zones manquantes.</p>}
    <details>
      <summary>Sources du relief Mapzen</summary>
      <p>Mapzen Terrain Tiles, hébergement AWS Open Data. Échantillonnage adapté au jeu. Les relevés d’origine ont des dates et des résolutions différentes.</p>
      <p>ArcticDEM terrain data DEM(s) were created from DigitalGlobe, Inc., imagery and funded under National Science Foundation awards 1043681, 1559691, and 1542736.</p>
      <p>Australia terrain data © Commonwealth of Australia (Geoscience Australia) 2017. Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich. Canada terrain data contains information licensed under the Open Government Licence – Canada.</p>
      <p>Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers. Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration. Mexico terrain data source: INEGI, Continental relief, 2016.</p>
      <p>New Zealand terrain data Copyright 2011 Crown copyright (c) Land Information New Zealand and the New Zealand Government (All rights reserved). Norway terrain data © Kartverket. United Kingdom terrain data © Environment Agency copyright and/or database right 2015. All rights reserved.</p>
      <p>United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.</p>
    </details>
  </details>;
}
