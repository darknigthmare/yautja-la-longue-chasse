# Retour de chasse et orientation médicale — 9 décembre 2026

## Tranche livrée

Un nouveau traumatisme grave consigné pendant une sortie ouvre désormais le
débrief de chasse, y compris si le joueur décide d'abandonner après l'impact.
Le bilan désigne le membre réellement concerné et indique où se faire soigner :
le poste de l'infirmerie du vaisseau ou le soigneur de la Maison des soins.
L'abandon ordinaire conserve son retour direct au pont.

Le bilan exige la même identité de sortie, mission, date de clôture et
propriétaire que le dossier médical. Une ancienne blessure, des points de vie
faibles ou l'absence d'identité ne créent aucun diagnostic. Si le writer n'a
pas confirmé le retour, le texte indique uniquement une sauvegarde en attente.
Le bail et le résultat restent réessayables ; les modifications médicales sont
refusées tant que ce retour n'a pas été confirmé.

La nouvelle indication ne pratique aucune intervention à distance. Les soins
existants restent gratuits lorsqu'ils restaurent une fonction blessée ou
réparent une prothèse. La perte naturelle reste dans le dossier sous la
reconstruction ; ni l'honneur ni le rang acquis ne sont retirés. Aucun coût,
réglage de gravité, schéma de sauvegarde ou visuel n'est changé dans cette tranche.

## Fidélité et limites narratives

Les règles complètes restent celles de
[l'atelier de reconstruction](atelier-reconstruction-v1-20261208.md).
Le site officiel [Predator: Hunting Grounds](https://predator.illfonic.com/)
et les [notes IllFonic 2.42](https://forum.predator.illfonic.com/t/patch-notes-2-42/28894)
présentent Bionic comme un retour à la chasse après de graves blessures.
La fiche officielle [NECA Stone Heart](https://store.necaonline.com/products/predator-7-scale-action-figure-concrete-jungle-stone-heart-predator)
décrit une transformation forcée après capture. Ces cas sous licence appuient
la reconstruction, sans établir une interdiction universelle de toute greffe.

La défiance traditionaliste pour un remplacement volontaire demeure une
coutume locale créée pour le jeu. Une prothèse ne transforme pas automatiquement
son porteur en Bad Blood. Les références et modèles restent `reference-only` ;
cette livraison ne constitue pas une validation artistique à 1:1.

## Qualification distincte du coup joué jusqu'au soin

La recette `scripts/qa-player-prosthetics-hunt-return-v1.mjs` utilise le véritable
GameClient et le véritable HuntCanvas compilés. Son point de départ est une
**rencontre préparée déclarée** : campagne ayant accès au Gardien, mode à risque
choisi, zéro marque, chasseur à huit points de vie et un médicomp devant le
Gardien dont l'attaque ciblée est annoncée. Le monde, les ennemis et le moteur
restent les originaux. Ni la campagne ni le checkpoint ne contiennent de trauma.

Après l'admission de cet unique état initial, le script utilise l'interface et
les commandes réelles. Il n'injecte ni blessure, ni traitement, ni callback de
clôture. La qualification exige les observations suivantes :

1. Admission d'un checkpoint sans blessure sous un nouveau bail natif.
2. Impact réel de `guardian-blade`, consommation du second souffle et du médicomp,
   événement anatomique du bras droit consigné après l'heure du checkpoint.
3. Abandon par l'interface, bilan natif, une tentative et un seul traumatisme,
   sans blessure générale supplémentaire du tronc ; sidecar clôturé.
4. Marche et portes du vaisseau jusqu'au poste médical, puis reconstruction
   gratuite du même bras avec zéro marque.
5. Conservation de la perte naturelle, du motif médical, de l'historique,
   de l'honneur, du rang et du solde ; absence de sanction culturelle médicale.
6. Rechargement complet du document, comparaison du dossier clinique et des
   reçus, puis reprise d'un déplacement réel.
7. Absence d'exception JavaScript pendant ce parcours.

La preuve lie le SHA Git testé, les empreintes des sources réellement compilées,
l'état initial déclaré, les observations et les captures. Le workflow
`player-prosthetics-v1.yml` conserve la recette médicale historique et ajoute ce
contrôle avec son propre dossier `player-prosthetics-hunt-return-v1`.
Une exécution interrompue, absente, incomplète ou liée à une autre source échoue.
Cette preuve ne qualifie ni une campagne entière jouée depuis le début, ni le
build Next, ni son hydratation, ni les dessins.

## Résultats locaux et historique conservé

Les **39 tests ciblés** passent, dont huit nouveaux contrôles du bilan et des
vrais callbacks GameClient. Ils vérifient l'identité, les modes de récupération,
les trois routages de retour, le blocage des soins pendant une écriture refusée
et la reprise du résultat une seule fois. La suite comprend également les
transactions médicales, la persistance de campagne et les contrôles de reload.
ESLint ciblé, TypeScript strict sur les deux nouveaux modules, la syntaxe du
workflow et de son Python embarqué, l'ordre des entrées V113 et `git diff --check`
passent. Les limites des tests de callbacks sont explicites : React, le stockage
et les services de récompense sans rapport avec le soin sont des frontières
contrôlées ; ce n'est pas une victoire jouée dans le navigateur.

Les harnais de callbacks existants reçoivent le nouveau setter d'identité,
y compris le générateur et la fixture du cycle de chasse. Leurs assertions
métier sont conservées. Les suites conservation, exploration et gantelet passent
avec **37 contrôles supplémentaires**. La suite `game-client-ship-flow` reste à
rejouer en CI : son processus a reçu `SIGKILL`, confirmé par une exécution isolée
au format TAP, avant de fournir des résultats individuels. Cet échec n'est pas
compté comme un succès de non-régression.

La nouvelle recette **n'est pas encore qualifiée dans le navigateur** à ce point
de livraison. L'essai local du 9 décembre a préparé et vérifié la rencontre sans
blessure, puis le processus esbuild du GameClient a reçu `SIGKILL` avant le
lancement du navigateur. Les essais précédents ont également rencontré un
manque d'espace ou une interruption de compilation. Aucun n'est compté comme
succès navigateur. Le workflow doit fournir la preuve du parcours complet sur
le SHA publié ; ses résultats restent distincts de ce diagnostic local.

Les preuves locales sont dans
[`docs/qa/integration-20261209/medical-hunt-return/`](../qa/integration-20261209/medical-hunt-return/).
Les **19 contrôles médicaux natifs avec deux reloads**, déjà réussis sur
`06ce89577d40f76aca8a8afa3aa1e5c37ef7e286`, demeurent un résultat historique valide
dans [la qualification précédente](../qa/integration-20261209/QUALIFICATION_CORRECTIONS_20261209.md).
Ils ne sont ni remplacés ni présentés comme une preuve du nouvel impact joué.

### Premier résultat CI de la nouvelle recette

Sur `1c68f2ed6fe646a538dc36ef585c05d65a186bef`, les 19 contrôles historiques passent
de nouveau. La nouvelle recette échoue avant l'impact : le chasseur initial,
immobile à trois pixels hors contact, n'est pas perçu par le Gardien dans le vide
d'Achéron. Le [diagnostic et les bruts vérifiés](../qa/integration-20261209/medical-hunt-return/ci-1c68f2ed/DIAGNOSTIC.md)
séparent ce résultat de la correction du placement déclaré. La simulation reste
inchangée ; 16 tests ciblés passent et le parcours corrigé attend sa requalification.
