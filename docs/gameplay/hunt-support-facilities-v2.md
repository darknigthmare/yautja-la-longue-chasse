# Soutiens V2 — registre, volière et baie de reconnaissance

## État de la reprise du 8 décembre 2026

Ce chantier V2 a été récupéré avec ses six images et raccordé à la suite V3.
Le Clan Ship possède neuf salles, dont la volière et la baie de reconnaissance.
Le mobilier reste séparé des occupants ; leur présence suit le registre réel.
La mallette Wolf V3 utilise le poste de reconnaissance, avec son propre registre
de doses ; elle ne fusionne pas l’animal et les machines.

La [note de reprise V3](hunt-support-continuation-v3.md) décrit les raccords
`GameClient` / `HuntCanvas`, les corrections de reprise et la recette finale.
La [spécification lore](hunt-support-facilities-v2-lore.md) reste une référence
de conception : ses propositions supplémentaires ne sont pas toutes livrées.

## Contrat livré

`app/game/systems/huntSupportFacilitiesV2.ts` possède les réserves de campagne
des trois modèles d'éclaireurs. Le module est pur : il ne lit ni le stockage,
ni React, ni une scène, ni une horloge. Les fichiers de sauvegarde et le raccord
de chasse décident quand enregistrer le résultat de ses fonctions.

Les machines et l'animal sont dans deux registres séparés. Une machine conserve
ses PV, sa batterie et son stock ; l'animal conserve son identité, sa génération,
ses PV et son endurance. Une identité ailée est suivie à la fois pour le modèle
original disponible actuellement. Un remplacement payé après une disparition
crée une nouvelle identité ; il ne réanime pas l'ancienne.

Les installations, leur économie et leurs temps de service sont des choix de
*La Longue Chasse*. Ils ne sont pas présentés comme des procédures canoniques
du cinéma ou de *Predator: Hunting Grounds*.

| Installation | Salle | Identifiant de lieu | Modèles servis |
| --- | --- | --- | --- |
| Volière | `voliere` | `clan-ship:voliere` | `clan-wing-scout-original` |
| Baie de reconnaissance | `reconnaissance` | `clan-ship:reconnaissance` | `falconer-drone`, `witch-scout-drone-phg` |

Le service demande une observation fraîche du bon propriétaire, de la bonne
salle et du bon lieu : poste actif, accessible, sans pause, à **64 unités ou
moins**. Le calcul de cette proximité appartient à la scène réelle. Le moteur
ne fait pas confiance à une ancienne ouverture du panneau pour continuer un
service lorsque le personnage a quitté le poste.

## Coûts et déroulement

| Action | Marques de clan | Temps simulé au poste | Effet |
| --- | ---: | ---: | --- |
| Obtenir/remplacer Falconer | 24 | Immédiat | Machine neuve, 35 PV, batterie pleine. |
| Obtenir le stock Witch initial | 8 | Immédiat | Deux unités jetables. |
| Accueillir/remplacer l'animal original | 18 | Immédiat | Nouvelle identité, 55 PV, endurance pleine. |
| Réparer Falconer | Arrondi supérieur des PV manquants ÷ 5 | 8 s | Restaure les PV, conserve la batterie. |
| Recharger Falconer | 2 | 6 s | Restaure la batterie, conserve les PV. |
| Ravitaillement Witch | 4 | 2 s | Ajoute une unité ; capacité maximale de six. |
| Soigner l'animal récupéré | Arrondi supérieur des PV manquants ÷ 10 | 12 s | Restaure les PV, conserve l'endurance. |
| Faire reposer l'animal vivant | 0 | 20 s | Restaure l'endurance, conserve les PV. |
| Affecter/retirer un soutien | 0 | Immédiat | Prépare la prochaine sortie, sans changer ses réserves. |

Une seule opération de service est engagée à la fois. Son coût est payé au
démarrage, une fois ; le résultat n'est appliqué qu'à son terme. Le départ du
poste ou la pause suspend la progression. L'opération persiste et peut reprendre
plus tard au bon poste ; il n'existe pas de remboursement ou d'annulation dans
ce contrat. Une opération n'avance jamais pendant une chasse engagée.

`stepHuntSupportFacilityV2` accepte un delta de simulation et en consomme au plus
0,25 seconde par appel. Zéro, une valeur négative, non finie, une scène inactive
ou une observation hors du poste ne font rien. Un long intervalle hors ligne
ne termine pas les services. Le raccord doit conserver **un seul propriétaire
du temps de simulation** et ne doit pas interpréter un délai de l'interface
comme une preuve de fin du service.

Dans le raccord natif, `GameClient` borne chaque pas à 0,05 seconde et conserve
les fractions en mémoire avant confirmation périodique ou changement de
contexte. Une écriture refusée bloque ce brouillon et le panneau propose de
réessayer son enregistrement. La reprise de sauvegarde n’ouvre pas un nouveau
service et ne redébite pas son coût. La scène fournit une nouvelle observation
du poste à chaque commande ; le propriétaire recontrôle aussi focus, salle,
amarrage, pause et absence de chasse active ou suspendue.

