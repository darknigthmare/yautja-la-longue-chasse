# V251 — Références officielles reliées à l’arsenal et aux masques natifs existants

## Correction

Le catalogue des pièces signalait encore « sprite spécifique manquant » pour des armes dont les images étaient déjà présentes dans l’arsenal. Le raccordement V251 expose maintenant **43 références officielles exactes**, correspondant à **41 modèles cosmétiques** et **45 images principales ou appariées**. Il conserve les 120 anciens modèles et ajoute un choix explicite de la vue Emissary #2 sur son PNG déjà présent. Aucun nouveau dessin ni nouvelle famille d’arme n’est produit.

Les identifiants historiques des références et des images restent inchangés. Une liaison exige que l’identifiant source soit déclaré à la fois sur le modèle durable et sur une de ses images principales. Un nom proche, une famille commune ou une image de fourreau ne suffisent pas. Le [relevé détaillé](../production/freeroam-modular-presence-20261208/official-arsenal-v251/exact-source-links.json) contient les 43 identifiants, les modèles, leurs images, leurs empreintes SHA256 et les URL déjà enregistrées par le projet.

La référence Warrior comporte deux choix explicites, hache et fléau. Les états replié/déployé de City, Kwei et Dek conservent leur modèle commun. Les 43 fiches présentent ainsi 44 choix. Le choix Emissary #2 est déclaré séparément dans un manifeste additionnel après inspection de l’image complète et mesure du point de bouche ; les images et états ne créent pas automatiquement de nouveaux modèles.

Un second défaut excluait les références du type `masque-accessoire` alors que leur édition de masque natif était déjà enregistrée. **Cinq masques supplémentaires** retrouvent leur liaison exacte : Viper, Scavage, Spiked Tail, Stalker Kenner et Ghost Kenner. Le [relevé des éditions natives](../production/freeroam-modular-presence-20261208/official-arsenal-v251/native-mask-source-links.json) contient leurs identifiants source, URL déjà documentées, fichiers `b-rig.png`, placements et empreintes. L’association exige l’identifiant exact dans `officialIds` ; aucun nom approchant n’est utilisé.

## Comportement dans l’atelier

Le filtre **Modèle d’arsenal disponible** affiche les fiches raccordées, leurs véritables illustrations et les boutons de choix. La sélection modifie `producedArsenalSelections` dans le brouillon partagé de l’atelier. L’aperçu utilise immédiatement ce modèle si sa famille est déjà portée. **Annuler** restaure le choix sauvegardé ; la confirmation utilise le mécanisme de sauvegarde existant.

Dans l’archive accessible directement depuis la personnalisation, le même réducteur passe par la confirmation durable déjà utilisée. La route de démonstration de l’apparence transmet aussi le choix de modèle.

Le choix cosmétique conserve le corps, ses pièces, les couleurs, l’inventaire et l’emport. Il ne déverrouille pas une arme et ne remplace pas automatiquement l’arme portée. L’arsenal de campagne garde la responsabilité d’équiper une famille, de vérifier son déverrouillage et de respecter la capacité d’emport.

L’image de référence repliée ou déployée est affichée sous son identité exacte. Sélectionner son modèle ne fixe pas cette pose en jeu : le rendu conserve ses règles d’état existantes. Un modèle déjà sélectionné désactive son propre bouton ; choisir un autre modèle de la même famille réactive l’ancien, même si sa référence était déjà enregistrée.

### Pièces natives et corps modulaires

Les masques natifs sont placés sur les gabarits natifs du jeu. Avant V251, sélectionner leur référence sur un corps modulaire enregistrait un choix masqué par ce corps ; le bouton pouvait ensuite empêcher de restaurer la pièce parce que la référence seule était déjà mémorisée.

Sur un corps modulaire, le bouton indique maintenant **« Appliquer ce masque au corps natif “…” »**. Cette action explicite utilise la sélection de corps native existante, garde le gabarit natif mémorisé et retire le corps modulaire ainsi que son profil incompatible. Elle conserve les couleurs, le modèle d’arsenal et l’emport. Aucune superposition à un crâne modulaire non calibré n’est ajoutée. Les mêmes règles valent pour les anciens modules natifs d’armure, de dreadlocks ou de trophée masqués par le corps modulaire.

Sur un corps déjà natif, l’ancien comportement est conservé. Le bouton vérifie la pièce réellement sélectionnée avant de se désactiver : une référence mémorisée peut donc restaurer un masque remplacé depuis. Charger une ancienne sauvegarde n’entraîne aucune conversion automatique ; il faut utiliser l’action explicitement annoncée. Dans la forge, le changement demeure un brouillon jusqu’à sa confirmation, et peut être annulé.

## Rôles historiques conservés

