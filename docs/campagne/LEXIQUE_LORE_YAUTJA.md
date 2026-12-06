# Lexique lore Yautja (V199)

> **Date :** 30 novembre 2026 · **Statut :** avenant à la [Bible de campagne](BIBLE_DE_CAMPAGNE.md), à valider par la direction du projet.
> **Portée :** textes **affichés** dans des contextes yautja (monde natal, Forges, vaisseau, catalogue de mobilité, banc /dev). Aucun identifiant, aucune clé de sauvegarde, aucune règle de jeu ni valeur d'équilibrage ne change.
> Compléments : [Le yautja dans les dialogues](LANGUE_YAUTJA.md) · [Noms des personnages yautja](NOMS_YAUTJA.md).

## 1. Pourquoi

Plusieurs écrans prêtaient aux Yautja un vocabulaire d'administration ou de commerce humains : *permis de circulation*, *garage*, *achat*, *prêt*, *devis*, *dette de remorquage*, *appareil policier*, *poursuite judiciaire*… Une société de clans fondée sur l'honneur, les rites, les Anciens, les trophées et les Forges ne parle pas comme une préfecture ou un concessionnaire. Ce lexique fixe les équivalents à employer.

## 2. Règles

1. **Seul le texte change.** Les identifiants (`circulationPermit`, `purchase`, `training-loan`, `clan_hoverbike`, `data-mobility-garage`, `MobilityGarage.tsx`…) et les sauvegardes restent identiques.
2. **Termes canon conservés** (définis par la bible ou par un système existant) : *Marques* (monnaie du clan), *contrat* (contrats de clan R2-CC01 → CC36, livraison des Forges), *mandat*, *tribunal* (système V147), *dossier*, *Enforcers* et leur rang *capitaine des Enforcers*, *comptoir des Forges*.
3. **Expressions françaises courantes non visées :** « au prix de », « revendiquer », « prêt à » (au sens de *préparé*), « reçu » au sens de *accueilli*.
4. **Dette morale ≠ dette financière.** La *dette reconnue et soldée* (arc de Mara), la dette de sang ou d'honneur sont lore : elles restent. Une dette d'argent envers une institution devient un **dû envers le clan**.
5. **Contextes humains intacts.** Terre, The Isles, époques du Warp, PNJ humains et Bad Bloods trafiquants gardent leur vocabulaire (parking, police, prison, chasse illégale d'un braconnier humain…).
6. **Hors contexte dans l'art :** une consigne d'art peut citer la référence humaine à éviter (« aucune esthétique de moto humaine conventionnelle »).

## 3. Table de correspondance

| Avant (humain, hors contexte) | Après (lore yautja) | Exemples d'emploi |
|---|---|---|
| permis de circulation, permis | **marque de pilote** (gravée) | « Marque de pilote : gravée / à obtenir » |
| garage | **hangar** | « Remiser au hangar », « Ouvrir le comptoir et le hangar » |
| magasin (boutique) | **réserve** | « Comptoir des convois · réserve et hangar » |
| prêt (de formation), prêté | **engin d'apprentissage**, **confié par le clan** | « Porteur confié par le clan » |
| achat, acheter, vendre, commande | **échange**, **obtenir**, **échanger** | « Confirmer l'échange · 420 marques » |
| prix | **coût** | « Vérifie le niveau et le coût » |
| devis | **estimation** | « Estimation périmée ou marques insuffisantes » |
| dette (financière) | **dû envers le clan** | « Dû de remorquage » |
| reçu (pièce justificative) | **preuve** | « La preuve d'exposition est manquante » |
| versement | **tribut** | « La preuve de fin de sortie ouvre un tribut » |
| moto | **glisseur** | « Glisseur antigrav de clan » |
| prison, prisonnier | **captifs**, **captif** | « Skiff à captifs Enforcer » |
| arrestation | **capture** | « Filet de capture non létal » |
| judiciaire | **de sentence**, **sur sentence des Anciens** | « Lance plasma de sentence » |
| illégal, légal(ement), réglementé | **proscrit**, **sous la loi du clan**, **bridé par le code** | « Caster plasma proscrit » |
| policier | **des Enforcers** | « Appareil des Enforcers » |
| numéro de lot | **glyphe de fonte** | histoire annexe V66 |
| inscription administrative | **inscription au registre** | histoire annexe V66 |
| examen institutionnel | **examen par les Enforcers** | « Remettre l'affaire aux Enforcers » |

## 4. Noms renommés du catalogue de mobilité

Le catalogue de la bible (`docs/campagne/mobilite/catalogue/`) et sa projection runtime restent identiques octet pour octet (`node scripts/sync-mobility-catalogue.mjs --check`). Le classeur de production du 8 novembre 2026 n'est pas modifié ; il conserve les noms du pack d'origine, repris ici pour la traçabilité.

| Identifiant | Nom du pack d'origine | Nom V199 |
|---|---|---|
| `clan_hoverbike` | Moto antigrav de clan | Glisseur antigrav de clan |
| `hunter_hoverbike` | Moto antigrav de chasse | Glisseur antigrav de chasse |
| `enforcer_pursuit_bike` | Moto de poursuite Enforcer | Glisseur de poursuite Enforcer |
| `enforcer_prison_skiff` | Skiff-prison Enforcer | Skiff à captifs Enforcer |
| familles | Moto Yautja · Moto de guerre | Glisseur Yautja · Glisseur de guerre |

Autres champs corrigés : acquisition du glisseur de clan (*échange* après Blooded et marque de pilote), *hangar du vaisseau*, armes et faiblesses des Enforcers (*bridé par le code*, *proscrit*, *de sentence*), *captifs*, *chasse proscrite* (Stoneback), *cités sous la loi du clan* (Blood Beast).

## 5. Fichiers corrigés (V199)

- **Jeu :** `MobilityGarage.tsx`, `MobilityDrivingYard.tsx`, `systems/mobility/{ledger,controller,mountsV153,mountExpeditionsV153,mountExpeditionsXVII}.ts`, `HomeworldHub.tsx`, `GameClient.tsx`, `HomeworldSideStoryV66.tsx`, `systems/homeworldSideStoryV66.ts`, `TrophyUsagesV147.tsx`, `shipCatalogue.ts`, `systems/pathObjectsV158.ts`, `systems/minorArcsV160.ts`, `systems/huntRitesRuntimeV77.ts`.
- **Banc /dev :** `app/dev/updates.ts`, `app/dev/services.tsx`, `app/dev/native-paths.tsx`.
- **Bible :** `BIBLE_DE_CAMPAGNE.md` (journal « Glisseur du clan et livraison des Forges », Porteur confié, hangar ; Vhar'nesh), catalogue de mobilité (4 fichiers JSON + projection runtime), `mobilite/INDEX.md`.
- **Recettes navigateur :** libellés cliqués mis à jour dans `scripts/qa-mobility-*.{mjs,py}`, `scripts/qa-dev-exercises-browser.mjs`, `scripts/verify-homeworld-side-story-v66.mjs`.
- **Tests :** `tests/lore-lexique-v199.test.mjs` (garde-fou), `tests/mobility-build-boundary.test.mjs` et `tests/field-tool-purchase-ui-v111.test.mjs` (libellés).

Environ 200 remplacements de chaînes, tous vérifiés « une occurrence attendue = une occurrence trouvée » avant écriture.

## 6. Hors périmètre de ce lot — à arbitrer

| Zone | Constat (occurrences relevées par analyse des chaînes françaises) | Proposition |
|---|---|---|
| `app/game/clanWarV85Source.json` | devis 14, facture 3, achat 14, location/louer 7, crédit 6, administration 3, client 5, salaires 1, taxe 1, issue judiciaire 1 | Appliquer la même table. Ces fichiers sont des **sources importées** des classeurs V6/V85 : les modifier sans mettre à jour le classeur source créerait un écart. Décision demandée. |
| `app/game/clanWarBibleV6Source.json` | « facturé » 36, achat 1 | « imputé », « prélevé sur la dotation ». Même réserve. |
| Système de « reçus » signés (W3-S14, preuves V145) | « Reçu signé vérifié », « reçus » (vocabulaire technique d'intégrité multijoueur) | Envisager « sceau », « preuve scellée ». Non modifié dans ce lot. |
| Documents de production mobilité (`GAMEPLAY_GARAGE_V1.md`, `LIVRAISON_DES_FORGES.md`, `SKIMMER_ET_PORTEUR_20261128.md`, `README.md`) | historiques de livraison (permis, garage, moto) | Conservés comme archives ; une note renvoie à ce lexique. |

## 7. Vérification

- `node --experimental-strip-types --test tests/lore-lexique-v199.test.mjs` : aucun terme proscrit dans les fichiers corrigés ; identifiants inchangés ; lexique relié à la bible.
- Tests liés aux fichiers modifiés (245 fichiers) relancés avant et après : un seul nouvel échec, une assertion de libellé (« Achat non confirmé ») mise à jour. Les autres échecs existaient déjà sur la base (images absentes du clone partiel, historiques Excel, sauvegarde V169).
