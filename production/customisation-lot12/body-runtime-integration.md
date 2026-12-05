# LOT12 — Références équipées et archivage des tenues humaines

## Résultat

Les six études en tenue d’entraînement anthracite ne sont plus proposées dans l’établi. Elles restent conservées avec leurs vingt PNG, leurs identifiants, leurs notes et leurs preuves historiques. Le catalogue contient désormais **25 images réparties en 11 études** : **4 images / 4 études actives** et **21 images / 7 études archivées**. Toutes restent `generated-unvalidated` et `not-certified-1-to-1`.

La nouvelle étude équipée de Greyback est disponible uniquement pour `elder-balanced` avec le profil explicite `elder-greyback-screen`. Ce profil s’ajoute aux 19 profils antérieurs ; il reste un individu de référence, pas une nouvelle espèce ni un rig certifié. La nouvelle tentative Berserker est conservée en archive après la comparaison indépendante à sa photo source. Scar n’a pas donné de PNG ; son profil envisagé n’est pas livré. Valkyrie n’a pas été générée faute de source complète retenue.

## Cause et correction

Le résolveur précédent classait les `neutral-working-template` avant les `equipped-study`. Leurs correspondances génériques morphologie/corpulence pouvaient donc montrer la tenue humaine comme première référence. LOT12 ajoute des politiques d’étude distinctes des données historiques :

| Disposition | Études | Images | Présence dans le sélecteur |
| --- | ---: | ---: | --- |
| `active` | 4 | 4 | Selon identité et corpulence exactes |
| `archived-noncanonical-clothing` | 6 | 20 | Aucune |
| `archived-reference-mismatch` | 1 | 1 | Aucune |

Le compilateur garde les assets archivés pour les audits, les enrichit avec leur disposition et refuse les politiques incohérentes, inconnues ou ambiguës. Le résolveur exclut toute disposition non active avant de construire les choix. Parmi les études actives compatibles, les études équipées passent en premier. L’interface s’intitule « Étude de référence » et présente un état vide lorsqu’aucune étude dédiée n’existe.

Les politiques n’altèrent pas les 23 lignes d’assets antérieures. Le rapport `body-native-preservation.json` compare ces lignes au commit `51e5bed1471a7146a91556999534c06c7056f65e`, contrôle les 23 SHA256 natifs et vérifie que les 71 fichiers de production LOT08–LOT11 présents restent identiques aux bytes du commit.

## Correspondances finales

| Étude | Référence | Couple local | Disposition |
| --- | --- | --- | --- |
| `city-hunter-equipped-archive` | Étude équipée historique ; mapping antérieur conservé | `classic-balanced` générique | Active |
| `berserker-equipped-archive` | Étude équipée historique ; profil `super-berserker-screen` et mapping générique antérieur | `super-balanced` | Active |
| `elder-greyback-reference` | Étude équipée historique ; mapping antérieur conservé | `elder-balanced` générique | Active |
| `elder-greyback-equipped-lot12` | Profil `elder-greyback-screen` uniquement | `elder-balanced` | Active |
| `berserker-neca-equipped-lot12` | Profil `super-berserker-screen` uniquement | `super-balanced` | Archive : écarts à la source |

La nouvelle image Greyback n’est pas appliquée à tous les Anciens, ni aux références PHG Elder/Alpha/Father. Le Berserker du film n’est pas confondu avec la classe Berserker de Hunting Grounds. Une nouvelle image attachée à un profil nommé ne devient pas une illustration générique quand ce profil est retiré. Une corpulence sans vue correspondante reste sans vue.

Le support optionnel `phgReferenceIds` exige un identifiant PHG valide et une morphologie locale compatible. Il interdit qu’un asset PHG soit simultanément générique ou attaché à un profil film/figurine. **Aucune image PHG dédiée n’est livrée dans ce lot** : le résolveur est testé sur des fixtures dédiées, la couverture réelle PHG reste à zéro.

## Choix et sauvegarde

