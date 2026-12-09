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

Ce document décrit le contrat et la recette du lot en cours. **La validation
consolidée et la publication restent à confirmer** dans la dernière section.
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
| Raccord aux callbacks et à la sauvegarde de campagne | [`GameClient.tsx`](../../app/game/GameClient.tsx) |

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

Ses scénarios attendus sont :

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
ce panneau. Les transitions de navigation et de sortie de GameClient demandent
leurs propres contrôles. Les captures d’écran permettent une inspection du
rendu observé ; le chargement du sprite seul ne vaut pas validation artistique.

## Livrables de recette attendus

Le répertoire de sortie neuf choisi pour la recette doit contenir :

- `played-checkpoints.json` : prérequis déclarés, gestes préparatoires et
  états réellement écrits avant chaque scénario navigateur ;
- `browser-receipts.json` : commandes tentées, confirmation ou réconciliation,
  sauvegarde finale et primaire relu pour chaque scénario ;
- `report.json` : résolution, résultat, contrôles, erreurs, ressources absentes,
  empreintes des sources, du bundle et des ressources natives demandées ;
- Les captures brutes de la prise au filet, de l’attente, du refus et de la
  reprise, de la sélection en stase, de la recapture, du retour et de l’attente
  sur mobile.

Les journaux Node, les vérifications statiques et l’inspection visuelle doivent
être consignés séparément. Les empreintes doivent correspondre à l’arbre
exécuté. Une évolution du code après la recette demande une nouvelle preuve
appropriée ; les répertoires de preuves historiques restent intacts.

## Validation au 9 décembre 2026 — provisoire

Un premier lancement du test de campagne s’est interrompu sans verdict par
scénario, dans un contexte de contraintes de ressources. Il est conservé comme
limite d’exécution, et ne compte pas comme un résultat de comportement.

Le rejeu isolé a ensuite obtenu **10 tests de campagne réussis sur 10** avec :

```sh
node --experimental-strip-types --test --test-reporter=tap --test-concurrency=1 tests/reserve-hunt-intake-campaign-v1.test.mjs
```

Le journal provisoire est
`/tmp/reserve-intake-campaign-tests-replay-20261209.log`. Ce résultat précède
l’ajout du cas explicite de propriétaire `createdAt: "not-a-date"`, dont tous
les champs de provenance sont rebouclés avant le refus. Ce dernier contrôle
doit figurer dans le rejeu final.

La première tentative de recette navigateur s’est arrêtée au bundling de deux
URLs CSS natives. La recette conserve désormais les URLs `/game/*` externes
au bundle ; les ressources suivies correspondantes ont été matérialisées.
Une tentative ultérieure a joué la traque, sa reprise, le filet, la prise en
attente et le refus de quota, puis Chromium s’est arrêté avec « Target crashed »
au clic de reprise. Cette exécution reste une preuve incomplète. Le lancement
est aligné sur la sélection de `/dev/shm` de la recette habitat ; le prochain
rapport doit consigner la version effective du navigateur et son mode de
mémoire partagée. La cause de l’arrêt reste à diagnostiquer.
**Le résultat navigateur final, les contrôles de navigation, la consolidation
statique et la revue des captures restent en attente.** Le responsable du lot
remplacera cette section provisoire par les journaux, résultats et empreintes
du code finalement retenu. Aucun état de publication n’est déduit de ces
résultats intermédiaires.
