# Arsenal — continuation des modèles manquants et incomplets

Date : 7 décembre 2026. Projet : **Yautja — La Longue Chasse**.

Cette vague ajoute **six modèles complets et vingt-quatre pièces natives** au lot précédent. Le registre modulaire contient maintenant **53 kits, 55 vues complètes et 196 pièces PNG séparées**. Le catalogue général contient **219 entrées et 240 images**, dont **217 modèles d’armes** et deux équipements. Ces nombres décrivent le projet installé ; ils ne constituent pas un inventaire exhaustif de toute la franchise.

## Les six ajouts

| Modèle et édition | Pièces natives | Usage en jeu |
| --- | ---: | --- |
| Épée Armored Lost — NECA Ultimate 2020 | 3 : poignée/pommeau, garde, lame | Épée fixe, allonge et impact accrus, récupération plus lente |
| Fusil longue portée Scout — NECA Ultimate 2020 | 5 : corps/prise, crosse, canon, embout, projection inférieure visible | Tir direct précis ; un tir avant réarmement |
| Arme d’aile A — NECA Blade Fighter, profil 4,5 pouces du jouet | 4 : corps/prise, fût strié, tête avant, extrémité arrière | Fusil utilisable en main ; cinq tirs avant réarmement |
| Battle Blade Renegade — coffret NECA Toys R Us 2015, peinture brune | 5 : corps, hampe, fourche, grande lame, pointe | Arme d’hast fixe à deux extrémités, deux cibles au maximum |
| Fusil Renegade — même coffret NECA 2015 | 4 : corps, poignée, boucle inférieure, bloc avant | Fusil compact ; six tirs avant réarmement |
| Smart Disc Golden Angel ouvert — NECA Ultimate Elder 2019 | 3 : moyeu, demi-couronne gauche, demi-couronne droite | Guidage, rappel, quatre contacts sur l’ensemble de l’aller-retour |

Les coefficients et les cycles de réarmement sont des décisions d’équilibrage de La Longue Chasse. Ils ne décrivent pas des capacités certifiées par les films ou les accessoires. Les valeurs calculées, les interruptions, la réserve réelle et les actions disponibles figurent dans [le registre gameplay](gameplay/model-register.md) et [le rapport de cette vague](next-wave-gameplay.md).

## Défauts de combat et de rendu fermés

- Les coups de mêlée, blessures et tractions ne traversent plus un couvert protecteur.
- La grâce de lancement permet de sortir du couvert d’origine sans rendre le projectile intangible aux obstacles suivants ni aux murs structurels.
- L’aller et le retour du Smart Disc partagent le même budget : un cinquième contact ne peut plus être infligé après épuisement des quatre autorisés.
- Une poussée de mêlée ou sonique s’arrête contre le mur au lieu d’y faire pénétrer le corps de la proie ou du boss.
- Un projectile récupérable conserve son impact puis tombe vers le premier support inférieur. Les plateformes, couverts, pertes de support, ramassage unique, pause et reprise sont pris en charge avec les champs de sauvegarde existants.

Les canons d’épaule complets utilisent aussi la même pose modulaire en aperçu DOM et dans les deux peintres Canvas. Leur bouche de tir suit la pièce canon et ses parents, y compris pendant le repli en escalade ou extraction. La résolution de visée rapprochée possède une borne d’itération suffisante pour le long canon Scout et conserve son arrêt anticipé. Les cas, limites et preuves sont détaillés dans [l’audit d’animation](animation-audit-20261207.md).

## Même taille et même perspective pour toutes les pièces d’un modèle

Chaque pièce est extraite d’un seul master transparent, sans redessin ni redimensionnement individuel. `sourceRect` conserve son emplacement dans le master ; les pivots utilisent le même repère. Une unité source vaut un pixel natif. La recomposition de chaque kit conserve exactement l’alpha et les canaux RGB des pixels visibles. Les couleurs RGB stockées sous alpha nul n’ont pas de signification visuelle et ne sont pas incluses dans cette garantie.

La compilation des 53 kits confirme **zéro erreur d’alpha et zéro erreur RGB visible**. Une revue indépendante des douze pièces Renegade/Golden vérifie également l’absence de pixels visibles perdus ou attribués deux fois, les pivots sur leur propre pièce et les empreintes des fichiers. Les douze pièces du premier trio sont contrôlées dans `qa/next-wave-first/`.

Cette correspondance native ne mesure pas la taille physique fictive de chaque arme et ne certifie pas une fidélité canonique 1:1. Les photographies sources comportent de la perspective, des zones masquées et des variantes d’édition. Le facteur de placement sur le chasseur est commun aux pièces d’un modèle, mais reste un réglage de travail. Les vues opposées inconnues ne sont pas inventées.

Les vingt-quatre nouvelles pièces restent **fixes** : leurs séparations permettent le montage et l’examen, sans annoncer une cinématique interne non démontrée. Le lot total comprend 33 kits avec un mouvement proposé et 20 kits fixes ; les amplitudes déjà documentées restent des adaptations du projet. Les systèmes de lancer, de visée, de mêlée et de retour animent aussi l’arme complète.

## Corrections et limites graphiques

Le fusil d’aile A utilise sa V2 : la première sortie mélangeait la vue de profil et des détails d’autres projections. Son master regarde vers la gauche comme le dessin de référence ; seul le rendu sur le personnage applique le retournement nécessaire. A/B sont des identifiants de production, sans attribution gauche/droite démontrée. La cote 4,5 pouces mesure le jouet.

