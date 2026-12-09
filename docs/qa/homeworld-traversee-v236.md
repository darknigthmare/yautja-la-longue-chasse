# Recette — Traversée libre V236

Date : 4 décembre 2026. Base de travail : V232 locale `fd3d511`, issue de V231
`a784044` et de la consolidation `15c78e7`.

**État de cette fiche : candidat figé après les contrôles ci-dessous.** Les
résultats confirmés sont distingués des opérations restant à réaliser. Cette
fiche ne certifie pas encore un HEAD publié ni un déploiement.

## Contrôles confirmés

| Contrôle | Résultat observé | Portée |
| --- | --- | --- |
| Suite de navigation V236 | 6 tests réussis | Parcours des soixante sites, collisions, détours, liaisons, raccords et progression |
| Suite de reprise V236 | 9 tests réussis | Rejeu, stockage, confirmation différée, session, compatibilité du départ et règlement unique |
| Suite de traversée V231 actualisée | 12 tests réussis | Géographie, versions, branchement du garage, durée et capacité du relevé |
| Typage ciblé du module de navigation | Réussi | Module V236 et dépendances avec options strictes compatibles du dépôt |
| Contrôle final combiné des huit suites | 52 tests réussis en une exécution de 34,141 secondes, aucun échec ni test ignoré | Exécution après tous les derniers correctifs de production ; journal complet joint |
| Typage strict ciblé des sept modules de production modifiés | Aucun diagnostic | Six cibles avec 722 dépendances résolues, puis le véritable `GameClient.tsx` avec 2 295 dépendances ; corps des autres dépendances hors contrôle global |
| Typage strict ciblé de la fixture du navigateur | Aucun diagnostic | Huitième cible réelle, 724 dépendances résolues |
| Fixture du navigateur | Compilation obtenue et parcours exécutés | Vrais composants Garage et Traversée, plan de règlement et stockage d’essai ; observations détaillées ci-dessous |
| Diagnostic du chargement et du règlement de la fixture | 5 assertions réussies | Départ réel de la fixture, règlement de production, export/import, conservation exacte de l’engin et refus d’un règlement dupliqué |
| Lot graphique final V236 | 30 PNG et 30 WebP, encodage terminé sans erreur | Alpha conservé, absence de pixels opaques sur les bords, dimensions et empreintes inscrites au catalogue |
| Contrôle des nouveaux sites dans le navigateur | 30 destinations inspectées ; aucune image manquante ou restant en chargement | Un exemple de chaque rôle et région, indice de site observé ; relevé détaillé joint |
| Objets historiques V231/V232 | 149 blobs distincts envoyés, SHA Git identiques | 193 chemins et 135 273 718 octets ; aucune fusion ou mise en ligne établie par cet envoi |

Le contrôle combiné porte sur la traversée V231, l’exploration V232, les
projections de rampes V232, la reprise V236, la navigation V236, le registre
V229, le monde ouvert V225 et la vie régionale V227. Cette dernière exécution
de 52 tests remplace le bilan intermédiaire de 51 tests suivi de neuf tests de
reprise. Le [journal final](homeworld-v236/regression-final.log) contient le
résultat combiné après les derniers correctifs de production.

Le typage ciblé porte sur `HomeworldOpenWorldV225`, `MobilityGarage`, `GameClient`,
le renderer de traversée, `homeworldExplorationV232`, le checkpoint V236 et la
navigation V236, auxquels s’ajoute la fixture du navigateur. Les déclarations
réelles des dépendances sont résolues, mais leurs corps
ne font pas l’objet d’un contrôle global. Le
[récapitulatif des vérifications](homeworld-v236/verification.json) et le
[diagnostic de sérialisation](homeworld-v236/fixture-serialization.json)
accompagnent le candidat final.

## Navigation : preuves comportementales

Commande exécutée :

```sh
node --experimental-strip-types --test tests/homeworld-navigation-v236.test.mjs
```

Les tests chargent les modules réels. Ils ne substituent ni les règles de
déplacement ni la géographie :