## API des services

```ts
quoteHuntSupportFacilityV2(state, command, context, clanMarks)
applyHuntSupportFacilityV2(state, command, context, clanMarks)
stepHuntSupportFacilityV2(state, deltaSeconds, context)
```

La commande contient `type`, `kind` et `expectedRevision`. Le contexte contient
`ownerCreatedAt`, `roomId`, `kind` d'installation, `locationId`,
`ownerDistancePx`, `active`, `accessible`, `paused` et `unlockedKinds`.

`quote` renvoie coût, durée et refus sans mutation. `apply` renvoie le nouveau
registre **et** le nouveau solde `clanMarks` : le propriétaire de sauvegarde doit
commettre ces deux valeurs ensemble. Un budget invalide, insuffisant, une
révision périmée ou un service déjà en cours laisse les deux inchangés.

Chaque mutation du registre incrémente sa `revision`, y compris un pas de
service ou un nouvel état de checkpoint enregistré. Une répétition identique
ne l'incrémente pas. Les commandes refusées ne dépensent rien. Le registre ne
contient pas une seconde copie du budget de campagne.

## Départ, checkpoint et retour

```ts
startHuntSupportSortieV2(state, {
  ownerCreatedAt, runId, missionId, expectedRevision,
  kind, anchor: { x, y, facing }
})
// -> { ok, state, lease, scoutsV1, reason, message, repeated }

recordHuntSupportSortieV2(state, lease, scoutOrNull)
settleHuntSupportSortieV2(state, { lease, outcome, scout })
// outcome: "extracted" | "abandoned" | "failed"
```

Le lease fige propriétaire, numéro de sortie, `runId`, mission, modèle et
identité animale éventuelle. Ce `runId` est l'identité stable de la sortie ;
un identifiant temporaire utilisé pour revendiquer une session navigateur à la
reprise peut changer sans changer le lease. Le bilan doit être vérifié contre
la configuration de départ figée et le registre de la même campagne.

Le départ copie les réserves réelles dans `scoutsV1`. Une sortie sans soutien
préparé, ou avec un modèle équipé différent/non prêt, démarre normalement avec
un lease sans soutien et un seed vide. Le raccord de `HuntCanvas` doit utiliser
ce seed et empêcher son ancien constructeur de recréer librement un modèle
non affecté. Changer d'arme ou de modèle ne doit jamais recréer les réserves.

Le seed initial et le dernier état facultativement enregistré sont conservés
dans le lease actif. `record` est utile pour un checkpoint de campagne : il
conserve une copie profonde et refuse une régression temporelle, une guérison
de terrain, une remontée de batterie technologique ou une unité Witch ajoutée
sans dépôt. L'endurance animale peut augmenter au rythme réel du repos V1,
soit au plus une réserve en 18 secondes de simulation.

Le raccord peut conserver les snapshots uniquement dans son vrai sidecar de
checkpoint, puis fournir celui retenu au retour. Il ne faut pas utiliser
`record` comme un journal irréversible si le système autorise à rembobiner
un checkpoint : le bilan comparé au seed initial accepte ce rembobinage natif
dans les limites des réserves emportées. Aucun bilan provenant d'une autre
mission ou d'un autre lease ne peut clôturer la sortie active.

Au retour :

- Un réutilisable en phase **`docked`** est physiquement porté. Ses PV et sa
  réserve sont conservés ; aucune recharge ni réparation n'est offerte.
- Un Falconer encore dehors devient `lost`. Une réparation à distance est
  refusée ; un remplacement au dépôt est payant.
- Un animal encore dehors devient `missing`. Aucun soin ou repos à distance
  n'est permis ; un remplacement payé crée une autre identité.
- Un animal porté à zéro PV devient **`critical`**, soignable au poste.
  `health = 0` signifie une incapacité dans V1, et ne constitue pas un décès.
  Ce contrat ne crée donc aucun état de mort implicite.
- Witch conserve uniquement les unités non utilisées. Une unité déployée est
  consommée même si elle restait active à l'extraction. Sa batterie et ses PV
  ne permettent pas de la réutiliser ; le prochain déploiement demande une
  nouvelle unité, débitée par le vrai moteur V1.

Une affectation devenue inutilisable est retirée pour que la prochaine chasse
puisse commencer normalement. Le message de bilan distingue récupération,
incapacité et matériel/animal laissé sur le terrain. L'interface native doit
annoncer la conséquence d'un soutien encore dehors **avant** l'extraction ou
l'abandon ; un débrief seul ne suffit pas à rendre ce choix clair.

La répétition du même retour renvoie l'état déjà réglé, sans nouvelle mutation.
Les retours plus anciens ou étrangers ne déplacent pas les réserves d’une
nouvelle sortie.

