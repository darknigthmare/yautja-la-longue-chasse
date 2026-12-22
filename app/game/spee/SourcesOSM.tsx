import region from './data/osm-riviera-source.json' with { type: 'json' };
import districts from './data/osm-sources.json' with { type: 'json' };
import { localRegions, osmRegion } from './osm';

const sources=[...districts,{dateBasis:'replication',...region}];
function download(file: string, value: unknown, indent?: number) {
  const blob = new Blob([JSON.stringify(value, null, indent) + '\n'], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SourcesOSM() {
  const { attributionUrl, attribution, licenceUrl } = sources[0];
  return <details>
    <summary>{attribution} · ODbL 1.0</summary>
    <p>
      <a href={attributionUrl} target="_blank" rel="noopener noreferrer">{attribution}</a>
      {' · '}<a href={licenceUrl} target="_blank" rel="noopener noreferrer">Licence ODbL 1.0</a>
    </p>
    <p>Extraits historiques. Les hauteurs et largeurs absentes de la carte sont estimées.
      L’astérisque indique la dernière modification connue quand la date de réplication manque.</p>
    <p>Télécharger les bases dérivées sous ODbL 1.0 en JSON ou consulter les extraits sources en PBF.</p>
    <div style={{ display: 'grid', gap: 6 }}>
      {sources.map(({ id, name, file, url, date, dateBasis, origin: [lon, lat] }) => {
        const zone = osmRegion({ lon, lat, id });
        return <div key={id} style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" disabled={zone?.id !== id} onClick={() => download(file, zone)}>{name}</button>
          <time dateTime={date}>{date.slice(0, 10).split('-').reverse().join('/')}{dateBasis === 'latest-edit' && '*'}</time>
          <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Source PBF de ${name}`}>PBF</a>
        </div>;
      })}
    </div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
      {[...localRegions.entries()].map(([key,data])=><button type="button" key={key}
        onClick={()=>download(data.file,data)}>{data.name} · local</button>)}
      <button type="button" onClick={() => download('osm-sources.json', sources, 2)}>Manifeste et empreintes</button>
    </div>
  </details>;
}
