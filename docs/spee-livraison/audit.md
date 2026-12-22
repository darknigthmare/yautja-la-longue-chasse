# SPEE · Contrôle de préparation A01

**20 décembre 2026 · A01 partiel.** Les tests témoins rejoués conservent leurs résultats après le premier raccordement du menu. Base échoue toujours à la génération d’un catalogue neuf. Il reste à qualifier les ressources pour publication et à tester les parcours historiques complets. Le présent relevé complète [G00](../spee/SPEE_G00.md) sans modifier les états de la [matrice V11](../spee/SPEE_Matrice_V11.xlsx).

## Périmètre et écarts Git

Le témoin est le [jeu sur main à 7cf80860](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/7cf808603b674328b0146d313f4cbb0ee981ba26). Le travail part du [commit 36e3acf3](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/36e3acf316953d7139cb72e5d56b663f72598d60) de la PR #414. Ses 144 fichiers touchent uniquement `docs/spee/`. L’arbre Git compte 72 364 fichiers, dont 72 220 hors de ce dossier et 20 969 sous `public/`. La copie de travail est partielle.

Le [relevé des PR](pr.csv) consigne les têtes et cibles communiquées par GitHub et les chemins touchés. Les neuf PR de [V11](../spee/branches.csv) conservent leur révision et leur nombre de fichiers. Deux PR supplémentaires visent `main`, la préparation documentaire #414 et la triade des îles #415. Au total, onze PR du jeu sont ouvertes, dont sept vers `main`. Les deux PR de Base, #12 et #13, restent distinctes des révisions testées.

| Fichier sous `app/game/` | PR ouvertes le modifiant |
|---|---|
| `CampaignFrontEnd.tsx`, `CampaignMainMenu.tsx` | Aucune au moment du relevé |
| `GameClient.tsx` | #331, #326, #323, #319, #318 |
| `IslesModeV1.tsx` | #415, #412, #323, #319 |
| `save.ts` | #415, #331, #327, #324, #319, #318 |

Le premier changement A02 se limite, côté historique, au bouton dans Modes et au chargement différé depuis le menu de campagne. Les contrôles de chemins ne prédisent pas le résultat d’une fusion. Les essais de vol, de rendu et de sauvegarde du nouveau module sont distincts des vérifications ci-dessous.

## Référence historique · QA-002

Linux x64, Node 24.19.0, Python 3.12.14. Le [relevé d’origine](../spee/SPEE_Baseline_Historique.md) utilisait Node 24.24.0. Les deux passages locaux utilisent la même version. Le témoin précède les changements des composants historiques. La colonne « Menu » correspond à leur première modification locale. Tous les résultats du tableau ont un code de sortie nul, sans cas ignoré ni annulé.

| Commande ou groupe | Témoin | Menu |
|---|---|---|
| `sh docs/spee/qa/rejouer.sh` · neuf fichiers du jeu | [97/97, 242 ms](temoin.log) | [97/97, 219 ms](candidat.log) |
| Même commande · contrôles du dossier | [9/9, 57 ms](temoin.log) | [9/9, 82 ms](candidat.log) |
| Monde vivant et commandes du menu | [40/40, 7,08 s](natifs.tap) | [40/40, 11,92 s](natifs-candidat.tap) |

Le script contrôle les [33 empreintes SHA-256](../spee/qa/sources.sha256) avant et après chaque passage. Les durées TAP mesurent les tests. Les 40 cas supplémentaires se rejouent depuis la racine du jeu.

```sh
node --experimental-strip-types --test --test-isolation=none --test-reporter=tap \
  tests/isles-people-v1.test.mjs tests/menu-navigation.test.mjs \
  tests/menu-disabled-controls-v94.test.mjs
```

Empreintes SHA-256 des deux composants lors du passage « Menu ».

```text
199327e9fd3f73b8a86db24283429b1c2bb7d827ecaeed6dd6db1e16eb1cc2d8  app/game/CampaignFrontEnd.tsx
27ae69f255184e4b6020d9450bfc2f62e4ffb3d9ba7bebaf3b4b1d09c738a1fc  app/game/CampaignMainMenu.tsx
```

### Suites complémentaires sur le témoin

| Commande | Premier passage sur copie partielle | Reprise en copie isolée |
|---|---|---|
| `npm run test:space:v14` | [14/19 fichiers, sortie 1](espace.log) | [18/19, sortie 1](espace-reprise.log), puis [19/19, sortie 0, 63,91 s](espace-complet.log) |
| `npm run test:space-map:v14` | [5/8 fichiers, sortie 1](carte.log) | [8/8, sortie 0, 40,00 s](carte-reprise.log) |
| `npm run qa:menu-controls:v94` | Le bac à sable a refusé le serveur local | [10/10, sortie 0](menu.log) sur Chromium 154.0.8037.57 avec manette émulée |

Les premières traces indiquent le manifeste de trophées V15 manquant. La copie isolée rétablit neuf manifestes JSON importés par les sources. Les 7 615 fichiers copiés, manifestes compris, concordent avec les objets Git du témoin. Une [assertion du test de retour](return.tap) exige aussi le fichier `public/game/ships/v13/classic-predator-spaceship-top.webp`. Sa récupération depuis la même révision a donné l’objet `0527ceb4a79a7e856c3b85a9d079c0010f80baf4`. Les reprises conservent les tests d’origine. Les deux suites partagent des fichiers et leurs totaux ne s’additionnent pas.

