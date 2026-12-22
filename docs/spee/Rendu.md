# Rendu des mondes lointains

Stories : SPEE-RENDU-A, SPEE-RENDU-B. Ciel, météo, nuages, lumière et sol des mondes hors de la Terre.

## Principe

Un seul modèle d'air (`exoSky.ts`) sert au ciel, à la brume, aux nuages, au remplissage
et à la lumière directe. Il est écrit une fois pour les shaders et une fois pour les lampes.
Une seule météo (`exoWeather.ts`) règle la couverture, la chute, le sol mouillé, la brume
et la vitesse du vent. Même monde, même lieu, même heure : même ciel. Rien n'est enregistré.
La direction du vent reste celle que les bêtes sentent pendant la chasse.

| Élément | Module | Méthode |
|---|---|---|
| Ciel, disque, crépuscule | `exoSky.ts` | diffusion simple analytique, teinte propre au monde |
| Nuages | `ExoAtmosphere.ts` | volume parcouru en tampon réduit, bruit 3D 64³ calculé au démarrage |
| Ombre des nuages au sol | `CLOUD_GLSL` | même champ, un échantillon vers le soleil |
| Ombres portées | `ExoAtmosphere.follow` | une carte autour du chasseur, calée sur ses texels |
| Lumière rebondie | `ExoAtmosphere.update` | un rebond du soleil sur le sol, sans calcul global |
| Pluie, neige, cendre, spores, sable | `ExoPrecipitation.ts` | instances autour de l'œil |
| Sol | `exoSoil.ts` | roche selon la pente, pierres, couvert bas, flaques, neige, rides de sable |

**Ce n'est pas Lumen.** WebGL 2 ne permet pas une illumination globale dynamique de ce
type. Le rebond est une approximation uniforme : il ne transporte pas la couleur d'un
objet vers un autre.

## Qualité

Les valeurs sont dans `data/exoSky.json`.

| Palier | Nuages | Ombres |
|---|---|---|
| Économie | une couche plane du même champ | disque peint |
| Adaptatif | 26 pas, tampon 0,4 | 1024 |
| Haute définition | 46 pas, tampon 0,5 | 2048 |

En mode adaptatif, si l'image reste lente à la plus petite résolution, le jeu passe au
palier Économie jusqu'au prochain changement de réglage.

## Végétation (SPEE-RENDU-B)

| Élément | Module | Méthode |
|---|---|---|
| Herbe | `ExoGrass.ts` | touffes par cases de 2,4 m fixées au monde, brins instanciés |
| Couronnes, frondes, troncs, colonnes, chapeaux, rochers | `exoFlora.ts` | formes calculées une fois, matériaux ancrés au monde |

- L'herbe pousse là où le sol peint du couvert bas (`exoTurf`). Elle évite les falaises,
  les forages, les galeries, les ruines et le vaisseau, et s'écarte sous les pas.
- Elle penche dans le sens du vent de la chasse : la regarder dit d'où vient l'odeur.
- La mousse, la neige et la pluie touchent les rochers et les troncs comme le sol.
- Hauteur et largeur des brins par biome : `grass` dans `data/exoSky.json`.
- Détail : brins à trois segments sous 17 m, à un segment au-delà, moins nombreux et plus
  larges avec la distance ; portée 34 m en adaptatif, 50 m en haute définition, aucune en
  économie. Les plantes ont trois niveaux, plus proches de l'œil en économie.
- Le relief d'une case n'est calculé qu'une fois. Le reste du chargement en continu garde le
  découpage existant du terrain et des habitats.

## Vérifications

- `tests/spee-exo-sky.test.mjs` : météo déterministe, bornée et continue ; air sans valeur
  négative ; couchant plus chaud que midi sous toutes les teintes.
- `node scripts/qa-spee-exo-hunt.mjs ciel` : onze ciels tirés de vrais lieux du catalogue.
  `SPEE_QA_SKY` choisit les scènes, `SPEE_QA_QUALITY` le palier.
- `tests/spee-exo-flora.test.mjs` : formes finies et normales unitaires ; herbe fixe dans le
  monde quand le repère se déplace ; absente en économie, en altitude, sur un site et un forage.
- Captures relues à l'œil : `production/qa/evidence/spee-rendu-20261222/` et
  `production/qa/evidence/spee-vegetation-20261222/`.

## Limites

- En dessin logiciel, la végétation coûte environ 15 % de plus par image en économie (deux
  passes, mesure bruitée). Sur la scène de jour, une passe donne 180 puis 279 ms en adaptatif et
  253 puis 344 ms en haute définition ; ces relevés ne sont pas du même moment.
- Les captures `averse`, `cendre`, `couchant`, `neige`, `nuit`, `spores` et thermique précèdent
  le dernier réglage du bord des cailloux.
- Aucune mesure sur une vraie carte graphique : le conteneur dessine en logiciel. Le palier
  par défaut est à confirmer sur machine de joueur.
- Les combats de la recette tournent au palier Économie, sinon la lenteur du dessin logiciel
  fausse leur durée.
