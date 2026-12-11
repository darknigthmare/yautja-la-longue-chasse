# Parcours de vie V6 — qualification du 10 décembre 2026

## État de ce lot

La V6 poursuit la [PR #315](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/315) après la V5 publiée dans `c44faab3ee3f71a1cf2cbdb71aad38fe7d730de2`. Elle termine le parcours de confirmation d’une succession, conserve les reçus de transmission à travers les remplacements et imports, corrige la mémoire des apprentis Blooded, rétablit les dimensions natives des masques du rig DOM et reprend les échecs CI constatés sur V5.

Le [bilan fonctionnel](../../gameplay/life-paths-v6-20261210.md) explique l’accès aux changements. Cette qualification distingue les preuves du moteur, les interactions navigateur, la géométrie des personnages et les contrôles d’intégration. Les ensembles de tests se recoupent : leur somme ne constitue pas un nombre de tests distincts.

Les sources applicatives, recettes, tests et workflow ont été gelés après la passe navigateur finale. Les [empreintes d’intégration](integration/source-manifest-sha256.json) identifient les fichiers de code du lot. Les rapports spécialisés conservent leurs propres empreintes et précisent les versions historiques utilisées pour reproduire les défauts.

## Résultats locaux

| Ensemble | Résultat | Preuve et portée |
| --- | ---: | --- |
| Succession, reçus, slots et régressions héritage/Hardcore/Black God/import | **120/120**, zéro échec, zéro omission | [Journal final](integration/succession-regressions.log), 36 tests V6 et 84 régressions existantes |
| Domaine V6 et archives de réclamation | **25/25** | [Journal final spécialisé](succession/domain-claims-tests.log), inclus dans les 120 précédents |
| Mémoire V1 antérieure | **15/15** | [Journal de mémoire](succession/memory-regressions.log) |
| Vrais menu, services de slots et confirmation dans Chromium | **57 contrôles**, zéro erreur JavaScript, zéro image absente | [Rapport navigateur](succession/browser/report.json), bureau et mobile tactile |
| Géométrie des vingt apprentis sans équipement | **240 cas**, zéro divergence après correction | [Rapport corrigé](apprentice-fit/corrected/report.json), 108 divergences reproduites avant correction |
| Régressions du rendu, des profils et des raccords de masques | **23/23** | [Recette et commandes](apprentice-fit/README.md) |
| Harnais historiques repris après V5 | **135/135**, zéro omission | [Journal CI local](ci/legacy-harnesses.log) |
| Sorties et reprises d’enfance V4 | **12/12** | [Rapport navigateur](ci/childhood-legacy/report.json), six foyers et reprises après fermeture complète |
| Cycle natif de chasse V112 | **12/12 contrôles** | [Rapport navigateur](ci/hunt-lifecycle/report.json), zéro erreur et zéro ressource substituée |
| Lecteur optionnel de blobs Git pour l’inventaire | **10/10** | [Journal](ci/sparse-reader.log) |
| Bornes historiques du fingerprint | **5/5** | Relecture indépendante décrite dans le [rapport CI](ci/README.md) |
| TypeScript ciblé du lot V4–V6 | **39 sources, zéro diagnostic**, graphe importé de 3 044 fichiers | [Journal](integration/types.log) ; options et déclarations du vrai projet |
| TypeScript de la fixture navigateur de succession | **Zéro diagnostic**, graphe importé de 2 371 fichiers | [Journal](ci/succession-fixture-types.log), vérification sémantique complémentaire après son gel |
| ESLint de l’intégration finale | **Code 0** | [Journal](integration/lint.log) et groupes spécialisés documentés ci-dessous |
| Déclaration du workflow et des ressources | YAML valide, **48 chemins** de scripts/tests, **133 images** présentes dans la sélection | [Entrées du workflow](ci/workflow-inputs.json) |
| Graphe des nouvelles déclarations d’inventaire | **34 déclarations, 53 fichiers**, aucune dépendance manquante | [Fermeture de sources](ci/source-closure.json) |

Le contrôle TypeScript ciblé a été achevé après les modifications structurelles. Une seule phrase de reprise de `CampaignFrontEnd` a ensuite été corrigée ; la passe navigateur finale et ESLint qualifient cette formulation. Le contrôle TypeScript de tout le projet reste une porte distincte du workflow GitHub, sans exclusion ajoutée.

ESLint est passé séparément sur les fichiers du domaine et de mémoire, les fichiers de slots et du menu, le renderer et sa recette, les deux fichiers de la recette de succession et les quinze fichiers de corrections CI. Aucun assouplissement de règle n’a été ajouté. Le fichier `GameClient` complet n’a pas fait l’objet d’un nouveau lint global dans ce lot ; ses callbacks réels sont exercés par les harnais historiques.

## Succession : ce qui a été réellement exécuté

### Règles et frontières de stockage

Les tests de domaine passent par les réducteurs existants de scellement, de retraite, de mort Hardcore et de sacrifice. Ils vérifient l’ordre des dates, la concordance du propriétaire et du testament, les registres futurs ou contradictoires, ainsi que la conservation d’un testament déjà scellé avant la clôture. Un simple sceau d’Elder vivant ou une inscription Bad Blood sans parcours terminal ne suffit pas à ouvrir le legs.

La précondition Elder utilise `RANK_THRESHOLDS.elder` du module de sauvegarde : 8 000 dans la version qualifiée. Les tests relisent la sauvegarde et vérifient que le chasseur est toujours Elder après cette normalisation. Ils n’inventent aucune reconnaissance Blooded ou preuve de carrière pour produire cette précondition.

Les services de campagne sont exercés avec leurs vrais formats, leurs copies de secours et leurs verrous. Les scénarios couvrent notamment :

- revue sans écriture et création dans un emplacement libre après chacune des trois clôtures ;
- refus d’une revue copiée, modifiée, associée à un autre stockage ou devenue ancienne pendant une attente de verrou ;
- modification de la source, du destinataire, d’une copie de secours ou d’une annexe après préparation ;
- refus de quota, relecture incertaine après écriture, réconciliation avec le document exact déjà enregistré et conservation du même propriétaire ;
- maintien d’un reçu après trois remplacements successifs et après restauration d’une copie de secours ;
- archives historiques reconnues de remplacement, récupération et migration ; nouvelle archive apparue après la revue ;
- import d’un autre propriétaire qui réclamerait un testament déjà reçu ;
- activation du descendant puis chargement de la chronique close, sans permettre à un ancien checkpoint de rouvrir cette vie.

Le bonus de 100 d’honneur et les lieux des objets transmis existaient dans V152. La V6 n’ajoute pas une seconde récompense. Les nouveaux reçus sont un champ optionnel des documents d’emplacement ; les anciennes sauvegardes demeurent lisibles.

Les limites des archives sont conservées dans [Reçus et archives de secours](succession/README.md#reçus-et-archives-de-secours). Le stockage navigateur peut énumérer les clés historiques, contrairement à certains adaptateurs minimaux. Un document totalement illisible ne permet pas de reconstituer un testament invisible. Les octets historiques ne sont ni effacés ni remplacés pour autoriser une création.

### Interactions navigateur

La recette utilise les vrais `CampaignFrontEnd`, `CampaignMainMenu`, `SuccessionReviewPanelV6`, styles et services de persistance. Elle passe par `localStorage` et les verrous de Chromium. Un second onglet modifie réellement un réglage autorisé et enregistre un checkpoint, ce qui invalide la première revue et retire son consentement.

L’ouverture, la lecture, les choix et les annulations ne provoquent aucun appel à `Storage.setItem`. La case de confirmation est obligatoire. Tab et Maj+Tab restent dans la fenêtre ; Échap et Annuler restaurent le bouton déclencheur. Le mobile tactile est vérifié à 390 px de largeur avec de véritables `tap`.

Les deux pannes de stockage sont des refus ciblés de `Storage.setItem`, et non une saturation réelle du disque. Les services qui gèrent ces pannes restent intacts. Le premier refus laisse tous les documents antérieurs identiques ; le réessai écrit une seule fois le nouveau destinataire. Le second refus intervient après la création durable et avant l’activation : l’ancien propriétaire reste actif, le descendant existe déjà et le message dirige vers son emplacement dans **Charger une partie**. Le chemin conseillé a ensuite été suivi et retrouve exactement le même descendant, avec 100 d’honneur.

La session d’arrivée est une fixture explicitement déclarée qui affiche la vraie sauvegarde activée. Elle prouve les choix de nom, origine, corps, propriétaire et legs ; elle ne joue pas la traversée de nurserie. Le prologue reste `active/loading`, avec ses preuves et rites vides. Les sept images utilisées sont les octets natifs, vérifiés par OID Git et SHA-256. Les frontières lazy restent celles du code de production.

- [Revue desktop](succession/browser/02-desktop-review.png)
- [Revue invalidée depuis un autre onglet](succession/browser/03-other-tab-invalidated-review.png)
- [Chronique de l’ancêtre conservée](succession/browser/07-source-chronicle-preserved.png)
- [Consentement mobile](succession/browser/09-mobile-explicit-consent.png)
- [Conseil de reprise corrigé](succession/browser/11-creation-saved-activation-refused.png)
- [Rapport détaillé et limites](succession/README.md)

## Mémoire des apprentis

Le mémorial commun à la retraite, à la mort Hardcore et au sacrifice utilise désormais le dossier personnel V5. Les vingt propositions sont vérifiées par les vrais réducteurs ; un retour natif permet de distinguer préparation, reconnaissance en attente et Blooded confirmé. Le témoin, la mission, la date et la forme de reconnaissance proviennent de la preuve enregistrée.

Le même apprenti peut ensuite être mort ou disparu : ce fait reste visible. Aucun compagnon n’est ressuscité ou recruté dans la partie du descendant. Les anciens cadets et les journaux antérieurs restent lisibles. Ces tests ne sont pas une preuve de vingt nouvelles chasses complètes jouées dans le navigateur.

## Masques : correction du rendu et limites artistiques

Le défaut reproduit en V5 pour Narek provient du `max-width: 100%` global appliqué à une image dont le rectangle enregistré dépasse le repère du rig. La largeur était plafonnée à 256 unités alors que le registre demandait environ 364 ; la hauteur restait celle demandée. La correction retire cette contrainte sur les pièces possédant un rectangle enregistré, sans changer les textures, le catalogue, les sockets, les pivots ou les réglages par tête.

La recette couvre vingt profils, trois poses, deux orientations et deux états du masque, soit 240 cas. Elle utilise les véritables styles compilés et 126 images natives. Les tests sont réalisés sans armure, brassard ni armes ; les dreadlocks anatomiques restent présents. Les 108 divergences de la passe antérieure deviennent zéro divergence. Les cinq planches corrigées ont été relues visuellement, puis Narek a été vérifié équipé dans la cérémonie des archives.

Les vingt profils utilisent actuellement quatre gabarits natifs. Le fichier nommé `berserker.webp` correspond ici à la **Carapace sombre**, création de clan du catalogue ; il ne certifie pas une reproduction du masque du film. Les textures anciennes, les coutures de certaines articulations et les détails conceptuels encore absents ne sont pas déclarés refaits. Les preuves de géométrie ne constituent pas une certification artistique 1:1 de tous les personnages.

- [Comparaison avant/après et mesures](apprentice-fit/README.md)
- [Planche corrigée : Narek et trois autres apprentis](apprentice-fit/corrected/apprentices-9-12.png)
- [Narek équipé aux archives](apprentice-fit/ceremony-corrected/narek-archive-rig.png)

## CI et inventaire

L’audit du commit V5 publié a trouvé 40 jobs en échec dans 34 workflows. Les causes vérifiées comprennent une disponibilité optionnelle mal typée dans `InsertionPlanPanel`, des dépendances réelles ajoutées au jeu mais absentes des anciens harnais, une attente d’images insuffisante dans la recette de reprise et l’inventaire de sources antérieur à la PR. Le [rapport CI](ci/README.md) donne les identifiants distants, les corrections et leurs preuves ; il ne qualifie pas ces régressions de défauts de la base sans comparaison.

Le workflow V6 conserve les anciennes suites et la porte TypeScript globale. Il ajoute les nouvelles régressions, les deux recettes de personnages et leurs images exactes. Aucun checkout global des assets n’est demandé.

Le rafraîchissement officiel de l’inventaire a réussi après le gel des sources, puis un second passage complet `--check` a confirmé la même empreinte SHA-256, `ad7ccb959070cc233c862408f736bb4f446cbf9418067ff76c8c73cc713e85ba`. L’inventaire contient **6 741 entrées**, représentant **2 761 715 780 octets** d’inputs : 55 entrées ajoutées, 52 empreintes de sources actualisées et aucune suppression. Les **3 023 entrées natives et de provenance antérieures restent strictement identiques**, sans ajout natif.

Le lecteur Git optionnel ne concerne que les chemins absents marqués `skip-worktree`, dont les OID concordent avec l’index et le HEAD déclaré ; les sources présentes sont toujours lues sur disque. La lecture bornée vérifie les tailles et empreintes des blobs sans matérialiser tous les assets. Le [rapport CI](ci/README.md#rafraîchissement-final), la [preuve de rafraîchissement](ci/runtime-inventory-refresh.json) et l’[audit de lecture Git](ci/runtime-git-read.json) consignent les deux passages et leurs entrées exactes. Le dossier d’inventaire courant ne contient pas de sidecar propre à cette machine.

Le résultat local ciblé ne remplace ni les workflows globaux du nouveau commit, ni une campagne complète sur le déploiement public. Le commit publié et l’état des nouvelles Actions sont rapportés dans la PR après publication. Cette continuation ne fusionne ni ne déploie le jeu.

## Cohérence culturelle et portée

La transmission suit les lieux et le contenu du legs déjà définis dans la bible du projet. Les usages des clans de cette campagne restent attribués à ces clans. La retraite est un choix de conception du jeu ; le récit du Black God ne devient pas une règle universelle de la franchise.

Le rang et le mérite restent liés au chasseur qui les a acquis. La mémoire respecte ses retours, ses témoins, ses pertes et les accords propres de ses compagnons. Le descendant commence une nouvelle vie et acquiert ses propres reconnaissances.

Ce lot ne livre pas de vieillissement continu, de généalogie biologique complète, de nouvelles funérailles animées, de nouvelles anatomies ni de clôture jouable Bad Blood E2. Les fonctions d’enfance, de mentorat et d’interception V4–V5 restent décrites dans leurs bilans et recettes ; les tests V6 n’étendent pas rétrospectivement la portée de ces preuves.

## Reproduction du passage final de régression

```bash
node --max-old-space-size=900 --experimental-strip-types --test --test-concurrency=1 \
  tests/succession-v6.test.mjs tests/succession-slots-v6.test.mjs \
  tests/succession-claims-v6.test.mjs tests/heritage-v152.test.mjs \
  tests/hardcore-v155.test.mjs tests/black-god-v162.test.mjs \
  tests/campaign-slots.test.mjs tests/campaign-import-slot-v89.test.mjs
```

Les commandes des recettes navigateur et de l’inventaire figurent dans leurs rapports spécialisés. Les captures historiques et finales restent séparées afin de préserver les défauts reproduits sans les confondre avec l’état qualifié.
