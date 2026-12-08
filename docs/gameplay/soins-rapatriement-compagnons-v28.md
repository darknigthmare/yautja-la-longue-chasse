# V28 — Rapatriement et soins des compagnons aux postes de bord

**Projet :** Yautja — La Longue Chasse. **Date :** 8 décembre 2026.  
**Branche :** `feature/companion-melee-kit-v27-20261208`, PR #285 en brouillon, au-dessus de #284.  
**Périmètre :** parcours médical des membres de terrain déjà recrutés. Les règles et prix existants sont raccordés aux postes physiques, à la présence des patients et au writer de campagne.

## 1. Le parcours incomplet corrigé

La fiche de quartier d'un compagnon blessé proposait « Rejoindre les soins », mais le poste médical ne permettait pas de régler son traitement. La seule action payante se trouvait dans le briefing de mission et appelait directement `careForExpeditionMember`. Le lieu montré et le lieu capable de traiter le blessé ne correspondaient donc pas.

La V28 donne au poste observé une vraie commande `care-expedition`. Le briefing devient une entrée de navigation : il indique la destination et le coût à confirmer sur place, puis utilise le changement d'écran natif. Il ne modifie ni le solde ni l'état du patient. Le message de destination survit à la navigation admise ; les refus de déplacement gardent leur propre explication.

## 2. Deux étapes médicales distinctes

| État enregistré | Action | Coût existant | Résultat confirmé |
| --- | --- | ---: | --- |
| `missing` | Organiser le rapatriement au quai | 60 marques | `recovering` ; soins encore nécessaires |
| `recovering` | Faire soigner au poste médical | 20 marques | `ready` ; conditions de départ toujours contrôlées |
| `ready` | Aucune action médicale proposée | — | Aucun débit |

Les prix viennent de `EXPEDITION_CARE_COST` dans `planetInsertion.ts`. La V28 n'ajoute pas une nouvelle économie de soins. Chaque action porte son stade attendu : un second clic du rapatriement ne peut pas déclencher les soins de 20 marques. Le rétablissement médical ne remplace pas l'affectation à la bonne coque, l'installation exigée, un accord indépendant ou une autre condition de départ.

## 3. Le véritable lieu de prise en charge

| Situation du compagnon | Rapatriement | Soins |
| --- | --- | --- |
| Installé et affecté à une coque personnelle | Sas de cette coque réellement amarrée, ou hangar du clan correspondant à cet amarrage | Baie médicale de cette coque |
| Installé et affecté au Clan Ship | Hangar du clan, joueur réellement à bord | Poste « soins » du Clan Ship |
| Réserviste sans installation | Hangar du clan, joueur réellement à bord | Admission temporaire au poste « soins » du Clan Ship |
| Ancienne triade sans registre de résidence | Même parcours au clan | Admission temporaire, affectation historique conservée |

Le choix du navire personnel et sa propriété sont relus dans la progression réelle de flotte au moment de la commande. Le sas personnel exige l'état `docked` ; le service du clan exige `aboard` et la salle de l'amarrage sauvegardée. L'observation porte les coordonnées du joueur auprès du poste. Une destination mentionnée dans un panneau n'autorise pas un paiement à distance.

Depuis un briefing en vol libre, une admission au clan ramène au pont pour entreprendre l'amarrage habituel. Un patient installé sur une autre coque dirige vers la sélection de navire. Ce guidage n'achète ni ne sélectionne automatiquement une coque et ne téléporte pas le joueur dans une salle.

## 4. Présence des patients et postes du clan

`companionTemporaryPatientsV28` projette les membres de terrain recrutés, sans installation ni affectation de résidence, dont le roster indique `recovering`. Cette projection ne crée aucune `CompanionInstallation`, aucun lit permanent, aucune place de quartier et aucune nouvelle ligne de recrutement. L'affectation du roster reste inchangée, y compris `null` pour une réserve.

La présence médicale ne dépend pas du nombre de marques ni de la distance entre le joueur et le comptoir. Un simple projet de réaménagement ou une rencontre spatiale peut bloquer le service sans effacer le patient. Les règles de campagne, de recrutement, de suspension et de départ historique continuent de s'appliquer.

Les patients installés et temporaires sont réunis par identité. La galerie utilise les rigs et les apparences existants, avec cinq patients au maximum par page et des commandes précédent/suivant. Les événements de ces commandes ne sont pas transmis aux déplacements du monde. Une modification de la liste des patients remet le groupe affiché au début ; le groupe est aussi borné si la liste raccourcit.

La revue a détecté un cas d'ancien poste clan encore actif pendant la convalescence : Ash-Scar apparaissait à la fois comme patient et comme membre disponible à l'entraînement. Les projections `companionUsesLegacyClanPost` et `availableClanResidenceCrew` suspendent désormais le poste pendant `missing` ou `recovering`, puis le rétablissent après les soins. L'accord et le poste enregistrés ne sont pas supprimés.

