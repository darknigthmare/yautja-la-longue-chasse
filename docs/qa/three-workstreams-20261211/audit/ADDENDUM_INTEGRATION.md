# Addendum d’intégration — 11 décembre 2026

## Reprise des trois chantiers — source consolidée 4be75aef64

**Cette section est l’observation courante.** Les sections suivantes, les anciennes mesures et leurs reçus restent conservés à leur date et à leur source. Le candidat lu est le commit local `4be75aef6496e27fe95170bd123b5e83f85c2065`, arbre `090848ccb5077a681b1a0499a101cbb62b51c654`. Sa publication et sa qualification communes restent en cours. Aucun lien GitHub n’est déduit de ce seul SHA local et aucune fusion dans `main` n’est annoncée.

La composition inclut les sources publiées [PR322 `52666602`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/52666602d9a6139014d5520b20b65cabb2af5944) et [PR329 V2 `5660c429`](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/5660c429a5a6b46d7b8f767a2421b8f85d2b2757). Les preuves planétaires sont conservées sous [leur dossier source](../incoming-pr322-52666602/README.md). Leur admission qualifie la source planétaire `d1224cc4`, pas l’ensemble de cette composition.

### Compteurs actuels vérifiés

Le [recomptage immuable](COVERAGE_REPRISE_4be75aef64.json) résout 197 entrées de source depuis les objets Git du commit indiqué. Il ne lance pas le jeu.

| Indicateur | Valeur actuelle | Interprétation |
| --- | ---: | --- |
| Références distinctes | 408 | Population historique de références. |
| Références liées à l’arsenal | 73 | Liens de catalogue, distincts des modèles techniques. |
| Références seules | 224 | Inclut les quatre études produites non raccordées. |
| Études produites non raccordées | 4 | Trois études Ahab et les mains alternatives City. |
| Illustrations manquantes | 220 | Reliquat documentaire, sans pourcentage global d’achèvement. |
| Modèles techniques d’arsenal actifs | **242** | 236 précédents et six du lot Skinner. |
| Modèles du lot Skinner V2 | **6** | Ajout de `spiderman-skinner-curved-hand-blade`. |
| Vues/assets du lot Skinner V2 | **9** | Entrées graphiques, distinctes des six armes. |
| Identités / configurations / pièces Skinner | **4 / 5 / 170** | Inchangées. La tenue de rats appartient au même Skinner. |

Le [catalogue de variantes V2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5660c429a5a6b46d7b8f767a2421b8f85d2b2757/app/game/data/spidermanSkinnerVariantsV1.json) décrit la correction des coiffes et du mantelet : plusieurs peaux de rats attachées remplacent le dessin en grosse tête de rat. Cinq images corrigées et une lame de main sont ajoutées, les images historiques sont conservées et les identifiants restent stables. La grande épaulière à pointes est masquée par défaut sous la tenue de rats et reste disponible en option. Le [catalogue d’arsenal](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/5660c429a5a6b46d7b8f767a2421b8f85d2b2757/app/game/data/spidermanSkinnerArsenalV1.json) conserve six armes et neuf vues.

Ces modifications ne confèrent aucune homologation 1:1. `generated-unvalidated`, `not-certified-1-to-1` et `working-placement` restent explicites. Le contrôle des silhouettes, des anatomies reconstruites et des poses conserve sa propre étape de revue artistique.

### Clinique et classeurs

Le [journal clinique courant relu indépendamment](evidence-reprise-4be75aef64/limb-tests-4be75aef64.log) établit **22 tests réussis, zéro échec et zéro test ignoré**, exécutés sur `4be75aef6496e27fe95170bd123b5e83f85c2065`. Il couvre les bras et les jambes, l’identité du propriétaire, les côtés, l’absence du membre, les transformations du rendu, la pose, les dommages et la reprise de sauvegarde. Le journal précédent sur `899b9b5670` reste conservé séparément.

La **qualification navigateur clinique n’est pas obtenue** : le meilleur passage atteint 11 observations sur 19, avec trois captures inspectées par le volet clinique, puis un arrêt mémoire. La tentative native bras → retour → soins s’arrête par code 137 pendant la compilation de GameClient, avant le navigateur ; seules deux préconditions de fixture sont contrôlées. Cette passe d’audit ne revendique pas une nouvelle inspection des captures. Les 22 tests ciblés ne remplacent pas ces parcours incomplets. La CI de la composition reste en qualification et aucune nouvelle validation artistique n’est déduite.