Ce relevé ne couvre pas `qa:release`, `qa:production`, `qa:desktop` ou `qa:pit:v34` sur des copies complètes. Il manque aussi une comparaison vidéo appariée du menu, de la campagne et de la chasse, SPEE désactivé. Les commandes émulées testent le contrôleur du menu en isolation.

## Bible et matrice · QA-001

La [Bible de campagne](../campagne/BIBLE_DE_CAMPAGNE.md) distingue l’accès à la Terre après R2-M023 (ligne 83), l’entrée séparée de The Isles (ligne 214) et son archipel fictif (lignes 1106 à 1108). R2-M023 exige une coque possédée et un prévol validé (ligne 2329). L’entrée expérimentale ne constitue aucune preuve de possession, de progression ou de déblocage en campagne. Son ancrage de Verdant ne donne pas une position réelle aux îles.

Les [contrôles documentaires](matrice.log) donnent 143 empreintes conformes et 11 CSV cohérents. Les neuf classeurs de référence concordent sur 239 feuilles. Le registre R7 correspond sur les cinq champs contrôlés pour les 246 lignes de 5 à 250. Dans le [registre](../spee/registre_r7.csv), la ligne 5 fixe les propriétaires des instances et la ligne 29 concerne les producteurs des règles d’honneur. Les 71 lignes rapprochées dans V11 restent des correspondances documentaires.

La matrice V11 passe le contrôle ZIP et la lecture XML de ses six feuilles. Comparaison des cinq feuilles de détail aux CSV correspondants, à partir de la ligne 6 et de la colonne B, avec la référence de code formée par `chemin#Lligne` dans Matrice. Les **4 944 cellules comparées concordent**. La synthèse calculée n’a pas été recalculée dans Excel.

```sh
python3 docs/spee/qa/verifier_dossier.py --empreintes
python3 docs/spee/qa/verifier_excel.py .
```

La deuxième commande exige les cinq classeurs de production et les quatre de documentation. Le contrôle a utilisé une copie temporaire des fichiers de la révision témoin et les mêmes chemins relatifs.

## Base et catalogue hors ligne · QA-012

Les deux révisions de [Yautja_Base](../spee/SPEE_Correspondances_Base_V105.md) ont été testées dans des répertoires isolés avec `npm run check`, puis `node scripts/export.mjs --consumer yautja-la-longue-chasse --out ../instantane.json` vers des sorties distinctes.

| Révision | Résultat |
|---|---|
| [77621eb9](https://github.com/darknigthmare/Yautja_Base/tree/77621eb9bcbe4db638edba7af91d1156cb71c1f1) · main | [Contrôle en échec](base-check.txt) et export refusé, sorties 1. Les 130 erreurs se répartissent en 50 types de source, 78 années et 2 catégories `creature`. |
| [f25ac689](https://github.com/darknigthmare/Yautja_Base/tree/f25ac689b62e9188aec6c489f7aac46fa9195203) · repli | [Contrôle et 27 fichiers vérifiés](base-repli-check.txt), [12/12 cas du registre](repli.tap) et export réussi, sorties 0. |

L’export de repli mesure 1 113 148 octets. La comparaison par `cmp` avec `exports/consumers/yautja-la-longue-chasse.v1.json` déjà présent sur `77621eb9` est identique. Les deux empreintes SHA-256 portent sur des objets distincts.

| Objet | SHA-256 |
|---|---|
| Jeu de données déclaré | `5b7f2d65cea9503b6704b4a1a970629bdf2114500ad09d6e7d8008b42a531123` |
| Fichier exporté | `8c5dc9adcf71c5641217568ef6fa28c290f810aff63d75df81820df1003b9170` |

Aucun export Base n’a été installé par cet audit. Les essais de doublon, fichier altéré, lien ambigu et conservation du dernier instantané nécessitent le chargeur H01. Aucun nom de chemin commençant par Terre, Earth ou Globe suivi d’un séparateur n’apparaît parmi les 537 chemins de la révision courante ou les 306 du repli. La recherche par nom ne couvre ni les archives ni les autres branches.

## Ressources et règles natives · QA-040, QA-061 et QA-064

Les 322 couples chemin et identifiant Git du [registre des ressources](../spee/assets.csv) concordent avec `git ls-tree -r HEAD`. Les 14 ressources présentes dans la copie partielle au premier contrôle concordent aussi avec leurs [SHA-256](../spee/preuves_assets.csv). Les neuf fichiers `.gitattributes` du témoin ont été revérifiés sans occurrence de `filter=lfs`. Le relevé recense 300 droits à vérifier, 19 déclarations Kenney CC0 et 3 déclarations de création originale à vérifier. Il ne donne aucune autorisation générale d’import.

Pour la vue orbitale, les deux textures, le catalogue stellaire et le fichier de licence concordent avec les quatre SHA-256 du [manifeste embarqué](../../public/game/spee/earth/manifest.json). Les [sources et limites géographiques](spee-planet-data.md) s’appliquent à ce seul lot. La validation de publication par ressource reste ouverte.

Dans le [registre The Isles](../../app/game/data/islesLivingWorldV1.json#L433), une faute vaut −100 d’honneur et +2 d’alerte, une provocation initiale et un chien valent chacun 0 d’honneur. Les [tests natifs](natifs.tap) couvrent entre autres la faute sur civil, une alerte suivie d’une intervention et l’absence de renfort à Tallgrass. Les cas de menace, fuite, reddition, transmission entre clans et persistance après la mort du [profil V99](../spee/SPEE_Honneur_Alignement_V99.md) restent à éprouver dans le SPEE.
