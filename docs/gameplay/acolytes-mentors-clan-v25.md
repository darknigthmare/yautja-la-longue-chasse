# V25 — Dhar’sek, instructeur du Clan Ship au cercle des cadets

## Portée au 8 décembre 2026

Lot développé depuis `edd5e1cd369527f1cb15d187a338dfa19f5daade`, sur la branche de la PR #269. Dhar’sek « Balafre de Cendre » (`ash-scar`) rejoint Lance-Fendue parmi les instructeurs utilisables par Saar-Kesh et Vrakh-Sen. Les deux mentors encadrent les **mêmes exercices mobiles V24** : le choix du personnage apporte sa présence, ses conseils et son nom au compte rendu. Les règles de déplacement, de réussite et de progression restent celles du [contrat V24](acolytes-mentorat-arene-v24.md).

Les comportements sont vérifiés par 153 tests Node et une recette Chromium des composants de production. Les preuves et leurs limites sont détaillées en fin de document. La CI, la fusion et la publication restent des contrôles distincts.

## Accord et accès réels

| Instructeur | Autorité de recrutement | Condition pour la séance |
| --- | --- | --- |
| Lance-Fendue | Accord personnel existant, contact `lance-fendue` recruté | Affectation et alcôve achevée sur la coque du cadet, présence disponible |
| Dhar’sek « Balafre de Cendre » | Recrutement de `ash-scar` dans `clanShipOperations`, après le contrat `ship-training-circuit` | Affectation gérée et installation achevée sur la coque du cadet, présence disponible |

Le [contrat du Clan Ship](../../app/game/systems/clanShipOperations.ts) définit déjà Dhar’sek comme **Vétéran des exercices**, au poste `entrainement`. Son recrutement ouvre une coopération ; il ne crée pas automatiquement une chambre. Une recrue en réserve doit suivre le parcours de réaménagement existant. Un ancien poste `legacyClanPost` conserve ses fonctions antérieures, mais ne vaut pas installation gérée pour l’entraînement.

Le joueur installe donc le mentor et le cadet sur la même coque, rapporte une nouvelle extraction vivante du cadet, puis rejoint `entrainement` dans le Clan Ship ou `training-arena` dans un vaisseau personnel possédé. Le dossier propose les deux instructeurs avec leurs conditions de disponibilité. Le transfert réel de Dhar’sek vers une coque personnelle permet aussi d’y encadrer la séance.

Le [registre de résidence](../../app/game/systems/companionResidence.ts) contrôle l’accord, le quartier, l’affectation, les soins, les travaux, l’absence, la mission et l’indépendance. Le début et la confirmation utilisent la même règle de présence. Le cadet et son instructeur quittent visuellement leurs quartiers pour le cercle ; l’ancien acteur de poste est masqué lorsque sa résidence est gérée. Aucune copie du personnage n’est recrutée.

## Réservation, interruptions et reprise

| Situation | Comportement |
| --- | --- |
| Nouvelle séance, mobile ou guidée par le joueur | Un seul cadet peut réserver le cercle de cette coque. L’autre doit attendre sa fin ou son annulation. |
| Mentor déjà réservé | Une seconde séance avec cet instructeur est refusée. Le mentor enregistré reste celui de la séance jusqu’à sa fin. |
| Deux anciennes séances textuelles sur la même coque | L’import conserve ces séances V23. Chacune peut être terminée ou annulée ; le verrou du cercle s’applique seulement aux nouveaux débuts. |
| Préparation effective d’un transfert, mise en réserve ou suspension d’un participant | La séance est annulée et sa preuve libérée, sans réussite ni fatigue supplémentaire. |
| Soins, mission ou combat spatial rendant un participant indisponible | La validation est suspendue. La réservation reste récupérable après le retour des participants. Une réservation n’interdit pas de lancer l’opération spatiale. |
| Annulation volontaire | Possible depuis un poste physique autorisé, même après le départ de l’ancienne coque. La preuve reste utilisable. |
| Rechargement pendant une tentative | La réservation et son mentor persistent ; les mouvements locaux repartent de l’entrée de l’exercice. |

La reprise de l’arène reste explicite après perte de focus ou indisponibilité. Une réussite locale n’est annoncée comme enregistrée qu’après confirmation du writer de campagne. Les protections V24 contre le rattrapage de temps et le refus d’écriture sont conservées.

## Données et progression

Le propriétaire reste `SaveGame.companionResidence.trainingV23`. Les [types et validateurs](../../app/game/systems/companionTrainingV23.ts) admettent `mentorId: "lance-fendue" | "ash-scar"` pour une séance mobile ; `"player"` reste réservé aux choix textuels V23. `arenaV24.version` reste à **1**, puisque le moteur et le format des bandes n’ont pas changé.

