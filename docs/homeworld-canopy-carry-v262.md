# Canopy V262 — portage du harnais existant

## Résultat et portée

Le Canopy de la sortie possède un emplacement unique : piloté, garé ou porté. La reprise et la pose sont des actions de simulation enregistrées, accessibles par un bouton, puis rejouées par le checkpoint existant. Le rendu suit cette possession ; il ne crée pas une copie décorative dans le dos.

Le volume reste celui du harnais suspendu produit en V260. Les ailes repliées demeurent larges, les sangles et les étriers restent visibles. **Ce lot ne produit pas le sac compact décrit par le catalogue.** Il utilise le master existant, le maillage continu V261 et le raster V262. La physique de vol et la leçon d’acquisition ont leurs propres modules V262.

## Parcours utilisable

1. À l’arrêt et au sol, `F` gare le Canopy et remet le chasseur à pied. Le repli doit être terminé avant la reprise.
2. Le repère « Portage » indique un point précis sur le côté du harnais. Le bouton « Rejoindre le point de portage » emploie la navigation existante. Il faut s’immobiliser près du repère et regarder dans le sens indiqué.
3. Le bouton **Porter le Canopy au dos**, utilisable avec Tab et Entrée, lance la prise. Le dernier petit pas, inférieur ou égal à 12 unités, suit un segment libre vérifié et est enregistré. Il est montré pendant la phase d’approche.
4. Le geste dure 72 pas de simulation : approche des mains, déplacement du harnais, puis relâchement. Le véhicule disparaît immédiatement du propriétaire « garé » ; son unique propriétaire devient « porté », y compris pendant le geste.
5. **Poser le Canopy** vérifie un espace libre, puis réalise le geste inverse. Le propriétaire garé n’est rétabli qu’à la fin. `F` permet ensuite de reprendre le harnais et de déployer les ailes.

Un déplacement, une interaction, une demande de mobilité ou une action de combat interrompt le geste. Une reprise interrompue restitue le véhicule à son emplacement garé d’origine. Une pose interrompue conserve le véhicule porté. Le bouton « Annuler le geste » utilise la même autorité. Une pression maintenue ne relance pas l’action.

Le portage interdit l’entrée dans une instance : le harnais doit d’abord être posé dehors. Le vol interdit toute manipulation du harnais. La simulation de vol s’applique au véhicule piloté ; un Canopy porté ne décolle pas.

## Propriétaires et sauvegarde

| État | Position du chasseur | Propriétaire de la réserve du véhicule | Dessin du véhicule |
| --- | --- | --- | --- |
| Piloté | Véhicule | État principal V238 | Harnais piloté |
| Garé | À pied | `mobilityV238.parked` | Emplacement garé |
| Reprise / porté / début de pose | À pied | `canopyCarryV262.carried` | Une seule composition attachée au geste ou au dos |
| Pose achevée | À pied | `mobilityV238.parked` | Nouvel emplacement garé |

La marche emploie le souffle du chasseur. Elle ne dépense ni la réserve ni l’état du véhicule porté. La distance du véhicule conserve son propriétaire V238 ; porter le harnais ne compte pas comme un trajet piloté. Le règlement du retour utilise le même véhicule et les gardes de révision/idempotence existantes.

L’option `canopyCarryVersion: 262` appartient au départ. Le bit d’entrée `8192` est admis uniquement pour ce départ ; les anciens relevés restent sans portage. La possession, les débuts de gestes, le petit pas d’approche et les interruptions résultent du rejeu des commandes. Aucune matrice de Canvas n’est sauvegardée. La pause arrête les pas ; le rechargement reconstruit un geste en cours à partir de ces mêmes commandes.

