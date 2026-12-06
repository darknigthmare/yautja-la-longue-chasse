# Monde natal — Exploration de terrain V232

## Suite de la Traversée libre

Cette passe poursuit la V231 du 4 décembre 2026 à partir de `a784044`, elle-même
basée sur la branche d’intégration `codex/bible-consolidation-20261203` à
`15c78e760604a2af57b90310f29e41d69f6d9ea1` (PR252). La géographie V231 est
conservée : 96 000 × 72 000 unités, dix régions, soixante secteurs, 422 formes de
terrain et cent itinéraires. Les nouveaux contenus donnent des usages à ces
espaces sans modifier les dimensions du chasseur ou les collisions historiques.

## Soixante sites utilisables

Chaque région possède six sites : une halte, deux vigies, deux caches et une
mémoire du clan. Les identifiants sont dérivés des secteurs existants et restent
stables. Les notes décrivent le paysage propre à la région ; elles sont des
créations du jeu, et ne déclarent aucun nouveau lieu canonique de la franchise.

| Type | Nombre | Geste et résultat |
| --- | ---: | --- |
| Halte | 10 | S’arrêter à portée, puis se reposer avec E. Une ration par halte et par sortie ; refus lorsqu’une menace proche attaque ou avertit. |
| Vigie | 20 | Relever le paysage depuis son accès praticable ; inscrire le texte dans le carnet. |
| Cache | 20 | Fouiller et rapporter les matériaux régionaux. Le registre de campagne refuse le double butin lors des sorties suivantes. |
| Mémoire du clan | 10 | Lire et honorer le lieu sans emporter sa stèle. L’honneur utilise le barème de sanctuaire existant, une seule fois par lieu. |

Le poste doit être à moins de 110 unités, à la bonne altitude, et le chasseur
doit être pratiquement immobile. Le même helper détermine le message à l’écran
et l’acceptation par le moteur. Maintenir E ne répète pas la nouvelle interaction :
une nouvelle pression est requise. Les combats, portes et opérations déjà
présentes conservent leur priorité.

Les sites suivent les approches et rampes existantes. Les deux accès gênés par
des intersections de terrain disposent de détours contrôlés ; le poste du Ravin
des lianes occupe son approche basse accessible. Les décors n’ajoutent pas de
collision invisible. Les contrôles parcourent les approches dans les deux sens
avec un rayon de vingt unités, puis vérifient la portée et l’altitude du point
d’usage.

Trois rampes traversées par une route — premiers secteurs de la Côte des
Léviathans, de la Réserve Interdite et des Marches de Cendre — emploient une
projection corrigée depuis la hauteur physique. Une grille de 25 points et ses
marges natives sont composées une seule fois, puis réutilisées comme une image.
Le cache garde au plus quatre images de 1 024 × 1 024 pixels. Les 57 autres rampes
conservent leur projection affine. Ce raccord améliore l’accord entre le chasseur
et le sol illustré, sans déplacer les collisions ; l’erreur visuelle résiduelle
est mesurée dans la recette QA.

Une halte restaure 25 points de santé et 35 points de souffle au chasseur à
pied, ou 35 points d’endurance à une monture. Elle ne répare pas les blessures
de la monture. Pour un véhicule, elle permet seulement le refroidissement :
aucune réparation de coque ni recharge de carburant gratuite n’est attribuée.
Toutes les valeurs restent plafonnées à leurs limites existantes.

## Carnet, atlas et commandes

Le carnet s’ouvre avec **J**, la carte avec **M**, et la pause avec **Échap**.
Ces fenêtres suspendent la simulation et libèrent les commandes maintenues.
Le focus clavier reste dans la fenêtre ouverte, puis revient au terrain à sa
fermeture.

Les pressions brèves sur E, Entrée ou le bouton d’interaction sont conservées
jusqu’au prochain pas enregistré. Un relâchement est enregistré avant une seconde
pression si aucun pas n’a observé la remontée de la touche. La pause et la perte
de focus purgent cette attente. Une découverte actualise immédiatement le HUD ;
ses mises à jour ne provoquent plus un second dessin complet de la scène active.

- L’atlas affiche les dix portes et les soixante sites, avec leur état découvert.
- La sélection de région donne accès aux six sites correspondants.
- Un clic sur l’atlas ou une entrée de la liste place le même repère. La liste
  reste utilisable au clavier et au tactile.
- « Repérer le site le plus proche » sélectionne un site encore inconnu ; cette
  action ne déplace pas le joueur.
- Le carnet indique le total, la progression régionale et le texte des lieux
  effectivement examinés. Les lieux encore inconnus gardent une invitation à
  les explorer.
- Les découvertes déjà rapportées sont relues depuis le registre de campagne.
  Elles sont fusionnées aux découvertes de la sortie pour l’affichage seulement.

Le Garage passe la traversée en surface de jeu couvrant le viewport. Le cadre
de l’exercice `/dev` conserve ses sélecteurs de départ pour les vérifications.
Les contrôles tactiles et les quatre ordres du chien restent disponibles à
l’écran.