- `begin-cadet-sparring` accepte un `mentorId` explicite. Si le champ est absent dans une ancienne commande, Lance-Fendue reste le choix par défaut.
- `finish-cadet-sparring` reprend le mentor de la réservation ; la commande de confirmation ne permet pas de le remplacer.
- Le reçu conserve le mentor, la preuve V22 du cadet, les révisions de début et de fin et la bande d’entrées réussie. L’import rejoue cette bande et vérifie les accords à leurs sources respectives.
- Les anciennes séances et les anciens reçus restent lisibles. Leur chargement ne recrute aucun instructeur et ne crée aucun quartier. Une réussite passée reste conservée après le départ ou la suspension ultérieure du mentor.
- Les listes de réponses textuelles V23 doivent contenir des valeurs sérialisables à chaque position. Les tableaux creux, accesseurs et propriétés supplémentaires sont rejetés avant lecture ; un trou ne permet plus de sauter une étape.

Une preuve de chasse ouvre toujours une seule séance, tous modes et mentors confondus. La doctrine reste **pistage** pour Saar-Kesh et **arrière-garde** pour Vrakh-Sen. La fatigue reste de +30 par réussite, plafonnée à 60, avec récupération de 15 par nouvelle extraction vivante. La limite reste 128 reçus par cadet.

Les conseils propres au mentor sont une présentation contextuelle, sans bonus. Il n’y a pas de nouvelle XP, arme, promotion ou branche de talents. Le dossier et le [catalogue](../../app/game/systems/acquisitionProgressionV1.ts) affichent les séances par instructeur : `trainingV24MentorSessions` conserve son sens Lance-Fendue ; `trainingV25AshScarSessions` compte celles de Dhar’sek.

## Identité et limite du rite Elder

Dhar’sek réutilise son [identité graphique du Clan Ship](../../app/game/clanShipCrew.ts), `clan-ship-crew:ash-scar`, rôle `instructor`, dans `HomeworldNpcSpriteV84`. Le choix du mentor ne lui attribue pas le portrait de Lance-Fendue. Aucun nouveau dessin ni cycle d’animation n’est déclaré dans ce lot.

[Elder V168](../../app/game/systems/elderMentoringV168.ts) est un rite du joueur avec un novice anonyme et un témoin. Son accès exige un rang Elite, Elder ou Ancient et le seuil d’honneur de l’épreuve Elder dans [le jugement de passage](../../app/game/systems/elderPassageJudgmentV168.ts). Il ne fournit ni PNJ recrutable, ni accord de résidence, ni instructeur supplémentaire. Son reçu ne constitue pas à lui seul une reconnaissance Elder et ne remplace pas l’accord des mentors V25.

## Sources d’intégration

| Partie | Source |
| --- | --- |
| Identités et conseils par phase | [cadetMentorsV25.ts](../../app/game/systems/cadetMentorsV25.ts) |
| Moteur conservé et rejeu des bandes | [cadetSparringV24.ts](../../app/game/systems/cadetSparringV24.ts) |
| Choix du mentor, refus et compteurs | [CompanionResidencePanel.tsx](../../app/game/CompanionResidencePanel.tsx) |
| Tentative, portrait et confirmation | [CadetSparringArenaV24.tsx](../../app/game/CadetSparringArenaV24.tsx) |
| Projection unique du cadet et du mentor | [CompanionQuartersScene.tsx](../../app/game/CompanionQuartersScene.tsx) |
| Tests de présence, reçus, compatibilité et rendu SSR | [companion-residence.test.mjs](../../tests/companion-residence.test.mjs) |

## Vérification du lot

| Contrôle | Résultat local | Portée |
| --- | --- | --- |
| Suites Node V25 et régressions V23/V24 | **153 réussites, 0 échec**, sept suites | 70 tests de résidence, dont huit nouveaux scénarios V25 ; 83 tests de moteur, escorte, acquisition, propriété et mobilité. |
| Contrôle TypeScript global | **Réussi, aucun diagnostic** | Passe complète sans cache incrémental, 127 s, pic RSS d’environ 2,8 Gio. Les tentatives précédentes avaient dépassé les ressources de l’hôte ; aucune vérification de types n’a été désactivée. |
| ESLint | Sources de jeu et tests réussis, aucun avertissement | Le contrôle final inclut aussi le script et les fixtures de navigateur. |
| `git diff --check` | Réussi sur le lot | Vérification de format distincte des tests de comportement. |
| Chromium **158.0.8127.0** | **Quatre parcours cadet × mentor réussis** | Entrées clavier réelles, mêmes ticks que le moteur, bandes rejouables, refus et exception du writer suivis d’une nouvelle confirmation. |
| Pause et tactile | Réussis | Perte de focus, relâchement des commandes, reprise explicite après indisponibilité ; événements tactiles Chromium natifs, relâchement et annulation de contact à 390 px. |
| Panneau de résidence réel | Réussi | Réservation de Dhar’sek, cercle exclusif, deux avatars uniques, rechargement de la réservation puis des deux reçus ; validation par le réducteur de résidence, sans seconde XP, marque ni promotion. |
| Ressources et captures | **49 ressources, 9 460 217 octets**, aucune ressource manquante | Images existantes extraites de Git pour compléter le checkout clairsemé ; captures inspectées en desktop et mobile, portrait distinct et texte sans débordement constaté. |
| Erreurs navigateur | **0 JavaScript, 0 réseau** | Résultats de la fixture contrôlée, pas un audit de toutes les routes de l’application. |
| Performance | Non mesurée | Une horloge contrôlée de recette ne fournit pas de mesure de fluidité. |
| CI, fusion et publication | À relire sur le commit livré | Les résultats locaux ne permettent pas d’annoncer un déploiement. |

