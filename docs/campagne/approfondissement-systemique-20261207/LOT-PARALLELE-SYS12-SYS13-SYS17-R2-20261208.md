# R2 — Quêtes réactives, écologie et réseaux d'alerte

**8 décembre 2026 · Deuxième passe parallèle de la bible · CONÇU, non implémenté par ce lot.**

Cette passe poursuit le [lot R1 — expéditions, occupation et justice](LOT-PARALLELE-SYS03-SYS05-SYS06-R1-20261208.md) dans la même PR #286. La base documentaire est `d62f7e942cdbf695aafebe0526e5c1bb21a0d176` ; les sources du jeu de cette base sont celles de `main` au commit `e8ef3b1fafe230ccb0c249ba14b1bea229cba762`.

R2 développe trois autres fiches générales : **SYS-12**, pour les arcs et leurs conséquences ; **SYS-13**, pour les comportements individuels, groupes et populations ; **SYS-17**, pour la circulation des informations ennemies et la recherche du chasseur. Les propositions de contenu, valeurs d'équilibrage et réseaux sont des créations originales du projet. Elles ne constituent pas une nouvelle règle canonique ni un comportement moteur déjà validé.

## 1. Livrables de la deuxième passe

| Système | Chapitre approfondi | Catalogue de conception | Recettes non exécutées |
| --- | --- | --- | --- |
| SYS-12 | [Arcs, embranchements et conséquences](SYS12-ARCS-CONSEQUENCES-R2-20261208.md) | [4 arcs, chacun en 6 étapes](SYS12-ARCS-R2-20261208.json) | [12 scénarios](SYS12-SCENARIOS-R2-20261208.json) |
| SYS-13 | [Écologie et mémoire](SYS13-ECOLOGIE-MEMOIRE-R2-20261208.md) | [6 profils fonctionnels de comportement](SYS13-PROFILS-R2-20261208.json) | [12 scénarios](SYS13-SCENARIOS-R2-20261208.json) |
| SYS-17 | [Alertes, recherche et après-infiltration](SYS17-ALERTES-RECHERCHE-R2-20261208.md) | [4 configurations de réseau](SYS17-RESEAUX-R2-20261208.json) | [12 scénarios](SYS17-SCENARIOS-R2-20261208.json) |
| Interactions | Présent document | Propriétaires, informations et conséquences ci-dessous | [6 scénarios communs](SCENARIOS-INTERSYSTEMES-R2-20261208.json) |

Chaque chapitre comporte quatre parcours/situations de terrain originaux. Les données JSON servent à examiner la conception : le jeu ne les importe pas. Les six profils de SYS-13 sont des propositions de comportement rattachées à des références existantes, pas six espèces supplémentaires. Les réseaux de SYS-17 sont des configurations de production, pas quatre niveaux construits.

Le [suivi R2](SUIVI-PRODUCTION-PARALLELE-R2-20261208.csv) contient **36 nouvelles tâches**. Le [suivi cumulé](SUIVI-PRODUCTION-PARALLELE-CUMUL-R2-20261208.csv) reprend **72 tâches R1/R2**, avec leur source et leur version. Les deux passes décrivent **84 recettes non exécutées** et **24 parcours/situations originaux**. Aucun de ces nombres n'augmente le nombre de missions jouables attestées.

Le [triage des 19 fiches](COUVERTURE-19-SYSTEMES-R2-20261208.csv) indique quels chapitres sont approfondis ici, quels systèmes possèdent un chantier voisin observé et ce qui reste à examiner. Il ne prétend pas mesurer l'achèvement de tous les systèmes du jeu.

## 2. Avancer sans doubler les autres chantiers