Le bouton de plein écran utilise la fonction native du navigateur lorsqu’elle
est disponible. Si elle est refusée ou absente, la traversée occupe toute la
fenêtre ; « Réduire la vue » rend le cadre précédent. Le focus reste dans cette
vue et revient au terrain après le changement.

L’exercice permet aussi d’ajouter un chien de chasse avec un lien d’essai de 100.
Il est placé près du chasseur au départ régional ; ce compagnon et ses résultats
restent propres au registre temporaire de l’essai.

## Ordres du chien reproductibles

Les commandes **1 Rappeler**, **2 Pister**, **3 Rabattre**, **4 Attaquer** sont
placées dans la prochaine commande simulée et enregistrée. L’interface ne
modifie plus directement l’état du chien en dehors du relevé. La pause, le
changement de visibilité et la perte de focus effacent les commandes en attente.

Les ordres occupent des bits supplémentaires dans le champ de flags du segment
existant. Les anciens segments conservent leurs quatre nombres et leur sens.
Le validateur rejette les codes d’ordre inconnus. Le rejeu exécute les mêmes
ordres aux mêmes pas ; les permissions liées au lien avec le chien restent
vérifiées par la fonction de commande existante.

## Images et atmosphères

Le lot graphique V232 contient une station indépendante pour chacune des dix
régions. Les fichiers de rendu sont sous `public/game/homeworld/traversal-v232/`.
Les PNG d’origine, les prompts réellement soumis, les empreintes, les dimensions
et les mesures d’alpha sont conservés dans
`art-source/homeworld-traversal-v232/`. Le script
`tools/build-homeworld-traversal-art-v232.mjs` construit les formats de rendu et
le catalogue à partir de ces fichiers.

Les postes suivent la direction artistique déjà utilisée : basalte, métal usé,
os, racines et matières propres au biome. Une largeur de 160 à 180 unités est
utilisée en scène, avec un pivot bas de 0,83. La structure passe derrière ou
devant les acteurs selon sa position au sol ; elle devient partiellement
transparente lorsqu’elle masque le chasseur. Les sources sont des images
indépendantes, pas des frames d’animation ni des morceaux d’un atlas.

Les dix atmosphères sont : neige, pluie d’orage, embruns, pollen, spores
luminescentes, pluie sous la canopée, sable vitrifié, vapeur, cendres et poussière.
Leur horloge est celle de la simulation. Leur budget ne dépasse jamais 64
particules à l’écran, dont huit volutes au maximum pour la vapeur. L’option
système de réduction des animations supprime les particules et conserve une
légère teinte régionale. Ces effets sont décoratifs ; les dangers restent
déterminés par le terrain physique existant.

Le renderer distingue les images chargées, en cours de chargement et absentes.
Les ressources sont demandées uniquement lorsqu’un site entre dans le champ de
la caméra. Un symbole de navigation ne constitue jamais une preuve de chargement
du sprite correspondant.

## Compatibilité et sauvegarde

La nouvelle interface crée explicitement `worldVersion: 231` et
`explorationVersion: 232`. L’absence du second champ conserve la simulation
antérieure : aucun site ni soin V232 n’est ajouté au rejeu d’une ancienne sortie.
L’absence du premier champ garde le monde V225.

Les découvertes, caches et mémoires rejoignent les tableaux existants du
registre des terres sauvages après le rejeu de la sortie. Les connaissances
affichées au départ ne sont pas injectées dans le setup et ne permettent donc
pas d’obtenir une récompense sans l’interaction jouée. Les identifiants déjà
réglés empêchent de redonner les matériaux ou l’honneur à la sortie suivante.

La limite historique de trente minutes actives et de vingt mille segments est
conservée. La V232 ne prétend pas ajouter une sauvegarde de la sortie en cours
après fermeture de la page, ni un règlement asynchrone de plusieurs heures.

## Contrats de code

| Domaine | Source |
| --- | --- |
| Sites, approches, textes, portée, soin et butin | `app/game/systems/homeworldExplorationV232.ts` |
| Simulation, enregistrement et rejeu | `app/game/systems/homeworldOpenWorldV225.ts` |
| Règlement durable et idempotence | `app/game/systems/homeworldWildsV229.ts` |
| Terrain, atlas et chargement des sprites | `app/game/homeworldTraversalRendererV231.ts` |
| Projection des rampes traversées par une route | `app/game/homeworldTraversalRampProjectionV232.ts` |
| Atmosphères bornées | `app/game/homeworldTraversalAtmosphereV232.ts` |
| Commandes, carnet et pause | `app/game/HomeworldOpenWorldV225.tsx` |
| Entrée de campagne et connaissances antérieures | `app/game/MobilityGarage.tsx` |
| Exercice sans récompense de campagne | `app/dev/campaign-exercise.tsx` |

Les preuves et leurs limites sont consignées dans
[`docs/qa/homeworld-traversee-v232.md`](qa/homeworld-traversee-v232.md).
Le statut artistique des nouveaux sprites reste « généré, intégré et contrôlé
techniquement, en attente de revue artistique humaine ». La création de régions
originales et une compilation réussie ne certifient pas une fidélité canonique 1:1.
