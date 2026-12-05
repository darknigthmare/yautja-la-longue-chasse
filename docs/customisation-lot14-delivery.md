# LOT14 — Valkyrie, Feral, armes Bad Blood et assemblages préservés

Date de travail : **5 décembre 2026**. Base : `f00bf1bae2ece08ede1d08aafee3474b5228ea6b`, branche `feat/customisation-arsenal-lot08`, suite de la [PR brouillon 257](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/257).

## Résultat

Ce lot ajoute deux études équipées, Valkyrie PHG et Feral guidé par NECA, ainsi que l’épée Bad Blood Deluxe et la lance Bad Blood Ultimate. Les armes sont sélectionnables dans l’arsenal, montées sur le chasseur, conservées dans la sauvegarde et utilisées par le combat de mêlée existant.

Les éditeurs conservent désormais les pièces du plasmacaster lors d’un changement de côté ou de nombre, et les réglages compatibles du backpack lors d’un changement de modèle. Trois couleurs du plasmacaster — socle, articulations et canon — sont également raccordées aux calques natifs du preview et du rendu de chasse. Ce raccord ne modifie ni la géométrie ni la visée.

Les anciennes études en tenue humaine restent archivées. Aucun modèle historique, PNG, pivot, coordonnée de sortie ou identité d’équipement n’est remplacé.

## Quatre images natives, quatre identités explicites

| Ressource | Association et usage | Dimensions natives | Octets |
| --- | --- | ---: | ---: |
| Valkyrie équipée PHG | `valkyrie`, Huntress / Athlétique, vue trois-quarts proche face | 1024 × 1536 | 2 450 165 |
| Feral équipé, source NECA | `feral-prey-screen`, Feral / Athlétique, vue de face | 1121 × 1403 | 1 399 261 |
| Bad Blood Deluxe — épée | Modèle `bad-blood-deluxe-sword-neca`, famille `sword` | 724 × 2172 | 693 703 |
| Bad Blood Ultimate — lance | Modèle `bad-blood-ultimate-spear-neca`, famille `polearm` | 724 × 2172 | 426 874 |

**Quatre demandes de génération, quatre PNG reçus et retenus au premier appel, zéro reprise et zéro modification logicielle des pixels.** Total ajouté : **4 970 003 octets natifs**. Les formats inhabituels sont conservés sans redimensionnement. Les captures navigateur sont des preuves séparées, pas des versions retouchées des ressources natives.

### Valkyrie PHG

La référence principale est la figure gauche du rendu final **Game-res Head Hoppers / IllFonic**, contrôlée avec les autres vues publiées du même modèle. La silhouette entière, les pieds, le masque ailé, la maille, les gantelets asymétriques et le marteau sont visibles. Il s’agit du modèle final PHG, distinct du concept de conception et des anciennes études d’entraînement en tenue humaine.

L’association passe exclusivement par `phgReferenceIds: ["valkyrie"]`, avec `matchWithoutProfile: false`. Cette étude ne devient pas un gabarit générique de Huntress, ni une illustration d’une autre classe PHG. Une autre corpulence ne reçoit pas cette image par défaut. La vue disponible est réellement trois-quarts ; aucune vue de dos ou de profil opposé n’est fabriquée.

Limites retenues : casque et ornements latéraux amplifiés, maille épaissie ou régularisée, genouillères et gravures recomposées, marge supérieure courte. Le halo gris de certains aperçus provient de valeurs RGB sous alpha nul ; les contrôles de transparence portent sur le vrai canal alpha et le compositing dans le navigateur.

