# Réserve — admission d’une capture vivante V1

## Périmètre et état du lot

Ce raccord du 9 décembre 2026 concerne **une espèce et une source** : un
Cryostalker capturé vivant sur Nivalis-K dans Endgame, puis admis dans les
caissons de la Réserve gérée. Son identité accompagne son déploiement, son
retour et ses éventuelles recaptures.

La capture source se joue dans l’affrontement à signaux déjà utilisé par
Endgame : le joueur répond aux postures de la cible, ouvre une fenêtre pour
le filet, puis confirme son embarquement vivant. Le départ versionné est
proposé depuis l’origine Nivalis-K ou depuis la piste `ice-cryostalker` ouverte
par une chasse antérieure. Il ne constitue pas une nouvelle chasse libre avec
déplacement continu sur Nivalis-K. La chasse ultérieure dans la Réserve emploie,
elle, son terrain physique, ses commandes et ses règles d’habitat.

Ce raccord est proposé dans la [PR #300](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/300),
vers `integration/all-prs-prosthetics-20261208`. Ce document décrit son contrat,
les preuves locales du 9 décembre 2026 après le correctif du duel sur
`4fb4b96c`, ainsi que les résultats CI initiaux observés sur `9c9a8da9`.
Les [contrôles de la PR](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/300/checks)
donnent l’état du dernier commit ; les résultats datés ci-dessous ne valent
pas annonce de fusion ou de publication sur `main`.
L’[audit des captures entre modes](reserve-hunt-intake-audit-20261209.md)
reste le constat historique du raccord absent avant ce travail ; ses preuves
et son état de référence ne sont pas réécrits.

## Parcours et identité

1. Le départ `capture-start` pour `cryostalker`, ou `hunt-capture` pour
   `ice-cryostalker`, porte explicitement `intakeRules: "reserve-v1"`.
2. Le registre source délivre une identité
   `capture:endgame:<propriétaire>:<séquence>`. Les gestes acceptés sont
   conservés et rejoués depuis l’état initial réel de la rencontre.
3. La confirmation au filet crée un reçu `pending`, avec l’issue `captured`.
   L’individu attend à bord ; la capture Endgame active est terminée.
4. La commande Réserve `admit-capture` porte cette identité, la révision source,
   la révision Réserve attendue, le propriétaire et un identifiant de commande.
5. Une même écriture ferme le reçu source et ajoute l’individu en stase avec
   la provenance `endgame-capture`. Cette provenance conserve le reçu complet.
6. La sélection au manifeste puis le lancement donnent le statut `deployed`
   au même individu. Un retour avec capture le remet en `stasis`, conserve sa
   provenance et augmente son compteur de recaptures.

Le profil Réserve est `nivalis-cryostalker`, présenté comme « Cryostalker de
Nivalis-K · prise … ». Il utilise `/game/sprites/cryostalker.webp`, son propre
profil de combat et une nacelle lourde. Il est hors marché et exclu des
acquisitions de faune native Réserve. Le profil nommé Griffe d’ardoise
(`cryo-slate`) conserve son rôle distinct.

Les listes historiques `endgameV213.hold`, `reserve` et `wildReserve` gardent
leurs anciennes significations. Deux anciennes chaînes `cryostalker` dans
la soute restent deux entrées historiques ; elles ne produisent aucun reçu
individuel ni admission nouvelle. Une capture jouée sous les règles V1 ne
crée pas, en plus de son reçu, une occurrence dans `hold`.

## Attente et consommation permanente

`endgameV213.captureIntakeV1` conserve une seule tentative `active` ou une
seule prise `pending`. Ces deux états sont exclusifs. Une prise en attente
doit être admise avant le départ d’une autre capture versionnée.

Deux compteurs restent dans la sauvegarde :

- `issuedSequence` : dernière identité délivrée ;
- `closedThrough` : toutes les tentatives jusqu’à cette séquence sont
  définitivement closes, qu’elles aient été admises, perdues ou abandonnées.

Une perte ou une libération ferme donc sa séquence sans individu disponible.
La séquence suivante reçoit une nouvelle identité. Le reçu d’un captif admis
reste attaché à sa provenance Réserve ; sa consommation ne dépend pas de la
présence d’un ancien rapport de chasse.

La capacité reste de seize individus disponibles ou déployés. Lorsque les
caissons sont pleins, la carte indique que la prise attend à bord et refuse
l’admission. Après un retour qui libère une place, puis l’archivage du bilan,
le même reçu peut être admis. Une rencontre source en cours ou une sortie
Réserve non archivée suspend également le transfert.

Les rapports et les captifs morts ou échappés sont conservés dans des listes
bornées. Leur élagage après archivage ne réduit jamais les compteurs source.
La recette de campagne joue trente-trois sorties pour vérifier que la première
identité reste consommée lorsque son rapport et sa ligne de captif ont quitté
ces listes.

## Transaction et reprise de sauvegarde

L’admission exige la cohérence des deux registres. Les normaliseurs contrôlent
le propriétaire, l’identité, l’origine, la méthode de capture, les gestes
rejoués et les révisions. Une dernière admission doit correspondre au captif
effectivement ajouté et à sa fermeture source. Le writer rejoue la transition
Endgame et la commande Réserve ; les deux moitiés d’un transfert ne peuvent
être écrites séparément.

Une preuve présente mais invalide est repérée **avant** une normalisation
qui pourrait l’omettre. Le refus porte `protectedReserveCaptureIntakeV1`.
Cette protection conserve la proposition refusée pour inspection et empêche
le chargement automatique d’une ancienne copie de secours qui rétablirait
un reçu déjà consommé. Les versions futures, les propriétaires invalides,
les transcriptions impossibles et les incohérences d’identité sont refusés.

L’interface retient la commande complète lorsque son écriture n’est pas
confirmée. Son bouton de reprise soumet cette même commande. Le chemin de
persistance distingue deux situations :

- Si le primaire n’a pas changé, la réconciliation autorise un nouvel essai
  de la proposition retenue.
- Si le primaire contient déjà exactement la proposition tentée, malgré un
  échec de lecture de confirmation, la réconciliation confirme cette écriture
  sans produire une seconde admission.

Les autres commandes du panneau sont suspendues pendant cette attente.
La protection contre un autre onglet et la cohérence des révisions restent
celles du writer canonique. Les contrôles d’import établissent la cohérence
locale des données et le rejeu des gestes ; ils ne constituent pas une
attestation cryptographique de l’historique d’un fichier modifié hors du jeu.

## Points d’intégration

| Responsabilité | Modules |
| --- | --- |
| Identité, transcript et compteurs source | [`endgameCaptureIntakeV1.ts`](../../app/game/systems/endgameCaptureIntakeV1.ts) |
| Rencontre Endgame et consommation du reçu | [`endgameV213.ts`](../../app/game/systems/endgameV213.ts) |
| Contexte de campagne et succession source | [`endgameCampaignV213.ts`](../../app/game/systems/endgameCampaignV213.ts) |
| Cohérence entre source et stase, lecture de l’attente | [`reserveHuntIntakeV1.ts`](../../app/game/systems/reserveHuntIntakeV1.ts) |
| Admission, manifeste, règlement et archivage | [`reserveHuntV1.ts`](../../app/game/systems/reserveHuntV1.ts) |
| Profil hors marché et comportement de combat | [`reserveHuntCatalogueV1.ts`](../../app/game/systems/reserveHuntCatalogueV1.ts), [`reserveHuntTacticsV1.ts`](../../app/game/systems/reserveHuntTacticsV1.ts) |
| Inspection, écriture et réconciliation | [`save.ts`](../../app/game/save.ts) |
| Affichage et commande retenue | [`EndgamePanelV213.tsx`](../../app/game/EndgamePanelV213.tsx), [`ReserveHuntIntakePanelV1.tsx`](../../app/game/ReserveHuntIntakePanelV1.tsx), [`ReserveHuntCommandV1.tsx`](../../app/game/ReserveHuntCommandV1.tsx) |
| Sprite et filet de la rencontre | [`EarthDuelSceneV208.tsx`](../../app/game/EarthDuelSceneV208.tsx) |
| Raccord aux callbacks, sauvegarde de campagne et navigation pendant une reprise | [`GameClient.tsx`](../../app/game/GameClient.tsx), [`ClanChroniclePanel.tsx`](../../app/game/ClanChroniclePanel.tsx) |

## Construction des preuves

Le [helper de campagne](../../tests/helpers/reserve-intake-campaign-v1.mjs)
déclare ses prérequis initiaux : rang Elder, honneur, solde, deux réussites
antérieures sur `ice-cryostalker` et prospection Réserve archivée. Ces
prérequis sont une fixture et ne valent pas preuve d’une progression complète
depuis une nouvelle partie.

La fondation du clan est obtenue par ses vrais reducers, avec ce contexte
initial déclaré. L’acquisition du vaisseau V161 est ensuite réellement jouée :
déplacements au chantier, inspections, manipulation du sas, rapport, remise
des droits et entrée à bord. Chaque geste après l’état initial est écrit par
le writer et rouvert par le parseur. La Réserve reçoit ensuite **aucun contexte
de vaisseau fourni par le test** : elle dérive son accès du reçu d’acquisition.
Le contexte Endgame est dérivé de la sauvegarde à chaque geste.

Le [test de campagne](../../tests/reserve-hunt-intake-campaign-v1.test.mjs)
couvre le parcours complet, les anciennes prises, le quota, le readback perdu,
les demi-admissions, la capacité pleine, la perte et la libération, les preuves
invalides, la concurrence entre onglets et l’élagage. La sortie avec recapture
utilise les règles `habitat-v4` et les vraies entrées de simulation. Les sorties
qui vérifient l’élagage emploient explicitement le contrat de terrain historique,
avec dépose puis extraction réelles.

La [recette navigateur](../../scripts/qa-reserve-intake-browser.mjs) monte la
[fixture de composants](../../tests/browser/reserve-intake-v1.fixture.tsx)
avec les composants de production, le writer et la réconciliation canoniques.
Elle démarre d’un checkpoint joué, après l’acquisition du vaisseau. Elle
n’exécute pas cette acquisition dans le navigateur et ne monte pas GameClient.

La recette finale exécute trois scénarios :

- Sur grand écran : départ de capture, gestes au clavier d’après les signaux
  visibles, rechargement pendant la traque, filet, prise en attente, refus de
  quota, reprise de la commande identique, sélection, déploiement, recapture
  physique, retour et archivage du même individu.
- Sur mobile : seize places obtenues par les commandes d’achat et de convoi,
  prise source jouée, raison d’attente visible, admission suspendue et même
  reçu après rechargement.
- Sur grand écran : primaire écrit mais readback indisponible, puis
  confirmation du même primaire par le bouton de reprise, sans autre écriture.

Le pilote automatique du terrain lit la sauvegarde complète pour connaître
la scène et la position des proies, y compris hors perception du chasseur.
Il ajuste uniquement un clone privé à partir des coordonnées affichées, puis
envoie de vraies touches. Aucune position, santé, issue ou règle n’est injectée
dans la simulation vivante. Cette recette prouve les entrées, la simulation,
la persistance et la continuité d’identité ; elle ne qualifie pas la découverte
des pistes par un joueur ni les règles de perception des cibles.

Le changement de panneau est propre à la fixture. Un rechargement y revient
au panneau Endgame ; le dernier rechargement vérifie donc les données depuis
ce panneau. Les [tests de navigation](../../tests/reserve-hunt-routing-v1.test.mjs)
et de [persistance sociale](../../tests/save-social-reconciliation.test.mjs)
exécutent séparément les vraies déclarations de GameClient, extraites de son
code. Ils contrôlent notamment le blocage de navigation pendant une écriture
de capture en attente, le maintien de la commande après plusieurs refus de
quota, sa réconciliation après perte du readback et la reprise des actions
après confirmation. Leur rejeu ne constitue pas un montage navigateur de
l’application entière.

La [revue des sept captures](reserve-hunt-live-capture-v1-evidence/visual-review.md)
ne relève pas de défaut visuel bloquant dans les états montrés. Elle conserve
une limite précise : la capture de sélection en stase montre seulement le
haut de la carte du captif ; le défilement et sa sélection sont établis par
le parcours exécuté. La capture de terrain montre le Cryostalker dans sa cage
avant l’ouverture de la pause, avec un recouvrement partiel par le chasseur
dans la pose conservée. Le compteur de stase et le message de capture restent
lisibles. Cette inspection technique du rendu ne vaut pas approbation
artistique des acteurs, du décor ou de leurs animations.

## Preuves conservées

Le [dossier du lot](reserve-hunt-live-capture-v1-evidence/README.md) regroupe
les fichiers bruts et leurs limites d’exécution. Les preuves navigateur sont
issues du rejeu après correction du duel, dans le répertoire neuf
`/tmp/reserve-intake-post-lint-20261209/browser`.

| Preuve | Contenu |
| --- | --- |
| [Checkpoints joués](reserve-hunt-live-capture-v1-evidence/browser/played-checkpoints.json) | Prérequis déclarés, gestes préparatoires et états écrits avant chaque scénario navigateur. |
| [Reçus navigateur](reserve-hunt-live-capture-v1-evidence/browser/browser-receipts.json) | Commandes tentées, confirmation ou réconciliation, sauvegardes finales et primaires relus. |
| [Rapport navigateur](reserve-hunt-live-capture-v1-evidence/browser/report.json) | Résolutions, 25 contrôles, erreurs, ressources absentes et empreintes des sources, du bundle et des ressources demandées. |
| [Revue visuelle](reserve-hunt-live-capture-v1-evidence/visual-review.md) | Inspection indépendante des sept PNG bruts, liens vers chaque vue et limites du cadrage. |
| [Provenance du code](reserve-hunt-live-capture-v1-evidence/source-provenance.json) | Correspondance des commits et arbres locaux/distants, empreintes des fichiers modifiés et manifeste des contrôles. |

Les journaux Node, les interruptions des vérifications statiques locales et
le contrôle TypeScript CI restent séparés. Les empreintes identifient le code
exécuté ; les modifications documentaires ultérieures ne changent pas ce
périmètre. Une évolution des sources demande une nouvelle preuve appropriée.
Les répertoires de preuves historiques restent intacts.

## Résultats observés le 9 décembre 2026

Le navigateur après correction du duel correspond à cet état de code :

| Référence | Identifiant |
| --- | --- |
| Commit local | `42b86b0c568aa22e7248342819212681cac79e11` |
| Commit distant équivalent | `4fb4b96c6ac7346aa8356d2ce59de3591855e98e` |
| Arbre commun | `6049a4dbed9edbb5aaadd2de4c736303a4f19da5` |
| Base de comparaison | `421688b0a9f614d7d25589a84ac86c98ffd0bbea` |

La [provenance structurée](reserve-hunt-live-capture-v1-evidence/source-provenance.json)
conserve également l’état du premier passage Node : commit local `74a14edf`,
équivalent distant `78b1a18c`. Le rejeu des deux harnais, la comparaison avec
la base et le premier navigateur complet correspondent à `f6e8a1a2`,
équivalent distant `9c9a8da9`. La correction de ces deux harnais et leur ajout
au lint n’ont modifié aucun fichier `app/**`. Le correctif ultérieur du duel
modifie seulement `EndgamePanelV213.tsx` dans le code de production : sa
fonction de rendu devient un composant React, sans changement des règles
ou des commandes.

| Contrôle | Résultat observé | Preuve |
| --- | --- | --- |
| Première sélection Node, 39 fichiers | **386 réussites sur 397** ; 11 `ReferenceError` dans deux harnais GameClient. Le passage global est en échec. | [Journal](reserve-hunt-live-capture-v1-evidence/node-tests-first-pass.log), [manifeste](reserve-hunt-live-capture-v1-evidence/verification-first-pass.json) |
| Campagne de capture vivante dans ce passage | **10/10 réussis**, y compris le lot de preuves invalides contenant le propriétaire `createdAt: "not-a-date"` avec identité et provenance rebouclées. | [Journal](reserve-hunt-live-capture-v1-evidence/node-tests-first-pass.log), [cas exécutés](../../tests/reserve-hunt-intake-campaign-v1.test.mjs) |
| Deux harnais GameClient corrigés | **32/32 réussis**, dont trois nouveaux cas ; assertions historiques conservées. | [Rejeu ciblé](reserve-hunt-live-capture-v1-evidence/node-harness-replay.log) |
| Comparaison avec la base | **33 scénarios, 12 027 états et 11 984 ticks conformes**. | [Rapport](reserve-hunt-live-capture-v1-evidence/legacy-comparison.json), [journal](reserve-hunt-live-capture-v1-evidence/legacy-comparison.log) |
| Rejeu local après correction du duel sur `4fb4b96c` | **23/23 tests SSR, culture et règles associées réussis**. | [Journal](reserve-hunt-live-capture-v1-evidence/node-duel-component-replay.log) |
| ESLint ciblé après correction du duel | **Réussi** sur `EndgamePanelV213.tsx`, sans diagnostic. | [Journal](reserve-hunt-live-capture-v1-evidence/eslint-duel-component-replay.log) |
| Recette navigateur après correction du duel sur `4fb4b96c` | **25/25 contrôles**, trois scénarios, zéro exception de page et zéro ressource demandée manquante. | [Rapport](reserve-hunt-live-capture-v1-evidence/browser/report.json), [journal](reserve-hunt-live-capture-v1-evidence/intake-browser.log) |
| ESLint local consolidé, 57 fichiers | **Sans verdict** : mémoire V8 épuisée avant diagnostic ESLint, retour `-6` / `SIGABRT`. | [Journal](reserve-hunt-live-capture-v1-evidence/eslint-oom.log), [résultat du processus](reserve-hunt-live-capture-v1-evidence/eslint-oom-result.json) |
| TypeScript local, graphe avec GameClient | **Sans verdict** : processus interrompu, retour 137 avant diagnostic. | [Journal](reserve-hunt-live-capture-v1-evidence/typecheck-gameclient-interrupted.log) |
| TypeScript local, graphe borné Réserve/Endgame | **Sans verdict** : processus interrompu, retour 137 avant diagnostic. | [Journal](reserve-hunt-live-capture-v1-evidence/typecheck-reserve-interrupted.log) |
| Sélection Node CI initiale sur `9c9a8da9` | **400/400 réussis**, aucun échec, aucune annulation et aucun test sauté. | [Journal CI conservé](reserve-hunt-live-capture-v1-evidence/ci-initial-reserve.log) |
| Graphe TypeScript global CI sur `9c9a8da9` | **Réussi**, job `148353903204` du run `48318378407`. | [Journal CI conservé](reserve-hunt-live-capture-v1-evidence/ci-initial-typecheck.log), [job exécuté](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48318378407/job/148353903204) |
| Quatre recettes navigateur CI initiales sur `9c9a8da9` | **Réussies** : hybride, continuation, habitat et capture vivante. | [Journal CI conservé](reserve-hunt-live-capture-v1-evidence/ci-initial-reserve.log) |
| ESLint CI initial sur `9c9a8da9` | **Échec diagnostiqué** : quatre erreurs `react-hooks/refs` dans la fonction de rendu du duel d’`EndgamePanelV213`, qui capture le verrou conservé dans une ref. | [Journal CI conservé](reserve-hunt-live-capture-v1-evidence/ci-initial-reserve.log), [run initial](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48318378407) |

Il n’y a pas eu de nouveau passage local consolidé de 400 tests après la
correction des harnais. Les 32 réussites du rejeu ciblé restent rattachées à
leur propre exécution. La CI initiale sur `9c9a8da9` a effectivement réussi
les 400 tests, le graphe TypeScript complet et les quatre recettes navigateur ;
ses quatre diagnostics lint ont toutefois fait échouer le job Réserve.
Le lint ciblé, les 23 tests et le navigateur rejoués après extraction du duel
ne remplacent pas une validation CI consolidée d’un nouveau commit. Les
ajustements ultérieurs des harnais qui extraient les callbacks de GameClient
restent des changements de tests, suivis par leurs contrôles propres.
Les résultats du dernier commit sont consultables dans les
[contrôles de la PR #300](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/300/checks) ;
le [run initial](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48318378407)
identifie les résultats distants datés ci-dessus. Aucun résultat de ce premier
run n’est présenté comme verdict CI du dernier head.

### Conditions du rejeu navigateur après correction du duel

L’exécution s’est déroulée de **15 h 09 min 43 s à 15 h 10 min 26 s, heure de
Paris** (14:09:43 à 14:10:26 UTC), avec **Chromium 158.0.8127.0** et le mode
de mémoire partagée **`dev-shm`**. Les résolutions étaient 1440 × 900 et
390 × 844. Les **866 empreintes de sources** et **80 empreintes de ressources
natives demandées** sont restées identiques pendant la recette. Ces détails
et les empreintes des deux bundles figurent dans son [rapport brut](reserve-hunt-live-capture-v1-evidence/browser/report.json).

Ces images et ce rapport sont strictement rattachés à l’exécution datée sur
`4fb4b96c`, qui inclut le correctif du rendu Endgame. Le passage précédent,
de 13:58:36 à 13:59:25 UTC sur `9c9a8da9`, reste consultable par son
[rapport](reserve-hunt-live-capture-v1-evidence/diagnostics/browser-before-duel-component-report.json),
ses [reçus](reserve-hunt-live-capture-v1-evidence/diagnostics/browser-before-duel-component-receipts.json)
et son [journal](reserve-hunt-live-capture-v1-evidence/diagnostics/intake-browser-before-duel-component.log).
Le succès de ce passage précédent n’est pas utilisé pour attribuer un résultat
au code corrigé : celui-ci possède le rejeu distinct décrit ici.

### Tentatives diagnostiques conservées

Le premier lancement isolé du test de campagne s’était interrompu sans verdict
par scénario. Un rejeu préliminaire avait ensuite obtenu 10/10 avant l’ajout
du propriétaire invalide ; le passage Node documenté ci-dessus inclut cet
ajout. Le [journal de l’interruption](reserve-hunt-live-capture-v1-evidence/diagnostics/campaign-initial-interrupted.log)
reste une limite d’exécution.

La première tentative navigateur s’était arrêtée au bundling d’URLs CSS
natives. La recette conserve désormais les URLs `/game/*` externes au bundle
et sert les ressources suivies correspondantes. La [tentative 02](reserve-hunt-live-capture-v1-evidence/diagnostics/browser-attempt02-report.json)
a atteint sept contrôles avant `Target crashed` ; la cause de cet arrêt
n’est pas établie. La [tentative 03](reserve-hunt-live-capture-v1-evidence/diagnostics/browser-attempt03-report.json)
a révélé un défaut du pilote : le maintien prématuré de la touche partagée
`E` déclenchait le retour. Le pilote attend désormais l’indice contextuel
de capture avant cette touche. Les règles de jeu et les assertions n’ont
pas été assouplies. La recette complète suivante a réussi, puis le passage
de 13:58:36–13:59:25 UTC a conservé la vue du caisson sur le terrain avant
la pause et utilisé le helper SSR finalisé. Après le correctif du duel,
le rejeu de 14:09:43–14:10:26 UTC conserve ces mêmes contrôles et ce placement
de capture d’écran. Chaque rapport reste rattaché à ses propres sources.


## Raccords partagés finalisés

Le code des harnais et du workflow est figé au commit local `5c6d52d6db60bd320495e292922605d2bf692c57`, équivalent distant `982e47b62dd06abb9a5671a8f46663418b31ebdf`, arbre `463dfcf3aba642d99c24e8f19fd0f70d1851a3df`. Aucun runtime n’a changé après le correctif de duel ; les 866 empreintes et 80 ressources du navigateur Réserve correspondent toujours à ce code.

La configuration CI conserve la sélection Réserve de 39 fichiers et ajoute une étape séparée de **18 fichiers** couvrant les callbacks partagés de persistance et de navigation, soit **57 fichiers Node** au total. Le lint couvre **80 fichiers**. Les mêmes fonctions réelles sont extraites dans les harnais ; les assertions historiques restent présentes. Le [dossier de preuves](reserve-hunt-live-capture-v1-evidence/README.md#raccords-des-callbacks-partagés-et-limites-locales) détaille les reprises et les limites locales, dont deux workers interrompus et les dépendances anciennes raccordées.

Les recettes culture auxiliaires ne sont pas déclarées réussies : Endgame s’est arrêté après treize contrôles sur un rechargement mobile, et la recette du chef de clan a été interrompue avant rapport. La recette principale de capture Réserve conserve son résultat complet de 25/25. Le verdict CI du dernier commit appartient aux [contrôles de la PR #300](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/300/checks), séparément des résultats locaux datés ci-dessus.
