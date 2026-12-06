# Suite des raccords DLC — archive PHG V182, 5 décembre 2026

## Point repris et résultat

Cette passe poursuit la PR [#256](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/256)
depuis **`c452d231de2a7b9f6fc230d3723c43e55bad164e`**. Les sources RTS V242,
LOT13 et le portrait candidat d’Ursa étaient déjà publiés dans cette tête ;
ils sont conservés sans être réimportés ni comptés comme des nouveautés.

Le raccord rend consultable dans **Archives → Sprites** le brouillon historique
du **Shock Gauntlet V182**. Le pack était déjà conservé en six segments ZIP,
avec un aperçu à la forge, mais ses dix fichiers n’avaient pas de fiche dans la
galerie. Le nouveau raccourci **« PHG V182 · Shock Gauntlet · archive provisoire »**
active explicitement l’affichage des sources historiques.

| Mesure | Avant cette passe | Après cette passe |
| --- | ---: | ---: |
| Fiches de galerie | 3 158 | **3 168** |
| Sources préférées | 2 784 | **2 784**, inchangées |
| Lots de sources | 78 | **79** |
| Images générées pendant cette passe | — | **0** |
| Armes ou animations admises en jeu | — | **0** |

Les dix fiches ajoutées sont toutes historiques/provisoires. Désactiver
l’historique les masque ; la fiche du lot explique comment les retrouver.
Le choix d’un raccourci de sources courantes, par exemple LOT13, rétablit
l’affichage courant sans les brouillons.

## Contenu exact de l’archive

| Contenu | Fichiers PNG | Nature |
| --- | ---: | --- |
| Concept en trois quarts | 1 | Un seul dessin d’équipement, 1 510 × 1 010 |
| Aperçu de forge | 1 | Réduction du même dessin, 384 × 256 |
| Émetteur et deux manivelles | 3 | Découpes partielles du concept, marquées CROP-ONLY |
| Masque d’émission rouge | 1 | Étude extraite des couleurs du concept |
| Phases lumineuses | 4 | Variations d’alpha du masque |
| **Total** | **10** | **Un concept et neuf dérivés ; neuf contenus PNG distincts** |

La phase lumineuse 04 et le masque rouge ont exactement les mêmes octets. Les
deux chemins et leurs rôles historiques restent identifiables ; ils ne sont pas
comptés comme deux images distinctes. Les neuf dérivés permettent d’ouvrir leur
concept d’origine dans la même fiche pour comparaison.

Le ZIP reconstitué mesure **3 454 724 octets** et porte le SHA256
`f345ca9cabe4a91841c221ad77d3efe2f2d29d7814fe0c4567f7f07da668fff3`.
Il contient **13 membres** : dix PNG, un README, un manifeste JSON et un aperçu
JPEG. Ces trois auxiliaires sont conservés avec leurs octets d’origine, hors du
compteur des dix fiches. Les PNG représentent **3 297 450 octets** sur dix chemins,
soit **3 163 105 octets** de contenus distincts.

L’aperçu déjà employé par la forge reste identique au membre correspondant du ZIP.
Les six segments, le document V182, son état de continuation et les sources de
la forge ne sont pas modifiés.

Sources : [manifeste de galerie](../app/game/data/phgV182ArchiveRecovery20261205.json),
[reçu d’extraction](../production/dlc-v182-recovery-20261205/manifest.json),
[documents de l’archive](../production/dlc-v182-recovery-20261205/source/README.md).

## Provenance et statut du brouillon

Le concept date du **30 novembre 2026**. Sa sortie générée initiale possédait un
damier incrusté dans une image RGB ; un détourage logiciel a été réalisé avant
l’archivage V182. Cette récupération conserve ces PNG archivés octet pour octet,
sans nouvelle génération et sans nouvelle transformation des pixels. Elle ne
présente pas le détourage historique comme une transparence native d’imagegen.

Les découpes partielles n’établissent pas les faces cachées, les articulations
ou les attaches. Les quatre phases d’alpha n’établissent pas une animation
ultrasonique du jeu Hunting Grounds. Les proportions, les matériaux et les
détails de ce concept gardent leur statut non certifié.

Les dix fiches portent `preferredVersion: false` et la politique
`historical-draft-review-only`. La galerie et le codex expliquent leur provenance
historique. Les champs de validation artistique humaine, certification canonique,
animation, rig et admission au gameplay restent à `false`. Aucun identifiant ne
résout un corps de PNJ, même en demandant explicitement une source historique.

Le refus de génération Jotun enregistré dans la passe précédente conserve son
reçu et son résultat sans image. Cette archive antérieure ne constitue pas une
nouvelle sortie de cette tentative, une correction de Jotun ou un corps de
Grendel. Le besoin de références suffisantes pour un corps complet reste ouvert.

## Conservation du catalogue et vérification

La [baseline figée](../production/dlc-v182-recovery-20261205/baseline.json)
enregistre les objets complets et leur ordre au commit `c452d231`, par empreintes.
Les contrôles comparent les **3 158 anciennes fiches**, les **2 784 préférées**,
les **78 anciens lots** et les **3 158 entrées codex** à cet état réel. Ils ne
remplacent pas cette comparaison par les seuls compteurs.

- **11 tests réussis** : cinq tests de raccord et les six vérifications V182
  historiques. Les octets de chaque entrée ZIP, les empreintes des copies, les
  dimensions RGBA, la transparence réelle, le doublon, les comparaisons et les
  restrictions d’usage sont vérifiés.
- **29 contrôles navigateur réussis** sur le véritable composant React, ses
  styles et ses fichiers physiques : dix images décodées, neuf comparaisons,
  filtres, historique, provenance, Échap et retour du focus.
- **Cinq captures inspectées**, dont les viewports mobiles 390 × 844 et 320 × 844.
  Aucun débordement horizontal ni erreur JavaScript, console, HTTP ou requête.
  Les **44 fichiers sources exécutés** sont inchangés entre le début et la fin
  du parcours.
- Le script de récupération propose `--write` et `--check`. Le contrôle compare
  les données, les copies et les reçus attendus sans écrire de fichiers. Les
  **27 fichiers** examinés avant/après gardent contenu, taille et date de
  modification.

Le workflow V182 est étendu à la base actuelle de la PR et exécute les onze
tests avec les dépendances verrouillées. Il protège aussi le raccord de galerie
et le maintien de la sélection courante. La configuration TypeScript et le
verrouillage des dépendances restent inchangés.

Le [reçu global](../production/dlc-v182-recovery-20261205/root-verification.json)
précise l’analyse TypeScript, ESLint, la revue indépendante et les empreintes des
fichiers vérifiés. La [recette navigateur](../production/dlc-v182-recovery-20261205/browser/README.md)
décrit son banc et ses limites ; elle ne constitue pas une partie complète
ou une validation artistique humaine.

## Contrôles distants du point repris

Un [constat ultérieur](../production/dlc-v182-recovery-20261205/remote-baseline-ci.json)
documente la tête **`c452d231`** : **15 checks et 14 workflows réussis**, ainsi
qu’un déploiement d’aperçu Vercel **READY** lié à ce commit exact.

Les logs CI de cette tête montrent aussi l’exécution réussie des vérificateurs
natifs The Predator 2018 : 63 fichiers de récupération, 51 fichiers originaux
V0.5 et les quatre PNG LOT01. Le contrôle de publication complète couvre
45 sources, 13 PNG générés originaux et quatre archives vérifiées par CRC.
L’ancien reçu d’acquisition locale interrompue est conservé : le nouveau constat
atteste une réussite ultérieure en CI, sans réécrire l’historique local.

Ces résultats distants appartiennent au point repris. Ils ne sont pas attribués
automatiquement au commit de cette nouvelle continuation. Le workflow CodeRabbit
avait ignoré la revue de la PR en brouillon ; son état ne vaut pas revue du code.

## Portée de la livraison

Cette passe ajoute un accès de consultation à une source déjà conservée, avec
ses dérivés et ses restrictions. Elle ne change pas les armes équipables, les
quêtes, les sauvegardes ni les moteurs des branches productrices. La PR demeure
une continuation révisable : la publication de ce raccord ne constitue pas une
fusion dans `main` ou une promotion en production.