Le booléen de conflit dorsal est résolu lors du départ à partir des choix réels. Sacs, medicomp Feral, pièces modulaires de dos, armes effectivement rangées dans le dos et fourreau Golden Angel avec son épée équipée bloquent la reprise. Un objet compact rangé à la hanche ne bloque pas ce point. Les choix d’équipement et les images d’origine restent dans la sauvegarde ; aucune suppression ni substitution ne libère artificiellement le dos. Le contrôle de compatibilité du baseline reste actif au retour.

## Géométrie et collisions

La largeur du Canopy reste **220 unités de monde**, indépendamment du corps. Le master 1536 × 1024 conserve son rapport et ses pixels. Le portage est enregistré au torse et à l’épaule arrière du corps réellement sélectionné, après son retargeting. Les six corps natifs et les variantes utilisent leur propre hauteur, largeur et positions de raccord.

Les deux contacts de manipulation sont sur la bordure tissée visible : `(475, 790)` et `(530, 830)` dans le master. La première tentative avec la poignée supérieure n’était pas accessible au jeune ; elle a été remplacée par ces prises basses. La résolution des bras tourne les segments existants et la main avec son contact réel. Elle n’allonge aucun membre. Le harnais conserve une échelle uniforme, y compris pendant son interpolation de rotation et de position.

Le contrôle spatial réutilise le gabarit du transport V238, de rayon 20, décalé derrière le chasseur. Son déplacement et son changement de côté sont balayés contre les mêmes routes, obstacles et assemblages que le véhicule. L’approche pédestre conserve le rayon 10. Les positions dangereuses et les passages étroits sont refusés ; une place libre est vérifiée avant de commencer la pose. Aucune nouvelle surface de collision n’est déduite des pixels des ailes.

## Source et limites artistiques

Source unique : `public/game/mobility/canopy-v260/deployed.png`.

SHA-256 : `de5a46c170e1356d910c747e3ea0a68a0bba6285d52209d990e9b3fb243cfb70`.

L’illustration est une création originale du projet, produite antérieurement et non certifiée par un artiste humain. Aucun nouveau dessin ni nouvelle génération n’a été effectué pour ce portage. Aucune face cachée n’a été reconstruite. Les deux liens de présentation vers épaule et bassin sont des traits du rendu, pas des éléments peints attestant une mécanique réelle.

En cas d’image indisponible, la possession reste inchangée et un indicateur explicite remplace la présentation du harnais. Il ne dessine pas un autre véhicule. Une source rechargée sur la même URL peut reprendre le même propriétaire après réouverture de la scène ; le chargeur global conserve son échec pendant la page courante.

## Vérification

Les reçus sont dans `production/freeroam-continuation-v262/canopy-carry/`.

Le test `tests/homeworld-canopy-carry-v262.test.mjs` exerce les vrais pas de déplacement autour du véhicule garé, la possession unique, l’énergie, la pose/remontée, les interruptions, les anciens relevés, les conflits dorsaux, le rejet en vol/instance, la reprise par checkpoint et le règlement idempotent. La matrice anatomique mesure **89 corps/variantes × 2 faces × 2 gestes × 9 phases = 3 204 poses**, avec contrôle des longueurs de raccord et de l’échelle de la source.

La galerie `scripts/qa-canopy-carry-gallery-v262.mjs` utilise le renderer de portage de production, les six corps natifs et deux variantes représentatives, sans équipement pour lire les raccords. La recette `scripts/qa-canopy-carry-ui-v262.mjs` utilise le vrai composant de traversée, ses boutons, son écrivain de checkpoint et le renderer du monde. Les captures de vol utilisent un départ contrôlé sur un vrai bord du terrain et 120 pas réels après décollage ; elles ne représentent pas un parcours complet de campagne.

Les premiers lanceurs ont subi des arrêts SIGKILL ; leurs journaux sont conservés sans les compter comme des succès. Le lanceur numérique final écrit son bundle temporaire minifié, arrête esbuild avant de le charger, puis attend chaque test. Les premiers contrôles de galerie ont aussi conservé un arrêt dû à une main historique absente du checkout ; le blob exact de `HEAD` a été matérialisé, avec reçu et empreinte, sans modification de contenu.

