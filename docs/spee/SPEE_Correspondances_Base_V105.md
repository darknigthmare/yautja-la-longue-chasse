# SPEE V10.5 — Correspondances avec Yautja_Base

**Décision pour A01 et H01.** La révision documentaire [77621eb](https://github.com/darknigthmare/Yautja_Base/commit/77621eb9bcbe4db638edba7af91d1156cb71c1f1) échoue à la validation. Le dernier export présent dans cette révision est reproductible depuis [f25ac68](https://github.com/darknigthmare/Yautja_Base/commit/f25ac689b62e9188aec6c489f7aac46fa9195203). Utiliser ce second point de référence pour tester H01 en isolation. Garder A02 désactivé par défaut, sans chargement de Base au démarrage historique. Aucune installation ni distribution de l’export ne découle de cet audit.

## 1. Révisions et contrôle de l’export

Le [diff par rapport à V8.4](https://github.com/darknigthmare/Yautja_Base/compare/32018b8d4240b2ec550cffc3c40d43a3d111c01f...77621eb9bcbe4db638edba7af91d1156cb71c1f1) indique 221 commits supplémentaires et 128 fichiers modifiés, ajoutés ou retirés. Les liens de ce rapport et les repères de lignes du tableau visent `77621eb9bcbe4db638edba7af91d1156cb71c1f1`, sauf mention explicite. Les chiffres de la page d’accueil décrivent encore l’état antérieur.

Les commandes natives ont été lancées avec Node.js 24.24.0 et npm 11.21.3 dans deux copies locales isolées des fichiers nécessaires, récupérés par SHA. Aucun fichier du dépôt distant ni aucune sauvegarde du jeu n’a été modifié. Pour reproduire les contrôles, exécuter les commandes séparément dans chaque révision, en utilisant une destination neuve pour le fichier de sortie.

```sh
npm run check
node scripts/export.mjs --consumer yautja-la-longue-chasse --out /tmp/yautja-base.snapshot.json
```

| Contrôle | Producteur f25ac68, intégré via [PR 11](https://github.com/darknigthmare/Yautja_Base/pull/11) | Révision auditée 77621eb |
|---|---|---|
| Corpus complet, entités / œuvres / sources | 1 275 / 183 / 224 | 1 473 / 261 / 360 |
| `npm run check` | Sortie 0, 12 tests sur 12 dans `tests/registry.test.mjs`, 27 fichiers générés conformes | Sortie 1 à la validation, avant les tests et la vérification des fichiers générés |
| Export consommateur | Sortie 0, identique octet par octet au fichier présent dans 77621eb | Sortie 1 à la ligne 17 de `scripts/export.mjs`, aucun nouvel export produit |
| Profil hors créations de fans et du projet | 1 071 entités, 179 œuvres, 206 sources | Sélection de diagnostic en mémoire uniquement, 1 269 entités, 257 œuvres, 342 sources |
| Écart par ID entre les profils | Base de comparaison | 198 entités supplémentaires, 38 changées, aucune retirée. 78 œuvres et 136 sources supplémentaires. Les 36 liens directs et les 13 relations sont identiques. |

Le [calcul natif](https://github.com/darknigthmare/Yautja_Base/blob/77621eb9bcbe4db638edba7af91d1156cb71c1f1/scripts/lib.mjs#L7-L20) porte sur le jeu complet de données avant filtrage. L’empreinte du fichier porte sur le JSON effectivement livré. Vérifier les deux, y compris si le numéro de version reste 0.1.0.

| Objet mesuré | SHA-256 |
|---|---|
| Corpus du producteur `f25ac689b62e9188aec6c489f7aac46fa9195203` | `5b7f2d65cea9503b6704b4a1a970629bdf2114500ad09d6e7d8008b42a531123` |
| Corpus actuel avant validation | `c5a7181e8c14d7991696ccc575ff3d3733ef09fb61bf84544fd01fa0d6246d22` |
| Export consommateur reproduit, 1 113 148 octets, conforme au [manifeste](https://github.com/darknigthmare/Yautja_Base/blob/77621eb9bcbe4db638edba7af91d1156cb71c1f1/exports/manifest.v1.json#L26-L30) | `8c5dc9adcf71c5641217568ef6fa28c290f810aff63d75df81820df1003b9170` |

### Les 130 erreurs à corriger en amont

| Nombre | Constat reproductible | Action à examiner dans Base |
|---|---|---|
| 50 | `data/sources.v1.json` L2174 et L3191 illustrent les types `primary` (40) et `manufacturer` (10), refusés par `scripts/validate.mjs` L30. | Décider d’une taxonomie documentée, aligner schéma et validateur puis tester chaque type. Conserver la distinction entre preuve commerciale et preuve narrative. |
| 78 | Les fiches d’œuvres concernées omettent `year`. Exemple dans `data/works.v1.json` L2732–2742. Le validateur L40 attend un entier ou `null`. | Mettre `null` si l’année reste inconnue, ou une année sourcée. |
| 2 | `data/entities.v1.json` L30407 et L30678 emploient `creature`, absent de la liste de `scripts/validate.mjs` L6 et L53. | Revoir la catégorie des deux sujets Prime 1 avant de décider d’étendre le schéma ou de les reclasser. |

Ne pas corriger localement le JSON embarqué. Une fois les corrections validées dans Base, régénérer les exports, comparer les différences avec f25ac68 et éprouver le retour arrière avant promotion.

## 2. Liens directs et variantes

Le [profil du jeu](https://github.com/darknigthmare/Yautja_Base/blob/77621eb9bcbe4db638edba7af91d1156cb71c1f1/data/consumers.v1.json#L4-L14) déclare `export_ready_not_installed`, aucun réseau obligatoire et aucune statistique partagée. Les 36 liens pointent vers une même provenance historique, [app/game/hunterLore.ts](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/23b48e127e8d058da110f391c7ac3a4b9ef17aad/app/game/hunterLore.ts). Cette provenance ne prouve pas l’état du fichier de jeu actuel.

Les 53 identifiants du lot historique `long-hunters` se répartissent entre **35 identifiants associés** et **18 non résolus**. Les 36 cibles se répartissent entre 14 fiches vérifiées et 22 partielles. Treize de ces fiches ont changé depuis l’export. Le filtre `--verified-only` ne garde que 14 liens et écarte notamment le Jungle Hunter du film.

| Clé locale | Résolution directe contrôlée | Traitement |
|---|---|---|
| `jungle-hunter` | Une fiche, `yautja-film-jungle-hunter`, partielle | La [variante PHG](https://github.com/darknigthmare/Yautja_Base/blob/77621eb9bcbe4db638edba7af91d1156cb71c1f1/data/relations.v1.json#L17-L26) est accessible par `relations`. Le commentaire de `docs/INTEGRATION.md` L42–43 suggérant deux réponses directes est trompeur pour ce profil. |
| `broken-tusk` | Deux fiches, `yautja-print-broken-tusk` et `yautja-print-dachande` | Exiger le choix explicite entre BD et roman. Ne jamais sélectionner la première réponse par défaut. |
| `city-hunter`, `wolf`, `feral-hunter` | Respectivement `yautja-film-city-hunter`, `yautja-film-wolf`, `yautja-film-feral` | Ne pas déduire le masque ou le chargement à partir des variantes PHG. |
| `verdant` | Aucun résultat dans `long-hunters` | La zone relève du registre local du jeu. Tous les liens consommateurs portent sur des chasseurs. |

Le [registre](https://github.com/darknigthmare/Yautja_Base/blob/77621eb9bcbe4db638edba7af91d1156cb71c1f1/src/index.mjs#L6-L46) attend `resolveLocal(consumer, localId, collection)`. Les essais locaux sur le profil versionné confirment le rejet du mauvais schéma et des entités dupliquées, l’isolation des mutations et le résultat vide pour une collection incorrecte. Un lien synthétique orphelin donne aussi une liste vide. H01 doit donc contrôler toutes les références avant appel pour distinguer une cible absente d’un identifiant inconnu.

## 3. Terre, réserves et parcours

L’inventaire GitHub a renvoyé 47 branches, dont 41 branches de régénération, `main`, deux audits, `design/weapon-production-2d-3d`, `feature/human-base-consolidation` et `integration/catalogue-v6`. Les demandes ouvertes [12](https://github.com/darknigthmare/Yautja_Base/pull/12) et [13](https://github.com/darknigthmare/Yautja_Base/pull/13) concernent la personnalisation et PHG. Elles ne sont pas incluses comme preuves fusionnées. Les recherches dans les messages de commits et demandes ont porté sur SPEE, Terre, Earth, Verdant et Isles. Le code indexé s’est révélé incomplet, y compris pour des noms présents dans le JSON.

**Aucune ébauche de globe SPEE retrouvée dans les fichiers inspectés.** Les trois mentions de Terre dans les résumés des entités concernent la capsule, le Fugitif et le vaisseau de 1987 (L792, L1061, L1794). Les lots galactiques 45 à 47 ne contiennent ni SPEE, ni Earth/Terre, ni Verdant ou The Isles. Une autre branche ou une archive non inspectée pourrait encore contenir une ébauche. Aucune coordonnée de The Isles ne découle de cette recherche.

Le [lot 45](https://github.com/darknigthmare/Yautja_Base/blob/77621eb9bcbe4db638edba7af91d1156cb71c1f1/data/research/longue-chasse-galaxy-base-lot45.v1.json#L1-L58) recense 12 systèmes et 44 corps. Le [lot 46](https://github.com/darknigthmare/Yautja_Base/blob/77621eb9bcbe4db638edba7af91d1156cb71c1f1/data/research/longue-chasse-galaxy-expansion-lot46.v1.json#L1-L22) cite le registre natif des destinations. Le [lot 47](https://github.com/darknigthmare/Yautja_Base/blob/77621eb9bcbe4db638edba7af91d1156cb71c1f1/data/research/longue-chasse-galaxy-normalized-lot47.v1.json#L1-L21) reprend les mêmes 44 identités et ajoute 24 planètes, 24 corps orbitaux et 6 systèmes. Le total dédoublonné de ce périmètre de recherche est de **92 corps et 18 systèmes**. Les 40 profils de reconnaissance couvrent 16 corps historiques et les 24 planètes ajoutées. Les huit champs de surface sont renseignés dans chaque profil et les 24 copies de surface concordent. Les huit associations de missions de V3.4 figurent dans les entrées historiques. Les 44 autres corps sans mission ni profil dans ce lot nécessitent la vérification des accès du jeu.

| Étape | Application à SPEE |
|---|---|
| P0, D01 à F02 | Conserver l’instance V21/V22 du Clan Ship. Séparer capsule de 1987, vaisseaux de Predator 2 et d’AVP. Distinguer masque, vision thermique et dissimulation. La référence du canon d’épaule n’impose aucun combat pour la reconnaissance de Verdant. |
| P1, V93 à V98 | Tester une résolution par attaque, une attribution par trophée, le même compagnon de retour au chenil, les soins et la reprise d’un dispositif déchargé puis réactivé. Les films de 2010 et de 2018 restent distincts. |
| P2, V97 à V99 | Vérifier le côté des prothèses V180, conserver les variantes et évaluer l’honneur par événement unique selon la politique de clan. Le code d’honneur transversal reste à vérifier dans Base. |
| P3, V31 à V34 | Conserver l’époque, la continuité et l’instance de chaque DLC. La réserve de Predators, Yautja Prime et Genna restent distinctes des destinations originales. Aucun lieu documentaire ne fournit de maillage exploitable. |

Le contrat multivue de recherche détaille 53 ancrages pour six vues, soit 318 combinaisons. Les 318 restent sans actif et sans transformation. Le rapport de couverture concerne des données synthétiques. Les huit transitions de manipulation et les quatorze extensions conservent l’identité de l’objet, mais les capacités du modèle et les animations restent à tester. Les mentions `verified` ou `licensed` ne suffisent à établir ni les droits de diffusion ni la fidélité visuelle.

## 4. Lecture de la matrice et clôture H01

Les **236 lignes** du tableau des correspondances couvrent 36 liens, 18 cas sans lien, 13 relations entre œuvres, 66 notices ciblées pour P0 à P3, 11 repères techniques ou visuels et 92 corps du projet. Les statuts des liens concernent leurs cibles. Le statut d’une relation concerne le rapprochement. Les catégories P0 à P3 sont des usages proposés. Les lignes `research_only` conservent les IDs du jeu. Les chemins et numéros de ligne sont relatifs au dépôt Base au SHA audité. Les sources primaires citées par chaque notice n’ont pas été revérifiées individuellement.

Pour BASE-01 à BASE-05, le repli et les contrôles locaux sont reproductibles. BASE-06 exige un diagnostic explicite des orphelins. Pour BASE-07 à BASE-10, les cas de référence sont identifiés, l’adaptateur du jeu reste à éprouver. Pour BASE-11 à BASE-15, contrôler dans les deux moteurs le fonctionnement hors ligne, l’absence d’écriture historique, le retour arrière, les droits et l’affichage réel. Aucune capture ni mesure de performance SPEE n’est issue de cet audit.
