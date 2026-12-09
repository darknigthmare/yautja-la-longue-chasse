# Recette — Guidage par étapes et repères persistants V239

## Résultat sur les sources finales

La passe est décrite dans le [cadrage V239](../homeworld-guidage-v239.md). Elle a
été vérifiée depuis la base `f40c3fc9595a28e9b5ee9dbeb7b6247a037aa867`.

**215 tests réussis, aucun échec, aucune annulation ni test ignoré**, en
**91,653 secondes**. Les 22 nouveaux cas V239 se répartissent en sept tests de
trajet, six tests de rendu et neuf tests de persistance. Le
[journal complet](homeworld-v239/regression-final.log) contient les résultats
et le [bilan vérifiable](homeworld-v239/verification-final.json) la commande,
les versions d'outils et les empreintes des sources.

Le [contrôle TypeScript strict ciblé](homeworld-v239/typecheck-final.json) passe
sur **10 fichiers réels**, dont le consommateur `GameClient.tsx`, avec
**2 306 sources de dépendance résolues et 0 diagnostic**. Ce contrôle vérifie
les corps des cibles indiquées et résout les déclarations réelles des dépendances.
Il n'est pas présenté comme un contrôle global de tous leurs corps.

La fixture native a été compilée avec le script existant et contrôlée dans le
navigateur. `git diff --check` est propre au gel. **ESLint ciblé reste en échec
sur 16 diagnostics préexistants ; aucun nouveau diagnostic**. La comparaison
avec `f40c3fc` utilise la même configuration et les mêmes chemins pour les
textes de la base et de la version finale. Les multiensembles règle, sévérité
et ligne normalisée sont identiques, doublons compris. Les onze autres fichiers
contrôlés ne produisent aucun diagnostic ; aucune directive de désactivation
n'a été ajoutée. Voir [comparaison](homeworld-v239/lint-baseline.json) et
[cibles](homeworld-v239/lint-targets.json).

## Matrice des preuves

| Domaine | Vérification | Portée établie |
| --- | --- | --- |
| Trajet en deux étapes | Dix sentiers × glisseur de clan et Kha'Rha | Dépose à une jonction existante, modes/rayons corrects, collisions et danger échantillonnés sur les deux étapes |
| Descente réelle | F depuis une orientation différente de la prévision | Recalcul depuis la vraie approche et contournement du corps stationné |
| Recherche bornée | Appels du planner instrumentés | Cinq plans au choix initial, trois avec une dépose conservée, un en trajet direct |
| Aucune simulation cachée | Garde sur `stepOpenWorldV225` pendant le calcul | Le helper ne déplace ni n'arrête l'acteur vivant |
| Refus | Passage de monture, raccord absent, convoi chargé, santé nulle, transport cassé, réserve vide | Aucune proposition de passage illégal ou de dépose éloignée sans réserve |
| Rendu | Commandes Canvas, empreintes historiques, atlas/mini-carte et projection locale | Suite à pied distincte, destination finale conservée, retrait après F, tracé borné |
| Écriture à pause | Vrai callback `preserveTraversal` du Garage | Choix et effacement sans nouvelle commande ni tick ; absence d'écriture redondante |
| Reprise et conflits | Quota, relecture ambiguë, bail concurrent, données invalides | Tentative exacte et dernier relevé confirmé préservés |
| Autorité des données | États rejoués complets et plans de règlement comparés | L'intention ne change ni pose, ni usure, ni découverte, ni récompense |
| Interface native | Manipulations des commandes de carte, F, mouvement, reprise et retour | Observations détaillées ci-dessous, sans mesure de FPS |

## Trajets et compatibilité

`tests/homeworld-multimodal-v239.test.mjs` couvre les dix régions avec deux
modèles représentatifs, soit vingt demandes qui étaient refusées par le trajet
à mode unique. Les chaussées de la première étape sont échantillonnées tous les
24 unités ; l'approche à pied et la correction autour du corps le sont tous
les 4 unités. Ces contrôles utilisent les collisions du réseau et les dégâts
du terrain. Ils ne constituent pas vingt voyages complets avec les commandes
du joueur et tous les événements dynamiques.

Les deux tests de transition exécutent réellement F à la dépose contrôlée pour
le glisseur et la monture. L'orientation choisie diffère volontairement de celle
prévue : le trajet après descente commence à la position obtenue et utilise le
vrai stationnement. Les trajets directs et les versions historiques sont
comparés intégralement au planner V237 avec sa correction V238.

Le maintien d'une dépose compatible est testé, ainsi que l'invalidation d'un
transfert portant un autre modèle, un autre mode, une autre destination ou un
autre point. Un calcul neuf compare les distances des candidats ; un recalcul
conserve d'abord la dépose en cours si elle reste vérifiée.

## Rendu

Les six nouveaux cas de `tests/homeworld-multimodal-render-v239.test.mjs`
complètent les treize cas de rendu V237–V238. Quatre références Canvas prises
sur `f40c3fc` restent exactement identiques sans proposition : pied, véhicule,
monture et transport stationné.

Les contrôles V239 distinguent la suite piétonne bleue pointillée, la dépose
hexagonale et la destination finale. Ils vérifient la projection sur le terrain,
le découpage de la carte, le plafond de points et l'absence de ligne secondaire
peinte dans le monde. Le guidage courant peut rester sur la dépose à zéro unité
en attendant F, au lieu de renvoyer le transport vers le sentier inaccessible.