| Frontière | Propriétaire de cette passe | Propriétaire conservé ailleurs |
| --- | --- | --- |
| Action d'une quête, embranchement, remise et épilogue | SYS-12 décrit les conditions de progression | SYS-01 règle la chasse ; SYS-06 juge ; SYS-16 contrôle l'époque et les droits de continuité. |
| Perception et réaction d'un individu | SYS-13 décrit observation, décision, mouvement et mémoire | Le moteur de collision reste propriétaire du mouvement réellement possible ; SYS-17 transmet les informations entre observateurs. |
| Habitats, groupes, migration et population | SYS-13 conserve les faits et les quantités | SYS-03 prouve la praticabilité d'un trajet ; les registres de montures/compagnons conservent leurs individus acquis. |
| Réseau de communication, recherche et renfort | SYS-17 décrit destinataires, canaux et moyens disponibles | SYS-13 produit les observations ; SYS-05 garde la propriété des forces et ressources lorsqu'un théâtre de guerre est concerné. |
| Camouflage, lentilles, visage et vocalisations | Les chapitres consomment les états et indices existants | [PR #267](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/267), tête observée `724eb64e0c5a7c599b137a4f3057201c80e282df`. |
| Loyauté, entraînement, équipement et présence des compagnons | Les arcs exigent une disponibilité réelle | [PR #269](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/269), tête `edd5e1cd369527f1cb15d187a338dfa19f5daade`, et [PR #285](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/285), tête `6cf349c19aedbb27731688d02b12dc708bb5c041`. |
| Abordage et secours spatial | Les sorties remettent leurs résultats aux bons propriétaires | [PR #270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270), tête `2d324134e4903ad92d9a553eda9cd7355b76c569`, et [PR #278](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/278), tête `096ed6ee5f130e81af2beaad05b1ba5d6cad5d48`. |

Les révisions voisines sont des observations datées. R2 ne fusionne aucune de ces branches et ne réattribue pas leurs validations à son propre contenu. Les 40 quêtes biomask prévues, les 68 missions historiques, les arcs de loyauté et les rites L-01 à L-10 restent des ensembles distincts à réconcilier avant toute intégration.

## 3. Ce que l'audit impose de distinguer

Les audits détaillés de chaque chapitre relient les constats aux fichiers et symboles exacts. Quatre distinctions gouvernent les raccords communs :

1. **Catalogue et simulation.** `app/game/ecologyV8.ts` décrit des espèces/rôles et leurs références. Cette présence documentaire n'établit pas une population persistante, des naissances ou une chaîne alimentaire autonome. Les catégories techniques de rendu et locomotion ne prouvent pas les sens biologiques d'une espèce.
2. **Observation et position réelle.** `AiBrain`, `stepAiBrain` et `receiveAiAlert` fournissent déjà une mémoire et des réactions. Certains appels partagent toutefois directement une position de cible. Le futur réseau doit transmettre une observation figée ; il ne doit pas servir de détour pour demander la position actuelle cachée au moteur.
3. **Réaction locale et réseau général.** `corpseDiscoveryV112.ts` possède déjà des observations de cadavres, des reçus et une radio différée bornée. Cela ne démontre ni une chaîne de relais planétaire, ni des messagers physiques, ni une identification du chasseur.
4. **Résultat de mission et épilogue.** `applyMissionResult` augmente la tentative et règle des effets. Relire un rapport ou déclencher une réaction narrative ne doit pas rappeler ce règlement comme si une nouvelle mission avait été jouée.

La persistance particulière des proies Vey/Cryostalker et la conservation de terrain R5A ne sont pas une persistance générale de toutes les créatures. Leurs identités et limites actuelles restent prioritaires. Une future extension doit démontrer son comportement au-delà de ces cas, plutôt que leur attribuer rétrospectivement cette couverture.

## 4. Contrat commun d'information

Ces niveaux sont une règle de conception, pas un nouveau service global déjà présent.

| Niveau | Qui peut le connaître ? | Ce qu'il autorise | Ce qu'il n'établit pas |
| --- | --- | --- | --- |
| Fait du monde | Propriétaire de simulation concerné | Valider mort, déplacement, objet, quantité et causalité | Connaissance immédiate de tous les acteurs ou du joueur. |
| Observation locale | Acteur dont les sens/capteurs ont effectivement perçu le stimulus | Choisir regarder, approcher, éviter ou enquêter sur ce stimulus | Identité, position actuelle derrière une paroi ou intention certaine. |
| Message reçu | Destinataire joignable par un canal valide | Réagir au contenu reçu et à son ancienneté | Mise à jour continue de la cible après la fin de l'observation. |
| Information de quête | Journal/PNJ auxquels la découverte a réellement été remise | Ouvrir une piste ou réévaluer un objectif | Réussite, trophée ou responsabilité judiciaire automatiques. |
| Pièce d'une affaire | Autorité ayant reçu et qualifié la pièce | Examiner l'affirmation qu'elle documente | Culpabilité générale ou acquittement de tous les autres faits. |

Une observation future doit pouvoir être reliée à son origine, son propriétaire, son acteur observateur, son lieu, son instant de simulation et sa portée. L'assertion « mouvement aperçu dans le conduit » conserve cette portée lors d'une retransmission ; elle ne devient pas « ce chasseur identifié est derrière cette porte maintenant ». Une copie peut voyager par plusieurs relais ; elle reste la même observation d'origine.

La disparition d'un émetteur empêche ses futurs envois. Elle n'efface pas un message déjà reçu. À l'inverse, un appel préparé mais interrompu avant émission n'accorde pas de connaissance au destinataire. Une réception dont la persistance a échoué reste à confirmer selon le protocole du système concerné.

Un adversaire peut croire une information inexacte, à condition que l'erreur ait une source réelle : bruit mal localisé, silhouette partielle, leurre ou rapport ancien. Cette croyance guide sa recherche sans modifier l'identité véritable de la cible. Une recherche infructueuse réduit ou élargit ses hypothèses ; elle ne téléporte pas l'observateur vers le joueur.

## 5. Individus, groupes, populations et forces disponibles

La cible nommée d'une quête appartient à son propriétaire d'acteur. Son ID demeure le même lorsqu'elle fuit, quitte le niveau actif, rejoint un autre habitat ou meurt. Le changement de scène ne crée pas une nouvelle version indemne de cet individu.

La population agrégée décrit les individus non matérialisés avec une méthode documentée. Un animal promu en acteur suivi est réservé et retiré du compartiment agrégé correspondant. Lorsqu'il quitte l'écran, le système conserve son état individuel ou le réintègre explicitement avec ses conséquences ; il ne peut rester compté dans les deux couches. Les individus nommés, liés à une quête, acquis comme monture ou suivis par un autre registre restent hors des renouvellements anonymes.

Une migration réserve une destination compatible et une route utilisable, puis règle arrivée, retard ou perte selon des événements explicites. Une destination pleine, fermée ou privée de nourriture peut bloquer le déplacement. Une pénurie ne génère pas une migration vers une région impossible simplement pour alimenter la prochaine rencontre. Les renouvellements naturels requièrent un budget et des conditions ; ils ne ressuscitent ni une cible nommée ni une prise déjà prélevée.

Les renforts de SYS-17 suivent la même logique de conservation : une force disponible, un lieu de départ, une capacité de trajet et une affectation. Un groupe déjà déployé ne répond pas à une seconde alerte depuis sa caserne. Quand la réserve est épuisée, les défenseurs peuvent se replier, garder un objectif ou continuer une recherche limitée ; une sirène ne fabrique pas une nouvelle escouade.

Cette conservation est aussi une règle de difficulté. Un joueur qui évite ou détourne des adversaires doit pouvoir constater l'effet de ses choix. Le système peut apprendre des rencontres prouvées et réorganiser ses moyens, mais il n'invente pas du matériel, une connaissance ou une population pour annuler systématiquement une tactique réussie.

## 6. Événements de liaison et décisions laissées au propriétaire

Les identifiants `R2-LIAISON-*` désignent des contrats de production, pas des exports du moteur.

| Liaison | Producteur → consommateur | Condition avant effet | Effet attendu |
| --- | --- | --- | --- |
| R2-LIAISON-01 | SYS-13 → SYS-17 | Observation réelle, portée et origine conservées | Préparer un message ou une réaction locale ; aucun partage global de coordonnées. |
| R2-LIAISON-02 | SYS-17 → SYS-12 | Alerte reçue ou recherche effectivement engagée | Adapter une scène/route de quête admissible, sans annuler ses faits déjà acquis. |
| R2-LIAISON-03 | SYS-13 → SYS-12 | Destin de la même cible confirmé | Poursuite, objectif alternatif, résultat partiel ou échec expliqué ; aucun remplaçant anonyme transformé en cible originale. |
| R2-LIAISON-04 | SYS-12 → SYS-13 | Prélèvement/déplacement réellement réglé par son propriétaire | Mettre à jour la pression locale et la population une fois. |
| R2-LIAISON-05 | SYS-12/17 → SYS-06 | Pièce reçue et qualifiée par l'autorité | Ouvrir ou compléter une affirmation ; simple identification ennemie distincte d'un verdict. |
| R2-LIAISON-06 | SYS-03 → SYS-13/17 | Changement d'accès constaté sur un tronçon précis | Réexaminer route de migration, patrouille ou renfort concernée. |
| R2-LIAISON-07 | SYS-13/17 → SYS-05 | Force déplacée ou menace matérielle confirmée | Actualiser la disponibilité d'un groupe ou une contrainte locale ; aucun jugement déduit d'un raid. |
| R2-LIAISON-08 | SYS-12 → réaction différée | Résultat confirmé, déclencheur admissible, conditions encore vraies | Consommer l'épilogue une fois ou le suspendre/annuler avec un motif documenté. |

Une entrée de journal ne constitue pas un second règlement économique. Les effets détenus par la même sauvegarde sont préparés ensemble ; entre propriétaires, garder la réservation, la confirmation destinataire avec son reçu et la clôture source définies dans R1. Ni le bus d'alertes proposé, ni le catalogue d'arcs ne remplacent les mécanismes de persistance existants.

## 7. Temps logique, interruptions et conséquences différées

Les secondes locales, tours stratégiques et jalons de campagne demeurent distincts. Un message à délai local avance avec la simulation correspondante ; un tour consommant des réserves demande une confirmation stratégique ; une fenêtre narrative suit l'époque et les activités prévues. Le temps civil passé hors application ne fournit aucune conversion entre ces horloges.

La simulation agrégée d'une zone déchargée utilise un intervalle logique autorisé, un budget borné et un résultat reproductible. Elle ne refait pas en accéléré tous les combats manqués pendant une absence réelle. Si des changements dépassent le budget d'une reprise, conserver le reste à traiter sans déplacer rétroactivement des acteurs déjà présentés au joueur.

Une réaction différée de quête possède un fait source, un déclencheur, une condition de validité, un destinataire et une issue de suspension/annulation. Par exemple, une proposition de chasse après le retour du témoin attend que ce témoin existe encore et puisse être joint. Si le contact n'est plus disponible, un remplaçant n'est admissible que si son mandat de remise ou de transmission est établi. À défaut, le journal indique l'attente ou la perte de cette possibilité.

L'avertissement avant un saut d'époque reste obligatoire pour les compagnons concernés. Il doit aussi décrire les contrats et conséquences dont la fenêtre peut être affectée. Choisir de partir ne fait pas secrètement apparaître un héritier, solder une dette ou régler une récompense.

Pour une issue comportant du hasard de simulation, réutiliser une graine et un identifiant d'événement stables dans le contexte concerné. Fermer puis rouvrir l'interface ne relance pas le résultat pour obtenir une meilleure fuite, une population intacte ou un destin de PNJ différent. Les paramètres précis relèvent des futurs modules, pas d'un `Date.now()` utilisé comme substitut au temps du monde.

## 8. Recette intégrée : la gorge aux trois échos

**Situation originale de raccord, distincte du compte des douze parcours des chapitres R2.** Elle sert de support aux recettes communes, sans ajouter une mission jouable au catalogue.

1. **Lire un fragment limité.** Un biomask rapporté montre une attaque près d'un passage et un départ précipité. L'image ne suffit pas à nommer son auteur. Le contrat demande une chasse et une récupération précises ; le joueur voit les éléments établis et les inconnues.
2. **Lire un milieu qui change.** Un groupe de proies a quitté un point d'eau devenu dangereux. Le chasseur trouve les anciennes traces puis le nouveau passage. Le groupe déplacé garde son effectif ; une nouvelle vue de caméra ne le recrée pas au point d'eau initial.
3. **Choisir le moment de la coupure.** Une sentinelle entend un choc. Couper la liaison avant l'envoi limite le message ; le faire après réception laisse l'alerte connue au poste distant. Une seule réserve disponible peut venir par un passage praticable. Sa disparition de l'arrière devient observable.
4. **Accepter le destin réel de la cible.** Une proie nommée peut fuir par le corridor reconnu ou être tuée par un autre acteur avant l'arrivée du joueur. L'arc garde son identité et distingue chasse accomplie, récupération d'une preuve et trophée personnel. La mort antérieure interdit de remplacer la cible par un exemplaire identique pour forcer le duel attendu.
5. **Rapporter au bon destinataire.** Si le donneur de contrat n'est plus disponible, une personne déjà légitimement mandatée peut recevoir ce qui relève de son mandat. Elle n'acquiert ni toute l'autorité du disparu ni ses secrets. À défaut de remplaçant valable, la remise reste suspendue ou prend son issue alternative prévue.
6. **Constater l'après.** Une activité de campagne admissible déclenche l'épilogue encore valide : changement de passage, nouvelle proposition, retrait d'une garde ou transmission d'une pièce. Les coûts, prises, populations et récompenses déjà réglés ne sont pas rejoués. La partie reprend avec la même cible, les mêmes messages reçus et les mêmes effectifs disponibles.

La réussite partielle conserve un sens : une route reconnue, une preuve récupérée et un danger écarté peuvent être utiles malgré une cible perdue. L'interface explique l'issue à partir des actions observables. Elle ne distribue pas automatiquement les récompenses de toutes les branches pour compenser une perte.

## 9. Premières tranches de production parallèles

| Chantier | Première boucle à réaliser | Refus/échec à démontrer dès cette boucle | Raccord suivant |
| --- | --- | --- | --- |
| SYS-12 | Un arc avec progression suspendue, une issue partielle et une remise physique | Ancien rapport relu sans nouvelle tentative ni prime ; destinataire absent sans doublure | Destin de cible SYS-13, alerte SYS-17, pièce SYS-06. |
| SYS-13 | Un groupe suivi entre un habitat et une zone voisine, avec observations locales | Pas de double compte entre population et acteur ; aucune position cachée utilisée pour viser | Routes SYS-03, objectif SYS-12 et communication SYS-17. |
| SYS-17 | Un témoin, deux cellules, un relais et une réserve finie | Coupure avant/après réception distincte ; recherche depuis une position ancienne | Force SYS-05, conditions de quête SYS-12 et dossier SYS-06. |

Les données de design peuvent préparer ces tranches en parallèle. Leurs adaptations au moteur sont encore à développer. Un banc d'essai de Clan War ne devient pas une opération de campagne par simple renommage des IDs ; les règles historiques de défaite, d'alarme ou de reprise doivent rester lisibles pendant une activation explicite de la nouvelle version.

Les tâches P0 portent les risques de données et de comportement ; les tâches P1/P2 ouvrent les variantes et la production. Une priorité n'autorise pas de sauter une dépendance. Chaque boucle doit avoir son retrait, sa reprise et son erreur d'écriture traités avant d'être étendue à tous les biomes ou toutes les quêtes.

## 10. Art, commandes et vérification

Les nouveaux comportements demandent des poses et des transitions distinctes : observation, hésitation, signal, recherche, regroupement, défense, fuite, retour, réception et remise. Les chapitres associent leurs besoins aux acteurs, props et canaux concernés. Une recoloration ou un état de texte ne compte pas comme une animation. Les pivots, gabarits et ressources des chantiers modulaires restent la référence.

L'information joueur passe par le biomask, la scène et les interfaces existantes : dernier indice reçu, zone recherchée connue, cible reconnue, objectif encore possible et destinataire disponible. Un dessin de recherche ne révèle pas toutes les patrouilles cachées. Les indications essentielles restent lisibles sans son et sans dépendre uniquement d'une couleur ; clavier, manette et tactile conservent des décisions équivalentes.

La [vérification R2](VERIFICATION-PARALLELE-R2-20261208.md) porte sur les documents, les graphes de conception, les IDs, les liens, le suivi et la conservation du lot antérieur. Elle ne joue aucun des scénarios. Le [relevé R1 au commit de sa livraison](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/d62f7e942cdbf695aafebe0526e5c1bb21a0d176/docs/campagne/approfondissement-systemique-20261207/VERIFICATION-PARALLELE-R1-20261208.json) reste une preuve historique : ses empreintes concernent cette révision, avant les nouveaux liens R2 des index.

Les qualifications de code, sauvegarde, navigateur, commandes, performance et art resteront séparées, sur les versions réellement produites. Cette PR conserve le statut documentaire et n'annonce pas les six systèmes comme achevés dans le jeu.