### Reproduire les tests

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/companion-residence.test.mjs \
  tests/hunt-insertion.test.mjs \
  tests/acquisition-progression-v1.test.mjs \
  tests/cadet-sparring-v24.test.mjs \
  tests/ownership-workshops-v1.test.mjs \
  tests/mobility-multi-chassis-v21.test.mjs \
  tests/mobility-derelict-clan-v23.test.mjs

node node_modules/next/dist/bin/next typegen
node --max-old-space-size=2816 --max-semi-space-size=16 \
  node_modules/typescript/bin/tsc --noEmit --incremental false

CHROMIUM_EXECUTABLE_PATH=/chemin/vers/chromium \
node scripts/qa-cadet-mentors-v25.mjs \
  --git-assets --output /tmp/yautja-cadet-mentors-v25
```

Le [script de recette](../../scripts/qa-cadet-mentors-v25.mjs) ne télécharge pas de navigateur. `--git-assets` autorise explicitement la lecture des seuls fichiers graphiques de `HEAD` absents du checkout ; on peut omettre cette option avec les ressources déjà présentes. Il utilise les composants et réducteurs de production dans une fixture locale, une horloge RAF contrôlée et une clé de stockage QA séparée. Les sauvegardes passent par `exportSave` et `parseSaveImport`. Les résultats de chasse qui préparent la campagne de fixture sont synthétiques ; le parcours complet de `GameClient`, la navigation spatiale et une partie en production ne sont pas déclarés testés par cette recette.

### Preuves conservées

Le [bilan des vérifications](evidence/cadet-mentors-v25/verification.json) renvoie aux sorties brutes des [70 tests de résidence](evidence/cadet-mentors-v25/node-residence.txt), des [83 tests liés](evidence/cadet-mentors-v25/node-related.txt) et du [contrôle TypeScript complet](evidence/cadet-mentors-v25/typecheck.txt).

Le [rapport Chromium](evidence/cadet-mentors-v25/browser-report.json) contient les contrôles, versions, dimensions et empreintes des ressources et captures. Son champ `sourceCommit` est le **commit de base V24**, utilisé pour les octets graphiques Git. Le code exécuté est le worktree V25 ; le [relevé de sources et bundles](evidence/cadet-mentors-v25/source-snapshot.json) conserve leurs empreintes après le passage réussi. Les chemins `/tmp` du rapport correspondent au lieu de capture ; les copies ci-dessous conservent les mêmes octets.

| Capture | Portée observée |
| --- | --- |
| [Dhar’sek, desktop](evidence/cadet-mentors-v25/ash-scar-desktop.png) | Portrait de l’instructeur, rig du cadet, objectif, obstacles et commandes |
| [Dhar’sek, mobile](evidence/cadet-mentors-v25/ash-scar-mobile.png) | Texte replié et commandes tactiles séparées, viewport 390 × 844 |
| [Lance-Fendue, desktop](evidence/cadet-mentors-v25/lance-fendue-desktop.png) et [mobile](evidence/cadet-mentors-v25/lance-fendue-mobile.png) | Identité et interface compatibles avec le mentor V24 |
| [Compte rendu de Dhar’sek](evidence/cadet-mentors-v25/panel-ash-scar-completed.png) | Pistage confirmé, une séance, fatigue 30/60, nouvelle preuve requise et attribution correcte |

L’inspection porte sur la lisibilité et le raccordement des ressources existantes. Elle n’accorde aucune validation artistique canonique humaine ni certification 1:1.

Le [suivi de production](plan-production-ecosysteme-v1.csv) et le [workflow cadets](../../.github/workflows/yautja-cadet-training-v23.yml) accompagnent le lot. Les fatigues propres aux mentors, autres spécialistes, nouveaux gestes et exercices originaux restent des travaux distincts.
