# Compagnons — décès confirmé dans la lave V4

## Portée de cette livraison

Le 10 décembre 2026, ce lot poursuit la limite signalée dans le
[dossier des apprentis natifs V3](apprentice-native-v3-20261209.md) : le moteur
savait mettre un compagnon à terre ou le laisser manquant, mais ne produisait
aucun décès yautja confirmé. La base de travail est `main` à
`c8345f74a01ef491f1145fd20d71f72c0cf04766`.

La nouvelle cause terminale est **une exposition physique continue à une lave
active pendant douze secondes simulées, alors que le compagnon est déjà à
terre**. Ce délai laisse une fenêtre de secours lisible. C’est une règle
d’équilibrage originale de la campagne, pas une affirmation de biologie ou de
coutume canonique yautja.

Les nouvelles chasses ordinaires en triade activent cette règle dans
`HuntCanvas`. Les niveaux hébergés, abordages natifs et rencontres spéciales ne
l’activent pas automatiquement. Une ancienne chasse reprise sans extension
`mortalityV4` conserve ses règles historiques ; charger son zéro de santé
n’invente aucun décès.

## États et actions visibles

| État réellement joué | Conséquence |
| --- | --- |
| Santé à zéro après un coup ordinaire | Compagnon à stabiliser ; les soins existants restent possibles. |
| Corps à terre dans une lave active | Compte à rebours individuel dans la scène et dans le panneau de triade. |
| Stabilisation acceptée avec un médicomp | Charge consommée par le soin historique ; exposition interrompue. |
| Contact interrompu ou lave inactive | Exposition continue remise à zéro ; pas de cumul après une période sûre. |
| Pause, perte de focus ou arrêt de simulation | Aucun temps de secours consommé hors simulation. |
| Douze secondes continues écoulées | Corps terminal immobile, reçu de décès, écriture durable immédiate. |
| Compagnon explicitement laissé sur place | Le choix seul n’invente aucun décès. Si son corps reste dans la lave et que la simulation continue, le danger physique continue également. |
| Fin de chasse avant le seuil | Aucun décès hors écran ajouté au résultat ; les règles historiques des manquants demeurent. |

Le panneau de triade s’ouvre pendant l’exposition. Il nomme le danger, affiche
le délai restant et rappelle le secours disponible. L’action « Extraire sans
lui » avertit que la lave continue lorsque le corps est exposé ; elle ne promet
pas alors un rapatriement certain. Un mort n’a plus de bouton de soin ni
d’ordre de combat. Son corps ne bloque pas l’embarquement des survivants.

Le rendu réutilise le compositeur modulaire et la pose de corps existants,
avec la condition `alive: false` et un libellé de décès. Aucun nouvel atlas,
effet de crémation ou dessin de mort spécifique n’est déclaré produit ou
validé artistiquement.

## Contrats de données

`app/game/systems/companionDeathV4.ts` possède le compteur et les reçus. Le
compteur garde l’identité de la sortie, la mission, la tentative, les
expositions continues et les décès. Un reçu contient :

- le compagnon et la sortie qui l’ont réellement engagé ;
- la mission et sa tentative ;
- la cause `lava-exposure`, le danger identifié et le seuil de douze secondes ;
- l’instant de simulation et la position du corps.

Le décodeur vérifie le danger de la carte réellement chargée, son activité à
l’instant du décès et son recouvrement avec le corps. Il exige un corps mort
immobile à zéro santé pour chaque reçu et refuse un corps mort sans reçu.
Une extension future ou incohérente est refusée ; elle n’est pas transformée
silencieusement en ancien compagnon vivant.
Le validateur et le seuil utilisent la même tolérance d’arrondi de `1e-8` :
cent vingt pas de `0.1` seconde depuis zéro produisent ainsi un reçu lisible,
sans avancer artificiellement l’horloge de la chasse.

