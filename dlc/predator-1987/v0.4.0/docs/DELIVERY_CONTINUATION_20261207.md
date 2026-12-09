# Livraison du 7 décembre 2026 — Predator (1987), candidate.7

Ce lot ajoute **11 ressources PNG natives** et corrige leurs raccords dans le DLC existant. La continuation part de `codex/bible-consolidation-20261203`, commit `8dc01e07f908471b53771f6e02831dd48223b324`, qui contient la précédente candidate.6 fusionnée.

## Ajouts vérifiés par références

| Séquence | Ressources ajoutées | Raccord effectif |
|---|---|---|
| Briefing | `recon-photographs`, `briefing-hanging-cable` | Photographies sur la surface libre du bureau avec détail de consultation ; câble ancré à la poutre du poste |
| Camp | `camp-storage-crates-stack` | Empilement au sol dans le stockage, sans supposer un contenu de munitions |
| Barrage et constat des dégâts | `barrage-smoke-puff`, `barrage-smoke-haze`, `barrage-cut-palm`, `barrage-aftermath-background` | Panache lié aux tirs ; fond détruit, palme et brume résiduelle après la phase de barrage |
| Préparation du filet | `anna-gathered-vines` | Anna porte les lianes pendant les deux préparatifs de jour H09:1–2 |
| Duel final | `dutch-duel-wet`, `dutch-root-crawl`, `dutch-final-run` | Garde après retour à l’eau ; ramper au sol sous le refuge ; foulée de fuite pendant le mouvement |

Les 11 PNG représentent **19 528 544 octets natifs**. Chaque fichier conserve son prompt, ses références, ses empreintes, ses dimensions et ses limites dans `art-source/`. Aucune retouche de pixels ni aucun recadrage des originaux. Les JPEG de référence externes restent hors du DLC ; leurs URLs et empreintes sont conservées.

Les registres de références explicitent les observations et les reconstructions :

- [Environnement : briefing et stockage](VISUAL_REFERENCE_ENVIRONMENT_20261207.md)
- [Barrage et végétation endommagée](VISUAL_REFERENCE_BARRAGE_20261207.md)
- [Anna et poses de Dutch](VISUAL_REFERENCE_CHARACTER_POSES_20261207.md)

## Comportements corrigés

Le barrage H08 produit une bouffée uniquement sur un tir réel du joueur pendant la phase correspondante, avec consommation normale de munition. L’ancrage reprend la projection du personnage au sol, à l’arrière et en canopée. En P05, des salves de présentation de Mac/Dutch sont émises dans la simulation à intervalles déterministes. La pause arrête leur horloge ; les rendus répétés n’ajoutent aucun événement et la reprise ne rejoue pas les salves expirées. Elles n’ajoutent ni dégâts ni progression.

Les dégâts de la végétation apparaissent après le barrage, en H08:2 et P05:1. La forêt intacte, ses fougères et ses lianes de premier plan ne recouvrent plus cette nouvelle composition. La brume supplémentaire reste à faible opacité pour préserver la lisibilité.

La tenue de Dutch suit les états d’eau et de boue déjà présents. Le duel utilise maintenant une garde au torse lavé en H15:2–3 et P12:2–4. Le ramper n’est sélectionné qu’en H15:3, dans l’ouverture du refuge entre x1360 et x1660, avec maintien au sol même si une touche de montée est enfoncée. Les racines passent devant le corps. La cible Dutch de P12 conserve sa position réelle et sa garde. La fuite H15:4 utilise une foulée fixe pendant le déplacement et revient à la pose de récupération à l’arrêt.

Les poses précédentes demeurent des replis si une nouvelle image est indisponible. Le test du bundle exécute la fonction de packaging réelle et sa liste d’exports afin de vérifier que la simulation du ramper fonctionne aussi dans le HTML livré.

## Comptes et couverture