Les trois classeurs historiques ont été comparés à leurs références figées dans les objets Git : leurs octets sont conservés. Les **246 lignes R7 du CSV correspondent exactement aux cellules de « Bible R7 »**. Aucune cellule d’erreur Excel n’a été relevée. Le classeur d’addendum reçoit uniquement une nouvelle section dans `Constats!B79:E109`. Les cellules précédentes, les dix priorités historiques, leurs formules, liens et dimensions restent hors du changement. La [validation de cette reprise](VALIDATION_REPRISE_WORKBOOK_20261211.json) fixe les empreintes et le contrôle de conservation de l’export.

### Dix priorités après intégration des sources

L’ordre demeure celui de l’audit. Les prochaines preuves ci-dessous tiennent compte des ajouts sans effacer les observations historiques.

| Ordre | Chantier | Prochaine preuve utile |
| ---: | --- | --- |
| 1 | Clinique et blessures persistantes | Rejouer les jambes dans DOM, traversée et chasse. Produire l’œil clinique. Le nouveau déclencheur natif de perte de jambe reste ouvert. |
| 2 | Anatomies et masques | Achever un gabarit complet : face, profils, dos animé, mandibules et masque. Comparer les poses à la référence exacte. |
| 3 | Réserve et faune | Qualifier le même individu de la capture au retour sur les grands terrains. Intégrer les animations publiées sans confondre les branches. |
| 4 | Expéditions et camps | Livrer une grotte à trois niveaux avec proie, compagnon, charge, route de secours et retour aux réserves réelles du camp. |
| 5 | Vie et conséquences de clan | Achever BB-E2 jusqu’au retour et à sa conséquence persistante. Matérialiser l’audience du tribunal avec ses témoins. |
| 6 | Campagnes Amengi | Qualifier P02/A02 depuis une fin réelle de P01/A01, puis produire le skiff de P04 et la fabrication Alpha d’A10. |
| 7 | Abordage et secours extérieur | Achever un cas de coque inutilisable avec survivant blessé, caisse unique, remorquage et retour sur un navire possédé. |
| 8 | Furtivité et relais | Relier deux postes à un relais destructible et à des renforts finis. Conserver ce qui a été reçu avant la rupture. |
| 9 | Arsenal et vie des objets | Fermer un lot d’armes exactes avec côté, pivot et version, puis perte, récupération, dépôt, réparation et restitution de la même instance. |
| 10 | Carrière The PIT | Terminer les trois rencontres d’un premier titre avec entrées, sorties, défaite supportable, retour au clan et gain attribué une fois. |

Les règles cliniques restent celles du clan : réparation essentielle gratuite et sans sanction morale, réaction traditionaliste locale annoncée pour une pose volontaire sur un emplacement sain, exemption Bad Blood et absence de malus répété. Cette convention de jeu n’est pas transformée en interdiction universelle du code Yautja. La pose des jambes ne crée pas, à elle seule, une nouvelle amputation native jouée ; l’œil clinique dédié reste ouvert.

---


## Observation conservée : état avant publication documentaire

L’audit initial reste figé sur `821a91f9801583955348a1dfeef1d238adf35dc6`. Les observations et reçus historiques ci-dessous sont conservés. Le présent encart actualise leur état sans transformer des tests ciblés en preuve de livraison complète.