Source : [Head Hoppers — Valkyrie Game-res](https://headhoppersstudios.artstation.com/projects/L3Wxev).

### Feral NECA / Prey

La photographie complète NECA montre le masque osseux, les dreadlocks, le torse, les deux lames du gantelet droit, le bouclier radial gauche, la protection de bassin et les pieds. La planche d’accessoires sert de contrôle complémentaire.

L’étude est limitée au profil nommé `feral-prey-screen` et au couple Feral / Athlétique du projet. Elle n’est pas proposée pour une sélection générique Feral, une référence PHG ou une autre corpulence. Ce rapprochement de catalogue ne constitue pas une mesure officielle des proportions du personnage.

La saturation, le contraste, les contours du masque et les microtextures sont recomposés. **Les articulations de figurine restent visibles** : cette image est une étude guidée par la figurine, pas une certification d’anatomie biologique ni un nouveau corps animé.

Source : [NECA — Ultimate Feral Predator](https://store.necaonline.com/products/prey-7-action-figure-ultimate-feral-predator).

### Les deux armes Bad Blood

L’épée reprend l’accessoire intégralement isolé sur la photographie fabricant du **Bad Blood Deluxe 2014**. La lance reprend l’accessoire situé tout à gauche de la planche **Ultimate Bad Blood vs Enforcer 2018**. La lance triangulaire en bois reste distincte du combistick métallique d’Enforcer à droite ; les éditions ne sont pas fusionnées artificiellement.

Les deux modèles empruntent les familles existantes `sword` et `polearm`. Le catalogue, la sélection, la sauvegarde, le rendu et le vrai runtime de mêlée les reconnaissent. Les tests exercent notamment la consommation d’endurance et le contact infligeant des dégâts. Les modèles implicites Golden Angel et Ahab restent inchangés ; aucune statistique, famille de combat ou condition de déblocage nouvelle n’est inventée.

Les prises sont des calibrations de travail : épée `(361, 490)`, rotation `−90°`, longueur de rig `150 px` ; lance `(362, 1270)`, rotation `90°`, longueur `210 px`. Elles ne sont pas présentées comme des mesures physiques canoniques. Le rig conserve sa pose générique de main ouverte : ce placement ne constitue pas encore une prise animée propre à chaque arme.

L’épée conserve pommeau, poignée segmentée, section rectangulaire et découpes distales ; usure, métal et marques rouges sont recomposés. La lance conserve tête triangulaire, ergot latéral et hampe à extrémité émoussée ; rainures et renflements sont accentués. Les silhouettes opaques sont entières.

Sources : [NECA — Bad Blood Deluxe](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-bad-blood-deluxe-7-scale-action-figure) ; [NECA — Ultimate Bad Blood vs Enforcer](https://necaonline.com/2018/02/predator-7-scale-action-figures-ultimate-bad-blood-vs-enforcer-2-pack/). La seconde page et ses images ont été récupérées par HTTPS public, l’ouverture par le moteur web ayant échoué.

## Personnalisation : données conservées et couleurs visibles

### Plasmacaster

Changer l’épaule conservait auparavant les chaînes de pièces mais remplaçait le socle personnalisé par le socle générique. Modifier le nombre d’articulations ou de segments remplaçait tous leurs identifiants. Les nouvelles transitions conservent maintenant le socle, les préfixes des listes de pièces, les couleurs et les autres assemblages. Les emplacements ajoutés reçoivent des identifiants génériques sans collision ; les entrées invalides ne modifient pas le brouillon. Revenir au canon par défaut retire seulement la surcharge du caster.

Un résolveur partagé transmet aussi les trois pigments aux sept calques natifs déjà disponibles :

| Pigment d’assemblage | Calques concernés |
| --- | --- |
| Socle | Montage d’épaule |
| Articulations | Bras supérieur, bras inférieur, joug |
| Canon | Corps de canon, fût, bouche |

Seule la zone primaire reçoit cette couleur. Les zones secondaires, accents, lumière et finition V146 restent conservés. Une couleur absente ou invalide retrouve le comportement précédent. Les images de canons produits monoblocs passent par leur rendu existant et ne subissent pas de fausse recoloration par sous-partie.

**Limite de portée :** le choix de côté, les identifiants et le nombre de segments sont correctement édités et sauvegardés, mais n’ont pas encore de montage animé spécifique complet. Le rig possède toujours sa chaîne calibrée existante. La couleur d’énergie n’a pas de masque spécifique raccordé. Le lot ne masque pas des articulations ni ne déplace seulement le DOM, ce qui aurait désynchronisé la sortie des projectiles.

### Backpack

Changer de modèle repartait avec un sac fermé, sans couleurs ni contenu. La transition conserve désormais les finitions et le contenu compatible **dans les compartiments de même identifiant**, selon les types et capacités déjà définis. Un état ouvert reste conservé si le modèle d’arrivée le permet.

Les compartiments absents, objets incompatibles et surplus ne sont pas repris dans l’aperçu du nouveau modèle ; cette règle est expliquée dans l’interface. Aucun transfert vers un autre compartiment n’est inventé. L’inventaire réel de campagne reste intact : il s’agit des choix d’assemblage visuel. Le retour à « none » retire seulement le backpack.

La préservation de ces données ne constitue pas un nouveau rendu animé complet de l’intérieur de chaque sac. La capture frontale montre le modèle et la case « Ouvert », mais masque l’essentiel du sac ; la preuve du contenu repose sur les assertions d’état et de rechargement.

## État cumulé après LOT14

| Mesure | Total |
| --- | ---: |
| Équipements d’arsenal | **42** |
| Modèles d’armes / lance-filet | **41 / 1** |
| PNG d’arsenal | **61** |
| Visuels liés / ressources auxiliaires | **52 / 9** |
| Octets natifs d’arsenal | **64 237 239** |
| PNG de corps / études conservées | **28 / 14** |
| PNG / études de corps actifs | **7 / 7** |
| PNG / études archivés | **21 / 7** |
| Couples morphologie-corpulence avec étude active | **5 / 17** |
| Profils nommés servis | **4** |
| Références PHG dédiées servies | **1** |
| Études actives à quatre angles | **0** |

Les archives ne sont pas comptées comme couverture active. Les vingt images en tenue humaine et la tentative Berserker écartée au LOT12 restent archivées.

## Vérification

**178 tests distincts réussis dans vingt-cinq fichiers**, lors d’une passe commune, sans échec, test ignoré ou annulation. Les tests spécialisés des agents se recoupent avec cette passe et ne sont pas ajoutés au total. Les sources et les ressources surveillées sont restées stables pendant l’exécution.

Après cette passe, un nettoyage d’apostrophes JSX dans `HunterPieceForgeV146.tsx` a corrigé le lint sans modifier le texte affiché : le JavaScript émis avant et après est strictement identique. La preuve d’équivalence conserve les deux empreintes de source. Les vérifications TypeScript, ESLint et navigateur finales utilisent la source échappée.

TypeScript ciblé commun : **zéro diagnostic**, dix racines dont les deux rendus et le fixture final, trois déclarations officielles Next/CSS/images, **616 fichiers projet** et **1 589 sources ou déclarations**. Aucun cycle d’import n’est introduit parmi les nouvelles dépendances runtime examinées.

ESLint ciblé : **zéro erreur**, trois avertissements préexistants sur des images natives. Les dépendances verrouillées du projet n’ont pas changé ; Chromium est fourni par un paquet temporaire installé hors du projet.

**Seize parcours navigateur réussis** dans **Chromium 153.0.8010.0**, avec les composants React de production, les images natives, le vrai sérialiseur de campagne et un rechargement effectif. Les parcours couvrent les transitions anatomiques, les associations Alpha/Valkyrie/Feral, les wristblades, le caster, le backpack et quatre armes dans les deux orientations. **Aucune exception JavaScript ni ressource manquante** ; vingt-trois empreintes d'entrée sont restées stables pendant la passe finale.

Les trois changements de pigments sont contrôlés séparément sur les pixels des sept vrais canvas de calques natifs : seul le groupe attendu change, puis les valeurs persistent après sauvegarde et rechargement. Les captures UI et la planche de transparence sont conservées avec le runner reproductible.

La planche de transparence a reçu une correction de hauteur CSS pour contenir entièrement les armes longues. Deux reprises ont rencontré l'ancien délai de dix secondes : à la navigation vers le cinquième scénario, puis à la lecture de l'état après rechargement dans le treizième. Les diagnostics sont conservés séparément. Les attentes de navigation et de composants du banc sont passées à trente secondes, puis la passe finale a validé les seize scénarios. Les résultats des reprises ne sont pas additionnés. Le paquet externe `@sparticuz/chromium@141.0.0` a résolu un exécutable déjà présent : sa version réelle **153.0.8010.0** et son SHA256 figurent dans `browser/browser-binary.json`. Aucun fichier de dépendances du projet n'a changé.

Le builder vérifie la fraîcheur du catalogue et les 61 PNG d’arsenal. L’audit de couverture des corps vérifie les 28 PNG, leurs dimensions, empreintes et pixels visibles.

### Préservation

Comparaison avec la base LOT13 : **85 anciens PNG sur 85 identiques à l’octet près** — 26 corps et 59 arsenal. Les 26 anciennes lignes de corps, sept politiques, 59 lignes visuelles et 40 équipements restent profondément identiques, avec leurs identifiants et leur ordre. Les 59 éléments d’inventaire et 59 lignes `native-assets` historiques sont également préservés. Seuls quatre nouveaux PNG sont ajoutés.

## Fidélité et publication

Les quatre nouvelles images restent **`generated-unvalidated`**, **`not-certified-1-to-1`**, sans validation artistique humaine. La fidélité 1:1 demeure l’objectif de production et de revue. Les deux études équipées ne sont pas des rigs directionnels ; les nouvelles armes réutilisent l’animation et l’équilibrage existants.

Les demandes historiquement bloquées ne sont pas relancées dans ce lot. Les parcours composants ne requalifient pas toute la campagne, le build global de production ou les performances. La publication vise la PR de travail en brouillon ; ce document n’affirme ni fusion ni déploiement de production.

## Preuves

- [Rapport consolidé](../production/customisation-lot14/verification.json)
- [Tests communs](../production/customisation-lot14/verification-tests.json)
- [Parcours navigateur](../production/customisation-lot14/browser/verification.json)
- [Binaire Chromium réellement utilisé](../production/customisation-lot14/browser/browser-binary.json)
- [Empreintes du parcours final](../production/customisation-lot14/browser/tested-inputs.json)
- [Quatre natifs sur damier](../production/customisation-lot14/browser/native-alpha-compositing.png)
- [Réglages et rendu des assemblages](../production/customisation-lot14/runtime-verification.json)
- [TypeScript commun](../production/customisation-lot14/typescript-verification.json)
- [Équivalence du nettoyage JSX](../production/customisation-lot14/jsx-text-equivalence.json)
- [Préservation historique](../production/customisation-lot14/preservation-audit.json)
- [Couverture des corps](../production/customisation-lot14/body-runtime-coverage.json)
- [Revue indépendante des corps](../production/customisation-lot14/body-independent-art-review.json)
- [Revue indépendante des armes](../production/customisation-lot14/arsenal-independent-art-review.json)
- [Intégration des armes](../production/produced-arsenal/lot14-integration-audit.json)
- [Livraison LOT13 conservée](customisation-lot13-delivery.md)
