# SPEE 14 · Relief de Mercure, Vénus, Cérès et Encelade

Les quatre grilles ajoutent **4 147 200 cellules** aux produits [LOLA et MOLA](altimetrie-lune-mars.md). L’atlas, le vol manuel, la caméra de poursuite, le contrôle de pose et les déplacements au sol utilisent les mêmes cotes. Chaque grille a 1 440 colonnes et 720 lignes, avec un pas de 0,25°. Le premier centre est à 89,875° N et 0,125° E. Le moteur interpole les mesures entre les centres et raccorde le méridien origine et les pôles.

| Astre et source originale | Pas équatorial du jeu | Unité du mot signé | Minimum et maximum encodés |
| --- | ---: | ---: | ---: |
| Mercure · [MESSENGER, NASA / USGS, Becker et coll. 2016, via GMT](https://oceania.generic-mapping-tools.org/server/mercury/mercury_relief/mercury_relief_15m_p.grd) | 10,645 km | 0,5 m | −5 339,5 à +4 124,5 m |
| Vénus · [Magellan, NASA / USGS, Sandwell 2012, via GMT](https://oceania.generic-mapping-tools.org/server/venus/venus_relief/venus_relief_15m_p.grd) | 26,406 km | 0,5 m | −2 958,5 à +10 156,5 m |
| Cérès · [Dawn Gravity Team, NASA / JPL, SPC ICQ 256 v2](https://naif.jpl.nasa.gov/pub/naif/DAWN/kernels/dsk/dawn_ceres_grv_icq0256_v2.bds) | 2,049 km | 1 m | −27 277 à +17 240 m |
| Encelade · [Cassini, NASA / JPL, Park et coll. 2024, SPC ICQ 256](https://naif.jpl.nasa.gov/pub/naif/CASSINI/kernels/dsk/cas_enceladus_ssd_spc_0256icq_v1.bds) | 1,100 km | 0,25 m | −5 301 à +5 713 m |

Le pas équatorial est la distance entre deux centres sur la sphère du catalogue. La résolution des observations varie avec la couverture des instruments. Le pas d’encodage vertical décrit l’arrondi du fichier. Il ne garantit aucune précision de mesure au décimètre.

## Référentiels et limites

- GDAL restitue les cotes métriques des grilles GMT de Mercure et Vénus avec leur échelle et leur décalage. Le script réordonne les colonnes pour commencer à 0° E. Le moteur applique ces hauteurs au rayon moyen du catalogue sans reconstruire le géoïde.
- Pour les deux modèles de forme DSK, SPICE intersecte chaque rayon avec le maillage dans son repère fixe IAU. Le script soustrait 469 700 m sur Cérès et 252 100 m sur Encelade. Les cotes intègrent donc l’aplatissement du corps. La dépression polaire de Cérès à −27 km représente en grande partie cette forme globale.
- La sélection et le rendu effectuent cinq corrections de rayon pour les deux DSK et deux pour les autres grilles. Le disque est dessiné depuis ses faces arrière dans l’atlas pour garder le sol visible quand la caméra passe sous le rayon moyen. Le limbe reste sphérique aux incidences rasantes.
- La distance de vol et la gravité suivent le catalogue. Le relief module les hauteurs locales. Une zone nivelée de jeu protège la rampe et les points de prélèvement. Les ondulations sous la maille, les rochers, la lumière et la brume de Vénus restent des approximations visuelles.
- Les six sources encodées sont livrées avec le module. Trois grilles décodées restent en cache, soit 9 357 120 octets de hauteurs et d’ombrages hors textures et références actives. Les disques de dix pixels de rayon ou moins évitent la texture d’altimétrie. En survol, le terrain reste chargé sur 360°. La suppression des anneaux centraux sous le seuil de détail réduit le nombre de triangles de 31 616 au sol à 16 512 à 48 km.

## Reproduction et contrôle

La préparation hors jeu utilise NumPy, SpiceyPy et les commandes GDAL `gdalinfo` et `gdal_translate`. Sans argument, le script télécharge les quatre fichiers. Un répertoire fourni en argument permet de travailler sur des originaux locaux. Le script vérifie leur SHA-256 et écrit une seconde empreinte des hauteurs quantifiées dans chaque JSON. Le jeu fonctionne hors ligne avec les fichiers livrés.

```sh
python3 scripts/prepare-spee-other-reliefs.py
node --experimental-strip-types --test --test-isolation=none tests/spee-body-dem.test.mjs tests/spee-other-reliefs.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/spee-mapped-flight.test.mjs tests/spee-remote-flight.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node scripts/qa-spee-body-dem.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test tests/spee-mapped-view.test.mjs
```

Les contrôles comparent chaque mot des quatre grilles aux octets de la texture, puis vérifient les hauteurs de Caloris, Maxwell Montes, Occator et des fractures australes d’Encelade. Le contrôle WebGL inclut une caméra à 12,5 km du sol dans la région australe de Cérès et la restitution des ressources graphiques en fin de visite.
