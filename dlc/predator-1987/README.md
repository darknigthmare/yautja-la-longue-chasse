# Predator (1987) — Chasseur / Proie

La version active de cette branche est **V0.4.0 candidate 6**. Ce lot ajoute 22 PNG natifs : cockpit et équipage vus de dos, accessoires côtiers, structures et intérieur du camp, effets d’eau, de poussière et d’impact, panne du camouflage et cadre de pare-brise final. Il conserve les soutiens successifs de Poncho, les soins en gros plan et les deux atlas de candidate.5 : huit cellules de marche et quatre de nage. Le lot total comprend 139 PNG indexés, dont 137 actifs, et six études archivées à part. Les archives précédentes restent conservées.

## Jouer au dossier complet

Ouvrir [JOUER_PREDATOR_1987.html](v0.4.0/JOUER_PREDATOR_1987.html) en conservant `runtime-assets/` à côté. **Le HTML seul ne contient pas les images.** Le dossier complet fonctionne hors ligne avec des chemins relatifs.

Pour le lecteur du jeu principal :

```sh
node scripts/prepare-archive-dlc-runtime.mjs predator-1987
```

Le catalogue garde `predator-1987` et le piédestal `predator`. La préparation conserve les espaces de sauvegarde par chasseur, la pause et le retour au Mausolée. Ce raccord dans une branche ne constitue pas une publication en production.

## Parcours et contenu

L’ouverture orbitale précède les deux scènes d’arrivée et les 16 chapitres humains sans changer leurs indices; les 12 chapitres du Jungle Hunter sont conservés. Le départ comprend un cockpit, quatre compositions en cabine rouge montrant les sept membres de l’escouade, puis un portrait serré de l’équipier de porte avant la descente en corde. Le M134 de porte reste manquant après un refus du générateur ; les mains et l’arme sont hors de ce cadrage partiel. Les bassins des sept membres assis de l’escouade sont raccordés à la banquette peinte; le poste cassette apparaît avec Mac et Blain. Le camp relie la sacoche au pick-up et la pompe à ses deux brins de courroie; la confrontation avec Dillon donne accès à un insert du bureau. Un poste bas et une passerelle apparaissent dès H04 ; l’assaut ajoute sacs, panier, fumée et débris. Après la neutralisation, un insert de salle commune et sa jarre sur table reprend le même objectif H05:1. Les soins présentent deux gestes fixes successifs. Poncho est d’abord soutenu par Dutch et Anna en H10, puis par Dutch seul en H11/H12, Anna marchant devant; P09 conserve la cible et Anna séparée. La chute après H12 rejoint H13, où Dutch nage avant de ramper sur la berge et de se couvrir de boue. Les filets intact/occupé/déchiré, les blessures et le duel conservent leurs états distincts. L’écume raccorde la chute à l’eau et les petits arcs suivent le Hunter pendant sa panne. Les flammes et étincelles apparaissent lors des impacts nocturnes. Le final montre le champignon lointain à travers le pare-brise, l’extérieur après explosion puis Dutch et Anna assis dans la cabine.

La plage, l’héliport, les deux appareils Bell, la Jeep, le camion bâché, les palapas et les tenues civiles demandées ont des images indépendantes. Les figurants civils ne sont pas des cibles. Le carnet visuel expose les ressources et 38 panoramas; il n’annonce pas 38 missions supplémentaires.

## Documents utiles

| Document | Contenu |
|---|---|
| [Version active](v0.4.0/README.md) | Utilisation, contrats graphiques, sauvegardes et commandes |
| [Bilan de livraison courant](v0.4.0/docs/DELIVERY_CONTINUATION_20261206B.md) | 22 nouvelles ressources, septième cinématique, raccords et preuves |
| [Premier lot du 6 décembre](v0.4.0/docs/DELIVERY_CONTINUATION_20261206.md) | Poses de cabine, soutien de Poncho, soins, marche et nage |
| [Récupération précédente](v0.4.0/docs/DELIVERY_CONTINUATION_20261205.md) | Archives récupérées et lot historique candidate4 |
| [Audit film](v0.4.0/docs/FILM_SCENE_AUDIT_20261205.md) | Références et 26 séquences, décisions de modèles/tenues |
| [Couverture courante](v0.4.0/docs/SCENE_COVERAGE_CONTINUATION_20261206B.md) | Images présentes, sélection par étape, états partiels et manques |
| [Manifeste](v0.4.0/src/art-manifest.json) | PNG, dimensions, alpha, provenance, activation |
| [Livraison](v0.4.0/ASSET_BUILD.json) | Comptes et empreintes des fichiers réellement livrés |
| [Vérifications de continuation](qa/continuation-20261206B/) | Scènes, effets, packaging, captures et empreintes de build |
| [Sources artistiques](v0.4.0/art-source/) | Prompts, références, réemplois et études non actives |
| [Archives](archives/) | Livraisons V0.1–V0.3 inchangées |

Chaque PNG conserve ses octets natifs. Les WebP sont des conversions sans perte contrôlées pixel par pixel. Le manifeste sépare les **poses fixes**, les **décors** et les **deux atlas de poses articulées**. Les douze cellules ne sont pas douze fichiers PNG supplémentaires. La marche, la nage et les autres actions restantes gardent leurs limites de production et de revue. La fidélité artistique 1:1 n’est pas certifiée par le build ou les tests; les détails hors champ et les reconstructions sont indiqués dans les provenances.