Les résultats et empreintes des tentatives finales font autorité. Les contrôles numériques n’attestent pas à eux seuls la qualité artistique, les surfaces invisibles ni un mécanisme de pliage dans un sac compact.

### Reçus finaux du portage

- `verification/tests-after-recovery.log` : **8/8 tests**, 44,012 secondes, 3 204 poses. Erreur maximale des deux prises : `1,797546735911271e-13`. Le dernier correctif de balayage ne projette plus le gabarit d’un véhicule depuis l’ancienne position d’un piéton qui ne le portait pas encore.
- `gallery/attempts/2026-12-10T15-23-23.574Z/report.json` : **192 compositions**, six corps natifs et deux variantes, 133 assets tous servis, 769 sources stables ; image absente, retour de source et mouvement réduit également vérifiés. Huit planches, soit 96 compositions, ont été inspectées visuellement ; leur portée exacte figure dans `verification/visual-review.json`.
- `ui/attempts/2026-12-10T15-18-09.550Z/source-type-reconciliation.json` : les actions accessibles, la pause, le checkpoint et son nouveau bail, le rejeu exact, la panne HTTP503, le retour de source, l’interruption par déplacement, la pose, `F` et le déploiement ont passé leurs assertions. Les deux corps en vol et dix captures ont été obtenus. Le lanceur a terminé avec une erreur d’empreinte : une annotation TypeScript `width` avait changé pendant l’exécution. Le fichier précédent a été reconstruit avec son SHA exact ; le JavaScript transpilé avant/après est strictement identique. Les 844 autres sources sont inchangées. Le `failure.json` original reste présent ; le reçu complémentaire ne le transforme pas en sortie zéro.
- `verification/scenery-git-recovery.json` : les 23 décors manquants de la première recette UI étaient déjà présents dans l’arbre V261 publié. Leurs 4 320 168 octets ont été récupérés avec SHA Git exact, puis enregistrés dans la base locale d’objets pour servir les recettes suivantes. Aucun asset supplémentaire n’a été créé ; les premières captures conservent leur limite de décors de remplacement.
- `flight-canvas/attempts/2026-12-10T15-30-44.176Z/report.json` : **quatre exports bruts** de Classic et Super, vue globale et zoom 2 du renderer réel, après un nouveau décollage et 120 pas réels. Les 42 assets sont servis, les 436 sources sont stables, les 25 couches de chaque corps sont chargées, les prises ont une erreur affichée de `0.0000`. L’altitude est `122,048634` unités pour un sol à `0`, l’inclinaison `0,48` radian et l’énergie reste `0`. Les deux vues rapprochées ont été ouvertes et inspectées. Ces images proviennent directement de `canvas.toDataURL`, sans voile DOM ni retouche. Le viewport plus haut a aussi nécessité la restauration du blob historique `basalt-waterfall.webp` : 367 860 octets strictement identiques à V261, reçus dans `verification/waterfall-git-recovery.json`.

L’essai UI initial arrêté par manque d’espace possède des traces vides conservées et un `enospc-notice.json` : il ne constitue aucun résultat de validation. Ses deux fichiers JSON vides sont conservés comme `seed.json.empty` et `failure.json.empty`, avec reçu de préservation des octets. Un autre premier essai UI a comparé un checkpoint à celui enregistré après trois pas neutres supplémentaires pendant l’attente d’image ; la recette finale compare désormais l’état arrêté immédiatement après le rechargement, avant d’avancer l’horloge.

Le bilan consolidé et les empreintes des fichiers se trouvent dans `verification/summary.json` et `verification/manifest.json`. Le lint des deux derniers fichiers du complément Canvas passe avec zéro erreur et zéro avertissement. Les contrôles centraux de la suite V262 couvrent séparément le typage et les autres fichiers partagés.
