# V243 — Tactiques régionales de la grande chasse

## Portée et compatibilité

Cette extension différencie les combats des dix régions déjà peuplées en V242. Elle
réutilise leurs créatures, leurs points de rencontre, leurs collisions et leurs
quatre formes de danger : cône, couloir arrondi, disque et anneau. Les noms et les
comportements régionaux sont des créations du jeu ; ils ne constituent pas une
affirmation sur les créatures d’un film.

L’activation appartient au contrat de départ `huntContentVersion: 243`. Son
adaptateur transmet `scene.regionalCombatVersion: 243` à `stepHuntsV242`. En son
absence, les valeurs, cycles, commandes, événements et états V242 sont conservés.
Une ancienne sortie n’est pas transformée silencieusement en combat V243.

Le changement porte sur trois familles de tactiques réellement simulées : les
dangers secondaires annoncés, les charges prolongées avec récupération exposée
et les gardes frontales contournables. Les dix profils combinent ces familles
avec des cycles et des durées distincts. Il ne s’agit pas de dix nouvelles
intelligences artificielles indépendantes, ni d’un nouveau système multijoueur.

## Commandes et engagements

Les commandes restent **X : lames**, **C : plasma**, **V : esquive**. La V243 ajoute
un engagement offensif commun de **18 pas, soit 0,30 seconde à 60 Hz**. Quand X et C
sont maintenus ensemble et disponibles, X part en premier ; C attend la fin de cet
engagement. Les deux attaques ne peuvent plus infliger leurs dégâts dans le même
pas. Les délais propres aux lames et au plasma restent respectivement 35 et
48 pas ; le plasma consomme toujours 12 énergie. Les coûts, protections et
collisions de l’esquive ne changent pas.

Cet engagement est pris au lancement d’un geste, même s’il rate. Les deux gestes
restent disponibles au maintien ; l’esquive reste déclenchée à l’appui. La V242
historique conserve son comportement X+C simultané.

Les points de vie et les dégâts de base des rôles restent ceux de V242. Le nouveau
contenu ajoute du placement et des ouvertures, sans gonfler les points de vie.
La récupération des boss continue à offrir un multiplicateur de dégâts de 1,7.

## Profils des dix régions

Les cycles ci-dessous concernent les boss, géants et world boss. Les gardes ont un
cycle plus simple ; ils ne déposent aucun danger secondaire. Les valeurs de temps
sont exprimées en pas de simulation, avec 60 pas par seconde.

| Région | Cycle des dominants | Particularité concrète | Contre disponible |
| --- | --- | --- | --- |
| Marches de Cendre | Frappe au sol → charge → anneau | La frappe dépose une braise : 54 pas d’annonce, puis 180 pas de danger. | Quitter le disque annoncé et combattre depuis un sol libre. |
| Désert de Verre | Charge → griffes → charge → anneau | Charge prolongée de 220 unités au maximum ; récupération de charge allongée de 80 pas ; traînée d’éclats annoncée 54 pas et active 150 pas. | Sortir du couloir, laisser passer le corps puis exploiter la récupération, sans revenir sur la traînée. |
| Jungle des Piliers | Charge → griffes → frappe au sol → griffes | Charges prolongées de 80 unités ; la frappe prépare des racines : annonce de 66 pas, activité de 180 pas. | Changer d’appui avant l’arrivée des racines et profiter des reprises après charge. |
| Marais Lumineux | Frappe au sol → anneau → griffes | Une nappe reste sur le sol après la frappe : annonce de 75 pas, activité de 240 pas. | Quitter la nappe avant de reprendre l’affrontement ou un relevé, même si sa source est morte. |
| Chaîne des Orages | Anneau → charge → frappe au sol | Après l’anneau, un second impact vise la position figée du joueur : annonce de 66 pas, impact de 12 pas. | Déplacer son appui après la première onde ; la position visée ne suit plus le joueur. |
| Côte des Léviathans | Anneau → frappe au sol → charge | Une seconde onde extérieure est annoncée 72 pas, puis active 12 pas ; son rayon intérieur augmente de 80 unités et son rayon extérieur de 120. | Garder le centre sûr ou franchir le bord extérieur des deux ondes. |
| Grottes Thermiques | Frappe au sol → griffes → anneau | La frappe prépare un évent de vapeur : annonce de 60 pas, activité de 165 pas. | Contourner le disque et attendre sa dissipation pour le traverser. |
| Couronne Froide | Charge → anneau → griffes | Charge prolongée de 180 unités, récupération de charge allongée de 64 pas, sans zone persistante. | Laisser dépasser le prédateur et utiliser sa longue reprise d’appui. |
| Ruines de la Première Cité | Griffes → anneau → frappe au sol | Garde sur un secteur frontal de 120° ; dégâts ×0,35 de face et ×1,10 par le flanc. | Contourner l’orientation figée pendant l’anticipation ou attendre la récupération ouverte. |
| Réserve Interdite | Charge → griffes → anneau → frappe au sol | Garde frontale de 90° ; dégâts ×0,42 de face et ×1,05 par le flanc ; charge prolongée de 100 unités. | Éviter la charge puis frapper hors du secteur protégé ou pendant la récupération. |

