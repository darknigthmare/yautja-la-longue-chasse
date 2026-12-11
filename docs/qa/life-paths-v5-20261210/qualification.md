# Qualification des parcours de vie V5 — 10 décembre 2026

## Objet et limites de la preuve

La passe continue la PR [#315](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/315), après la V4 et ses deux corrections de types publiées dans `111ff1fa10a9f3375af474022d07180cfe12aaef`. Le [bilan fonctionnel](../../gameplay/life-paths-v5-20261210.md) décrit les comportements accessibles au joueur.

Les suites ci-dessous distinguent les règles de domaine, la simulation physique, les callbacks actuels de `GameClient` et du menu d’import, et les interfaces dans Chromium. Les recettes navigateur montent les vrais composants dans des hôtes de qualification qui fournissent stockage et navigation de test. Elles ne prétendent pas avoir rejoué une campagne entière dans `GameClient` ou sur le site publié.

## Résultats conservés

| Ensemble | Résultat et périmètre | Preuve |
| --- | --- | --- |
| Enfance V5 et régressions V1–V4 | 69/69 tests ; règles des douze sorties, six foyers, portage, perception, partenaire, compaction et anciennes éditions | [Rapport enfance](childhood/README.md) |
| Enfance dans Chromium | 12/12 sorties V5, les deux voies dans chacune, 69 fermetures/réouvertures complètes ; 4/4 sorties historiques supplémentaires | [Rapport navigateur](childhood/report-v5-all-12.json), [rapport historique](childhood/report-legacy-4.json) |
| Campagne, reprises et pertes | 18/18 tests ; callbacks réels, deux revendications successives de session, résultat natif, écritures refusées ou incertaines, ancien onglet et cérémonie | [Journal](integration/campaign-resume-tests.log) |
| Résidence, insertion et combat antérieur | 131/131 tests ; inclut les dix-huit apprentis natifs V3 et les scènes Bad Blood | [Journal](integration/native-regressions.log) |
| Départs et gestion de la chasse | 20/20 tests ; règles de disponibilité et frontières de reprise courantes | [Journal](integration/departure-regressions.log) |
| Archives intégrales et vrai menu d’import | 44/44 tests, dont cinq nouveaux scénarios V5 sur le chemin utilisé par le joueur | [Rapport des archives](archive-boundaries/README.md) |
| Épreuves personnelles | 24/24 tests ; vingt formations et départs, huit parcours natifs couvrant les quatre familles et les deux cadets, preuve propre et cérémonie | [Rapport apprenti](apprentice/README.md) |
| Archives de l’apprenti dans Chromium | Bureau et tactile : deux vrais rigs, bonne station, absence de doublons, report, refus puis réessai, reconnaissance et preuve après rechargement ; zéro erreur JavaScript ou image manquante | [Rapport navigateur](apprentice/browser/report.json) |
| Enforcers | 11 groupes natifs ; capture, fuite, protection, mandat, reprise et consommation du passage | [Conception et tests](../../gameplay/enforcer-pursuit-v5-20261210.md) |
| Enforcers dans Chromium | Bureau et tactile : sommation, locomotion, pause, même run après reprise, sauvegarde refusée puis réessai, reddition, capture par l’IA réelle | [Rapport navigateur](enforcer-browser/README.md), [résultat mécanique](enforcer-browser/report.json) |
| TypeScript ciblé | 32 fichiers modifiés, options et déclarations du vrai projet ; aucun diagnostic sur la passe conservée | [Journal](integration/types.log) |
| ESLint ciblé | Zéro erreur sur les fichiers racine vérifiés, dont `HuntCanvas`, sauvegarde et identité de départ ; contrôles des volets dans leurs rapports | [Journal racine](integration/root-lint.log) |

Les ensembles de régression se recoupent : leur addition ne donne pas un nombre de tests distincts. Aucune suite ignorée ne compte comme une réussite.

Le contrôle TypeScript ciblé construit le graphe réellement importé, puis demande les diagnostics syntaxiques et sémantiques des 32 sources modifiées. Il ne remplace pas un diagnostic complet de tous les fichiers du projet. Le contrôle global reste dans GitHub Actions. Lors de la consultation de cette passe, le job du correctif V4 était toujours **queued**, sans étape exécutée ; la PR reste donc en brouillon pendant la qualification globale.

Le lint complet de `GameClient` n’est pas déclaré réussi : les tentatives antérieures ont rencontré la limite mémoire. Aucune règle n’a été désactivée. Le fichier bénéficie du contrôle sémantique ciblé et des tests de ses callbacks réels.

## Transactions réellement exercées

### Départ d’interception

Le test appelle le `launchMission` actuel et vérifie que le mandat intercepte le départ avant la création de l’arrivée et avant le déploiement des compagnons. Le callback qui ouvre la scène écrit d’abord le journal et la Justice. Un quota plein ou une relecture incertaine ne publie pas une nouvelle scène. La confirmation des mêmes octets ne crée pas une deuxième intervention.

Le callback de terrain ne peut pas fabriquer un départ ou consommer seul un passage. La reddition produit la détention dans la même sauvegarde. La clôture attend sa confirmation avant de rejoindre la Justice. Un changement de propriétaire, une fenêtre sans focus, les réglages, un import ou une chasse active bloquent l’opération au point d’entrée actuel.

### Deux reprises puis le vrai règlement de mission

`tests/hunt-departure-identity-v5.test.mjs` réclame deux fois le même sidecar avec le vrai `claimActiveHuntSave` et exécute deux fois le callback courant `resumeActiveHunt`. Le jeton d’écriture change à chaque fois ; la configuration physique et l’intention de l’apprenti restent liées à l’arrivée initiale. Le vrai décodeur et `restoreCheckpoint` relisent cette continuité.

La suite produit ensuite le résultat par les corps natifs de l’apprenti et du témoin, puis appelle le **vrai `completeMission`**. Les deux retours et la preuve sont réglés une seule fois, le sidecar est retiré avec son propriétaire courant et la campagne finale se réimporte. Le même résultat rejoué ne modifie ni les tentatives ni les récompenses. L’ancienne session est refusée par le contrôle de propriété avant ces écritures.

`tests/companion-death-campaign-v4.test.mjs` exerce aussi un décès natif après la rotation du jeton. L’ancien onglet ne peut pas publier la perte ; le nouveau propriétaire l’enregistre sous le départ physique d’origine. La campagne est écrite avant le checkpoint, et un refus du second enregistrement reste récupérable.

### Assemblée et reconnaissance

Le test utilise un retour produit par la simulation, les soins des véritables registres puis le callback actuel des archives. L’assemblée projette les deux invités dans la bonne pièce. Un refus ou une lecture incertaine pendant la reconnaissance laisse le rang affiché Unblooded jusqu’à confirmation. La marque confirmée apparaît une seule fois, libère la place d’apprentissage et conserve la preuve à l’import.

Le panneau portable ne peut ni assembler les invités, ni attribuer Blooded, ni inventer un retour. La mauvaise pièce, une coque non correspondante, un autre propriétaire, un dialogue bloquant ou une chasse active ne donnent aucun droit de cérémonie.

La revue indépendante a également trouvé le cas où un témoin devient indisponible après son invitation. Le report possède désormais sa propre condition : le mentor rejoint les véritables archives de la coque invitée, mais n’a pas besoin de réunir des invités qui ne sont plus disponibles pour lever l’assemblée. La reconnaissance conserve toutes ses exigences de présence. Le report garde le reçu et ne produit aucun rang.

### Véritable chemin d’import

`tests/life-archive-v5.test.mjs` extrait les callbacks actuels de `CampaignFrontEnd` et exerce la transaction réelle `importCampaignSlot`. Un checkpoint avec une enveloppe valide mais une vitesse de corps corrompue est refusé par le décodeur physique avant toute écriture. Après l’attente de chargement, le menu revérifie génération, propriétaire et préimages du stockage. Une ancienne partie sans interception n’importe pas inutilement le Canvas.

Une archive intégrale ne peut pas associer deux scènes exclusives : interception active et chasse ordinaire. Le même parseur protège l’export, la prévisualisation et la confirmation de remplacement.

## Corrections issues de la qualification

| Problème reproduit ou relu | Correction |
| --- | --- |
| Deux erreurs TypeScript dans la livraison V4 | Unions de disponibilités et identité native corrigées, puis publiées avant V5 |
| Écran Enforcer sous une condition de station qui le rendait inaccessible | Écran rendu au niveau correspondant à son vrai propriétaire |
| Rotation de session assimilée à un nouveau départ physique | Identité immuable séparée du jeton d’écriture ; lecteurs, règlements et pertes raccordés |
| Contrôle d’import placé seulement dans une entrée historique | Validation physique ajoutée au vrai menu et transaction revérifiée après l’attente |
| Une proie fuit après les coups de l’apprenti et l’escorte refuse toute suite | Poursuite bornée de la même proie visible pour l’apprenti en épreuve acceptée ; aucune hausse de dégâts ou de PV |
| Invités projetés aux archives sans branche de dessin | Deux corps rendus dans les archives et absents simultanément des quartiers |
| Assemblée impossible bloquant les autres reconnaissances | Report sans attribution de rang et sans exigence d’un invité devenu indisponible |
| Carte et journal ordinaires affichés dans le relais Enforcer | Pause et consigne propres au passage ; cartes de la mission enveloppe retirées de cette scène |
| Fichier d’image local vide et pictogramme de masque absent du checkout | Lecture des blobs précis et vérification de leur empreinte ; aucune silhouette de remplacement ajoutée |

Deux assertions historiques portant sur des chaînes de source ont été adaptées aux nouveaux champs ou à la portée des scènes, sans retirer leurs gardes. Les anciens tests qui lisaient le rang dans un libellé statique d’acteur utilisent désormais le dossier individuel, car le rang peut réellement évoluer.

## Visuels et conditions de scénario

L’enfance conserve sept captures finales couvrant les six foyers et le tactile. Les deux corps, les charges et les supports ont été inspectés. Les mouvements de manette sont simulés par l’API Gamepad ; cela ne qualifie pas une manette matérielle ni tous les appareils mobiles.

Le relais Enforcer utilise les ressources natives sélectionnées pour les deux rigs et l’icône réellement affichée. Les 74 fichiers, totalisant 5 418 964 octets, sont comparés à leurs OID Git. Les préchargements optionnels globaux absents de l’environnement restreint restent listés dans les rapports ; la passe ne déclare pas toutes les banques du jeu qualifiées. Le décor gris est le fond procédural déclaré par ce niveau.

Les scénarios de combat d’apprenti admettent un espace dégagé et un adversaire ordinaire réellement produit pour la mission avec ses statistiques natives. Les frappes, la fuite, la poursuite, le témoin et l’extraction utilisent ensuite les vraies fonctions du moteur. L’accomplissement des autres objectifs de la mission est une admission de scénario à la frontière d’extraction. Ces tests isolent l’épreuve personnelle ; ils ne valent pas une traversée autonome complète des huit cartes.

Les preuves techniques ne certifient pas une nouvelle production artistique image par image. Les vingt propositions personnelles utilisent quatre familles de gestes et les cartes existantes. Les six foyers restent des séquences d’enfance dirigées. Les héritiers, toutes les étapes de vieillissement, les cinématiques inédites et la présence des Enforcers dans toute la galaxie ne sont pas déclarés terminés.

**Réserve visuelle identifiée :** le biomask Berserker de Narek est décalé par rapport à sa tête Super dans les captures d’archives. La [comparaison avec le même rig isolé](apprentice/browser/rig-comparison.json) reproduit les mêmes images, matrices et positions relatives : ce calage natif préexistait à la cérémonie. La présence des deux rigs et la progression sont qualifiées, mais ce calage n’est pas validé artistiquement. Le rapport du volet apprenti conserve ce constat ; il ne doit pas être assimilé à une nouvelle apparence entièrement corrigée.

## Reproduction

Les commandes des volets sont conservées dans leurs rapports. Pour les raccords de cette passe :

```bash
NODE_OPTIONS=--max-old-space-size=900 node --experimental-strip-types --test --test-concurrency=1 \
  tests/life-campaign-v5.test.mjs tests/hunt-departure-identity-v5.test.mjs \
  tests/companion-death-campaign-v4.test.mjs

NODE_OPTIONS=--max-old-space-size=900 node --experimental-strip-types --test --test-concurrency=1 \
  tests/life-activities-v2.test.mjs tests/companion-residence.test.mjs \
  tests/planet-insertion.test.mjs tests/apprentice-native-hunt-v3.test.mjs \
  tests/bad-blood-native-canvas-v3.test.mjs

node --max-old-space-size=3000 --expose-gc scripts/check-life-paths-v5-types.mjs
```

Le workflow conserve le contrôle TypeScript global, les régressions V3/V4, les nouvelles suites V5 et les recettes navigateur. Son checkout explicite ne matérialise que les sources et les images requises. Les journaux, captures et empreintes de cette passe sont conservés dans le présent dossier ; les sorties des exécutions futures de CI vont dans les artefacts du workflow.

Le [manifeste d’intégration](integration/source-manifest-sha256.json) identifie les sources runtime, les tests et le workflow de la qualification finale. Les rapports navigateur identifient séparément leurs bundles et les images servies. Les 120 chemins d’images distincts nécessaires aux deux nouvelles recettes de personnages sont présents explicitement dans le checkout CI.