`huntInsertion.ts` conserve les statuts historiques et ajoute `dead`. Le bilan
de triade distingue un mort d’un extrait, d’un blessé évacué et d’un manquant.
`planetInsertion.ts` ajoute le reçu optionnel `deathV4` au registre version 2,
sans réinterpréter les anciens registres version 1 ou 2. La disponibilité
`dead` et le reçu doivent être présents ensemble. Les anciennes archives
compatibles restent lisibles.

## Écriture, reprise et résultat

Le décès est écrit avant de poursuivre la simulation. Le callback de
`GameClient` lit le snapshot complet avec `readCompanionDeathsV4`, qui utilise
le vrai décodeur de `HuntCanvas`. Il vérifie également le checkpoint de réessai :
même mission, tentative et triade ; même sortie lorsque son extension de
mortalité est présente. Un ancien checkpoint de la même chasse sans extension
reste admissible. Un checkpoint futur ou contenant un autre reçu terminal ne
peut accompagner le candidat.

Le propriétaire de campagne vérifie ensuite l’arrivée déjà terminée, la
campagne, la sortie, la mission, la tentative, la coque et les deux compagnons.
`companionDeathCampaignV4.ts` interdit d’ajouter un décès par une écriture de
menu sans cette sortie et interdit de supprimer ou remplacer un reçu
antérieurement confirmé. La campagne est écrite **avant** le fichier séparé de
reprise de chasse.

Si une écriture refuse le candidat ou ne confirme pas sa relecture, le moteur
se met en pause et conserve ce candidat exact. Les commandes de reprise,
d’abandon, d’extraction et de retour arrière ne peuvent l’effacer. Le bouton
de réessai soumet le même snapshot. Le menu permet aussi de recharger les
données effectivement confirmées ; il ne prétend pas pouvoir garantir une
écriture lorsque le stockage entier est indisponible.

Si la campagne a été écrite mais que le fichier de reprise échoue ensuite, le
reçu de campagne est appliqué au corps de l’ancienne reprise avant toute
simulation. L’horloge est conservée au moins à l’instant du décès. Le même
principe s’applique à un ancien checkpoint de réessai, y compris sans
`mortalityV4`, et au redémarrage avant le premier relais. Un reçu d’une autre
sortie n’est pas projeté sur cette chasse.

Un décès confirmé ne rend jamais licite un nouveau départ :
`expeditionTrioReady` reste strictement réservé aux membres vivants et prêts.
La continuité avec un mort est réservée à l’arrivée déjà terminée de cette
même sortie. Lors de la clôture, le résultat doit reproduire le reçu durable ;
il ne peut remplacer le mort par un compagnon extrait.

Dans la boucle native, le seuil du compagnon est traité avant les dommages
environnementaux ultérieurs du joueur. Le reçu peut donc être confirmé puis
conservé lorsque le joueur meurt durant le même pas de simulation. Une écriture
refusée arrête le pas avant ces dommages. Si le joueur était déjà mort, aucun
nouveau temps d’exposition du compagnon n’est simulé.

## Dossier, résidence et progression

La résidence donne priorité au décès sur une suspension de relation ou une
ancienne affectation. Le dossier conserve le nom, les acquisitions, la tenue,
les retours et la maîtrise antérieure. Le poste de bord ne dessine pas un
habitant vivant et les soins, rapatriements et nouveaux départs sont refusés.
Il reste possible de libérer l’alcôve en conservant le dossier et de restituer
l’engagement d’un aménagement annulé.
Le briefing garde ce statut après libération du quartier. Son affichage
autonome et son offre de préparation ne proposent ni soins ni nouvelle
affectation au compagnon décédé.

Un mort ne reçoit pas de maîtrise pour l’extraction des survivants, ni de
progression de loyauté fondée sur une présence vivante au retour. La projection
de combat V26 conserve les acquis vérifiés du survivant à la reprise et exclut
le compagnon décédé. Les blessures et manquants historiques, les soins payés,
le transport des inconscients d’abordage et les règles distinctes des chiens
restent leurs propres systèmes.

