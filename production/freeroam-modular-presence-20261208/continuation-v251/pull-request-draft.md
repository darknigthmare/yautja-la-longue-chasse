## Problème

Le free roam n’affichait pas correctement le joueur modulaire sauvegardé sur ses montures et véhicules. Le compagnon suivait directement les changements de direction du joueur, plusieurs habitants et le jeune joueur restaient figés, et des références déjà illustrées demeuraient inaccessibles dans la personnalisation. Les différences de proportions entre corps provoquaient aussi des raccords de membres incorrects.

Cette PR poursuit la branche de consolidation de la bible **`codex/bible-consolidation-20261203`** à partir de `e509330c016fe38ff6dff4f32bc380632f25e6c1`. Elle dépend de cette base et ne vise pas directement `main`.

## Changements

- Affichage du joueur sauvegardé dans le free roam, à pied et sur son transport ; repères de monte, de conduite et d’occultation, dont quatre profils supplémentaires pour Clan Hoverbike, Grav-Sled, Trophy Carrier et Ice Fang. Les deux plateformes concernées utilisent une posture debout.
- Suivi autonome des compagnons avec mouvement et orientation propres ; reprise d’une ancienne sortie V231 au moyen d’une commande enregistrée, en préservant les replays et règlements historiques. L’entrée Tracker 2010 est raccordée au chenil existant.
- Animations de présence et horloges Homeworld ; véritable cycle régional de marche du jeune Classic, orientations, pause et réduction des animations respectées.
- Corps modulaires Spiked Tail, Hornhead et Couronne osseuse issus des références fournies ; stature distincte des morphologies natives et registre qui expose les références encore manquantes.
- Ajustement des membres étrangers sur leurs deux articulations et propagation aux armures associées. Les 49 kits complets gardent leurs transformations précédentes.
- Couleurs, matières et cinq motifs de peau communs à l’atelier, à la chasse et au free roam. Les surfaces conservent leur alpha et ne sont plus recomposées à chaque image de mouvement.
- Raccord de 43 références officielles à 41 modèles d’arsenal, accès à cinq éditions natives de masque et choix explicite du fusil Emissary nº 2. Les choix cosmétiques préservent les déverrouillages, l’inventaire et l’emport ; les brouillons de l’atelier restent annulables.

## Validation

La passe d’intégration finale et ses commandes reproductibles sont consignées dans `production/freeroam-modular-presence-20261208/continuation-v251/verification.json`.

**209 tests réussis dans 22 fichiers, aucun échec ni test ignoré** dans la passe finale en série, en 142,9 secondes. Les 70 fichiers de code contrôlés sont restés identiques pendant l’exécution.

Les contrôles incluent les sauvegardes et replays, l’adoption, les sélections et annulations, la visée réelle des armes, 1 608 configurations de contacts sur les quatre nouveaux transports, 2 240 configurations de membres étrangers et les chemins de rendu DOM/Canvas. Les recettes Chromium vérifient les ressources, les pixels, le chargement différé d’une matière et 24 images de mouvement sans rechargement des surfaces peintes.

Le parcours cumulé des galeries a subi un arrêt de Chromium ; son diagnostic est conservé. Les deux scénarios ciblés Emissary ont ensuite passé dans un nouveau processus, avec équipement, visées, annulation et sauvegarde. Ces contrôles isolés ne certifient pas les performances de la session cumulée.

ESLint est ciblé sur les modules concernés. Une première passe TypeScript stricte de quatre modules de base avait réussi ; sa relance après le dernier ajustement, comme l’essai élargi, a été interrompue par l’environnement contraint en mémoire. La version finale n’est pas déclarée validée par TypeScript. Aucun build global, parcours complet de la campagne ou résultat de performance générale n’est revendiqué.

## Limites artistiques et intégration

Cette PR ne certifie pas la fidélité artistique 1:1 de tous les éléments. Les contours des greffes, les vues opposées ou cachées, les filets non séparés et plusieurs cycles dédiés restent à produire. Assassin/Upgrade conserve son proxy déclaré. Le registre conserve 252 références à illustrer ou à relier, dont neuf possèdent déjà des images exactes auxquelles il manque un raccord adapté.

Les repères de conduite restent limités aux transports calibrés ; les images frontales ou en trois quarts ne deviennent pas de nouvelles vues directionnelles. Les mains sont raccordées à des contrôles adaptés à leur portée, et leur écart vers le dessin initial reste mesuré.

La PR est préparée en **brouillon** pour revue. Elle n’effectue ni fusion, ni déploiement.

## Documents de revue

- `docs/freeroam-modular-suite-v251.md` : bilan et preuves de la continuation.
- `docs/freeroam-driver-stations-v251.md` : postes de conduite et limites de contacts.
- `docs/homeworld-companions-resume-v251.md` : reprise, chenil, jeunesse et habitants.
- `docs/customisation-arsenal-v251.md` : catalogue, sources exactes, masques et arsenal.
- `docs/customisation-yautja-v249-coverage.csv` : état détaillé des 406 références.