Le Golden Angel utilise sa V2 à **quatre véritables ajours centraux**. La première sortie comportait un mauvais motif de moyeu et reste exclue. Les deux photos d’accessoires ouvert et fermé ne prouvent pas le chemin de transformation : aucune fermeture complète n’est annoncée. Le Scout livré est déployé ; son état replié porté au dos et les deux éléments inférieurs visibles en profondeur demandent encore une reconstruction séparée.

Les deux versions rejetées sont conservées dans `qa/next-wave/rejected/`, hors catalogue. Les dix demandes de génération, les huit sorties, les six masters retenus, les deux corrections rejetées et les deux refus sont enregistrés dans [la provenance](next-wave-generations.json). Les références de travail disposent de leurs URL, chemins et empreintes dans [le manifeste des références](research/next-wave-reference-manifest.json).

## Continuité du projet

La base de cette livraison est `35fe86b1b28f458b3d086fe79f97b704bade1ddc`, la tête de la branche des variantes utilisateur au moment de la reprise. Ses **166 entrées et 185 PNG** sont conservés sans changement. Les **47 kits, 49 vues et 172 pièces** de la précédente livraison sont également préservés ; leurs objets de catalogue, specs et fichiers natifs ont été comparés à `800386bbff5a3b7ff09f805e8b52ba1d7b0dae35`. Les preuves sont dans [retention.json](qa/next-wave/retention.json).

Le travail est destiné à une PR brouillon sur la branche de continuation des variantes utilisateur. Le paquet exporté fournit les masters, pièces, coordonnées natives, profils de jeu et un inspecteur HTML autonome. Il n’embarque pas une campagne complète ni un moteur de jeu indépendant.

## Affichage du catalogue

Les cartes utilisent 240 aperçus WebP distincts, de plus grand côté 512 pixels. Cliquer sur l’image ouvre le PNG natif. Ces aperçus ne remplacent ni les sources, ni les pièces, ni les textures du personnage, ni les fichiers d’animation exportés. Une copie RGBA décodée de toutes les vues représente environ 732,51 Mio en natif contre 83,73 Mio pour les aperçus ; ce calcul décrit un budget théorique, pas une mesure de la mémoire réelle du navigateur.

Les inspecteurs de cartes sont montés à leur ouverture et démontés à leur fermeture. Les inspections détaillées conservent leurs PNG natifs. Le diagnostic d’un parcours isolé de 53 modèles a réussi après deux crashes du renderer pendant des travaux concurrents ; aucune fuite ou cause précise de ces crashes n’est déclarée prouvée. La recette finale et [la note mémoire](qa/next-wave/renderer-memory-review.md) conservent les observations et leur portée.

Après une modification des sources, régénérer dans cet ordre :

```bash
node scripts/build-modular-weapons.mjs
python scripts/build-produced-arsenal-manifest.py
node scripts/build-produced-arsenal-previews.mjs
node production/modular-weapons-20261207/gameplay/export-profiles.mjs
python scripts/reconcile-modular-weapon-coverage.py
```

Les deux compilateurs d’images et le générateur d’aperçus acceptent `--check`. Le workflow vérifie les aperçus dérivés et le registre gameplay depuis les sources réellement livrées.

## Couverture et travail restant

Le rapprochement de l’inventaire historique porte sur **103 candidats distincts et 104 occurrences** : 40 possèdent un kit direct, un groupe est partiellement couvert, neuf modèles déjà présents demandent une comparaison et cinquante restent à compléter par des références adaptées. Trois candidats sont entièrement bloqués par des refus de génération. Treize kits supplémentaires ou plus précisément délimités complètent le total de 53.

Le groupe partiel est celui des armes d’aile du Blade Fighter : A est livré, B a été refusé. Avec B, le lanceur Blade Fighter, la mine laser Wolf et le fouet Oni, **quatre identités** sont bloquées. Aucun visuel de remplacement, profil activé ou objet invisible ne leur est ajouté. Les refus exacts et l’exclusion du catalogue restent enregistrés ; aucune nouvelle tentative n’a été effectuée après ces refus.

Les cinquante références insuffisantes ne sont pas déclarées introuvables. Le registre expose précisément ce qui manque : projection exploitable, détail d’une édition, états fermés, pièce cachée ou preuve d’identité. Les canons, supports, gantelets et lames de poignet gardent des identifiants propres. Une variante ne remplace pas silencieusement les autres. Voir [le suivi complet](research/continuation-coverage.md) et son [JSON](research/continuation-coverage.json).

La [recherche de préparation suivante](research/remaining-model-readiness-20261207.md) précise les nouvelles pistes : Capture Jaw du Blade Fighter, canon/support Golden Angel et canons avant articulés du véhicule. Une vue complète de silhouette ne suffit pas à démontrer leur montage animé. Ces recherches ne sont pas ajoutées au nombre de kits livrés.

La recette technique consolidée et sa portée exacte figurent dans [verification.json](qa/next-wave/verification.json). La [revue visuelle](qa/next-wave/art-review.md) distingue les contrôles natifs des détails artistiques encore à valider.

## Résultats finaux de la recette

**196 tests réussis, aucun échec ni test ignoré.** Les deux graphes TypeScript passent sans diagnostic : chasse (841 fichiers) et interface (787 fichiers), contrôlés dans des processus séparés. Le parcours des composants de production couvre 53 modèles avec leurs cartes, pivots, téléchargements, équipement et sauvegarde ; la vue mobile à 390 × 844 ne déborde pas. L’inspecteur HTML autonome a aussi été parcouru pour les 53 kits en `file://`, sans serveur, après comparaison des **251 empreintes de PNG natifs**. Ces vérifications ne constituent pas une partie complète de campagne.
