# Arsenal — reprise, livraison et deux compléments modulaires

## Résultat

Le chantier reprend exactement les fichiers non publiés de la conversation « Reprise du chantier d’armes ». Le lot atteint **63 kits de vues pour 62 modèles équipables, avec 233 pièces PNG natives**. Le catalogue global conserve **220 entrées, dont 218 modèles d’armes et deux équipements, ainsi que 241 PNG**.

Les deux compléments de cette passe sont le canon de poignet Assassin et le fléau Warrior. Leurs modèles étaient déjà présents et jouables : cette livraison ajoute **neuf pièces séparées**, leurs assemblages et leur inspection. Elle ne crée pas deux armes supplémentaires dans l’inventaire et ne change pas leur équilibrage.

| Complément | Modèle sauvegardé | Vue / kit | Pièces | Montage |
| --- | --- | --- | ---: | --- |
| Canon de poignet Assassin NECA | `assassin-wrist-cannon-neca` | même identifiant | 3 | Racine, bras nervuré et canon ; avant-bras existant conservé. |
| Fléau Warrior NECA | `warrior-flail-neca` | `warrior-flail-neca-r2` | 6 | Poignée, quatre groupes de liaison et tête ; prise historique conservée. |

Les neuf nouvelles pièces ont des joints fixes. Elles suivent l’animation du personnage, sans nouvelle animation interne de chaîne ou de charnière. Les contours, la perspective, le pivot de prise, l’échelle de rendu et la bouche du canon proviennent des maîtres existants. Leur séparation prépare une édition modulaire sans reconstituer les surfaces cachées.

La [revue native](continuation-20261208b/native-review.md), le [fragment de découpe](continuation-20261208b/weapon-specs.json) et le [contrôle indépendant des pixels](continuation-20261208b/native-geometry-review.json) conservent les repères et les réserves. Les images d’origine gardent leurs statuts `generated-unvalidated` et `not-certified-1-to-1`.

## Reprise des travaux précédents

La PR distante contenait encore 53 kits au commit `bf2f02d3065eff26a3b18f3d08935a9fa339530e`. La continuation de 61 kits existait dans le checkout précédent, sans commit de publication. **198 fichiers modifiés ou nouveaux ont été récupérés avec empreintes SHA-256 concordantes**, sans changement de la source pendant la copie. Le commit local de récupération est `dc36ec90` ; le [reçu de récupération](qa/continuation-20261208b/recovered-snapshot.json) identifie les fichiers.

Ce socle récupéré comprend les vues compacte et étendue du Combistick City, le disque City, le Combistick Feral compact, le lance-lances Feral, l’épée Golden Angel, le canon Jungle et le gantelet Feral. Il comprend aussi les corrections de cadrage de l’inspecteur, le repérage de proximité Feral, les réactions de projection contre le décor et les dossiers Capture Jaw.

Le [bilan des 61 kits](continuation-20261208.md) reste une preuve historique de cette étape. Ses mentions « publication en attente » et ses nombres de tests décrivent son instant de production. Les compteurs, le paquet et la vérification de la présente livraison sont dans ce document et dans [verification.json](qa/continuation-20261208b/verification.json).

Le [contrôle de conservation](qa/continuation-20261208b/retention.json) confirme, par rapport au commit de récupération : 220 entrées et 241 fiches d’assets inchangées, 61 anciens kits inchangés, 224 anciennes pièces natives inchangées et 218 profils mécaniques conservés. Les deux notes de gameplay ont été explicitées ; les attaques résolues, coûts, délais, portées et effets ne changent pas.

## Comportement des deux modèles

### Canon Assassin

Le canon demeure un équipement d’avant-bras. Il utilise un projectile énergétique par activation, la visée de l’avant-bras, la chaleur et le refroidissement existants. Il n’acquiert pas de charge maintenue ni de chargeur détachable. Son brassard reste visible et son tir part de la bouche calibrée, y compris après un changement d’orientation.

L’attaque de référence au niveau zéro conserve **40 dégâts, 12 énergie, 0,85 seconde de récupération, 800 pixels de portée et 1 020 pixels/seconde de vitesse de projectile**. Le profil de mécanisme conserve 22 unités de chaleur par usage et 18 unités de refroidissement par seconde. Ces nombres sont des paramètres de La Longue Chasse, pas des statistiques canoniques de la franchise.

### Fléau Warrior

Le fléau conserve les actions de la famille lourde : combo, coup lourd, aérien, parade, projection et exécution. Sa portée reste augmentée de 15 %, sa récupération de 10 %, avec deux cibles au maximum par frappe. Les six groupes de surfaces ne provoquent pas six impacts et ne lui confèrent ni enroulement, ni traction, ni immobilisation supplémentaire.

L’attaque de référence au niveau zéro conserve **42 dégâts, 17 endurance, 0,77 seconde de récupération et 158,7 pixels d’allonge**, avant les règles propres à chaque technique. Les quatre groupes intermédiaires sont un découpage de production, pas un nombre canonique de maillons. La simulation dynamique de chaîne reste à développer et à valider séparément.

Les données sont exportées directement des fonctions utilisées par la chasse dans le [registre gameplay](gameplay/model-register.md) et les [profils détaillés](gameplay/profiles.json).

## Rendu, vérification et conservation

Les tests de visée Assassin chargent désormais réellement les PNG des pièces. Ils vérifient les matrices de chacune dans le rendu DOM et Canvas, la bouche du tir, les deux orientations, plusieurs morphologies, le brassard et les occupations de l’avant-bras. Le nouveau comparatif Assassin/Warrior couvre cinq poses et les deux orientations : l’assemblage doit conserver la transformation du maître historique. Si une pièce manque au chargement, le peintre doit afficher le maître entier, sans assemblage partiel ni superposition en double.