1. Pour chacun des soixante sites, calcul depuis sa porte régionale, arrivée à
   ses coordonnées et relecture de chaque segment tous les quatre unités au
   maximum. Le contrôle utilise `openCollisionV225` dans les deux sens et refuse
   les dégâts du sol.
2. Plateau des fourneaux : le raccourci direct est physiquement bloqué ; le
   parcours conserve les points du détour V232 et sa longueur supérieure.
3. Couronne Froide vers une mémoire des Marches de Cendre, puis retour : les
   embranchements réels sont parcourus avec le rayon du chasseur à pied.
4. Origine et destination au milieu d’une longue chaussée : les projections
   sur le réseau n’imposent pas de retour à son extrémité.
5. Repère dans la lave, coordonnées invalides et position loin du réseau :
   refus explicite et absence de chemin annoncé comme praticable.
6. Suivi d’un parcours : distance restante, arrivée, sortie du corridor,
   absence de mutation et résultat identique avec les caches déjà remplis.

Une mesure locale de soixante requêtes successives depuis la capitale a donné
407 ms cumulées et un maximum de 70 ms pour une requête, construction initiale
comprise. Le résultat dépend de la charge de l’exécuteur. Il ne mesure ni les
images par seconde du navigateur ni l’ensemble des coûts de rendu.

## Reprise : preuves comportementales

Commande de la suite dédiée :

```sh
node --experimental-strip-types --test tests/homeworld-checkpoint-v236.test.mjs
```

Les neuf tests couvrent :

- Une interruption après 180 pas, l’écriture/lecture du relevé, la reconstruction
  du même état puis 80 pas supplémentaires identiques à la simulation continue.
- Une nouvelle identité de session lors de la reprise, un identifiant de sortie
  inchangé, le refus de l’ancienne vue et la protection contre son effacement.
- Un échec d’écriture ou de suppression simulé, la conservation de la dernière
  valeur confirmée et une nouvelle tentative sûre.
- Une écriture réussie dont la relecture immédiate échoue : la tentative exacte
  reste en mémoire et peut être reconnue ensuite sans réécriture ni acceptation
  d’une session ou d’un historique différent.
- Les données corrompues, futures, étrangères ou déjà occupées ; seul l’abandon
  explicite de la valeur observée peut les retirer.
- Les commandes mal formées, la durée excessive, l’altération de l’historique
  et un transfert d’archive en cours.
- Un changement d’identité de campagne ou d’entrée de simulation ; une
  modification sans incidence sur le départ reste compatible.
- La préparation commune de l’usure et des résultats, sans mutation préalable
  de la sauvegarde, puis l’absence de second règlement après sérialisation
  réelle de la campagne.
- Un départ sans commande qui n’accorde rien, le refus d’un format historique
  de monde et le refus d’une photographie arbitraire de résultats.

La comparaison puis relecture de `localStorage` n’est pas un échange atomique
entre onglets. Ces tests vérifient les changements de session observables ; ils
ne constituent pas une preuve de verrou distribué sous écritures simultanées.

## Recette du navigateur

Le script `scripts/qa-homeworld-traversal-v236.mjs` compile
`tests/browser/homeworld-traversal-v236.fixture.tsx`. Il utilise les vrais
composants de la scène et du garage et les vraies fonctions du relevé. Le stockage
et les départs de la fixture sont propres à cette recette. Ils ne valident pas
par eux-mêmes toute la chaîne de démarrage de `GameClient` en production.

### Observations confirmées dans le navigateur