Ces empreintes sont des preuves de commandes de rendu et de compatibilité.
Les captures natives ci-dessous complètent la lecture visuelle ; elles ne
valident ni une fidélité canonique des assets ni une performance mesurée.

## Persistance

Les neuf nouveaux tests de `tests/homeworld-navigation-intent-v239.test.mjs`
exécutent notamment le véritable callback de sauvegarde du Garage, extrait de
son module pour le relier aux fonctions de stockage de production. Ils couvrent
le choix en pause, l'effacement, les copies indépendantes, les anciens appelants,
le quota, la relecture ambiguë et les changements de bail.

Le format extérieur reste V236. Un champ optionnel versionné contient seulement
la cible et l'objectif interrompu. Les champs inconnus, coordonnées hors carte,
sites incohérents et transports étrangers au départ sont refusés. Les anciennes
absences restent absentes dans une reprise historique. Le règlement ne consomme
aucune de ces métadonnées.

## Recette dans le navigateur

La scène utilisée est la fixture du Garage et de la Traversée natives,
compilée par :

```sh
node scripts/qa-homeworld-traversal-v236.mjs /mnt/data/qa-v236
```

Elle possède une campagne locale de contrôle isolée. Les scènes de routes
placent explicitement l'acteur à un accès choisi et n'écrivent pas dans cette
campagne. Les actions ont été exécutées par les commandes visibles ; les
constats numériques proviennent des attributs DOM de recette. Aucun état de
jeu n'a été injecté depuis le navigateur.

Les [observations brutes](homeworld-v239/guidage-v239-browser-observations.json)
conservent aussi un premier clic d'effacement dont l'effet n'était pas encore
observé : il n'est pas compté comme réussite. L'effacement a ensuite été
confirmé visuellement, dans le relevé et après un nouveau rechargement.

### Campagne de contrôle et reprise

- Depuis le Garage, départ avec le glisseur possédé, puis choix du Sentier des
  colonnes et remplacement par la Corniche du givre, carte ouverte. Le HUD reste
  au tick 199 ; les deux écritures confirmées du relevé restent au tick 201.
  L'écart correspond à la cadence d'affichage du HUD. La séquence passe à 3 et
  la destination enregistrée devient la Corniche, sans distance parcourue.
- Après rechargement et **Reprendre la traversée**, la Corniche reste active
  avec une dépose à 33 422 unités et une suite à pied d'environ 5 111 unités.
- Descente anticipée aux Forges : la destination demeure la Corniche et le
  trajet est recalculé en mode piéton depuis cette position.
- **Retrouver mon transport**, pause puis rechargement : le glisseur est toujours
  la cible, et la Corniche est toujours l'objectif interrompu. Après F pour
  remonter, la Corniche redevient la destination active.
- Sauvegarde volontairement refusée pendant le remplacement de la destination :
  l'interface garde la sortie en pause au tick **2341**. Le relevé confirmé
  conserve la Corniche. La nouvelle tentative, après rétablissement de
  l'écriture, enregistre le Sentier des colonnes au **même tick 2341**.
- Effacement confirmé, puis rechargement et reprise : aucune destination ne
  revient. Le retour au Garage clôt la sortie ; le compteur de retours passe
  de **3 à 4**, sans relevé restant en attente.

### Déposes et marche en scène

- Scène de contrôle à l'entrée de la Corniche, avec le skimmer : le trajet actif
  est arrivé à sa dépose et demande F. La descente garde la Corniche sélectionnée
  et calcule une marche d'environ 5 088 unités.
- Marche avec les commandes natives : la distance totale atteint **293,31
  unités**, celle du transport reste **0**. Le guidage descend à **4 842 unités**
  et le skimmer reste à sa position de stationnement.
- Même entrée avec Kha'Rha sur le dernier bundle compilé : repère courant à la
  dépose, distance **0**, puis F. Le mode devient piéton, la monture reste sur
  place et la même destination conserve un trajet de **5 084 unités**.

### Captures

![Atlas : étape actuelle et suite piétonne](homeworld-v239/guidage-v239-atlas.jpg)

![Arrivée à la dépose avec Kha'Rha, repère courant à zéro unité](homeworld-v239/guidage-v239-transfer.jpg)

![Marche vers la destination et skimmer resté au point de dépose](homeworld-v239/guidage-v239-foot-leg.jpg)

![Même destination après descente de Kha'Rha](homeworld-v239/guidage-v239-mount-foot.jpg)

![Sauvegarde du nouveau repère refusée, sortie maintenue en pause](homeworld-v239/guidage-v239-save-recovery.jpg)

## Portée et limites

La suite Node, le typage ciblé, la compilation de la fixture et les manipulations
du navigateur sont des niveaux distincts de vérification. Le build Next complet
et le typage global ne sont pas déclarés validés : les tentatives précédentes
avaient atteint la limite de mémoire de l'environnement partagé. Aucun résultat
de production, d'appareil mobile physique ou de mesure de FPS n'est revendiqué.

La recherche concerne les sentiers piétons V237 et la mobilité V238. Elle ne
planifie pas une succession arbitraire de véhicules, montures, locations et
trajets maritimes. Les tests de parcours portent sur deux modèles représentatifs ;
la scène ajoute une observation avec le skimmer. Les ennemis et autres événements
dynamiques restent soumis à la simulation normale.

La PR demeure en brouillon sur sa base de consolidation. Son état CI et celui
de l'aperçu sont indiqués dans la description de la PR après publication, sans
les confondre avec ce dossier de vérifications locales.