Les chiens blessés suivent toujours le service du chenil existant. Leur fiche indique ce lieu ; elle ne leur propose pas le traitement du roster Yautja.

## 5. Contrat de sauvegarde et reprise

Le réducteur de résidence vérifie les éléments suivants avant d'appeler le traitement natif :

- propriétaire de campagne, commande exacte, révision et stade médical attendus ;
- registre compatible, recrutement réel et accords cohérents avec la campagne ;
- absence de déploiement concurrent, de réaménagement actif ou de suspension ;
- présence et hôte médical authentiques, coque sélectionnée possédée, amarrage nécessaire ;
- poste observé, salle et distance d'interaction, solde entier suffisant ;
- échéances historiques : le service ne fait pas revenir un chasseur parti.

`GameClient.commitCompanionResidence` reconstruit ces données depuis la session courante. Il refuse aussi les commandes pendant une chasse active ou suspendue, un résultat non enregistré, une arrivée planétaire, une décision temporelle en attente, un transfert d'archive, une sauvegarde occupée ou une interface inactive.

Une action acceptée fournit le nouveau roster, le solde débité et une révision de résidence supplémentaire. `persistSocialProgress` transmet ces trois éléments au writer de campagne habituel dans la même sauvegarde. La confirmation visuelle n'arrive qu'après une écriture confirmée.

Si le stockage rejette l'écriture ou la perd silencieusement, la session ne publie pas l'état soigné. Si les octets ont été écrits mais que leur relecture échoue, le writer rapproche l'essai exact au prochain clic : il confirme la transaction déjà présente sans deuxième écriture ni deuxième débit. Un autre état concurrent reste protégé par les contrôles du writer. Il n'existe aucun nouveau sidecar médical ni changement de version de sauvegarde.

## 6. Preuves exécutables

| Suite | Ce qu'elle vérifie |
| --- | --- |
| `companion-recovery-v28.test.mjs` | Commandes natives sur deux hôtes, rapatriement puis soins, réserves et anciennes triades v1/v2, acolyte avec tenue préservée, poste historique, contexte physique, refus, rejeu, fonds, sauvegarde et archives |
| `companion-recovery-view-v28.test.mjs` | Vrais composants React rendus en SSR, leurs handlers appelés avec l'observation courante, prix et refus, échec de confirmation, chenil, admissions, pagination et briefing |
| `companion-recovery-session-v28.test.mjs` | Callbacks exacts de `GameClient` et imports natifs, writer réel, quota, écriture perdue, relecture en échec, rapprochement, verrous de session et navigation |
| `planet-insertion.test.mjs` | Contrats historiques de roster, extraction, coût, affectation, arrivée et archives |
| Suites V27/V26/résidence/chronologie/mobilité | Régressions sur le socle déjà qualifié par V27.3 |

Le harness de session extrait les quatre déclarations de callbacks depuis le fichier source via l'AST TypeScript : writer social, commande de résidence, navigation et visite médicale. Il bundle leurs véritables imports. Seuls l'enregistrement de callback React, les valeurs de session, les setters d'interface, le son et les entrées/sorties du stockage sont fournis par le test. Il ne recopie pas le réducteur et ne remplace pas le writer par une réussite simulée.

Les 35 identités de la galerie servent à éprouver les sept groupes de cinq et leur géométrie prévue. Cette sonde de composant n'affirme pas qu'une campagne peut recruter simultanément toutes les identités historiques. Le SSR et les handlers ne constituent pas un test de pixels, de focus navigateur, d'hydratation ou de commandes sur matériel.

Les résultats de la qualification groupée, TypeScript et ESLint figurent dans la section de livraison ci-dessous. Le workflow V27 existant est étendu aux suites médicales, au briefing et aux fichiers modifiés.

## 7. Recette joueur à exécuter en navigateur

1. Revenir d'une chasse avec un allié blessé. Ouvrir le briefing, choisir « Rejoindre les soins » et vérifier que le guidage indique son navire et 20 marques sans les débiter.
2. Rejoindre physiquement la bonne baie médicale, ouvrir le dossier du compagnon et vérifier son nom, son apparence, son solde et le prix. Confirmer puis recharger : l'état médical et le paiement doivent rester cohérents.
3. Revenir avec un allié `missing`. Vérifier le refus hors quai, puis confirmer 60 marques à l'amarrage. Le compagnon doit encore réclamer les soins séparés de 20 marques.
4. Répéter avec un réserviste et une ancienne sauvegarde de triade : le clan doit accueillir le patient temporairement, sans créer d'alcôve ni modifier son ancienne affectation.
5. Vérifier plusieurs patients, les pages, les noms et la lisibilité à la résolution cible. Les boutons ne doivent pas déplacer le joueur. Le soin d'un patient doit actualiser la liste.
6. Vérifier un ancien membre de poste clan blessé : aucune double présence et aucun service disponible pendant les soins ; le poste revient après traitement.
7. Interrompre la confirmation par un stockage indisponible, puis réessayer après rétablissement. Aucun succès prématuré, aucune double dépense et aucune perte d'archive.