| Référence | Traitement |
|---|---|
| Golden Angel — fourreau dorsal | Image de rôle `sheath` uniquement ; aucun nouveau module porté n’est déduit. La fiche reste à relier. |
| Hornhead — fourreau dorsal | Sa liaison anatomique V250 reste active ; il n’est pas compté une deuxième fois comme arme. |
| Emissary #2 — rifle | Le groupe historique conserve le rôle `alternate` de #2 et le défaut #1. Un nouveau choix cosmétique explicite utilise la même image #2 avec sa bouche mesurée, sans changer l’identité du groupe, la famille `rifle` ni ses conditions d’équipement. |
| Supports de canons, effets de tir et pièces détachées | Ne rendent pas une référence équipable en l’absence d’une image principale correspondant au même identifiant source. |

Ces exclusions évitent d’annoncer un fourreau porté, une vue alternative active ou un effet fonctionnel sur la seule présence d’une illustration dans un catalogue.

Le [complément Emissary #2](arsenal-emissary-view-v251.md) documente la raison du regroupement historique, le manifeste additionnel, les pixels de préhension et de bouche, la préservation des sources LOT07 et la suite de trajectoires réelles. Le fichier image #2 reste identique ; aucun composant incomplet n’a été promu en arme principale.

## Couverture actualisée

| État | Références |
|---|---:|
| Modules natifs réutilisables | 72 |
| Références reliées à des pièces modulaires V250 | 6 |
| Références reliées à l’arsenal V251 | 43 |
| Études de teinte | 13 |
| Études de matière | 15 |
| Références restantes sans module ni modèle d’arsenal lié | 257 |
| **Total du catalogue** | **406** |

Parmi les 257 références restantes, 5 disposent d’une étude fixe reliée et **252 restent à illustrer ou à relier**. Le précédent bilan comptait 299 lignes dans cette dernière catégorie. La baisse est de 47 : 42 références d’arsenal et les 5 masques natifs. Une des 43 références d’arsenal raccordées — les lames d’Ahab — possédait déjà une étude fixe et n’était pas dans ces 299 lignes. Cette étude n’est pas effacée ; son ancienne référence est désormais comptée dans l’arsenal.

Le [CSV partagé](customisation-yautja-v249-coverage.csv) et le tableau visible dans l’atelier affichent une colonne distincte pour l’arsenal. Un ensemble de plusieurs images ou plusieurs modèles ne compte qu’une fois par référence.

### Ce qui reste à relier ou à produire

L’[audit détaillé des ressources restantes](../production/freeroam-modular-presence-20261208/official-arsenal-v251/remaining-asset-audit.json) parcourt **304 manifestes JSON runtime** (32 481 906 octets), comprenant les catalogues des **49 corps, 1 446 pièces modulaires, 2 collections d’accessoires et 121 modèles d’arsenal**. Il recherche les identifiants source exacts dans les enregistrements d’images, sans déduire une identité d’un nom ou d’une ressemblance. Les cinq éditions natives trouvées et le choix explicite de la vue Emissary #2 ont été raccordés ; les images et sources historiques restent intactes.

| Famille restante | Références | Avec images exactes encore à raccorder | Sans identité exacte d’image retrouvée dans ces manifestes |
|---|---:|---:|---:|
| Anatomie, membres, mains et prothèses | 33 | 0 | 33 |
| Visage, têtes, mandibules et masques amovibles | 42 | 0 | 42 |
| Armures, plastrons, dos d’armure et épaules | 50 | 0 | 50 |
| Dreadlocks et teintes des mèches | 18 | 0 | 18 |
| Peau, motifs et peintures | 25 | 0 | 25 |
| Brassards | 13 | 2 | 11 |
| Canons d’épaule et effets | 8 | 1 | 7 |
| Sacs et ornements du dos | 18 | 2 | 16 |
| Trophées | 16 | 1 | 15 |
| Armes, variantes secondaires et projectiles | 21 | 0 | 21 |
| Gadgets | 5 | 1 | 4 |
| Boucliers | 3 | 2 | 1 |
| **Total** | **252** | **9** | **243** |

Les **9 références avec image exacte** restent distinguées de celles à produire. Elles correspondent aux ordinateurs de poignet Jungle et City, aux griffes amovibles Lasershot, au fourreau Golden Angel, à l’effet de canon City, aux deux états du bouclier Feral, au backpack Feral Camo Reveal et à son dispositif médical. Les 10 images locales ont été lues et leurs empreintes sont enregistrées. Leur présence ne suffit pas à définir le bon état, la commande, le pivot ou le raccord à chaque corps. Le [complément de revue](arsenal-emissary-view-v251.md#les-neuf-références-avec-image-qui-restent-ouvertes) décrit le manque concret par famille ; aucune promotion automatique d’un rôle d’image n’a été ajoutée.

Pour les **243 autres références**, aucun enregistrement d’image portant leur identifiant source exact n’a été trouvé dans le périmètre inspecté. Elles nécessitent une recherche de provenance complémentaire ou une production des pièces distinctes manquantes. Cet audit ne déclare pas que toute image apparentée est absente de tous les fonds du projet. Les études de corps entiers, les plans de production et les motifs génériques ne remplacent pas une pièce articulée identifiée ; aucune nouvelle liaison exacte n’a été établie dans les 49 corps et leurs collections.

## Vérification réalisée

- **63 tests ciblés réussis, aucun échec ni test ignoré** : 36 contrôles d’atelier (10 arsenal, 5 pièces natives, 6 régressions V249 et 15 liaisons modulaires V250), 15 contrôles de visée/tir et 12 contrôles du pipeline. Vérifications des 45 images liées et des 5 masques, des 44 choix d’arsenal, de la normalisation des sauvegardes, des garde-fous de déverrouillage et de la reprise des anciens choix. Le pipeline vérifie les 139 PNG du catalogue global ; la suite de visée exécute les transformations DOM/Canvas et les fonctions de tir réelles, dont le nouveau choix Emissary #2. Le [journal complet](../production/arsenal-v251/behavioral-tests.log) contient cette passe unique : les 34 contrôles précédents en sont un sous-ensemble et ne doivent pas être additionnés.
- **7 étapes navigateur de l’arsenal observées réussies avant un arrêt du navigateur** : chargement des 43 références/44 choix/45 images, sélection et annulation hache/fléau dans le rig, sauvegarde/rechargement sans changement d’inventaire, sélection inter-familles sans équipement implicite, image repliée correctement identifiée, exclusion du fourreau et maintien des six pièces modulaires, puis sélection/annulation/sauvegarde/rechargement d’Emissary #2. Le huitième scénario, équipement par l’arsenal normal puis retour réversible à #1, n’a pas abouti dans ce parcours cumulé. Le [relevé des étapes observées](../production/freeroam-modular-presence-20261208/official-arsenal-v251/interaction-observed-stages.json) conserve cette limite ; ce n’est pas un rapport de réussite intégrale.
- **5 scénarios Chromium supplémentaires réussis** pour les masques natifs et les motifs modulaires. Les cinq masques se chargent dans le rig natif. Le passage depuis Hornhead est annoncé avant action, efface le profil incompatible, s’annule entièrement et persiste après confirmation/rechargement. Les couleurs, le modèle d’arsenal, le motif de peau et l’emport sont conservés. Sur Hornhead, le choix Taches est appliqué aux surfaces composées réellement prêtes, confirmé et rechargé ; Marbrures modifie le brouillon puis son annulation restaure Taches. Rayures, Écailles et Bandes restent verrouillés. Zéro ressource manquante et zéro erreur JavaScript ; captures des cinq masques, du motif modulaire et du bouton de conversion inspectées.
- **ESLint ciblé : aucun diagnostic** sur les modules de catalogue, l’archive, le comptage, les scripts et suites concernés, ainsi que la fixture de contrôle.
- Vérification du CSV par le script existant et contrôle des espaces du diff réussis.

Les premières exécutions de la recette d’arsenal ont corrigé des sélecteurs de contrôle : le rig expose l’URL de l’image, pas l’attribut de carte d’arsenal ; une recherche par personnage peut aussi retourner des fiches qui le mentionnent dans leur source ; la dernière page du catalogue annonce une seule référence restante. Un ancien fichier City (`city-hand-open-lot08-r2.png`) absent de ce checkout a été restauré à l’identique depuis HEAD, sans modification de l’image enregistrée dans Git. Les cinq `b-rig.png` natifs, eux aussi déjà suivis dans Git mais absents localement, ont été restaurés de la même façon avant la recette des masques. Les exécutions ayant atteint les scénarios après restauration n’ont plus relevé de 404.

La recette complète force exceptionnellement le décodage des 45 images de source, alors que le composant conserve son chargement `lazy`/`async`. Un passage a atteint sept étapes avant un crash à l’ouverture de l’arsenal ; un suivant a atteint six étapes avant un crash au rechargement du choix #2. La recette a ensuite séparé le décodage de galerie et les interactions en deux processus prévus, mais sa dernière tentative a arrêté le premier processus dès `page.goto` avec **« Page crashed »**, sans atteindre le second ni valider de scénario. Le [dernier rapport brut](../production/freeroam-modular-presence-20261208/official-arsenal-v251/interaction-report.json) conserve cet échec, zéro asset manquant et zéro scénario. Aucune cause générale ni performance du navigateur de production n’est certifiée par ces arrêts.

Le mode de reprise `--emissary-only` saute la galerie et les six premiers scénarios et utilise une configuration Chromium de contrôle isolée. Sa dernière exécution **passe les deux scénarios Emissary**, avec zéro ressource manquante et zéro erreur JavaScript : choix #2 en brouillon, annulation, confirmation et rechargement ; équipement par le véritable arsenal, image #2 et visée des deux côtés, retour à #1, annulation puis confirmation et rechargement. Les deux captures de visée ont été inspectées. Une première reprise ciblée avait seulement révélé un sélecteur trop strict pour le champ Famille ; la recette utilise maintenant son rôle de liste de sélection et son libellé.

Le [rapport ciblé réussi](../production/freeroam-modular-presence-20261208/official-arsenal-v251/emissary-interaction-report.json) ne remplace ni n’efface l’échec du parcours cumulé. Les sept étapes antérieures et les deux scénarios ciblés se recoupent sur la persistance de #2 : ils ne représentent pas neuf scénarios distincts ni une session continue intégralement validée. Les assertions de géométrie et de trajectoire restent disponibles indépendamment dans la suite de 63 tests.

Les contrôles prouvent le raccordement des choix aux ressources et leur persistance. Ils ne constituent pas une certification artistique 1:1, une validation TypeScript globale, ni une recette de tous les mondes ou de toutes les poses en production. La campagne isolée du navigateur débloque ses propres équipements pour examiner l’aperçu ; le refus d’équiper une famille verrouillée est vérifié séparément par le test V251. Le scénario de motifs utilise 150 honneur pour débloquer Marbrures par la règle réelle de progression, sans remplacer cette règle.

### Preuves

- [Dernière tentative navigateur complète : arrêt avant les scénarios](../production/freeroam-modular-presence-20261208/official-arsenal-v251/interaction-report.json).
- [Recette ciblée Emissary réussie](../production/freeroam-modular-presence-20261208/official-arsenal-v251/emissary-interaction-report.json).
- [Visée Emissary #2 à droite](../production/freeroam-modular-presence-20261208/official-arsenal-v251/emissary2-equipped-aim-right.png) et [à gauche](../production/freeroam-modular-presence-20261208/official-arsenal-v251/emissary2-equipped-aim-left.png).
- [Sept étapes antérieures observées et limites de la recette](../production/freeroam-modular-presence-20261208/official-arsenal-v251/interaction-observed-stages.json).
- [Choix hache et fléau dans l’archive](../production/freeroam-modular-presence-20261208/official-arsenal-v251/warrior-model-choices.png).
- [Fléau effectivement porté dans l’aperçu](../production/freeroam-modular-presence-20261208/official-arsenal-v251/warrior-flail-equipped.png).
- [Identifiants source, modèles et images](../production/freeroam-modular-presence-20261208/official-arsenal-v251/exact-source-links.json).
- [Cinq identifiants source et éditions natives exactes](../production/freeroam-modular-presence-20261208/official-arsenal-v251/native-mask-source-links.json).
- [Inventaire détaillé et catégories des 252 références restantes](../production/freeroam-modular-presence-20261208/official-arsenal-v251/remaining-asset-audit.json).
- [Préservation des 120 anciens modèles et des 139 images](../production/arsenal-v251/preservation-report.json).
- [Rapport navigateur masques et motifs](../production/freeroam-modular-presence-20261208/official-native-parts-v251/interaction-report.json).
- [Bouton explicite de passage au corps natif](../production/freeroam-modular-presence-20261208/official-native-parts-v251/viper-explicit-native-switch.png).
- [Viper porté sur le corps natif](../production/freeroam-modular-presence-20261208/official-native-parts-v251/native-viper-equipped.png).
- [Hornhead modulaire avec le motif Taches](../production/freeroam-modular-presence-20261208/official-native-parts-v251/modular-hornhead-spots.png).

### Reproduction

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/hunter-official-arsenal-v251.test.mjs \
  tests/hunter-official-native-parts-v251.test.mjs \
  tests/hunter-customization-v249.test.mjs \
  tests/hunter-official-modular-parts-v250.test.mjs \
  tests/produced-arsenal-pipeline.test.mjs \
  tests/produced-arsenal-aim.test.mjs
node scripts/audit-hunter-workshop-v249.mjs --check
node scripts/audit-official-existing-assets-v251.mjs
CHROMIUM_PATH=/path/to/chromium node scripts/qa-official-arsenal-v251.mjs
CHROMIUM_PATH=/path/to/chromium node scripts/qa-official-arsenal-v251.mjs --emissary-only
CHROMIUM_PATH=/path/to/chromium node scripts/qa-official-native-parts-v251.mjs
```
