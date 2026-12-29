'use client';

import {useState,type ChangeEvent} from 'react';
import {altimetry,geoidCredit} from './earthDatum';
import {planetDemStatus,selectPlanetDEM,selectPlanetTerrarium,type HgtDatum} from './planetDEM';
import {earthHabitats,ecoregionCredit} from './earthEcoregions';
import {heightSources} from './earthHeights';
import {scar} from './antarctic';
import {coverage} from './copernicus';
import {chooseRelief} from './earthSources';
import {hgtAt} from './planetDemWindow';
import {terrariumAt} from './planetTerrarium';
import {scanStatus,selectScans} from './planetScans';
import css from './PlanetDemPanel.module.css';

export function PlanetDemPanel({locked=false,position}:{locked?:boolean;position?:{lat:number;lon:number;altitude?:number}}) {
  const habitat=position&&earthHabitats.at(position.lat,position.lon);
  const regions=earthHabitats.status();
  const fix=position?.altitude===undefined?undefined:altimetry({...position,altitude:position.altitude});
  const hgt=position&&hgtAt(position.lat,position.lon);
  const xyz=position&&[9,12,14,20].map(z=>terrariumAt(position.lat,position.lon,z)).filter(Boolean);
  const [scans,setScans]=useState(scanStatus);
  const [status,setStatus]=useState(planetDemStatus);
  const [datum,setDatum]=useState<HgtDatum>(status.hgtDatum);
  const [error,setError]=useState('');
  function meshes(event?:ChangeEvent<HTMLInputElement>){
    const input=event?.currentTarget;
    if(locked||(input&&!input.files?.length))return;
    try{
      selectScans(input?.files??null);
      setScans(scanStatus());
      setError('');
    }catch(error){
      setError(error instanceof Error?error.message:'Relevé PLY illisible.');
    }finally{
      if(input)input.value='';
    }
  }
  function select(event?:ChangeEvent<HTMLInputElement>,png=false) {
    const input=event?.currentTarget;
    if(locked||(input&&!input.files?.length))return;
    try {
      if(png)selectPlanetTerrarium(input?.files??null);
      else selectPlanetDEM(input?.files??null,datum);
      setStatus(planetDemStatus());
      setError('');
    } catch(reason) {
      setError(reason instanceof Error?reason.message:'Dossier illisible.');
    } finally {
      if(input)input.value='';
    }
  }
  return <details className={css.panel}>
    <summary data-testid="planet-dem-toggle">Relief local · {status.total?status.total+' HGT':'Dalles HGT'}{status.pngFiles?' · '+status.pngFiles+' PNG':status.online?' · En ligne':''}</summary>
    <p data-testid="planet-dem-world">Terre · ETOPO 2022 · 60″ · {status.world.tiles} secteur(s) en mémoire
      {' · '}{(status.world.bytes/1048576).toFixed(1)} Mio
      {status.world.loading?' · Lecture en cours':status.world.pending?' · Activation en vol':''}
      {status.world.errors>0?' · Relief de secours disponible':''}</p>
    <details data-testid="planet-habitats">
      <summary>Écorégions · {regions.tiles} / 4 secteurs · {Math.ceil(regions.bytes/1024)} Kio</summary>
      {habitat&&position&&<p>{habitat.title} · {habitat.name} · {earthHabitats.fine(position.lat,position.lon)?'30″':'15′'}</p>}
      <p>{ecoregionCredit.credit} · <a target="_blank" rel="noreferrer" href={ecoregionCredit.reference}>Publication</a>
        {' · '}<a target="_blank" rel="noreferrer" href={ecoregionCredit.source}>Carte source</a> · {ecoregionCredit.license}</p>
      {regions.errors>0&&<p>Un secteur manque. La carte générale reste disponible.</p>}
    </details>
    <details data-testid="planet-dem-scar">
      <summary>Antarctique · SCAR {scar.edition} · {status.antarctic.tiles} / 4 secteurs détaillés</summary>
      <p>Au sud de 60° S, la côte distingue le continent, les plateformes glaciaires, les langues de glace et les zones de contact avec le fond. Les contours sont fixes. Les glaces de mer saisonnières restent de l’eau.</p>
      <p>En altitude et sans les médias, le jeu emploie la carte générale. À l’approche, les détails de côte couvrent des secteurs de 64 km. Les hauteurs des plateformes viennent du profil NOAA puis des mesures disponibles.</p>
      <p>{scar.title}. Gerrish, Ireland, Fretwell, Cooper et Skachkova · SCAR, 2026 · contours adaptés et reprojetés · <a target="_blank" rel="noreferrer" href={scar.license}>CC BY 4.0</a></p>
      <p><a target="_blank" rel="noreferrer" href={scar.medium}>Carte générale</a> · <a target="_blank" rel="noreferrer" href={scar.high}>Haute résolution</a></p>
    </details>
    <details data-testid="planet-dem-copernicus">
      <summary>Copernicus · {status.scenes.tiles} / 4 relevés en mémoire · {(status.scenes.bytes/1048576).toFixed(1)} Mio</summary>
      <p>{heightSources.fine} fenêtres GLO-30 et {heightSources.scenes-heightSources.fine} GLO-90 dans la version avec médias.
        La grille mesure la surface, y compris les arbres et les toits. Les {heightSources.controls} estimations de crête
        utilisent aussi une altitude GeoNames quand le relief voisin la confirme.</p>
      <p>En ligne · {coverage.fine.toLocaleString('fr-FR')} dalles GLO-30 et {coverage.additional} dalles GLO-90 supplémentaires au catalogue. Le jeu interpole les mesures sur leur grille d’origine.</p>
      {status.online&&<p data-live-surveys={status.live.active}>
        Planetary Computer · {status.live.active} portion(s) actives dont {status.live.coarse} en GLO-90 · {(status.live.bytes/1048576).toFixed(1)} Mio
        {status.live.loading?' · Lecture en cours':status.live.pending?' · Activation à la reprise':''}
        {!!status.live.queued&&' · '+status.live.queued+' en attente'}
        {!!status.live.errors&&' · Relevé partiel, autres modèles disponibles'}
      </p>}
      {status.scenes.errors>0&&<p>Relevé absent ou incomplet. Les autres grilles restent actives.</p>}
      <p>{heightSources.credit}</p><p>{heightSources.notice}</p>
      <p>{heightSources.credit90}</p><p>{heightSources.notice90}</p>
      <p>{heightSources.terms} <a rel="noopener noreferrer" target="_blank" href={heightSources.license}>Licences Copernicus</a></p>
    </details>
    {fix&&<p data-geoid-spacing={fix.minutes}>
      <strong>Altitude du pilote · Terre</strong><br/>
      Mer H ≈ {fix.msl.toFixed(2)} m<br/>
      Géoïde N ≈ {fix.n.toFixed(2)} m · EGM2008 {fix.minutes.toLocaleString('fr-FR')}′<br/>
      Ellipsoïde WGS84 h ≈ {fix.h.toFixed(2)} m<br/>
      h = H + N · {geoidCredit}
    </p>}
    <p>Choisis un dossier ou plusieurs fichiers .hgt décompressés, à 0,5, 1 ou 3 secondes d’arc. Vérifie la référence des hauteurs auprès du fournisseur. Le jeu les raccorde à EGM2008.</p>
    <label className={css.datum}>Hauteurs du prochain dossier HGT
      <select value={datum} disabled={locked} onChange={event=>setDatum(event.target.value as HgtDatum)}>
        <option value="EGM96">EGM96 · SRTM</option>
        <option value="EGM2008">EGM2008 · Copernicus</option>
        <option value="WGS84">WGS84 · ellipsoïde</option>
      </select>
    </label>
    {!!status.total&&<p data-hgt-datum={status.hgtDatum}>Dossier indexé · {status.hgtDatum}</p>}
    <p data-testid="planet-dem-hgt-name">{hgt?'Dalle sous la coque':'Exemple de nom'} · <code>{hgt??'N43E007.hgt'}</code></p>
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
    {!!status.errors&&<p role="alert">Lecture incomplète. Le relief intégré couvre les dalles inaccessibles. Sélectionne à nouveau les fichiers pour réessayer.</p>}
    <details>
      <summary data-testid="planet-dem-png-toggle">Relief hors connexion · PNG Terrarium</summary>
      <p>Choisis des tuiles d’altitude Terrarium de 256 × 256 pixels, niveaux 1 à 20. Organise-les en dossiers z/x/y.png ou nomme-les z-x-y.png. Les images satellite et Terrain-RGB utilisent un autre codage.</p>
      {xyz&&<p data-testid="planet-dem-xyz-names">{xyz.length?'Sous la coque · '+xyz.join(' · '):'Hors couverture Web Mercator'}</p>}
      <p>La sélection remplace le lot PNG précédent et coupe le relief en ligne. Le HGT local reste prioritaire.</p>
      <div className={css.tools}>
        <label data-locked={locked}>
          Dossier PNG
          <input type="file" data-testid="planet-dem-png-files" disabled={locked} multiple
            {...{webkitdirectory:''}} onChange={event=>select(event,true)}/>
        </label>
        <label data-locked={locked}>
          Fichiers PNG
          <input type="file" data-testid="planet-dem-png-single" disabled={locked} multiple accept=".png"
            onChange={event=>select(event,true)}/>
        </label>
        {!!status.pngFiles&&<button type="button" disabled={locked} data-testid="planet-dem-png-clear"
          onClick={()=>select(undefined,true)}>Retirer les PNG</button>}
      </div>
    </details>
    <details>
      <summary data-testid="planet-scan-toggle">Photogrammétrie locale · {scans.files?scans.files+' relevé(s)':'Maillages PLY et GLB'}</summary>
      <p>Choisis des relevés PLY binaires triangulés, en mètres, axes est, nord, haut et couleurs RVB.
        Nomme chaque fichier latitude_longitude_altitude_niveau.ply, par exemple <code>43.73_7.42_2.2_1.ply</code>.
        Les niveaux vont de 0 à 2, du plus léger au plus détaillé.</p>
      <p>Un export Blender GLB statique est aussi accepté. Choisis l’option +Y vers le haut, en mètres, X vers l’est et Z vers le sud dans le fichier. Intègre les textures PNG ou JPEG. Exemple <code>43.73_7.42_2.2_2.glb</code>.</p>
      <p>Limites par relevé · 512 m autour de l’origine, 65 535 sommets et 131 072 triangles. GLB de 8 Mio ou PLY de 4 Mio maximum. Les niveaux partagent une origine et peuvent mélanger les deux formats.</p>
      <p>Les relevés proches chargent le maillage et ses collisions en vol. Les rampes, passerelles et toits accessibles portent le pilote sur leurs triangles. Les fichiers restent locaux pour cette session.</p>
      <div className={css.tools}>
        <label data-locked={locked}>
          Dossier de relevés
          <input type="file" data-testid="planet-scan-folder" disabled={locked} multiple
            {...{webkitdirectory:''}} onChange={meshes}/>
        </label>
        <label data-locked={locked}>
          Fichiers PLY ou GLB
          <input type="file" data-testid="planet-scan-files" disabled={locked} multiple accept=".ply,.glb" onChange={meshes}/>
        </label>
        {!!scans.files&&<button type="button" disabled={locked} data-testid="planet-scan-clear" onClick={()=>meshes()}>Retirer les relevés</button>}
      </div>
      {!!scans.files&&<p role="status">{scans.sites} emplacement(s) · {scans.errors} fichier(s) illisible(s)</p>}
    </details>
    {error&&<p role="alert">{error}</p>}
    <p>Relief mesuré en ligne, actif au départ, à couper ici. Ton choix est retenu. Mapzen sur AWS et Microsoft Planetary Computer reçoivent ton adresse IP et les numéros des dalles demandées. Mapzen couvre les environs sous 110 km. Le relief Copernicus se prépare au choix de la cible ou à moins de 15 km du sol. Les dalles déjà en cache restent utilisables hors connexion.</p>
    <div className={css.tools}>
      <button type="button" disabled={locked||!!status.pngFiles} aria-pressed={status.online} data-testid="planet-dem-online"
        onClick={()=>{
          chooseRelief(!status.online);
          setStatus(planetDemStatus());
        }}>{status.online?'Couper le relief en ligne':'Activer le relief en ligne'}</button>
      {!!status.pngFiles&&<span>Retire le lot PNG pour activer le relief en ligne.</span>}
    </div>
    {(status.online||!!status.pngFiles)&&<p role="status" data-testid="planet-dem-xyz-status">
      {status.online?'Mapzen':status.pngFiles===1?'1 PNG local':status.pngFiles+' PNG locaux'} · {status.tiles===1?'1 tuile':status.tiles+' tuiles'}
      {status.levels.length?' · z'+status.levels.join(' / z'):''}
      {status.loading?' · Lecture en cours':status.pending?' · Activation à la reprise':''}
    </p>}
    {!!status.networkErrors&&<p role="alert">{status.pngFiles?'Lecture PNG incomplète':'Relief en ligne incomplet'}. Les autres grilles couvrent les zones manquantes.</p>}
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