## Vérification

La suite `tests/companion-death-v4.test.mjs` charge les modules de production et
le moteur complet de `HuntCanvas`. Les scénarios placent explicitement un
compagnon dans le danger réel de la carte, puis utilisent le vrai dommage,
les pas de simulation, les checkpoints et le règlement de campagne. Cette
admission de scénario ne constitue pas une traversée intégrale du volcan.

Les cas couverts sont les vingt apprentis, le seuil continu, le soin, la pause,
les anciens formats, les reçus invalides, le gel d’une écriture refusée, le
réessai identique, la reprise ancienne, la mort du joueur sur le même pas,
l’abandon exposé, le dossier et l’absence d’expérience d’extraction au mort.
`tests/companion-death-campaign-v4.test.mjs` vérifie séparément les véritables
callbacks de `GameClient`, l’ordre d’écriture, les refus et relectures
incertaines, l’import et la projection V26.

Commandes ciblées :

```sh
NODE_OPTIONS=--max-old-space-size=512 node --experimental-strip-types --test --test-concurrency=1 tests/companion-death-v4.test.mjs tests/apprentice-native-hunt-v3.test.mjs tests/apprentice-native-v3.test.mjs
NODE_OPTIONS=--max-old-space-size=512 node --experimental-strip-types --test --test-concurrency=1 tests/planet-insertion.test.mjs tests/ship-boarding-crew-v6.test.mjs tests/hunt-hound-runtime-v147.test.mjs tests/companion-departure-v29.test.mjs
NODE_OPTIONS=--max-old-space-size=512 node --experimental-strip-types --test --test-concurrency=1 tests/companion-death-campaign-v4.test.mjs
```

La fixture historique du redémarrage des chiens extrait toujours la fonction
de production. Son environnement de test fournit maintenant les variables de
fermeture ajoutées au moteur depuis sa rédaction (capture, abordage, mimétisme,
approvisionnement et écriture des décès). Aucun comportement du chien ni
assertion de conservation de ses blessures ou de sa mort n’a été retiré.

Les résultats terminés sont consignés dans le
[rapport de qualification V4](../qa/life-paths-v4-20261210/qualification.md).
Le 10 décembre, les deux premières commandes ci-dessus terminent avec
respectivement **39/39** et **45/45** tests réussis, dont douze groupes dédiés
au nouveau décès. Leurs sorties brutes sont
[companions-native.log](../qa/life-paths-v4-20261210/companions-native.log) et
[companions-boundaries.log](../qa/life-paths-v4-20261210/companions-boundaries.log).
Le contrôle de types, le lint et les recettes navigateur de l’ensemble du lot
sont rapportés séparément. Cette suite de décès est une preuve comportementale
CPU ; elle n’est pas une recette manuelle du panneau en navigateur, une revue
artistique humaine ou une mesure de fréquence d’affichage.

## Références et limites

La conception suit `AGENTS.md`, le
[guide de développement](../GAMEDEV_AGENT_GUIDE.md), les références
`custom-engines` et `save-systems` épinglées au commit
`19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9`, ainsi que le
[chapitre culturel](../campagne/culture-yautja/README.md) et sa
[fiche de relecture](../campagne/culture-yautja/RELECTURE_DES_CREATIONS.md).
Le reçu rapporte un événement réellement simulé ; il n’invente ni connaissance
d’un clan éloigné, ni scène de funérailles, ni décision d’un héritier.

Ce lot ne généralise pas les morts à toutes les armes, aux exécutions ennemies,
aux chutes, à l’âge ou aux événements hors écran. Il n’ajoute pas de succession,
de remplacement automatique d’apprenti, de rapatriement de dépouille jouable
ni de nouveaux rituels. Ces créations nécessitent chacune un événement moteur,
un parcours et une qualification propres.