| Geste exécuté | Valeurs ou comportement observés |
| --- | --- |
| Arrêt d’une sortie à pied, rechargement et reprise | Avant et après : tick 1 978, position `x = 47 650`, `y = 31 797,29166666665`, distance `127,29166666664969` ; état suspendu conservé |
| Repère vers une mémoire des Marches de Cendre | Parcours de 44 758 unités et 16 points ; la sélection ne téléporte pas le joueur |
| Échec de conservation suivi immédiatement d’Échap | L’erreur reste ouverte après le correctif de l’état de dialogue ; M et J ne la masquent pas non plus |
| Nouvelle tentative après l’échec de conservation | Écriture confirmée et sortie récupérable |
| Retour refusé, puis nouvelle tentative | Le refus garde la scène ouverte et la nouvelle tentative peut aboutir |
| Véhicule déplacé puis retour confirmé et rechargement | 116 pas et `23,15416666667079` unités parcourues ; un règlement avant rechargement et toujours un après ; relevé actif vide ; garage affichant énergie 99,9, état 100 et distance 23 |
| Vigie de la Couronne Froide et interaction E | Une image V236 chargée, aucune manquante ; compteur de sites de 0 à 1 et nouvelle note dans le carnet |
| Cache des Marais Lumineux et interaction E | Un nouveau relevé ; interface affichant « Consigné » |
| Atlas depuis la cache des Marais Lumineux vers une mémoire des Marches de Cendre | 76 633 unités et 17 points de parcours |

La scène de la vigie exposait également huit formes de terrain visibles,
une altitude de 82 et 48 particules de neige. Les mesures de la sortie à pied,
de la sortie en véhicule et des deux parcours de guidage proviennent de
scénarios distincts.

Les trente destinations du lot ont été sélectionnées dans le navigateur. Pour
chacune, l’indice du site a été observé et toutes les images de sites visibles
étaient chargées : zéro ressource manquante, zéro chargement restant. Certaines
vues contenaient deux sites voisins. Le
[relevé des trente contrôles](homeworld-v236/native-art-checks.json) conserve
les compteurs et les attributs de terrain de chaque vue.

### Captures du navigateur

Vigie de la Couronne Froide, avec le terrain et les particules de neige :

![Vigie de la Couronne Froide dans la scène de traversée](homeworld-v236/cold-vista.jpg)

Mémoire des Marches de Cendre, dans son environnement de terrain :

![Mémoire du clan des Marches de Cendre](homeworld-v236/ash-archive.jpg)

Cache des Marais Lumineux, avec son interface de relevé :

![Cache des Marais Lumineux dans la scène de traversée](homeworld-v236/marsh-cache.jpg)

Atlas et parcours entre la cache des marais et la mémoire des cendres :

![Atlas montrant le parcours entre les marais et les cendres](homeworld-v236/atlas-route.jpg)

### Vérification de la persistance de la fixture

Un défaut du chargeur de la fixture a été corrigé pendant cette recette : il
lisait `result.ok`, alors que `parseSaveImport()` renvoie `save` et `failure`.
Les observations finales de persistance du retour ont été répétées après
correction vers `result.save`. Ce défaut concernait la fixture ; le chargement
de production utilisait déjà la bonne propriété.

Le diagnostic séparé de sérialisation a conservé exactement une sortie réglée,
une énergie de 99,04, un état de 100 et une distance de
`188,0933333333487`. Le second règlement produit `update: null`. Ce diagnostic
exécute les fonctions de production, mais ses valeurs ne sont pas celles du
parcours navigateur de 116 pas.

### Parcours à terminer et à consigner

| Parcours | Résultat attendu | État |
| --- | --- | --- |
| Départ, mouvement, pause, fermeture/rechargement et reprise depuis le garage | Position et durée reconstruites ; les commandes suivantes prolongent le même relevé | Rechargement suspendu confirmé ; reprise des commandes couverte par la suite de rejeu |
| Reprise d’un véhicule, déplacement puis retour | Énergie/usure et registre des résultats confirmés ensemble, une seule fois | Retour et persistance après rechargement confirmés dans la fixture |
| Sélection d’un site puis d’une autre destination | Parcours et prochain passage changent ; aucun ancien tracé après effacement | À terminer |
| Rampe et détour des Marches de Cendre | Le prochain passage conduit par les coins praticables du détour | À terminer |
| Échec de conservation, Échap, carte et nouvelle tentative | Le refus reste lisible et la scène ne reprend pas sur une écriture non confirmée | Confirmé, dont Échap immédiatement après le refus et touches M/J |
| Reprise depuis une seconde vue | L’ancienne vue refuse son remplacement devenu périmé | À terminer |
| Retour refusé, nouvelle tentative, rechargement après confirmation | Aucun double gain ni double usure ; nettoyage du relevé déjà réglé | Confirmé dans la fixture après correction de son chargeur |
| Affichage large et étroit, avec convoi et repère | HUD et boutons utilisables ; objectif du convoi toujours accessible | À terminer |
| Décors V236 dans les dix régions | Images décodées, rôles reconnaissables, pivots et échelle inspectés | Trente destinations et chargements contrôlés ; inspection visuelle du modèle consignée ; approbation artistique humaine en attente |