Les gardes reçoivent la moitié des bonus régionaux d’anticipation, de récupération
et de longueur de charge. Le Désert, la Jungle, la Couronne Froide et la Réserve
leur donnent aussi une charge dans leur cycle ; les gardes thermiques ajoutent une
frappe au sol. Leur absence de nappe ou de seconde onde limite les superpositions
au sein d’une patrouille.

La protection frontale ne rend jamais une cible invulnérable. Elle est visible,
réduit les dégâts uniquement depuis le secteur indiqué et disparaît pendant la
récupération. Les griffes, carapaces et automatismes restent associés aux rôles
visuels existants : dans les Ruines, les gardes et le boss restent organiques ; le
géant et le world boss correspondent aux sentinelles mécaniques déjà répertoriées.

## Annonce, dégâts et limites des dangers

Un danger secondaire apparaît **après la fin de l’attaque primaire**, toujours en
phase d’annonce. Aucune nappe ne cause de dégât à son apparition. L’annonce dure
entre 0,90 et 1,25 seconde selon le profil ; l’impact ou la nappe devient ensuite
actif. La position et la forme annoncées restent figées.

Les échos ne frappent qu’une fois et restent actifs 12 pas. Une nappe ou une
traînée inflige des dégâts espacés : toutes les 45 étapes au plus pour la braise,
les éclats, les racines et les vasques ; toutes les 40 étapes au plus pour la
vapeur. La zone demeure dangereuse entre ces coups, sans alternance invisible
entre un état sûr et un état dangereux. Un intervalle partagé de 30 pas empêche
plusieurs sources superposées d’appliquer tous leurs dégâts au même instant.

| Danger secondaire | Dégâts d’un boss par coup | Géant | World boss |
| --- | ---: | ---: | ---: |
| Braise | 6 | 8 | 10 |
| Éclats | 5 | 7 | 9 |
| Racines | 4 | 6 | 8 |
| Vasques | 4 | 6 | 8 |
| Second impact des orages | 8 | 10 | 12 |
| Seconde onde du ressac | 9 | 11 | 13 |
| Vapeur | 5 | 7 | 9 |

Une source ne peut conserver qu’un danger secondaire vivant, et une carte ne peut
en conserver plus de douze. Le tableau d’effets V242 reste lui aussi borné. Les
dangers continuent après la mort de leur source, puis expirent ; ils ne sont pas
effacés par le coup qui termine une chasse. La protection temporaire de l’esquive
empêche leurs dégâts.

Les formes géométriques sont partagées entre le calcul de dégâts, les requêtes
d’interaction et le rendu. Les dégâts exigent aussi une ligne libre entre l’origine
du danger et le joueur, avec le callback de collision de la scène. Les murs
protègent donc le joueur. La forme dessinée reste une forme analytique simple ;
elle n’est pas découpée en nouveaux polygones à chaque mur.

L’origine, les compteurs d’annonce, la durée active, les intervalles de dégâts et
le numéro de série du danger sont sérialisables. Seule la carte active avance.
Changer de niveau suspend les dangers et ennemis de l’ancienne carte, puis les
reprend au pas suivant lors du retour. Il n’existe ni minuteur réel ni dégâts
accumulés en arrière-plan.

## API et responsabilités

`app/game/systems/homeworldRegionalCombatV243.ts` contient les profils, les recettes
de danger et les helpers purs. `homeworldHuntsV242.ts` exécute leur branche de
simulation uniquement avec le drapeau de scène V243.