| Mesure | Candidate.6 | Candidate.7 |
|---|---:|---:|
| PNG indexés |139|**150**|
| PNG actifs |137|**148**|
| PNG sélectionnés dans les états ordinaires inspectés |136|**147**|
| Concepts sans ressource spécifique |33|**29**|
| Atlas dessinés / cellules natives |2 /12|**2 /12**|

Les six études archivées hors manifeste restent conservées. Deux ressources du manifeste restent réservées à la galerie ; `dutch-river` reste un repli. La couverture inspecte 30 chapitres avec arrivée, 98 étapes et 184 variantes, ainsi que 24 échantillons de cinématiques. Aucun chapitre ni identifiant historique n’a été déplacé.

Les quatre concepts nouvellement pourvus sont `recon_photographs`, `hanging_cables`, `smoke_plumes` et `cut_foliage`. Le câble appartient au briefing. La pile de caisses ne ferme pas `ammo_boxes` ; Anna portant des lianes ne ferme pas `rope_bindings`, qui désigne une autre scène. Les nouvelles poses améliorent des états déjà partiellement couverts.

**29 concepts sur 246 restent sans ressource spécifique.** Les autres peuvent encore être partiels, composites, procéduraux ou à valider. Ce compte n’est pas un pourcentage d’achèvement artistique. Le [rapport de couverture](SCENE_COVERAGE_CONTINUATION_20261207.md) et son [registre JSON](SCENE_COVERAGE_CONTINUATION_20261207.json) détaillent chaque correspondance et chaque manque.

## Vérification de la livraison

- **11 contrôles d’assets réussis**, avec dimensions natives et transparence requise pour les sprites ; vérifications par empreintes et planches sur damier.
- **112 tests moteur et packaging réussis**, sans échec ni test ignoré. Ils comprennent les cinq contrôles de livraison et le décodage réel `file://` du dossier autonome et du lecteur installé.
- **Parcours navigateur réussi : 9 contrôles et13 captures**, puis une vérification ciblée de visibilité du duel avec deux captures supplémentaires. Sources stables, aucune exception navigateur ni requête d’image en échec.
- **150 WebP sans perte**, sans changement de dimensions ; le build compare les pixels visibles et l’ensemble du canal alpha aux PNG natifs.
- **158 fichiers de jeu préparés** pour le lecteur du Mausolée, dont les 150 WebP.

Le HTML livré mesure **288 118 octets**, les images runtime **143 991 440 octets**. SHA-256 HTML :

```text
3b27449df378ac3ba32424af0ae0b00930c790fc5e7b17d356d7c0eaafbbb6d8
```

Les [reçus QA](../../qa/continuation-20261207/README.md) conservent les commandes, états, captures et environnements. La [planche des scènes](../../qa/continuation-20261207/scene-contact-review.jpg) présente six vues de contrôle. Les dépendances locales disponibles diffèrent des versions verrouillées ; le résultat GitHub Actions du commit publié doit être consulté séparément. Les reçus du 5 et 6 décembre restent inchangés.

## Limites artistiques et travail restant

**La fidélité canonique 1:1 et la validation humaine restent à `false`.** Les trois poses complètes de Dutch reconstruisent des membres cachés et des appuis à partir de plans partiels. La garde debout n’est pas la copie directe d’un photogramme entier. La gerbe de lianes d’Anna reste plus régulière que dans le plan 399 ; la boue de Dutch demeure plus abondante que sur le torse du plan 610. Les perspectives du décor et les distances jouables restent des adaptations.

Les 11 ajouts sont des dessins fixes. Aucun cycle d’animation supplémentaire n’est livré : les deux atlas existants conservent leurs 12 cellules. H15:0 garde les attaques humaines génériques ; les gestes complets d’arc et de lance restent à produire. Les refus historiques du générateur n’ont pas été réessayés, et leurs manques restent ouverts.

Le lot est destiné à une nouvelle PR sur la branche d’intégration courante. Il ne constitue pas une fusion ni un déploiement en production.