Pour chaque observation finale, conserver la résolution, le point de départ,
les gestes réellement exécutés, les valeurs observées et les captures utiles.
Les attributs de la scène exposent la version, le tick, la position, la reprise,
le statut du checkpoint et du guidage. Ils complètent l’inspection de l’image
sans la remplacer.

## Images : production et contrôle final

Le lot de production contient trente PNG indépendants : dix vigies, dix caches
et dix mémoires, pour les dix régions. Les deux vigies et les deux caches d’une
même région réutilisent chacune leur image régionale. Les dix haltes V232
restent en place.

Les trente sources PNG sont présentes. Leur inspection des pixels relève de
24,1 % à 70,7 % de transparence complète et aucun pixel opaque sur les bords.
Elles mesurent environ 1,57 mégapixel chacune : largeurs de 1 086 à 1 536 pixels,
hauteurs de 1 024 à 1 448 pixels. Aucune source 4K n’est annoncée.

L’encodage final s’est terminé sans erreur. Les sources PNG totalisent
68 162 674 octets et les trente WebP 7 152 836 octets. Les WebP ont un côté
maximal de 1 024 pixels et conservent la transparence réelle. Le bilan technique
est inscrit dans `art-source/homeworld-traversal-v236/catalogue.json` et dans
le fichier public identique `public/game/homeworld/traversal-v236/manifest.json`.
Commande utilisée :

```sh
node tools/build-homeworld-traversal-art-v236.mjs
```

Ce script exige notamment des pixels réellement transparents et visibles,
l’absence de bord opaque coupé, un encodage WebP avec alpha et un ensemble
complet de trois fonctions pour chaque région. Les sources PNG restent
inchangées ; les fichiers de rendu sont des encodages de ces sources.

Le contrôle technique et l’inspection du modèle ne valent pas revue artistique
humaine. Les accessoires sont des créations originales du jeu, en pose fixe.
La fidélité canonique 1:1 et les animations supplémentaires ne sont pas validées
par ces contrôles. `art-source/homeworld-traversal-v236/visual-review.json`
consigne l’inspection individuelle des trente images par le modèle, avec
`humanReviewCompleted: false` et `canon1to1Validated: false`.

## Compilation générale et publication

| Opération | État et limite |
| --- | --- |
| Contrôle TypeScript complet du dépôt | Tentative interrompue par les ressources de l’environnement ; résultat non établi |
| Build Next de production | Worker interrompu par `SIGKILL` pendant la création du build optimisé ; compilation non validée |
| Fixture de scène | Compilée ; périmètre plus petit que l’application entière |
| CI du candidat final | En attente de publication et d’observation des résultats |
| Branche/PR du candidat V236 | Sources figées ; création distante et résultat à consigner séparément |
| Fusion et déploiement de production | Aucun résultat établi dans cette fiche |

Les preuves des versions V231/V232 restent historiques et rattachées à leurs
sources. Un build réussi de V232 ne devient pas un build réussi de V236.

## Limites fonctionnelles conservées

Le relevé actif reste local au navigateur et n’est pas intégré au transfert
d’archives de campagne. La durée maximale de trente minutes et la limite de
vingt mille segments demeurent actives après reprise. Le guidage couvre les
passages statiques vérifiés, pas les déplacements futurs des ennemis. Les autres
transports, identités de faune et animations encore provisoires dans V232 ne
sont pas déclarés achevés par cette passe.