Cette recette reste ouverte : le Chromium local est absent et le téléchargement standard a été refusé par l'environnement lors de V27. Aucun résultat navigateur n'est déduit des tests natifs.

## 8. Chantiers parallèles et travail restant

Le propriétaire de #269 poursuit les exercices et le mentorat V23/V24. Le propriétaire de #279 poursuit les pièces forgées, la durabilité et la réparation V25. La V28 réutilise le point de contrôle `crewBusy` et ne crée pas de réservation de formation parallèle. Avant toute fusion, leurs gardes et réservations supplémentaires doivent être conservées dans la réconciliation. Aucun de ces travaux n'est fusionné brut dans cette tranche.

Restent à réaliser : la recette navigateur complète, la vérification visuelle de la galerie et des transitions, la qualification sur clavier remappé/manette/tactile, puis la CI et le déploiement du SHA final. Aucun nouveau sprite, animation médicale, soin progressif, équipement, XP ou rang n'est revendiqué. La PR demeure en brouillon.

## 9. Références de travail

- Instructions locales : `AGENTS.md`, `docs/GAMEDEV_AGENT_GUIDE.md` et `docs/gamedev-skill-sources.json`.
- Guide de sauvegarde consulté : [gamedev-skills, save-systems, révision épinglée](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9/skills/disciplines/save-systems/SKILL.md).
- Source du traitement et des prix : `app/game/systems/planetInsertion.ts` ; transaction et projections : `app/game/systems/companionResidence.ts` ; writer : `app/game/save.ts` et `persistSocialProgress` dans `GameClient.tsx`.

## 10. Qualification de livraison

Environnement local : Node **24.22.3**, TypeScript **5.9.3**, dépendances verrouillées du dépôt. Le workflow distant utilise Node 22.

| Contrôle local | Résultat observé |
| --- | --- |
| 14 suites groupées | **212 tests réussis, 0 échec, 0 ignoré**, 61,42 s |
| Nouvelles suites V28 | **33 tests** : 15 service/sauvegarde, 9 composants, 9 session/navigation |
| Socle V27.3 | Les 164 tests antérieurs sont inclus dans le groupe |
| Contrats d'insertion supplémentaires | 15 tests historiques de roster, extraction et archives |
| Next `typegen` | Réussi |
| TypeScript strict sur le projet complet | Réussi avec `node --max-old-space-size=4096 node_modules/typescript/bin/tsc --noEmit` |
| ESLint `--max-warnings=0` | Réussi sur **21 fichiers** : 13 modules de production et 8 suites/helpers/recettes |
| YAML et chemins du workflow | 14 suites présentes, sans doublon |
| Syntaxe des quatre nouveaux fichiers JavaScript et `git diff --check` | Réussis |

Le lint de `GameClient` a aussi relevé des éléments antérieurs à cette tranche : le callback d'annulation temporelle changeait à chaque rendu, et trois apostrophes JSX n'étaient pas échappées. Le callback est désormais mémorisé par `useCallback`, avec les mêmes refs et setters ; le texte utilise les apostrophes typographiques. Les suites temporelles restent incluses dans les 212 tests.

Commande de reproduction de la suite groupée :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/companion-close-combat-v27.test.mjs \
  tests/companion-close-combat-view-v27.test.mjs \
  tests/companion-melee-reposition-v27.test.mjs \
  tests/companion-loyalty-mastery-bridge-v26.test.mjs \
  tests/hunt-insertion.test.mjs \
  tests/companion-residence.test.mjs \
  tests/companion-recovery-v28.test.mjs \
  tests/companion-recovery-view-v28.test.mjs \
  tests/companion-recovery-session-v28.test.mjs \
  tests/planet-insertion.test.mjs \
  tests/mobility-wreck-salvage-v22.test.mjs \
  tests/mobility-multi-chassis-v21.test.mjs \
  tests/temporal-departure-warning-v1.test.mjs \
  tests/historical-legacy-connections-v19.test.mjs
```

Les contrôles distants doivent être lus sur le SHA publié ; une exécution en file d'attente ne vaut pas réussite. L'absence de navigateur et le quota de déploiement ne sont pas présentés comme une validation de jeu. Aucun build applicatif complet ni déploiement de ce lot n'est certifié par ces contrôles locaux.
