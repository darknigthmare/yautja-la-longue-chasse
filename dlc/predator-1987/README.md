# Predator (1987) — Chasseur / Proie

La version active de cette branche est **V0.4.0 candidate 4**. Elle récupère les livraisons précédentes, ajoute des PNG indépendants guidés par captures et raccorde costumes, accessoires, décors et états de scène aux deux campagnes. Les trois archives originales et la V0.3 restent conservées.

## Jouer au dossier complet

Ouvrir [JOUER_PREDATOR_1987.html](v0.4.0/JOUER_PREDATOR_1987.html) en conservant `runtime-assets/` à côté. **Le HTML seul ne contient pas les images.** Le dossier complet fonctionne hors ligne avec des chemins relatifs.

Pour le lecteur du jeu principal :

```sh
node scripts/prepare-archive-dlc-runtime.mjs predator-1987
```

Le catalogue garde `predator-1987` et le piédestal `predator`. La préparation conserve les espaces de sauvegarde par chasseur, la pause et le retour au Mausolée. Ce raccord dans une branche ne constitue pas une publication en production.

## Parcours et contenu

L’ouverture orbitale précède les deux scènes d’arrivée et les 16 chapitres humains sans changer leurs indices; les 12 chapitres du Jungle Hunter sont conservés. Le départ comprend un temps de vol en cabine rouge puis une descente en corde. Le camp relie la sacoche au pick-up et la pompe à ses deux brins de courroie; la confrontation avec Dillon donne accès à un insert du bureau. Les soins, les filets intact/occupé/déchiré, les blessures et le duel utilisent des états distincts. Le final montre le champignon lointain, l’extérieur après explosion puis Dutch et Anna assis dans la cabine.

La plage, l’héliport, les deux appareils Bell, la Jeep, le camion bâché, les palapas et les tenues civiles demandées ont des images indépendantes. Les figurants civils ne sont pas des cibles. Le carnet visuel expose les ressources et 38 panoramas; il n’annonce pas 38 missions supplémentaires.

## Documents utiles

| Document | Contenu |
|---|---|
| [Version active](v0.4.0/README.md) | Utilisation, contrats graphiques, sauvegardes et commandes |
| [Bilan de livraison](v0.4.0/docs/DELIVERY_CONTINUATION_20261205.md) | Récupération, 23 nouvelles images, raccords, preuves et limites |
| [Audit film](v0.4.0/docs/FILM_SCENE_AUDIT_20261205.md) | Références et 26 séquences, décisions de modèles/tenues |
| [Couverture courante](v0.4.0/docs/SCENE_COVERAGE_CONTINUATION_20261205.md) | Images présentes, sélection par étape, états partiels et manques |
| [Manifeste](v0.4.0/src/art-manifest.json) | PNG, dimensions, alpha, provenance, activation |
| [Livraison](v0.4.0/ASSET_BUILD.json) | Comptes et empreintes des fichiers réellement livrés |
| [Vérifications de continuation](qa/continuation-20261205/) | Nouveaux contrôles et captures, séparés des anciens rapports |
| [Sources artistiques](v0.4.0/art-source/) | Prompts, références, réemplois et études non actives |
| [Archives](archives/) | Livraisons V0.1–V0.3 inchangées |

Chaque PNG conserve ses octets natifs. Les WebP sont des conversions sans perte contrôlées pixel par pixel. Les images sont des **poses fixes et des décors** : les animations dessinées, scènes complètes et éléments restant à produire sont distinctement suivis. La fidélité artistique 1:1 n’est pas certifiée par le build ou les tests; les détails hors champ et les reconstructions sont indiqués dans les provenances.
