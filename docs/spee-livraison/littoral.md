# SPEE · Littoral et sélection des points libres

La sélection terrestre utilise les surfaces émergées Natural Earth au 1:50 000 000. Dans les extraits locaux OpenStreetMap, les polygones d’eau conservent la priorité pour distinguer quais, digues et bassins. Hors de ces extraits, le masque global permet notamment de sélectionner La Réunion, la Guadeloupe, Malte, Ibiza, les Bermudes, Maurice, Tahiti et Mayotte aux points vérifiés.

La précision numérique d’un identifiant `wgs84@` reste de cinq décimales de degré. La ligne de côte est généralisée à petite échelle. Les îlots, rivières, lacs, plages et installations portuaires peuvent être incomplets. La limite d’un polygone ne garantit aucune possibilité réelle d’atterrissage.

## Provenance

**Natural Earth · Nathaniel V. Kelso, Tom Patterson, avec le soutien de NACIS.** Le [dépôt source](https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/README.md) déclare les données dans le domaine public. Le lot du 20 décembre 2026 reprend la [révision retenue par le projet](../planet-coastline-references-v97.md).

| Propriété | Valeur |
| --- | --- |
| Source | [ne_50m_land.geojson](https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_50m_land.geojson) |
| Référence | OGC CRS84, longitude Est puis latitude Nord, degrés, couverture mondiale, sans hauteur |
| Données | 1 420 entités, 1 421 polygones, 1 422 anneaux fermés, 60 669 sommets |
| SHA-256 du GeoJSON | `e874b27a51d146452be360cafb3cc50c86001074a67d534113e6534682f9826b` |
| Fichier du jeu | [land50m.json](../../app/game/spee/data/land50m.json), 901 923 octets, 348 261 octets avec `gzip -n` |
| SHA-256 du fichier du jeu | `e83e9aac5efaadaa4e4ceb81edbd67316d5ce13b4af3f4d8966a02f120bd8cc7` |

Les coordonnées sont stockées sans perte en microdegrés entiers. Chaque anneau commence par une position absolue puis enchaîne les écarts de longitude et latitude. La boîte englobante filtre les anneaux avant le calcul des intersections. Les trous intérieurs sont exclus. Les découpes de la source au méridien de changement de date sont conservées. Le polygone de l’Antarctique s’arrête à 89,998926° Sud. Le test d’appartenance terrestre prolonge sa limite d’environ 120 m jusqu’au pôle.

## Compatibilité

Le jeu tente d’abord le masque actuel. À la relecture d’un identifiant existant uniquement, hors des zones OSM, une position refusée par le nouveau masque est aussi vérifiée contre le [masque historique 1:110 M](../../app/game/data/earthLandNaturalEarth110mV126.json). Les sauvegardes et rapports peuvent ainsi retrouver leurs sites d’origine. Le cache garde la provenance de cette acceptation. Une ancienne position devenue maritime reste interdite à une nouvelle sélection même après la lecture d’une sauvegarde.

## Génération reproductible

Depuis la racine du dépôt, après avoir récupéré le GeoJSON épinglé, la commande suivante reconstruit le fichier utilisé par le jeu. La vérification de l’empreinte précède l’écriture.

```sh
node - /chemin/vers/ne_50m_land.geojson <<'NODE'
const fs=require('node:fs');
const raw=fs.readFileSync(process.argv[2]);
const sha256=require('node:crypto').createHash('sha256').update(raw).digest('hex');
if(sha256!=='e874b27a51d146452be360cafb3cc50c86001074a67d534113e6534682f9826b') throw Error('Source inconnue');
const source=JSON.parse(raw);
const polygons=source.features.flatMap(({geometry:g})=>g.type==='Polygon'?[g.coordinates]:g.coordinates);
const land=polygons.map(polygon=>{
  const bbox=[180e6,90e6,-180e6,-90e6];
  const rings=polygon.map(ring=>{
    if(JSON.stringify(ring[0])!==JSON.stringify(ring.at(-1))) throw Error('Anneau ouvert');
    let x=0,y=0;
    return ring.flatMap(([lon,lat])=>{
      const a=Math.round(lon*1e6),b=Math.round(lat*1e6);
      if(a/1e6!==lon||b/1e6!==lat) throw Error('Perte de précision');
      const delta=[a-x,b-y];
      x=a; y=b;
      bbox[0]=Math.min(bbox[0],x); bbox[1]=Math.min(bbox[1],y);
      bbox[2]=Math.max(bbox[2],x); bbox[3]=Math.max(bbox[3],y);
      return delta;
    });
  });
  return {bbox,rings};
});
const out={
  attribution:'Natural Earth · Nathaniel V. Kelso, Tom Patterson, NACIS',
  license:'Public domain',source:'https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_50m_land.geojson',
  sha256,crs:source.crs.properties.name,unit:'1e-6 degree',land,
};
fs.writeFileSync('app/game/spee/data/land50m.json',JSON.stringify(out)+'\n');
NODE
```

La commande `node --test tests/spee-land.test.mjs tests/spee-flight.test.mjs tests/spee-terrain.test.mjs` couvre les nouveaux sites insulaires, les anciennes sauvegardes, les eaux OSM, le méridien de changement de date, les pôles et le raccord avec les parcours de terrain.

En complément, 2 000 positions tirées avec une graine fixe sur le globe hors de la calotte prolongée ont donné le même résultat avec les anneaux compactés et le GeoJSON original.