Les premiers échecs du nouveau test provenaient de paramètres de fixture différents entre les deux rendus — visée et progression d’extraction. Leurs journaux sont conservés ; la correction aligne les entrées de test et n’affaiblit aucune assertion physique. Le runtime de combat n’a pas été modifié dans cette seconde passe.

| Contrôle final | Résultat et portée |
| --- | --- |
| Suite consolidée | **216 / 216 tests**, 19 fichiers, une exécution entièrement réussie ; zéro échec, test ignoré ou annulé. |
| Compilation TypeScript | Zéro diagnostic sur les graphes de chasse et d’interface, traités séparément. Ce n’est pas un build Next de tout le dépôt. |
| Production native | 63 kits / 233 pièces recompilés à l’identique ; 241 PNG du catalogue et 241 aperçus vérifiés. |
| Rendu des deux compléments | 18 tirs Assassin, 20 combinaisons de poses/orientations et 90 retraits de pièce avec retour au maître complet. Ces cas appartiennent à la suite consolidée. |
| Composants dans Chromium 158 | 63 kits en une session React de production, sauvegarde/rechargement et mobile 390 px ; aucune erreur JavaScript ni requête manquante. |
| Inspecteur autonome | 63 kits / 62 modèles ; 303 empreintes de PNG natifs vérifiées et contrôles de sélection, pivots, téléchargements et mobile réussis. |

Le premier parcours utilisait React en développement et s’est interrompu après 24 kits par un crash de renderer, sans erreur JavaScript ni requête manquante enregistrée. Le lancement système précédent avait aussi échoué faute de binaire derrière `/usr/bin/chromium` ; le binaire Chromium 158 disponible a été utilisé ensuite. La relance en React de production a réussi les 63 kits ; cela ne démontre ni la cause du crash initial ni une correction de fuite mémoire du jeu. L’[analyse conservée](qa/continuation-20261208b/browser/crash-analysis.md) distingue les observations et les hypothèses.

Les résultats finaux et leurs périmètres se trouvent dans :

- [Vérification consolidée](qa/continuation-20261208b/verification.json).
- [Suite de tests consolidée](qa/continuation-20261208b/tests.json).
- [Compilation ciblée de la chasse](qa/continuation-20261208b/typecheck-hunt.json) et [compilation ciblée de l’interface](qa/continuation-20261208b/typecheck-ui.json).
- [Parcours navigateur des composants](qa/continuation-20261208b/browser/verification.json).
- [Parcours de l’inspecteur autonome](qa/continuation-20261208b/portable/verification.json).
- [Relecture indépendante du socle récupéré](qa/continuation-20261208b/independent-review.md).

La recompilation native des 63 kits vérifie une erreur maximale nulle sur l’alpha et les canaux RGB visibles. Cette égalité ne signifie pas que les RGB sous alpha nul de la recomposition sont identiques : la revue détaillée relève 59 différences invisibles pour Assassin et 846 431 pour Warrior. Les deux PNG maîtres restent identiques octet pour octet. Aucun nettoyage de halo, rééchantillonnage ou redessin n’est appliqué aux pièces.

### Précision sur les espèces volantes

La relecture du socle récupéré précise une limite de sa formulation : le retour à l’altitude mémorisée fonctionne en espace libre et dans les scénarios de plafond contrôlés. **Une réception sur une plateforme intermédiaire adopte la hauteur de ce support comme hauteur de repos de la réaction.** Le contrôleur ne garantit donc pas un retour à l’altitude antérieure dans tous les cas. La physique est conservée ; aucune correction non vérifiée du vol n’est introduite pour masquer cette limite documentaire.

## Paquet autonome et Capture Jaw

L’export contient **70 maîtres et compagnons et 233 pièces, soit 303 PNG natifs** pour les armes équipables. Il conserve les compagnons nécessaires, dont le projectile Lasershot, les coordonnées JSON, les profils et un inspecteur HTML autonome. La planche d’ensemble est une prévisualisation réduite ; seuls les PNG natifs et leurs coordonnées servent à l’animation.

La Capture Jaw reste dans son dossier véhicule séparé : **un maître et quatre pièces**, soit cinq PNG natifs supplémentaires. Elle dispose de son inspecteur, de son manifeste et d’une proposition de gameplay détaillée, mais **son attaque n’est pas raccordée au véhicule**. Ses 24 critères d’acceptation ne sont pas présentés comme exécutés en jeu. Elle n’entre pas dans les 62 modèles équipables ni dans les 233 pièces des armes portées.

## Restant ouvert

Le [registre de couverture](research/continuation-coverage.md) distingue les 103 candidats des deux inventaires historiques : 40 kits directement rapprochés, 49 références insuffisantes, neuf variantes à comparer, un groupe partiel et quatre candidats bloqués. Les modèles supplémentaires ou de portée plus précise, dont Assassin et Warrior, sont détaillés à part. Ce registre n’est pas un inventaire exhaustif de toute la franchise.

Restent notamment les états entièrement repliés ou transformés non documentés, les faces cachées, les canons et supports dont les références ne montrent pas tout le montage, l’animation interne du fléau et la Capture Jaw jouable. La fidélité artistique exacte exige toujours une comparaison et une validation adaptées aux sources.

Les refus déjà enregistrés pour Machiko, le Combistick Wolf compact, la mine Wolf, le fouet Oni et les deux cibles Blade Fighter exclues restent conservés. Cette passe ne lance aucune nouvelle génération ni tentative sur ces cibles.

La livraison vise la **PR #268 en brouillon**. Un commit dans cette PR ne signifie ni fusion dans `main`, ni déploiement de la version publique, ni validation complète d’une campagne.
