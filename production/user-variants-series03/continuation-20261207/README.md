# Reprise des variantes — 7 décembre 2026

Cette continuation ajoute **un personnage modulaire, 41 équipements amovibles et six modèles d’armes** au lot déjà publié dans la PR #265. Elle conserve les corrections CI du commit `98d4603729464e752975daac1b8ab2074380faa4`. Les images restent `generated-unvalidated` et leur fidélité artistique `not-certified-1-to-1`.

![Captures des trois assemblages vérifiés](continuation-overview.png)

Les deux assemblages de droite portent leurs nouveaux équipements sur la base habillée du personnage au masque blanc. Ils servent à vérifier les pièces en jeu ; ils ne constituent pas les corps dédiés Exiled et Chitine.

## Livré dans cette continuation

| Sujet | Nouveau corps modulaire | Équipements amovibles | Modèles d’armes | Autre sortie |
| --- | ---: | ---: | ---: | --- |
| 9 — masque blanc à stries rouges | 15 segments | 14 | 0 | Figure entière, référence et base habillée |
| 6 — Exiled, bronze gravé | Aucun | 14 | 3 | Étude fixe entièrement équipée |
| 12 — guerrier en chitine verte | Aucun | 13 | 3 | Étude fixe entièrement équipée |
| **Ajout total** | **15 segments, un personnage** | **41** | **6** | **Deux études fixes supplémentaires** |

Le sujet 9 devient le **30e personnage de la série 03**. Son kit existant a fait l’objet d’un nouveau détourage natif ; la tenue technique noire et les bottes restent des éléments permanents de la base. L’ancien kit rejeté est archivé dans `generated/series03-white-mask-red-streaks-kit-v2-rejected.png`, et la nouvelle sortie dans `generated/series03-white-mask-red-streaks-kit-v3-background-extracted.png`. Le [reçu du détourage](../review/series03-white-mask-red-streaks-continuation-20261207/source-receipt.json) distingue les deux empreintes et ne revendique pas une identité pixel à pixel avec l’ancien master. Deux genouillères sont extraites par contours natifs de la figure équipée, sans peinture ajoutée.

Les collections Exiled et Chitine utilisent des planches d’équipements détachés. Aucun corps fictivement complet n’a été ajouté au sélecteur. Les études équipées sont référencées par `equippedStudySrc` ; les équipements utilisent les emplacements et la sauvegarde existants. Choisir les pièces ne débloque pas automatiquement les armes : les règles de possession du jeu restent applicables.

Le canon Exiled porté et son modèle actif partagent la même épaule, le même sens, le même pivot et la même échelle au repos. Le reflet du PNG porté est une transposition exacte des pixels RGBA, sans rééchantillonnage. La copie portée disparaît uniquement lorsque ce modèle précis est rendu comme arme active, puis revient lorsqu’il ne l’est plus. Le canon reste fortement masqué par les dreadlocks : son calage est vérifié, sa visibilité demeure un point de revue artistique. La Chitine dispose d’un canon actif sans deuxième copie cosmétique. Sa coiffe est explicitement une adaptation détachable : la référence ne permet pas de confirmer que cette structure est un équipement indépendant de son anatomie.

## État des catalogues

| Périmètre | Personnages | Segments de corps | Équipements de personnages | Collections seules / pièces | Modèles d’armes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Série 03 actuelle | 30 | 450 | 430 | 5 / 33 | 49 |
| Dont cette continuation | 1 | 15 | 14 | 2 / 27 | 6 |

Les **49 armes de la série 03** comprennent 43 armes de personnages et six armes des collections. Les 33 pièces des collections sont comptées séparément des 430 équipements des personnages.

Le catalogue global contient désormais **76 personnages, 2 267 pièces, sept collections, 163 modèles d’armes et 182 PNG d’armes**. La comparaison au commit `98d4603` préserve exactement les valeurs et l’ordre des **75 personnages, 2 211 pièces, cinq collections, 157 modèles et 176 PNG** précédents. Le [reçu de conservation](retention.json) contient les comptes vérifiés, sans compter une pièce deux fois.

## Références et limites artistiques