Le choix explicite d’un profil film/figurine retire l’ancienne référence PHG ; le choix explicite d’une référence PHG retire l’ancien profil film/figurine. Les tests exécutent les deux transitions et un aller-retour dans le normaliseur de sauvegarde existant. Les identifiants de profil antérieurs sont conservés nominalement, les références de pièces historiques restent rattachées à leurs profils et aucune pièce générique « Elder » n’est attribuée arbitrairement au nouveau Greyback.

La sélection de l’étude et de l’angle reste locale au composant. Aucun identifiant d’étude supplémentaire n’entre dans les sauvegardes. Les armes produites, le masque et l’armure conservés par les choix anatomiques sont vérifiés dans les tests existants et nouveaux.

## Contrat d’intégration

| Élément | Implémentation existante utilisée | Vérification |
| --- | --- | --- |
| Exécution | Next.js 16.3.5, React 19.2.8, TypeScript 5.9.3 installés | Documentation locale Next « Image Optimization » lue ; aucun changement de moteur ni dépendance |
| Catalogue | `app/game/data/producedBodyStudies.json` → `compileProducedBodyStudies` | Identités, dimensions, SHA256, alpha natif, politique d’archive |
| Sélection | `producedBodyStudiesFor` avec morphologie, corpulence, profil et référence PHG existants | Résolution exacte, priorité équipée, absence de substitution |
| Interface | `HunterLookBasics` → `ProducedBodyStudy` | Rendu React statique réel, dimensions natives, choix des seuls angles existants, état vide |
| Persistance | `applyHunterLookChoice`, `applyHunterMorphologyProfileV185`, `applyPhgBodyReferenceV177`, normalisation existante | Aller-retour de sauvegarde et équipement préservé |
| Images | PNG natifs dans `public/assets/produced-bodies` | Aucun miroir, découpage, redimensionnement ou réencodage logiciel |

Le guide moteur personnalisé épinglé a été lu : `gamedev-skills/awesome-gamedev-agent-skills`, commit `19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9`, `router/references/custom-engines.md`. Les commandes de build global (`vinext`, Next production, desktop) n’ont pas été exécutées dans cette passe ciblée.

## Vérifications et limites

- 17 tests corps et choix de personnalisation réussis : résolution exacte, politique d’archive, sélection PHG dédiée, nouveau Greyback, Berserker archivé, vues réelles, images natives, états vides et sauvegardes.
- 14 tests historiques V185/V186 réussis, avec contrôle nominal des 19 anciens profils et de leurs pièces. Les petits CSV manquants du checkout sparse ont été relus depuis HEAD sans modification de contenu.
- 1 test ciblé de l’identité training réussi : 53 presets, 20 profils morphologiques et 34 références PHG conservent leur morphologie sauvegardée. Les tests d’images et de mouvements de cette suite n’ont pas été exécutés dans cette passe.
- TypeScript sur le périmètre corps et ses dépendances atteignables : zéro diagnostic. Lint ciblé et `git diff --check` : réussite.
- Audit natif : 25 PNG avec SHA256, dimensions et transparence vérifiés ; aucune retouche de pixels. Les 3 jeux complets de quatre angles antérieurs appartiennent aux archives ; **aucune étude active n’a un jeu complet face / gauche / droite / dos**.
- Trois couples locaux sur dix-sept ont une étude active, et les trois correspondances génériques sont historiques. Deux profils nommés sont servis : le Berserker historique et le nouveau Greyback. Le nouveau profil n’augmente pas la couverture générique.
- Aucun essai navigateur dans ce lot : le parent a constaté que le wrapper Chromium échoue avec le code 127, son vrai binaire étant absent. Le rendu React statique ne remplace pas un essai d’interaction navigateur.
- La revue de Greyback retient une étude utile avec écarts déclarés de proportions, posture, gravures, trophées et alpha. La correction de tenue ne vaut pas validation humaine ou certification de fidélité 1:1.

Les preuves détaillées de cette passe sont `body-runtime-coverage.json`, `body-native-preservation.json`, `body-typescript-scope.json`, les trois journaux TAP et `body-runtime-verification.json`. Les revues artistiques indépendantes restent dans les journaux de production et de comparaison dédiés.