## Reprise illisible et clôture des réserves

La frontière [`huntSupportCampaignV2.ts`](../../app/game/huntSupportCampaignV2.ts)
vérifie la configuration figée et le snapshot avant un abandon ordinaire.
Le refus d’un snapshot corrompu n’entraîne plus une suppression automatique
laissant son bail ouvert : l’interface permet de conserver la reprise ou de
renoncer explicitement à cette seule sortie.

```ts
renounceUnreadableHuntSupportV2(save, configuration, expectedRevision)
```

Cette fonction exige un contrat de départ valide et le bail du registre courant.
Elle n’utilise aucun état forgé du snapshot. Elle déclare perdu le Falconer non
attesté, manquant l’animal et dépensées les unités Witch emportées. Le parent
vérifie encore la session et la séquence affichées, puis enregistre ce résultat
avec le renoncement des doses V3 éventuelles et la clôture de l’arrivée. Le
sidecar de chasse n’est supprimé qu’après confirmation de la campagne.

Le choix de conserver la reprise garde les archives intactes. Un registre
invalide, un propriétaire différent ou une chasse revendiquée ailleurs restent
protégés. La répétition du même renoncement ne dépense ni ne restitue davantage.

## Migration et validation

```ts
createHuntSupportFacilitiesV2(ownerCreatedAt) // registre neuf, vide
initializeHuntSupportFacilitiesV2(raw, {
  ownerCreatedAt, unlockedKinds, preferredKind?, legacyScouts?, legacySortie?
})
isHuntSupportFacilitiesV2(raw, ownerCreatedAt?)
restoreHuntSupportFacilitiesV2(raw, ownerCreatedAt) // copie ou null
cloneHuntSupportFacilitiesV2(state)
isHuntSupportSortieLeaseV2(raw, ownerCreatedAt?)
isHuntSupportSortieReportV2(raw, ownerCreatedAt?)
cloneHuntSupportSortieReportV2(report)
```

Seule l'absence du champ (`undefined`) autorise l'import de l'accès V1. Les
modèles déjà débloqués sont alors inscrits une fois. Leurs réserves valides
connues sont reprises ; sans ancien état individuel, l'accès antérieur est
conservé avec la dotation initiale historique. Le raccord conserve la migration
comme brouillon jusqu’à son enregistrement avec un service ou un nouveau
départ ; une simple lecture ne l’inscrit pas. Lors des chargements suivants, un registre présent
est restauré tel quel, sans rajout de modèle ni de stock.

Un champ présent mais nul, invalide, d'une version future ou d'une autre
campagne est refusé. Il n'est jamais remplacé par un inventaire neuf. Le garde
de sauvegarde englobant doit également empêcher la suppression d'un registre
déjà inscrit ou le recul de sa révision.

`legacySortie: { runId, missionId, kind }` permet au besoin de conserver une
sortie V1 réellement en cours avec son snapshot, y compris son ancien numéro
de déploiement Witch. Sans ce lien explicite, un snapshot non `docked` n'est
pas une preuve de récupération au poste. Le raccord peut aussi laisser une
ancienne chasse V1 suspendue finir dans son contrat historique avant d'activer
le registre pour une nouvelle sortie.

Les validateurs contrôlent identités, version, bornes numériques, coûts et
durées des opérations, capacité des stocks, cohérence du seed avec le registre,
propriétaires des leases, progrès des snapshots et copies profondes. Ils ne
constituent pas une signature cryptographique de fichiers modifiés à la main.

## Vérification ciblée

`tests/hunt-support-facilities-v2.test.mjs` contient **21 tests** : migration sans
dotation répétée, refus des états invalides, lieux et proximité, budget réel,
double commande, pause et delta borné, séparation soins/repos et
réparation/recharge, sorties sans soutien, stockage entre chasses, consommation
Witch par le moteur V1 réel, récupération V1 réelle d'un animal à zéro PV,
pertes physiques, identités de remplacement, retours idempotents, checkpoints
profonds, régressions et opérations falsifiées. Ce périmètre synthétique ne
certifie pas à lui seul les raccords du navigateur ou une campagne complète.

Les suites `hunt-support-game-client-v2` et `hunt-support-recovery-v2` exercent
en plus les vrais callbacks du propriétaire, la panne de stockage, les
interruptions, la migration et le renoncement commun avec les doses V3.
Le résultat agrégé de la reprise, le correctif de confirmation terminale et la
recette navigateur V3 sont suivis dans
[hunt-support-continuation-v3.md](hunt-support-continuation-v3.md).

La [recette navigateur V3](hunt-support-facilities-v3-browser-qa.json) a réussi
12 contrôles, dont la navigation des neuf salles, l’approche physique du poste,
les soins/recharges, le paiement unique, la pause, l’éloignement et le retry de
checkpoint. Ce harnais emploie les vrais composants et un adaptateur local de
sauvegarde isolé ; il ne constitue pas un parcours complet de campagne.