Les trois emplacements d’état optionnels sont :

- `HuntsStateV242.regionalCombatV243` : version et engagement offensif restant.
- `HuntZoneStateV242.regionalCombatV243` : dangers, série et intervalle partagé.
- `HuntEnemyV242.regionalCombatV243` : profil, durées réelles d’anticipation et de
  récupération, longueur de charge annoncée.

Le renderer utilise `regionalGuardShapeV243`, `regionalHazardsV243` et les formes
stockées dans chaque danger. Le HUD peut lire `regionalCombatProfileV243` pour
afficher le contre adapté, sans recalculer la simulation.

`regionalHazardAtV243(hunts, zoneId, point, collision?, radius = 10)` renvoie le
danger annoncé ou actif qui touche ce point, ou `null`. L’adaptateur doit fournir
le callback de collision pour que les examens, repos et portails n’estiment pas
le joueur menacé à travers une paroi. Ce helper reste valable après la mort de la
source. La découverte et le règlement de campagne sont raccordés par leurs
modules propres, pas par ce module de combat.

## Vérification réalisée

Commande des tests ciblés :

```bash
node --experimental-strip-types --test --test-concurrency=1 tests/homeworld-regional-combat-v243.test.mjs
```

Les **12 tests comportementaux** passent. Ils vérifient les cycles réels des dix
profils, la séparation X+C, les charges arrêtées par les murs, l’ouverture de la
garde, les annonces sans dégât prématuré, l’évitement des échos, les dégâts espacés,
la survie des dangers après mort de la source, la couverture par les murs, les
limites de génération, la suspension hors carte et la reprise JSON déterministe.

La preuve historique est conservée dans
[la sonde de comparaison](qa/homeworld-v243/legacy-combat-probe.mjs) et
[son résultat](qa/homeworld-v243/legacy-combat-probe.json). Elle charge directement
le runtime du commit V242 `a0e77c02ed21a599507cff53513590557b055197`, puis le runtime
actuel sans drapeau V243. Pour **40 scénarios de 900 pas** couvrant dix régions et
quatre rôles, avec sérialisation à mi-parcours, les états finaux complets, le
joueur et les derniers événements produisent la même empreinte :

```text
e572bff13bac04233767e503b8657348dbcc9c90b5f32e68fbe19a3419a3ce24
```

Cette empreinte vérifie ces scénarios de combat déterministes ; elle ne prétend
pas couvrir à elle seule toutes les commandes de déplacement et de campagne.

### Faisabilité avec les ressources natives

[La sonde de rencontres](qa/homeworld-v243/balance-probe.mjs) utilise le déplacement
à pied, la géométrie, l’IA, les ressources et les entrées de production. Ses
[huit résultats](qa/homeworld-v243/balance-probe.json) partent de 100 santé et
100 énergie, sans remise à niveau pendant le combat.

| Rencontre isolée | Résultat | Durée | Santé restante |
| --- | --- | ---: | ---: |
| Garde de grotte — Ruines | Victoire | 0,62 s | 100 |
| Boss de grotte — Marais | Victoire | 3,38 s | 96 |
| Garde élite — Cendres | Victoire | 9,78 s | 100 |
| Boss élite — Désert | Victoire | 17,23 s | 60 |
| Géant — Côte | Victoire | 8,83 s | 100 |
| World boss — Orages | Victoire | 38,85 s | 2 |
| World boss — Ruines | Victoire | 21,70 s | 100 |
| Géant — Réserve | Victoire | 13,25 s | 100 |

Le pilote se place précisément près d’une rencontre, vise la proie la plus proche,
conserve de l’énergie et déclenche l’esquive dans les six derniers pas d’annonce.
Il n’évite pas volontairement les dangers secondaires ; le résultat à 2 santé
contre le world boss des Orages signale une marge faible pour ce pilotage. Les
prérequis du world boss sont préremplis avant la sonde, tandis que son éveil se fait
par la logique réelle. Il s’agit d’une preuve de faisabilité sur ces rencontres,
pas d’une expédition complète, d’une évaluation par des joueurs ou d’une promesse
de difficulté équilibrée pour toutes les combinaisons de régions et de rôles.

Les tests purs n’attestent pas le rendu artistique, les performances navigateur ou
la validation humaine des sprites. Ces contrôles appartiennent au suivi visuel et
à l’intégration générale de la V243.