Le sujet 6 est identifié comme **Exiled Predator** à partir de la page officielle [IllFonic](https://predator.illfonic.com/) et du [portfolio Head Hoppers Studios](https://headhoppersstudios.artstation.com/projects/QXxAl8). Le sujet 7 correspond à **Pirate Predator**, dont le [portfolio de Pedro Varella](https://pedro-varella.artstation.com/projects/qQg8zy) et l’[annonce officielle Hunting Party 2](https://forum.predator.illfonic.com/t/hunting-party-dlc-pack-2/29712) apportent une vue entière supplémentaire. Ces identifications ne certifient pas la fidélité des sprites générés.

Les trois images officielles récupérées sont conservées dans `references/`. Le [registre de provenance](reference-provenance.json) enregistre leurs URLs, leurs octets et leurs empreintes SHA-256. Les trois sujets sans identité canonique établie gardent des noms descriptifs ; le guerrier vert à hache n’est pas renommé arbitrairement « Viking ».

Les demandes et sorties sont consignées dans [generation-events.json](generation-events.json), avec les prompts correspondants. Deux nouvelles demandes de figures entièrement équipées, Pirate et guerrier vert à hache, ont été refusées par le générateur. Leurs identifiants sont conservés ; la cause précise n’est pas connue. Aucune nouvelle tentative n’a suivi ces refus et aucun résultat de substitution n’est présenté comme leur personnage.

**Les quatre corps modulaires encore manquants sont Exiled, Pirate, Chitine verte et le guerrier vert à hache.** Les équipements Exiled/Chitine et leurs études fixes ne les remplacent pas. Le corps Radiant, les filets manquants, les anciennes limites noir/rouge et bleu acier, la partie recadrée du fusil et les anatomies des montures conservent leur état antérieur. L’indisponibilité de vues supplémentaires pour les anciennes références noir/rouge et bleu acier reste enregistrée dans le [registre des manquants](../missing-assets.json).

Les régions cachées ou hors champ restent des reconstructions. La validation technique du rendu, des transparences et des articulations n’est pas une validation artistique humaine 1:1.

## Vérification de cette continuation

Le [bilan consolidé](verification.json) est l’index des résultats, des fichiers vérifiés et des empreintes. Les contrôles portent sur les composants de production utilisés par une fixture navigateur ; aucun parcours complet de campagne n’est revendiqué.

- **102 cas techniques uniques réussis** : 101 cas dans les 11 fichiers de la passe principale, plus le contrôle de couverture des entrées CI. Les tests d’équipements sont rejoués après la clarification des métadonnées d’échelle ; leurs cas remplacent leurs résultats précédents et ne s’ajoutent pas au total.
- **16 scénarios navigateur effectifs couverts** : sélection du personnage, référence/figure entière, retrait des pièces, base persistante, emprunt de masque, sauvegarde/rechargement, collections complètes et six armes sélectionnées. La passe `browser/` enregistre 16 intitulés, mais son ancien contrôle d’emprunt de masque ne s’exécutait pas dans une revue à un seul personnage. Le script recherche maintenant le masque dans tout le catalogue et l’exige ; `browser-mask-recheck/` couvre réellement ce cas et rejoue les trois autres contrôles du personnage. Le bilan ne compte chaque scénario qu’une fois.
- **36 combinaisons uniques de pose et d’orientation** : six poses, deux sens, pour le nouveau personnage et les deux collections sur son corps. La reprise du masque rejoue 12 de ces combinaisons, soit 48 exécutions dans les deux rapports actuels. Aucune ressource manquante ni erreur JavaScript dans ces passes.
- Reconstruction RGBA des 15 segments du sujet 9 : erreur maximale **0** par rapport à la nouvelle base source. Les 182 PNG d’armes du catalogue global passent le contrôle d’intégrité.
- Concordance Exiled porté/actif au repos : écart inférieur à **10⁻⁵ pixel** après les arrondis du manifeste. La preuve distingue l’échelle du canevas et l’échelle runtime calculée à partir des limites alpha. Les deux canons de collections sont également inclus dans les tests existants de poses et de bouche de tir.
- Les deux filtres de déclenchement et le checkout réduit du workflow Arsenal incluent les 12 nouveaux chemins nécessaires aux collections. Le test CI dynamique en vérifie la couverture.

La passe `browser-before-cannon-alignment/` conserve le diagnostic préalable à la correction Exiled et n’est pas la preuve du calage final. Les preuves plus anciennes du dossier parent couvrent le lot initial de 29 personnages ; leurs nombres ne sont pas cumulés avec ceux de cette continuation.

Les captures sont archivées avec un index SHA-256, sans modifier leurs octets. Une sélection reste consultable directement en PNG ; [captures-index.json](captures-index.json) indique les archives et les fichiers conservés. Les captures d’armes présentent le loadout réel, qui peut aussi inclure les accessoires ordinaires déjà sélectionnés dans la fixture.

### Environnement effectivement utilisé

Node **24.22.3**, TypeScript **5.9.3**, esbuild **0.25.12**, Chromium **158.0.8127.0**, React/ReactDOM **19.2.6**, Playwright Core **1.62.1**. Le projet déclare React/ReactDOM **19.2.8** et Playwright Core **1.63.0**. Cette recette fonctionnelle utilise les dépendances disponibles dans un environnement isolé ; elle ne valide pas le lockfile exact. Le build Next complet, le contrôle TypeScript de toute l’application et ESLint complet n’ont pas été exécutés avec succès dans cet environnement.

## Reproduction

Depuis la racine du dépôt, avec Python/Pillow et les dépendances JavaScript du projet installés :

```bash
python scripts/build-user-variants-series03.py --only series03-white-mask-red-streaks --no-aggregate
python scripts/build-user-variants-series03-accessories.py --only series03-bronze-engraved-equipment
python scripts/build-user-variants-series03-accessories.py --only series03-green-chitin-warrior-equipment
python scripts/build-user-variants-series03.py --aggregate-only
python scripts/build-user-variants-series03.py --check
python scripts/build-user-variants-series03-accessories.py --check
python scripts/build-produced-arsenal-manifest.py --check
node --test tests/produced-arsenal-ci-inputs.test.mjs
```

La sélection des 11 fichiers de tests de la passe principale est enregistrée dans `verification.json` et leur sortie TAP dans `qa/final-tests.tap`. La reprise des équipements se trouve dans `qa/equipment-final.tap` ; le contrôle CI dans `qa/ci-inputs.tap`.

Avec un Chromium disponible, la commande suivante vérifie les trois assemblages et les six armes. La correction du masque est incluse dans le script livré ; une nouvelle exécution complète n’a donc pas besoin de reprise séparée.

```bash
USER_VARIANTS_CHROMIUM_PATH=/chemin/vers/chromium \
USER_VARIANTS_REVIEW_IDS=series03-white-mask-red-streaks \
USER_VARIANTS_ACCESSORY_IDS=series03-bronze-engraved-equipment,series03-green-chitin-warrior-equipment \
USER_VARIANTS_REPORT_DIR=production/user-variants-series03/continuation-20261207/browser-reproduction \
node scripts/qa-user-hunter-variants-series03.mjs
```

Le travail prolonge la PR #265 en brouillon, elle-même basée sur la PR #252. Cette continuation ne fusionne ni ne déploie la production.
