# V29 — Préparer le départ des compagnons depuis le briefing

**Projet :** Yautja — La Longue Chasse. **Date :** 8 décembre 2026.

**Branche :** `feature/companion-melee-kit-v27-20261208`, [PR #285](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/285) conservée en brouillon, au-dessus de #284.

**Périmètre :** rendre lisible et praticable le passage entre soins, réserve, quartiers et embarquement, en réutilisant les transactions et les postes existants. Les preuves locales et la limite navigateur sont consignées en section 9 ; le statut distant du SHA publié est suivi dans la PR.

## 1. L’impasse reproduite

Après les [soins V28](soins-rapatriement-compagnons-v28.md), un membre de terrain peut être médicalement `ready` tout en restant sans affectation. Le briefing proposait alors « Affecter au vaisseau » à une ancienne triade désormais gérée par la résidence. Son callback refusait précisément cette opération et demandait de passer par le registre des compagnons au quai. La commande affichée et le parcours autorisé ne correspondaient plus. Les acolytes en réserve ne recevaient pas non plus de prochaine étape exploitable.

Le cas de Ka’rhek a été reproduit avec les transactions natives : recrutement, installation, retour blessé, soins confirmés, mise en réserve puis retour au briefing. Son dossier de résidence est conservé, son état médical vaut `ready`, mais son affectation et son installation sont vides. Les soins n’ont donc pas à lui attribuer une place de départ. Le problème se trouve dans l’explication et le guidage du briefing.

La V29 partage une même projection entre le briefing et la fiche de quartier. Elle montre la cause du refus, l’opération réellement permise et le prochain poste à rejoindre. Cette reproduction utilise les réducteurs et les callbacks natifs ; le parcours complet dans le navigateur reste ouvert après le blocage de l’outil décrit en section 8.

## 2. Une projection du contrat d’embarquement existant

[`companionDepartureOfferV29`](../../app/game/systems/companionDepartureV29.ts) lit la sauvegarde, la coque sélectionnée, les navires possédés et l’activité de la session. Elle s’appuie notamment sur `expeditionBoardingIssue`, les registres de résidence et d’expédition, les conditions de recrutement, les accords et les échéances historiques. Elle ne modifie aucun registre.

L’offre distingue la disponibilité de départ, son motif, les anciennes commandes de briefing encore légales, l’inscription d’une alcôve déjà équipée et une éventuelle destination. La destination est la fin du trajet souhaité ; `GameClient` résout encore l’amarrage et le changement de coque nécessaires pour y parvenir.

| Situation réelle | Présentation et prochaine étape |
| --- | --- |
| Ancienne triade sans dossier individuel de résidence | Recruter, affecter ou mettre en réserve depuis les commandes natives du briefing, selon son état |
| Blessé ou disparu | Conserver le parcours V28 : rapatriement de 60 marques, puis soins distincts de 20 marques à confirmer aux postes |
| Résident soigné et mis en réserve | Expliquer l’absence de quartier personnel et proposer « Préparer son quartier de départ » |
| Réaménagement planifié ou financé | Rejoindre la destination des travaux pour réserver les fournitures ou confirmer l’installation |
| Quartier sur une autre coque possédée | Rejoindre cette coque ou préparer le transfert au quai ; la navigation ne choisit pas le navire |
| Quartier au Clan Ship | Expliquer qu’une affectation et une installation personnelles restent nécessaires pour le départ concerné |
| Alcôve personnelle déjà équipée, inscription de terrain absente | Proposer « Inscrire depuis l’alcôve équipée » via `registerInstalledExpeditionCrew`, sans repayer l’installation |
| Acolyte ou membre du clan encore non recruté | Rejoindre son véritable dossier de recrutement, pas une inscription de terrain prématurée |
| Accord suspendu | Reprendre l’accord au quai selon les règles de résidence |
| Résident embarquable | Afficher « Prêt pour la triade » et conserver « Gérer au quai » pour la gestion de l’accord |
| Mission engagée, alliance indépendante, départ historique ou registre incompatible | Afficher le refus réel ; ne pas proposer une affectation susceptible de le contourner |

Lors d’un transfert, `refit.host` détermine la destination avant l’ancienne affectation. Un réaménagement déjà financé conserve son prix réservé ; sa confirmation ne le débite pas une seconde fois. Le montant vient de la définition existante du compagnon : 20 marques pour l’installation de Ka’rhek dans le scénario de QA.

## 3. Briefing, fiche et compatibilité

[`InsertionPlanPanel`](../../app/game/InsertionPlanPanel.tsx) utilise `offer.ready` et `offer.reason` pour les choix des deux partenaires. Une récupération médicale seule ne rend pas sélectionnable un réserviste dont le quartier reste à préparer. Les boutons directs suivent `offer.legacy` ; le cas d’une alcôve déjà payée suit `canRegisterInstalled`. Les autres actions passent par le guidage `onPrepare(id, expectedShipId)`. Les soins conservent leur callback et leur coût affiché au poste.

La [fiche de résidence](../../app/game/CompanionResidencePanel.tsx) montre la même coque de départ, le même motif et la prochaine installation. Son bouton de déplacement entre salles n’apparaît que si la destination appartient au même hôte. Une fiche ouverte dans le Clan Ship ou sur une autre coque ne peut pas employer ce raccourci pour changer de navire.

Le pont personnel reçoit aussi les blocages de focus, de transfert/récupération d’archive et de sauvegarde occupée déjà transmis au Clan Ship. La fiche ne présente ainsi plus ses commandes comme disponibles pendant que la session les refuse. Le briefing rend sa disponibilité depuis l’état React ; ses callbacks vérifient en plus les refs courantes au clic, notamment le verrou synchrone de sauvegarde.

La compatibilité suit le contrôle natif d’embarquement :

- Les rosters anciens v1/v2 gardent leur affectation après les soins. Aucun quartier payant n’est ajouté aux anciennes triades qui peuvent déjà embarquer.
- La mise en réserve d’un partenaire legacy blessé ou disparu conserve son état médical et son solde. Elle n’est pas assimilée à un traitement.
- Une ancienne triade ayant planifié puis annulé son premier réaménagement peut conserver son droit d’embarquer si `expeditionBoardingIssue` l’accepte. La présence d’un dossier de résidence ne suffit pas à lui imposer un nouveau paiement. Ses commandes de gestion passent néanmoins désormais par le quai.
- Une alcôve d’acolyte ou de membre du clan déjà installée peut être inscrite au roster par le hook existant, sans recréation de l’alcôve ni modification du prix payé.
- Les accords indépendants, les restrictions historiques et les conditions propres aux recrues restent opposables. Une interface de préparation ne les transforme pas en simple absence d’affectation.

La V29 n’ajoute aucun champ de sauvegarde, sidecar, monnaie, XP, rang ou équipement. Les sources de ces contrats restent [`planetInsertion.ts`](../../app/game/systems/planetInsertion.ts) et [`companionResidence.ts`](../../app/game/systems/companionResidence.ts).

## 4. Atteindre les vrais contrôles d’amarrage

La revue de session a identifié une seconde impasse : renvoyer vers le pont avec un message d’amarrage ou de désamarrage ne donnait pas nécessairement accès à la commande suivante. `commitClanShipAction` exige l’écran `clan-ship`, et les commandes se trouvent dans [`ClanShipHub`](../../app/game/ClanShipHub.tsx). Le sas de mission du vaisseau personnel n’effectue pas ces manœuvres.

`visitCompanionDestinationV29`, dans [`GameClient`](../../app/game/GameClient.tsx), choisit désormais l’écran qui expose le prochain contrôle réel :

| Destination demandée et état courant | Écran rejoint et action encore à confirmer |
| --- | --- |
| Service du clan, en vol libre | Liaison du Clan Ship : « Approcher le Clan Ship », puis « Amarrer le vaisseau », puis « Entrer dans le Clan Ship » |
| Service du clan, en approche | Liaison du Clan Ship : terminer l’amarrage puis embarquer |
| Service du clan, déjà amarré | Liaison du Clan Ship : confirmer l’embarquement |
| Quai personnel de la coque sélectionnée, pas encore amarrée | Liaison du Clan Ship : approche ou fin d’amarrage, puis retour au pont et registre au sas |
| Poste personnel de la coque sélectionnée, joueur à bord du clan | Hangar du Clan Ship : « Rejoindre mon vaisseau » ; l’amarrage reste conservé |
| Autre coque, en approche | Liaison du Clan Ship : « Annuler l’approche » avant de choisir la coque |
| Autre coque, déjà amarré | Liaison du Clan Ship : « Désamarrer » avant de choisir la coque |
| Autre coque, joueur à bord du clan | Rejoindre le hangar, retourner au vaisseau personnel, rouvrir la liaison puis désamarrer |
| Autre coque, en vol libre | Console de flotte : choisir le navire possédé demandé |
| Poste personnel sur la coque actuelle, sans manœuvre préalable requise | Pont personnel ; rejoindre physiquement la salle indiquée |

Les commandes `approach`, `dock`, `board`, `cancel-approach`, `return-to-personal` et `undock` restent celles du [réducteur d’amarrage](../../app/game/systems/clanShipDocking.ts). Leur confirmation passe par le writer habituel. Le guidage ne les exécute pas, ne change pas la position du joueur et ne sélectionne pas une coque. La sélection demeure interdite pendant l’approche et toute l’escale.

La navigation utilise `go(destination, message)`. Son refus en présence d’un rite à confirmer et son retour physique vers le Berceau enfoui restent prioritaires. Le message d’étape accompagne uniquement une navigation admise.

## 5. Gardes de session et écriture confirmée

`companionBriefingActiveV29` centralise l’autorisation des commandes de préparation. Avant tout réducteur, le callback relit le propriétaire courant, la session vivante, l’écran de briefing, le focus, les réglages, les archives et l’accès au clan. Il refuse aussi les commandes pendant :

- une sauvegarde occupée ou une opération synchrone déjà engagée ;
- un atelier de trophée, un résultat de chasse ou un règlement terminal en attente ;
- une chasse active ou suspendue, une arrivée planétaire ou son exécution ;
- une décision temporelle de route ou de progression en attente ;
- un rite non confirmé ou une expédition au Berceau active/suspendue pour les mutations de roster.

La variante réservée à la navigation laisse `go` traiter les deux derniers cas de déplacement selon ses propres règles. Elle ne leur accorde aucun droit d’écriture.

Chaque clic recalcule l’offre depuis `saveRef.current` et la flotte réelle. Une coque devenue différente de celle affichée rafraîchit la sélection puis refuse l’affectation ou le guidage périmé. La mise en réserve compare l’affectation attendue à celle du membre. Un registre futur, endommagé ou appartenant à une autre campagne ne peut pas atteindre un ancien réducteur par un handler périmé.

Les recrutements, affectations et réserves admis passent par `persistSocialProgress` et le [writer de campagne](../../app/game/save.ts). Les changements de résidence et les paiements continuent d’utiliser `commitCompanionResidence`, avec les gardes V28, l’observation physique, le propriétaire et la révision attendue. Une confirmation de succès est publiée après confirmation de l’écriture.

Si le stockage rejette ou perd l’écriture, l’état en mémoire ne devient pas artificiellement confirmé. Si l’écriture a eu lieu mais que sa relecture a échoué, l’essai exact reste réessayable : `pendingSocialWriteRef` peut être rapproché par le writer sans deuxième transaction. Le nouveau garde commun ne verrouille pas indéfiniment cette reprise.

## 6. Trois suites nouvelles, trente cas définis

| Suite | Cas | Contrats exercés |
| --- | ---: | --- |
| [Projection et réducteurs V29](../../tests/companion-departure-v29.test.mjs) | 11 | Anciennes triades, soin/réserve/réaménagement réels, coques, priorité du transfert, inscriptions déjà payées, recrutement, accords suspendus ou indépendants, historique et registres invalides |
| [Briefing et fiche V29](../../tests/companion-departure-view-v29.test.mjs) | 8 | Composants React en SSR et handlers, boutons légaux, réserve soignée, sélecteurs, même hôte, dossier réel, suspension et maintien des soins V28 |
| [Session et writer V29](../../tests/companion-departure-session-v29.test.mjs) | 11 | Callbacks exacts de `GameClient`, écritures natives, quota/perte/relecture, gardes, coque périmée, commandes réelles d’amarrage, navigation et registres incompatibles |
| **Ajout V29** | **30** | Inclus dans les 242 tests réussis du groupe complet |

Le [harness partagé de session](../../tests/helpers/companion-care-session-v28.mjs) extrait les déclarations de callbacks du vrai `GameClient` avec l’AST TypeScript et charge leurs imports de production. Il fournit le contexte de session, les setters et le stockage contrôlé ; les réducteurs et le writer restent natifs. Le cas de reprise depuis la réserve appelle aussi `commitClanShipAction` sur l’écran effectivement proposé, afin de vérifier que la prochaine manœuvre est atteignable.

Les tests de composants vérifient le rendu SSR et les handlers contrôlés. Ils ne qualifient pas les pixels, le focus navigateur, l’hydratation, les commandes tactiles ou la manette. Le [workflow V27–V29](../../.github/workflows/yautja-companion-melee-kit-v27.yml) inclut les trois suites, leurs dépendances et la documentation V29.

## 7. Campagnes de QA synthétiques et import natif

Deux exports temporaires ont été préparés pour la recette, à partir de `defaultSave` et d’un stockage privé en mémoire. Le script [`qa-companion-departure-v29.mjs`](../../scripts/qa-companion-departure-v29.mjs) conserve cette construction dans le dépôt. Il exige un répertoire de sortie explicite ; les exports restent des données de test, à importer dans un emplacement vide du profil de QA.

Depuis la racine du dépôt :

```bash
node scripts/qa-companion-departure-v29.mjs /tmp/qa-companion-departure-v29
```

Le script a aussi été exécuté depuis un autre répertoire courant : génération réussie en 7,48 s, puis lecture des deux fichiers produits et validation par les deux parseurs natifs. Sans argument, il refuse de générer. Les propriétaires QA sont fixes et distincts, mais les horodatages natifs `updatedAt` et `exportedAt` varient : les empreintes des fichiers changent entre générations. Une variante déjà importée exige un nouveau profil de QA pour être réimportée ; le menu ne doit pas accepter un propriétaire en double.

La construction suit le cycle suivant : résultat de chasse contrôlé via `applyMissionResult` pour gagner les marques ; recrutement de Ka’rhek et Sa’keth ; affectation de Sa’keth ; amarrage et installation de Ka’rhek par les commandes de résidence ; liaison d’une sortie puis règlement d’un retour blessé par `settleExpeditionOutcome` et `settleCompanionResidenceMission` ; soins de 20 marques au poste médical ; mise en réserve. La variante de comparaison réalise ensuite un nouveau réaménagement payé et confirmé.

Chaque transition utilise `writeSaveWithStatus` puis `loadSaveWithStatus`. Le solde n’est pas accordé directement. Les résultats de chasse sont des entrées synthétiques pour les vrais réducteurs ; ils ne prouvent pas que ces chasses ont été jouées au clavier. Le point de départ est le chemin adulte legacy pris en charge par le jeu, sans réussite de nurserie ou cérémonie fabriquée.

| Variante temporaire | État final | Marques |
| --- | --- | ---: |
| Ka’rhek soigné puis en réserve | `ready`, affectation et installation vides, dossier de résidence conservé ; `quarter-required` dans l’offre V29 | 472 |
| Ka’rhek réinstallé | `ready`, affecté et installé sur le Vaisseau Predator classique ; embarquement accepté | 452 |

Les deux campagnes ont des propriétaires distincts, Sa’keth prêt sur la même coque, la chasse « Sang dans la canopée » rejouable et une reprise sur le pont en vol libre. Elles n’ont aucune chasse ou arrivée active. L’enveloppe provient de `exportSave` : `yautja-long-hunt.save-export`, export version 1, sauvegarde version 13.

`parseSaveImport` et le véritable [`prepareCampaignSlotImport`](../../app/game/systems/campaignSlots.ts) ont accepté ces deux exports. La préparation du menu, testée en lecture seule, annonce `export-save`, `deck`, aucune chasse suspendue et aucun avertissement. L’import complet et son activation dans le navigateur restent à vérifier.

## 8. Recette UI à exécuter

Utiliser un profil de QA et un emplacement vide. Les deux variantes peuvent occuper deux parties distinctes ; le menu protège les emplacements occupés et les propriétaires déjà importés.

1. Dans le [menu de campagne](../../app/game/CampaignMainMenu.tsx), choisir **Campagne → Importer une campagne JSON** et sélectionner la partie vide.
2. Charger l’export avec **Fichier JSON de campagne**, ou coller son contenu exact dans **Texte JSON de campagne** puis **Préparer le texte JSON**.
3. Vérifier le propriétaire et le nom de QA, **Export léger du jeu** et **Vaisseau personnel** comme lieu de reprise. Confirmer **Préparer l’import dans la partie N**, puis **Confirmer l’import dans la partie N**.
4. L’import archive sans activer : revenir à **Charger une partie**, sélectionner son checkpoint et **Confirmer le chargement**.
5. Depuis le pont, ouvrir **Accès rapide aux installations → Accès direct aux interfaces → NAVIGATION**, ou rejoindre le poste physique de navigation. Choisir **Oseris-IV → Sang dans la canopée → Préparer cette revisite**.
6. Choisir **Incursion du trio**. Avec la variante en réserve, vérifier le refus de sélection de Ka’rhek et le bouton **Préparer son quartier de départ**, sans faux bouton legacy d’affectation.
7. Cliquer le guidage. Vérifier qu’il ouvre la liaison du Clan Ship et n’écrit ni affectation ni paiement. Confirmer **Approcher le Clan Ship**, puis **Amarrer le vaisseau** avec les vrais contrôles.
8. Revenir au pont en conservant l’amarrage et rejoindre physiquement le registre du sas. Planifier, financer puis confirmer le quartier. Vérifier le débit natif de 20 marques pour Ka’rhek et la conservation du résultat après reprise.
9. Désamarrer par la liaison du Clan Ship, revenir au briefing et sélectionner Ka’rhek avec Sa’keth. Comparer avec la variante déjà réinstallée, qui doit être embarquable dès son premier briefing.
10. Compléter par un patient au clan et un patient sur une autre coque : vérifier embarquement, retour au hangar, annulation d’approche ou désamarrage avant sélection. Vérifier aussi un raccourci de fiche vers une salle du même hôte et l’absence de raccourci transcoque.

**Le parcours navigateur n’est pas validé.** Le menu Campagne de l’aperçu V28, build `1f96b132`, a été ouvert et inspecté dans le navigateur cloud. La tentative de sélection du JSON a échoué avec `DOM.setFileInputFiles timed out`, suivie de `The tab's renderer crashed`. Un rechargement a réaffiché le menu ; l’onglet a de nouveau signalé un crash au geste suivant. Aucune confirmation d’import n’a été effectuée. Cet incident de navigateur ne constitue ni une preuve de défaut du jeu, ni une validation des soins ou de la préparation V29. Les vérifications natives d’import restent distinctes de cette recette UI.

## 9. Qualification locale et intégration

Le [socle V28 documenté](soins-rapatriement-compagnons-v28.md#10-qualification-de-livraison) compte 212 tests dans 14 suites. Le groupe V29 complet a été exécuté : **242 tests réussis dans 17 suites, aucun échec ni test ignoré**, en 100,72 s. Les 30 nouveaux cas s’ajoutent au socle. Après l’ajout de l’exécution des véritables commandes d’amarrage dans le harness, les deux suites de session V28/V29 ont été rejouées : **20/20 réussis**, en 21,96 s.

Environnement : Node **24.22.3**, TypeScript **5.9.3** et dépendances verrouillées du dépôt ; le workflow utilise Node 22.

| Contrôle sur la révision V29 finale | Résultat |
| --- | --- |
| Groupe complet : 17 suites | **242/242 réussis**, aucun échec ni test ignoré |
| Sessions finales avec les commandes réelles d’amarrage | **20/20 réussis** |
| Next `typegen` | **Réussi** |
| TypeScript strict sur le projet complet | **Réussi**, heap Node limité à 4 Gio |
| ESLint des fichiers concernés, sans avertissement | **26 fichiers réussis** : 25 fichiers du lot principal et générateur QA vérifié séparément |
| Workflow : syntaxe et chemins | **17 suites présentes et uniques** ; syntaxe JavaScript des suites et du harness valide |
| Actions GitHub sur le SHA publié | Statut distant à lire dans les contrôles de la PR ; une file d’attente ne vaut pas réussite |
| Build et déploiement de l’aperçu V29 | Statut du SHA publié à vérifier dans Vercel ; le build V28 ne couvre pas V29 |
| Parcours UI décrit ci-dessus | **Non validé**, navigateur interrompu pendant la tentative d’import |
| Générateur QA, syntaxe et validation des exports produits | **Réussis** ; deux exports relus et acceptés par les parseurs natifs |

Deux essais du lint global en un seul processus ont été terminés par un signal `-9`. Le workflow isole maintenant `GameClient` et `HuntCanvas` dans des processus distincts, puis vérifie les autres fichiers avec les mêmes règles et `--max-warnings=0`. Cette exécution séparée a terminé sans erreur ; aucune règle n’a été désactivée.

La PR #285 reste en brouillon. Les travaux de mentorat et d’exercices de #269, ainsi que les pièces, la durabilité et la réparation de #279, ne sont pas déclarés intégrés à cette tranche. Leurs gardes et réservations devront être réconciliés avant fusion. La préparation V29 réutilise la résidence et ses contrôles existants ; elle ne crée pas de réservation de formation parallèle.

Les documents V27 et V28 conservent leurs preuves et leurs limites historiques. La présente tranche décrit le nouveau guidage et sa qualification propre, sans leur attribuer rétroactivement une recette navigateur ni une publication.
