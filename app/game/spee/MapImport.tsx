import { useEffect, useState } from 'react';
import { installMap } from './mapDepot';
import type { Site } from './geo';
import css from './SpeeMode.module.css';

export function MapImport({select,close}:{select:(site:Site)=>void;close:()=>void}) {
  const [error,setError]=useState('');
  const [pending,setPending]=useState(false);
  useEffect(()=>{
    function escape(e:KeyboardEvent){if(e.key==='Escape'&&!pending) close();}
    window.addEventListener('keydown',escape);
    return ()=>window.removeEventListener('keydown',escape);
  },[close,pending]);
  return <section className={css.overlay} role="dialog" aria-modal="true" aria-label="Importer un quartier">
    <form className={css.dialog} onSubmit={async e=>{
      e.preventDefault();
      const fields=new FormData(e.currentTarget);
      const file=fields.get('map') as File, grid=fields.get('grid') as File;
      setError('');setPending(true);
      try {select(await installMap(file,grid.size?grid:undefined));}
      catch(e) {setError(e instanceof Error?e.message:'Impossible de lire ce quartier.');}
      finally {setPending(false);}
    }}>
      <h2>Importer un quartier</h2>
      <p>Choisis un petit extrait OpenStreetMap avec ses limites géographiques et une zone dégagée. Les bâtiments et voies sont convertis en mètres. Sans données d’altitude disponibles, le sol reste plat.</p>
      <label htmlFor="spee-local-osm">Fichier OSM XML ou JSON SPEE · 8 Mio max.</label>
      <input type="file" id="spee-local-osm" name="map" accept=".osm,.xml,.json" required/>
      <label htmlFor="spee-local-hgt">Relief SRTM facultatif · .hgt brut</label>
      <input type="file" id="spee-local-hgt" name="grid" accept=".hgt"/>
      <small>Six quartiers locaux par navigateur. Conserve les fichiers d’origine pour réinstaller les mêmes cartes avant de transférer une partie. Aucune donnée envoyée en ligne.</small>
      {error&&<p role="alert">{error}</p>}
      <div className={css.row}>
        <button className={css.primary} disabled={pending} type="submit">{pending?'Vérification…':'Installer et sélectionner'}</button>
        <button disabled={pending} type="button" onClick={close}>Fermer</button>
      </div>
    </form>
  </section>;
}
