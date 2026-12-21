# SPEE 15 · De la côte aux nuages

## Parcours de contrôle

À la date de départ, rejoindre la côte atlantique française à **44,8° N, 1,23901° O**. À pied, regarder vers le sud-ouest. L’écume avance vers le bord de l’eau, se disloque puis laisse reparaître la surface. En vol, descendre à quelques dizaines de mètres au-dessus de l’océan, vers **7° N, 26° O**, en gardant l’horizon dans le cadre. Les reflets suivent les vagues et le regard. La touche **V** change la caméra. **T** passe en vision thermique.

À **7° N, 25,69° O**, monter vers **3 458 m** pour traverser un banc de nuages. La position du banc dépend de la date simulée. La lumière sur la coque baisse et la portée visuelle diminue à mesure que le vaisseau entre dans la couche. Continuer jusqu’à 37 km puis franchir 120 km. La commande de vol reste au joueur.

## Rendu terrestre

Le champ tridimensionnel suit une couche située entre **1 580 et 6 580 m**, mesurés dans le repère de l’ellipsoïde WGS84 avec une correction de son aplatissement. Un rayon peut traverser deux tronçons de la couche près de l’horizon. L’intégration exclut l’espace clair entre les deux et s’arrête à la face visible de la Terre. La densité tient compte du relief local. Le premier voile mesurable fournit une profondeur pour la comparaison avec les maillages.

Une grille de 64³ octets, interpolée dans les trois directions, donne la forme des masses d’eau en suspension. Une rotation autour de l’axe polaire suit le temps astronomique de la mission et le même cycle de quinze jours que le ciel orbital. Les ombres sur le sol et l’eau utilisent une estimation de la colonne vers le Soleil. Les objets proches reçoivent un éclairage calculé à la caméra. Les nuages prennent les tons du couchant, s’assombrissent de nuit et utilisent une palette froide en thermique.

La houle additionne quatre ondes au maximum, de longueurs nominales 34, 17, 8,6 et 4,1 m. La phase dépend du temps de simulation et de la position terrestre en mètres. Recentrer la grille locale préserve la phase. Les déplacements verticaux atteignent au plus **32,8 cm** et s’estompent entre 42 et 240 m de l’œil. Au-delà, les normales filtrées et les variations de couleur prennent le relais. Les hauts-fonds, les eaux intérieures et les abords des quais atténuent la houle. La distance signée à la rive pilote le ressac.

## Budgets

Le réglage **Affichage et performances** agit sur les nuages et la mer. Chaque profil limite la taille de l’image intermédiaire en fonction des dimensions effectivement rendues. La composition finale reste à la résolution de la scène.

| Profil | Taille par axe | Plafond de pixels | Pas par rayon près du sol | Sondes vers le Soleil | Ondes |
|---|---:|---:|---:|---:|---:|
| Économie | 38 % | 57 600 | 8 | 0 | 2 |
| Adaptatif | 54 % | 147 456 | 14 | 1 | 3 |
| Haute définition | 75 % | 368 640 | 24 | 2 | 4 |

La traversée s’arrête plus tôt quand la transmittance tombe sous 1,6 %. Le nombre maximal de pas diminue de 42 à 170 km pour atteindre quatre. Entre 52 et 181 km, la couverture orbitale remplace progressivement le volume. Au-dessus de 181 km, la traversée 3D est désactivée. Le passage au moteur orbital proprement dit s’effectue entre 160 et 226 km pendant un vol spatial.

Le rendu utilise **WebGL 2** sans WebGPU. Une texture de bruit de 256 Kio est partagée entre les matériaux. La cible couleur et profondeur consomme au plus environ 2,81 Mio en haute définition à raison de huit octets par pixel, hors surcoût du pilote. Les lectures synchrones de pixels sont réservées aux tests.

## Contrôles automatisés

Depuis la racine du dépôt, avec Node 24 et Chromium installé, lancer les deux groupes séparément. La variable `SPEE_QA_CAPTURE` est facultative.

```sh
node --test --test-isolation=none tests/spee-atmosphere.test.mjs tests/spee-planet-terrain.test.mjs tests/spee-planet-water.test.mjs
SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium SPEE_QA_CAPTURE=work/spee15-clouds node --test --test-isolation=none tests/spee-planet-view.test.mjs tests/spee-shuttle-view.test.mjs
```

Sous Chromium avec SwiftShader à 640 × 360, les images de contrôle mesurent environ **11 %** d’opacité moyenne du calque au-dessus de l’Atlantique en adaptatif, puis **54 %** dans le banc en haute définition. La vue, la position et le profil diffèrent entre ces mesures. À pose et date fixes, l’empreinte du calque reste stable quand la houle avance. Le changement de date déplace le champ. Les tests contrôlent aussi les pôles, le passage du méridien 180°, les hauts lacs, le changement de format, les deux sens de traversée de 120 km et la libération des textures. Ces mesures sur moteur logiciel ne prédisent pas la cadence sur une carte graphique.

## Limites

Les nuages et la houle sont synthétiques. Le champ planétaire conserve la date et la couverture de la carte orbitale. Les précipitations et rafales propres aux [sites scénarisés](meteo.md) relèvent de leur simulation locale. La couche unique, la vitesse de rotation commune et les ombres approchées peuvent produire des écarts avec cette météo. La profondeur réduite peut laisser de fins décrochements près des crêtes qui traversent un banc.

Les reflets projettent le ciel visible dans le cadre. Une estimation directionnelle prend le relais hors champ et en économie. La coque et les bâtiments ne sont pas réfléchis. Les marées, les courants de pleine mer et la flottabilité des véhicules restent à développer. La simulation conserve les hauteurs de référence, les limites d’eau, les collisions et les règles de pose.