**Checkpoint réellement publié : [34b285db7748852b9740763ecfffce6175c590b1](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/34b285db7748852b9740763ecfffce6175c590b1), arbre `90f6675da31dd64cace3a94b28ab44e9bb056318`, [PR #328 en brouillon](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/328).** Cet arbre correspond au checkpoint local `b87b399d275085e209472373f83f29b9fe046eb6`. Les retours de publication ont confirmé les 126 blobs, les 39 arbres et le commit ; une CI a démarré, sans succès final revendiqué ici. Ce checkpoint précède les dernières têtes des PR #317 et #322. [Reçu : `review-prs/publication-b87b399-receipt.json`.]

**Candidat source local observé : `f0256f0f7e959d23f4f0c4a419f4e6818c4c9848`. Publication finale, CI d’admission et artefact officiel d’exécution : en attente du parent.** Il contient la composition `bd3a8a4841c228e171b88d295eb24e1725b944de`, les palettes de `832ec46351bd0ab1b70dcce1cacb7f769541e108` et la nouvelle tête #317 `73bec51f16140f36da23068f2cdbf814f1f8ecc5`. Cette dernière remplace `b0e1d1af03a3f3b27cba692e41832bb583cad14f`. La tête #322 reste `d0029e98450a982659b99e319528736cbfd984e3`. L’ascendance de ces trois têtes est vérifiée dans les objets Git locaux. Ces références locales ne donnent lieu à aucun lien GitHub présumé. Les quatorze têtes initiales sont conservées, selon le contrôle du parent ; les autres têtes sont signalées stables et aucune nouvelle PR de travail n’a été relevée, hors #328.

### Résultats effectivement lus

| Domaine | Résultat et portée | Limite conservée |
| --- | --- | --- |
| Conservation des anatomies #317 | **98/98** ; anatomies pleines et partielles conservées jusqu’au service de forge. | Journal local ciblé, sans nouvelle observation navigateur. |
| #322, clinique et sprites | **52 cas distincts couverts après correction** : 22 cliniques, 25 V4 et 5 sprites. Premier journal : 51/52 ; les cinq sprites sont ensuite rejoués à 5/5, avec le cas corrigé. | Deux exécutions, pas un unique passage final 52/52. Leur union contient 52 noms distincts, pas 57. |
| Nouvelle tête #317 : pause, dépôt, récolte | **47/47**, sans échec, ignoré ou annulation. | Le fichier porte l’extension `.tap`, mais contient le format `spec` de Node 24. |
| Catalogue `/dev` | **36 fiches**, **16 points de contrôle de branches**, **9/9 tests**. | Les points de contrôle GitHub ne sont pas seize scènes jouables. |
| Clinique précédente | **69/69**, avec jambes, bras, Crossbolt, FPS et biomask au sol. | Reçu antérieur conservé ; ne pas le présenter comme une nouvelle exécution sur le candidat final. |
| Réserve précédente | **24/24**, recettes historiques et natives. | Même limite de portée ; suites potentiellement recouvrantes. |

Les journaux lus et leurs empreintes sont conservés dans le JSON compagnon, champ `latest_observation.test_evidence` : `medical-patch/pr317-final-conservation-tests.tap`, `medical-patch/pr322-v4-clinical-tests.tap`, `medical-patch/pr322-v4-sprites-final.tap`, `review-prs/latest317-pause-deposit-tests.tap`, `review-prs/dev-catalogue-final-36.tap`, ainsi que les deux reçus antérieurs. Aucun total global n’additionne ces suites.

### Catalogue, V265 et palettes

Le catalogue reste **408 références / 73 liens d’arsenal / 224 références seules / 4 études produites non raccordées / 220 illustrations manquantes**. Les quatre études font partie des 224 références seules. La correction des attentes V265 est maintenant présente dans la composition : les sept identités historiques exactes restent contrôlées comme cohorte, tandis que les totaux globaux sont actualisés. Le problème signalé dans l’observation historique est donc résolu dans la source lue ; les chiffres datés du document V265 demeurent une description du lot historique. [J01 : `tests/hunter-official-references-v265.test.mjs`, objet local à `bd3a8a4`, SHA-256 et blob complet dans le JSON.]

Les palettes ont été recalculées sur **823 images sources** : **925 palettes, 3 886 échantillons, 236 modèles techniques d’arsenal**. Il reste **68 références sans pigment revu** dans la population couleur. Ce dernier nombre est distinct des 220 illustrations manquantes et des 73 liens d’équipement. Les quatre commandes `--check` du reçu ont réussi. L’auditeur a comparé les **sept sorties** au commit local `832ec463` : toutes les empreintes concordent. Les 823 identités d’images sont attestées par le reçu du producteur, sans seconde lecture intégrale par cet audit. Le statut `APPLIED_WORKTREE_NOT_COMMITTED` du reçu décrit le moment antérieur au commit, désormais identifié. [Reçu : `ci-patch/palette-regeneration-receipt.json`, empreinte et résultats dans `latest_observation.palettes`.]

Un échantillonnage de couleurs ne valide ni une silhouette, ni une édition, ni la fidélité artistique 1:1. Upgraded reste `generated-unvalidated` ; les jambes cliniques raccordées ne prouvent pas un nouveau parcours d’amputation native joué ; les yeux n’ont toujours pas d’asset clinique dédié. La recette clinique conservée compile mais produit **zéro observation navigateur et zéro capture**. Le candidat final doit encore fournir sa CI et son artefact d’exécution. Trois corrections de compilation sont signalées par le parent dans la source finale ; ce signalement n’est pas un verdict de CI.

Le classeur de suivi conserve intégralement les deux feuilles historiques et leurs cellules initiales. Une section ajoutée à `Constats`, à partir de la ligne 33, rend cette actualisation lisible sans réécrire les dix priorités ou leurs sources. Les changements de source après ce gel seront attachés à leur propre commit publié et à leur propre reçu d’admission.

---

## Historique conservé : observation de la composition 6a1555d

Les mentions « en attente », « hors SHA final » et les anomalies ci-dessous décrivent cette observation antérieure. L’encart actualisé ci-dessus prévaut pour leur état courant.

**Ce document complète l’audit, sans modifier son observation figée sur `821a91f9801583955348a1dfeef1d238adf35dc6`.** La nouvelle lecture de sources porte sur `6a1555d464239db9428fe805f62699e5604e05dd`, commit local « Merge PR 324: enlarged Reserve sectors and additional anatomies ». La PR #323 et l’extension clinique des jambes sont distinguées ci-dessous comme travail de composition encore hors SHA final au moment de cette lecture.

**SHA final, commit publié, artefact officiel d’exécution et statut de fusion dans `main` : en attente du parent.** Les SHA locaux de composition sont des repères d’audit ; ils ne sont pas présumés disponibles sur GitHub. La publication pourra créer un autre commit portant le même arbre. Ni ce document, ni un checkpoint intermédiaire ne prouvent une livraison finale. Le JSON joint conserve les 35 références S01–S35 de l’audit initial, les nouvelles empreintes I01–I19 et les reçus de calcul.

## 1. Compteurs réellement recalculés

Les fonctions de couverture ont été exécutées deux fois à partir d’objets Git immuables : 173 dépendances sur la base de l’audit, 191 sur la composition observée. Le résolveur n’utilise aucun fichier du checkout, et la récupération implicite de blobs est désactivée. C’est une mesure de source ; elle n’exécute pas de parcours navigateur. [I01–I03 ; reçus complets dans `ADDENDUM_INTEGRATION.json`, champ `coverage`.]

| Indicateur | Audit 321 | Intégration 6a1555d | Écart |
| --- | ---: | ---: | ---: |
| Références distinctes | 407 | 408 | +1 |
| Modules historiques réutilisés | 72 | 72 | +0 |
| Références modulaires exactes | 6 | 6 | +0 |
| Références reliées à l’arsenal | 68 | 73 | +5 |
| Accessoires raccordés | 5 | 5 | +0 |
| Études de teinte | 13 | 13 | +0 |
| Études de matériau | 15 | 15 | +0 |
| Références seules | 228 | 224 | -4 |
| Dont études produites non raccordées | 4 | 4 | +0 |
| Dont illustrations manquantes | 224 | 220 | -4 |

**Le compteur actuel est donc 408 / 73 / 224 / 4 / 220.** Les quatre études appartiennent aux 224 références seules ; elles ne s’ajoutent pas à ce total. Les 73 liens ne sont pas 73 nouvelles armes, et les 220 illustrations manquantes ne représentent pas nécessairement 220 modèles physiques distincts. Le registre technique d’arsenal passe séparément de 235 à 236 entrées ; cette différence n’établit ni acquisition en campagne, ni animation complète, ni approbation 1:1.

La référence de catalogue ajoutée est `city-neca-short-mount-study-v261-reference`. Elle désigne une étude générée du support court City, fondée sur une vue NECA ; ses joints restent fixes et ses proportions, faces cachées et vue trois-quarts ne sont pas certifiées. Elle change une apparence sans octroyer l’arme. Ce compteur ne constitue donc pas une nouvelle identité canonique validée. [I19] Les quatre références auparavant seules maintenant raccordées sont :

- `v182-clan-bras-droit-clan-leader-tentacules-au-poignet-droit`.
- `v182-clan-epaule-droite-clan-leader-tentacules-fixables-a-l-epaule-droite`.
- `v182-clan-epaule-gauche-clan-leader-tentacules-fixables-a-l-epaule-gauche`.
- `v182-illfonic-gauntlet-city-hunter-97-wrist-launcher`.

Les quatre études encore non raccordées restent le support dorsal Ahab, le gantelet droit Ahab Ultimate, la cape textile Ahab et l’ensemble des cinq mains alternatives City dont le fichier existant ne montre qu’une main ouverte. Leurs exigences d’adaptateur, de côté, d’édition, d’occlusion et de pièces manquantes restent celles de l’audit. Aucune promotion artistique n’a été effectuée.

### Compteurs historiques à ne pas confondre avec la composition

`docs/official-arsenal-reference-links-v265.md` décrit encore le lot historique 407 / 68 / 228 / 4 / 224. Le test V265 du commit observé attend encore sept spécifications et les totaux 407 / 69 / 227 / 4 / 223. Ces attentes doivent être réconciliées avec la composition en conservant les contrôles d’identité, d’édition, de pivot et d’empreinte. Le parent a été prévenu ; cette lecture ne prétend pas que le correctif est déjà présent. [I04–I05]

## 2. Upgraded : corps intégré, fidélité artistique toujours ouverte

Le profil `assassin-upgrade-screen` est relié explicitement à `observations-upgraded`. Le registre contient **quinze parties anatomiques extraites du même dessin intégral et une coiffure détachable**, soit seize pièces enregistrées. La registration contient quinze fenêtres anatomiques et leur géométrie ; ce ne sont pas quinze illustrations indépendantes. [I06–I10]

L’identifiant historique de morphologie `super` reste employé pour la compatibilité des sauvegardes. Le corps dédié possède sa propre identité modulaire ; l’élargissement proxy n’est appliqué qu’au repli historique sans corps modulaire. Ce détail distingue une compatibilité technique d’une nouvelle espèce de lore. Le registre conserve `generated-unvalidated`, une validation d’export technique et l’absence de certification franchise 1:1. [I07–I10]

Les surfaces articulaires cachées, les états d’exopeau, les vues directionnelles animées et l’homologation humaine restent ouverts. La face Spiked et les dos reconstruits conservent leurs limites documentées. Cette passe vérifie les associations et données de source ; elle n’ajoute aucune inspection graphique humaine. [I08–I11]

## 3. Départ physique V3 de la Réserve

Le V3 concerné ici est **le largage orbital de la Réserve**, piloté par `reserveHuntOrbitalShotV3` et le composant `Stratosphere`. Il est distinct du départ d’une région planétaire via `beginPlanetaryExpeditionV3`.

Les nouveaux terrains portent le suffixe `-expanse-v3` tandis que les identifiants historiques demeurent accessibles. La largeur est multipliée par 2,4 ; la profondeur est multipliée par 2,2 en isométrique, 1,8 en combat en profondeur et reste inchangée en traversée latérale. La documentation du lot décrit quatre réserves et leurs 28 secteurs retravaillés ; ce nombre ne désigne pas 28 nouveaux lieux de lore. [I11–I12, I16]

Le plan stratosphérique lit `field.shipId` et les événements réels du manifeste. Ses phases suivent `field.tick`, les libérations, les ouvertures et les réceptions sauvegardées. Il réutilise le corps natif du joueur et lui transmet sa projection clinique. Les corps de proies et soutiens utilisent des enveloppes distinctes ; ces valeurs sont des réglages d’affichage, pas des dimensions canoniques. [I13–I15]

Le parent a fourni le journal `reserve-merged-legacy-and-native.tap` : **24 tests Réserve, 24 réussites, zéro échec, annulation, test ignoré ou à faire**. Le journal a été lu et hashé indépendamment (`e3f655ca610d83357d89421dc1e8cb158ae13e8750d1de25975d2d427cf6ce35`). C’est une exécution locale sur le working tree consolidé, pas encore une recette liée au futur candidat publié. Une recette navigateur finale reste nécessaire : vaisseau et manifeste choisis, acteurs réellement largués, ordre des étapes, reprise après rechargement, absence de doublon de caisse, mode de mouvement réduit et lisibilité des trois vues. Les tests de source existants couvrent plusieurs de ces contrats, mais leur présence ne prouve pas leur exécution sur le futur SHA final. [I18]

## 4. Jambes cliniques : état réel du travail en cours

À `6a1555d464239db9428fe805f62699e5604e05dd`, la projection clinique commise reste celle des bras. Après cette borne, l’agent clinique a intégré son extension des jambes au working tree consolidant #323. Le reçu local comporte **69 tests réussis, zéro échec et zéro test ignoré** : jambes 9, bras 13, Crossbolt 11, vue FPS native 23 et biomask au sol 13. Les sept fichiers de code et la note documentaire sont comparés à leurs empreintes au moment de cette lecture : 8/8 concordent. Le journal TAP a été lu et son empreinte vérifiée indépendamment (`60bd17db9261e47a3d87ae27abb99883a1e0b2d29831fdfcc97a5bdd6b5e4f38`) : 69 tests, 69 réussites, zéro échec, annulation, test ignoré ou à faire. Le JSON joint conserve le reçu et les empreintes exactes ; ce résultat est lié à des octets de working tree, pas encore à un commit final. [I17 ; champ `clinical_working_tree` du JSON.]

La portée annoncée comprend six gabarits et trois variantes, dont Upgraded, l’absence du membre, la pose, les dommages et les raccords DOM, traversée Canvas et chasse. Les adaptations réutilisent les segments mécaniques de la référence utilisateur ref-12 ; elles restent des créations du clan non homologuées Bionic/Jotun 1:1.

La recette navigateur a compilé, puis son lancement a échoué parce que `/usr/lib/chromium/chromium` est absent. Le reçu contient **zéro observation et zéro capture**. Il ne faut donc pas présenter une validation visuelle intégrée comme acquise. Aucun nouveau déclencheur natif de perte de jambe n’a été ajouté. Les yeux restent sans asset clinique dédié, avec avertissement avant le choix. Les blessures déclarées par une fixture ne deviennent pas une amputation jouée en campagne.

Le coût, les soins, les conséquences sociales bornées et l’accès physique de la clinique gardent les garde-fous de l’audit. Aucune règle universelle du code Yautja n’est déduite de l’existence de prothèses ; la réaction du clan à une augmentation volontaire doit rester identifiée comme convention locale. Les références S11–S16 conservent ce périmètre.

## 5. PR : contrôle distant et ascendance locale

La lecture distante retrouve **les 14 PR initiales ouvertes**, aucune nouvelle PR après #327 dans la liste récente, et les 14 têtes concordent avec les références de comparaison locales. La tête récente de #317 est `5b7d112d05c21a0375431c5bbcd84f374ad9324c`, déjà prise en compte ; l’ancienne ref locale `origin/pr317` ne doit pas lui être substituée. Au commit observé, 13 têtes sont dans l’ascendance ; #323 est la fusion suivante. Ces constats portent sur la lecture de cette passe, pas sur l’état de publication à venir.

| PR | Tête distante observée | Ancêtre de 6a1555d |
| --- | --- | --- |
| #312 | `d3555d1ccb81` | oui |
| #314 | `3727c5731766` | oui |
| #315 | `6ca7b965a291` | oui |
| #316 | `9d8b524bc7e7` | oui |
| #317 | `5b7d112d05c2` | oui |
| #318 | `f69c3aee22d9` | oui |
| #319 | `37ffd25699eb` | oui |
| #320 | `aea581fc79bb` | oui |
| #321 | `821a91f98015` | oui |
| #322 | `2678629878aa` | oui |
| #323 | `304340431fb1` | non — fusion suivante |
| #324 | `d514a787a59d` | oui |
| #326 | `8782a9898e3e` | oui |
| #327 | `67a26f2a5497` | oui |

Les URL, dates de mise à jour et SHA complets sont conservés dans le JSON. Une PR ouverte peut avoir sa source intégrée dans une branche de composition ; cela ne signifie pas qu’elle est fusionnée dans `main`.

### Actualisation après la première observation des PR

Deux têtes ont avancé après la photo ci-dessus, et leurs nouvelles métadonnées ont été relues via GitHub :

| PR | Nouvelle tête | Mise à jour GitHub |
| --- | --- | --- |
| #317 | `b0e1d1af03a3f3b27cba692e41832bb583cad14f` | `2026-12-11T13:28:33Z` |
| #322 | `d0029e98450a982659b99e319528736cbfd984e3` | `2026-12-11T13:31:15Z` |

L’ascendance et les mesures de ce document restent figées sur 6a1555d. La comparaison et l’intégration de ces deux têtes supplémentaires sont en cours ailleurs ; cet addendum ne les déclare pas déjà intégrées. Le contrôle final doit employer ces têtes ou toute tête plus récente explicitement constatée.

## 6. Conséquences pour les dix priorités

Les conditions de sortie détaillées de l’audit initial restent applicables. L’évolution vérifiée de cette passe est la suivante :

| Priorité | Chantier | État observé | Prochaine preuve utile |
| ---: | --- | --- | --- |
| 1 | Clinique et blessures persistantes | Jambes intégrées au working tree, pas encore liées au SHA final | Contrôler le candidat publié, les trois renderers, refus/reload ; conserver ouverts le déclencheur natif de perte de jambe et l’asset clinique des yeux. |
| 2 | Anatomies et masques | Upgraded dédié présent dans le commit observé ; homologation artistique ouverte | Recette clinique des six gabarits et trois variantes ; dos directionnels, surfaces cachées et compatibilités d’équipement à qualifier. |
| 3 | Réserve, faune et départ physique | Départ et terrains V3 présents ; journal local 24/24 lu et hashé indépendamment | Recette navigateur du candidat final : vaisseau/manifeste réels, largage, pause/reprise et échelles sur les trois vues. |
| 4 | Camps et régions persistantes | La tête #322 figure dans l’ascendance du commit observé | Conserver les conditions de sortie de l’audit ; aucune traversée supplémentaire n’est qualifiée par cette lecture. |
| 5 | Parcours de vie, Bad Blood et clan | La tête #315 figure dans l’ascendance du commit observé | Vérifier les parcours retenus sur la composition ; ne pas convertir une fusion de sources en campagne entière achevée. |
| 6 | Campagnes Amengi | Borne 321 conservée ; aucune recette supplémentaire revendiquée | Achever les 18 routes non pilotées entièrement selon l’audit ; préserver les issues et la persistance. |
| 7 | Espace, épaves et secours | Borne de qualification de l’audit conservée | Jouer destruction de coque, sauvetage extérieur et retour sans promouvoir une fiche ou une scène isolée. |
| 8 | Contacts, radio et mémoire bornée | Borne de qualification de l’audit conservée | Recouper les contacts et délais avec les états persistants du candidat ; ne pas déduire une IA universelle. |
| 9 | Arsenal exact et objets physiques | 408 références, 73 liens arsenal, 224 références seules, 4 études, 220 illustrations manquantes | Actualiser les assertions historiques de composition et qualifier les raccords réels ; les études restantes et la fidélité artistique restent ouvertes. |
| 10 | The PIT et carrière | Borne de qualification de l’audit conservée | Garder les scénarios de carrière, reprise et conséquences demandés dans l’audit ; aucune preuve finale nouvelle pour ce lot. |

## 7. Qualification finale encore requise

Le contrôle TypeScript global local s’est arrêté par **SIGKILL lié à la mémoire**, selon le parent. Il n’est ni vert ni transformé en preuve d’un défaut de typage déterminé. La CI doit exécuter ce contrôle et la construction applicable sur le candidat exact.

Avant de qualifier la livraison, renseigner le SHA final local et publié, recouper les dernières têtes des 14 PR, vérifier les empreintes cliniques ou relancer les suites affectées, puis inspecter l’artefact officiel : liaison aux sources, tentatives ratées, observations navigateur, erreurs de ressources et captures. La validation technique restera distincte de la revue artistique humaine. Aucun taux de complétude global n’est calculé à partir du nombre de fichiers ou de tests.

## Sources d’intégration

Les références S01–S35 de l’audit initial restent inchangées. Les liens ci-dessous visent une source déjà publiée seulement lorsque ses octets sont identiques au fichier observé dans la composition locale ; la filiation complète et les SHA256 figurent dans le JSON.

- **I01** — [app/game/hunterCustomizationCoverageV249.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/f69c3aee22d9f8ff9bc044614dd1a27c61b278ff/app/game/hunterCustomizationCoverageV249.ts). Blob `beded2ad49cf74243362d394417a72292712b78a`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #318 (`f69c3aee22d9f8ff9bc044614dd1a27c61b278ff`).
- **I02** — `app/game/hunterOfficialArsenalLinksV251.ts`. Blob `d6ea1f5152c904f8274cba0212d4b04e4919a9c4`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Composition locale ; SHA publié final en attente.
- **I03** — `app/game/hunterOfficialArsenalReferencesV266.ts`. Blob `7d24549aa4b6d77fc430bf9f66ca4e8a7257219b`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Composition locale ; SHA publié final en attente.
- **I04** — [docs/official-arsenal-reference-links-v265.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/67a26f2a5497ce3f5a810d02876358d5f003a810/docs/official-arsenal-reference-links-v265.md). Blob `6f42226020f8975bd572330bd675fd157f67e68e`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #327 (`67a26f2a5497ce3f5a810d02876358d5f003a810`).
- **I05** — [tests/hunter-official-references-v265.test.mjs](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/67a26f2a5497ce3f5a810d02876358d5f003a810/tests/hunter-official-references-v265.test.mjs). Blob `bd29bfc4f43a7b24b47baa8db4408303fe8cfa89`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #327 (`67a26f2a5497ce3f5a810d02876358d5f003a810`).
- **I06** — [app/game/data/userHunterVariants.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d514a787a59d9e2fe675c3c96bde33af6d29d9b2/app/game/data/userHunterVariants.json). Blob `738f1d2ee3b1da0fce3172271120a9d814be0a75`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #324 (`d514a787a59d9e2fe675c3c96bde33af6d29d9b2`).
- **I07** — [app/game/hunterBodyIdentityV253.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d514a787a59d9e2fe675c3c96bde33af6d29d9b2/app/game/hunterBodyIdentityV253.ts). Blob `3952d733d457f311ed8497bf77682c2420cec4ba`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #324 (`d514a787a59d9e2fe675c3c96bde33af6d29d9b2`).
- **I08** — [app/game/hunterMorphologyProfilesV249.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d514a787a59d9e2fe675c3c96bde33af6d29d9b2/app/game/hunterMorphologyProfilesV249.ts). Blob `fb40a1e705f66e1475285873e8846f4d67dbc71d`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #324 (`d514a787a59d9e2fe675c3c96bde33af6d29d9b2`).
- **I09** — [app/game/hunterWorldMorphologyV1.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d514a787a59d9e2fe675c3c96bde33af6d29d9b2/app/game/hunterWorldMorphologyV1.ts). Blob `02a85d7c45a9479a95dec186db2c4ff93d879192`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #324 (`d514a787a59d9e2fe675c3c96bde33af6d29d9b2`).
- **I10** — [production/workshop-v264/upgraded-registration.json](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d514a787a59d9e2fe675c3c96bde33af6d29d9b2/production/workshop-v264/upgraded-registration.json). Blob `4f32dc7957bc6178930547118fc04bd1b389def1`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #324 (`d514a787a59d9e2fe675c3c96bde33af6d29d9b2`).
- **I11** — [docs/reserve-anatomie-etabli-v264-20261211.md](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d514a787a59d9e2fe675c3c96bde33af6d29d9b2/docs/reserve-anatomie-etabli-v264-20261211.md). Blob `cb4c27a6e7edfb4556670b29f851a7e58214ae16`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #324 (`d514a787a59d9e2fe675c3c96bde33af6d29d9b2`).
- **I12** — [app/game/systems/reserveHuntExpanseV3.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d514a787a59d9e2fe675c3c96bde33af6d29d9b2/app/game/systems/reserveHuntExpanseV3.ts). Blob `7abe548d8db8c584c5ac675716fa5720e138c8da`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #324 (`d514a787a59d9e2fe675c3c96bde33af6d29d9b2`).
- **I13** — [app/game/systems/reserveHuntOrbitalShotV3.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d514a787a59d9e2fe675c3c96bde33af6d29d9b2/app/game/systems/reserveHuntOrbitalShotV3.ts). Blob `21cc5d3b9fd86dd926836991eb3e3fe869009ee4`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #324 (`d514a787a59d9e2fe675c3c96bde33af6d29d9b2`).
- **I14** — `app/game/ReserveHuntDeploymentSceneV1.tsx`. Blob `268f4a241c1fb90380ddcdecb95ea2657d0673f1`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Composition locale ; SHA publié final en attente.
- **I15** — [app/game/systems/reserveHuntVisualScaleV3.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d514a787a59d9e2fe675c3c96bde33af6d29d9b2/app/game/systems/reserveHuntVisualScaleV3.ts). Blob `6e8d6c3c7ffd5593574a73a3e1584816d2141ece`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #324 (`d514a787a59d9e2fe675c3c96bde33af6d29d9b2`).
- **I16** — [app/game/systems/reserveHuntWorldsV2.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d514a787a59d9e2fe675c3c96bde33af6d29d9b2/app/game/systems/reserveHuntWorldsV2.ts). Blob `8edccf124bffad995471308dca55a513a682dd90`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #324 (`d514a787a59d9e2fe675c3c96bde33af6d29d9b2`).
- **I17** — [app/game/playerProstheticsVisualV1.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/67a26f2a5497ce3f5a810d02876358d5f003a810/app/game/playerProstheticsVisualV1.ts). Blob `94ee49e6ffbeff0abb3265300e512134feb79668`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #327 (`67a26f2a5497ce3f5a810d02876358d5f003a810`).
- **I18** — [tests/reserve-hunt-expanse-v3.test.mjs](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d514a787a59d9e2fe675c3c96bde33af6d29d9b2/tests/reserve-hunt-expanse-v3.test.mjs). Blob `070666562d553e20a0c581302ff6c869d2c6a743`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #324 (`d514a787a59d9e2fe675c3c96bde33af6d29d9b2`).

- **I19** — [app/game/hunterOfficialCitySupportV261.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/f69c3aee22d9f8ff9bc044614dd1a27c61b278ff/app/game/hunterOfficialCitySupportV261.ts). Blob `6409b6980026d122114376d74b56eaed77aa11b2`, observé dans `6a1555d464239db9428fe805f62699e5604e05dd`. Octets identiques à la PR #318 (`f69c3aee22d9f8ff9bc044614dd1a27c61b278ff`).
