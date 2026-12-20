# SPEE · Surfaces des mondes solides

Le registre `worlds.ts` ajoute 29 destinations à la Terre. Mercure, Vénus, Mars, les cinq planètes naines et les 21 satellites du [catalogue solaire](systeme-solaire.md) disposent chacun d’au moins un repère de jour au départ de la simulation, le 20 mars 2026 à 13 h UTC. Le Soleil et les quatre planètes géantes restent exclus des sites de pose conformément à [SPEE V2.8](../spee/SPEE_Systemes_Stellaires_V28.md).

## Choisir un site

Les 61 repères associent des régions identifiables et des points de jeu définis géométriquement. Leurs coordonnées figurent dans `WORLD_SITES`. Les noms de formations renvoient au [Gazetteer of Planetary Nomenclature de l’USGS et de l’UAI](https://planetarynames.wr.usgs.gov/). Les régions des missions Apollo 11, Perseverance, Curiosity, InSight, Venera 13 et Huygens utilisent des positions arrondies. Les méridiens, belvédères et points de latitude sont des repères de jeu. Aucun de ces points ne garantit la reproduction locale du relief ou des vestiges d’une mission. Le site libre est arrondi à cinq décimales pour obtenir un identifiant stable. C’est une résolution de stockage.

Les latitudes sont planétocentriques, les longitudes positives vers l’est dans [−180°, 180°[. Un choix au pôle est rattaché au méridien zéro. Les coordonnées tangentes ont X vers l’est, Y vers le haut et Z vers le sud. La conversion tient compte de la courbure en calculant la norme du point décalé depuis le centre. La Terre conserve WGS84 et les hauteurs de référence terrestres restent interdites sur les autres corps.

## Profils de vol

Le rayon moyen et la masse proviennent du catalogue solaire. Au-dessus du rayon de référence, la pesanteur vaut GM/(R+h)². Les altitudes négatives sont ramenées à zéro pour les profils hors Terre. Le calcul ignore relief, marées, aplatissement et force centrifuge. L’altitude de transfert vers le guidage vertical et celle du début d’approche sont des réglages de jeu en mètres.

| Corps | Début d’approche | Guidage vertical |
|---|---:|---:|
| Terre | 408 000 | 120 000 |
| Mars | 250 000 | 110 000 |
| Vénus | 320 000 | 140 000 |
| Titan | 400 000 | 180 000 |
| Lune | 100 000 | 30 000 |
| Phobos | 2 200 | 700 |
| Déimos | 1 800 | 600 |
| Autres | 24 000 à 180 000 | 8 000 à 60 000 |

Les profils sont conçus pour un véhicule propulsé. Leur stabilité orbitale n’est pas garantie, en particulier dans l’atmosphère étendue de Titan ou au voisinage d’une très petite lune.

### Atmosphères

| Corps | Pression au sol (Pa) | Température (K) | Gaz dominant |
|---|---:|---:|---|
| Vénus | 9 200 000 | 737 | CO₂ |
| Mars | 610 | 210 | CO₂ |
| Titan | 146 700 | 94 | N₂ |
| Pluton | 1 | 44 | N₂ |
| Triton | 1,4 | 38 | N₂ |

Les valeurs de référence sont des ordres de grandeur issus des [fiches planétaires NASA](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) et des aperçus de [Titan](https://science.nasa.gov/saturn/moons/titan/facts/), [Triton](https://science.nasa.gov/neptune/moons/triton/facts/) et [Pluton](https://science.nasa.gov/dwarf-planets/pluto/facts/). Les profils verticaux, couleurs, dangers textuels, températures de surface et seuils sont des paramètres simplifiés de simulation. La pression de Pluton et celle de Triton varient en réalité avec les saisons.

L’équilibre hydrostatique des gaz parfaits est intégré par couches à gradient thermique constant en hauteur géopotentielle Rh/(R+h), puis à température constante. La densité vaut p/(RₛT) et la célérité acoustique √(γRₛT). Le modèle néglige vents, nuages, variations saisonnières et non-idéalité du CO₂ dense. Le seuil de 10⁻⁷ Pa coupe la traînée et le son. Sur les autres astres, les exosphères et jets sont négligés. Le vide donne pression, densité et célérité nulles. La température indiquée y concerne le sol.

## Ciel et jours simulés

Le vecteur héliocentrique J2000 est inversé puis tourné dans le repère du corps. Les pôles moyens et les méridiens suivent les conventions du [rapport UAI sur les coordonnées cartographiques](https://doi.org/10.1007/s10569-017-9805-5) et du catalogue solaire. La Lune reçoit le terme principal de précession du pôle. Pour les vingt autres satellites synchrones, le plan est calculé à partir de deux positions séparées d’un quart d’orbite, avec le parent sur le méridien zéro à l’équateur. Hauméa, Makémaké et Éris utilisent les orientations de simulation du catalogue. Les occultations, la réfraction, le relief masquant le Soleil et le temps de propagation lumineuse sont exclus de ce calcul.

Quelques créneaux indicatifs de Soleil au-dessus de l’horizon dans le scénario de mars 2026, en UTC. Les transferts interplanétaires font avancer l’heure de mission.

| Site | Créneau de jour |
|---|---|
| Lune, Tsiolkovski | Déjà éclairé le 20 mars à 13 h, jusqu’au 30 mars vers 04 h 40 |
| Lune, mer de la Tranquillité | Du 24 mars vers 02 h 40 au 7 avril vers 21 h 40 |
| Mars, Jezero | Le 21 mars, environ 03 h 15 à 14 h 30 |
| Europe, belvédère de Jupiter | Du 21 mars vers 03 h 30 au 22 mars vers 23 h 30 |
| Titan, plaine de Huygens | Du 27 mars vers 10 h 50 au 4 avril vers 09 h 45 |

## Contrôles

La commande `node --experimental-strip-types tests/spee-worlds.test.mjs` vérifie le catalogue, les identifiants de sauvegarde, la séparation entre les mondes, le jour de départ, la variation de gravité et les couches atmosphériques, les axes locaux, la direction des parents, ainsi que l’alternance sur la face visible de la Lune.
