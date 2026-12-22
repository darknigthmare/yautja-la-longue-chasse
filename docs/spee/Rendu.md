# Rendu des mondes lointains

Story : SPEE-RENDU-A. Ciel, météo, nuages, lumière et sol des mondes hors de la Terre.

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

## Vérifications

- `tests/spee-exo-sky.test.mjs` : météo déterministe, bornée et continue ; air sans valeur
  négative ; couchant plus chaud que midi sous toutes les teintes.
- `node scripts/qa-spee-exo-hunt.mjs ciel` : onze ciels tirés de vrais lieux du catalogue.
  `SPEE_QA_SKY` choisit les scènes, `SPEE_QA_QUALITY` le palier.
- Captures relues à l'œil : `production/qa/evidence/spee-rendu-20261222/`.

## Limites

- Aucune mesure sur une vraie carte graphique : le conteneur dessine en logiciel. Le palier
  par défaut est à confirmer sur machine de joueur.
- Les combats de la recette tournent au palier Économie, sinon la lenteur du dessin logiciel
  fausse leur durée.
- L'herbe et le feuillage détaillé viennent dans le lot suivant.
