# Recette — Chasses souterraines et territoires élites V242

## Périmètre livré

Travail du **4 décembre 2026**, depuis le commit V241
`375c8ae621231ec6de12f810e41655ec849e283c`, sur la branche
`feat/homeworld-traversee-v236`. La PR de travail reste **#255**, en brouillon
sur `codex/bible-consolidation-20261203`.

La V242 ajoute les combats, contrats et récompenses qui n'étaient pas inclus
dans les intérieurs V241, ainsi que dix extensions extérieures accessibles
plus tard dans la campagne. Les anciennes sorties gardent leurs versions et
leur rejeu ; les nouvelles sorties du Garage activent les chasses V242.

| Contenu | Quantité et comportement |
| --- | --- |
| Souterrains | 20 étages, 60 gardes et 10 boss profonds |
| Extensions élites | 10 cartes à ciel ouvert, 6 secteurs chacune |
| Rencontres extérieures | 24 gardes, un dominant, un géant et un world boss par région |
| Ensemble | 340 emplacements d'adversaires, dont 40 grandes proies |
| Contrats | 3 modèles déclinés dans chaque région, soit 30 contrats |
| Accès locaux | 31 seuils et 41 espaces avec l'activation V242 |
| Surface élite | Borne praticable de 1,722 à 1,786 fois la surface totale de la région d'origine |
| Présentation | 27 planches régionales existantes à six poses, 40 affectations région/grade |

Les détails de conception, noms et mesures sont dans
[les chasses](../homeworld-hunts-v242.md),
[les extensions](../homeworld-elite-v242.md) et
[la présentation](../homeworld-hunt-presentation-v242.md).

## Vérification des sources

La suite de 34 fichiers donne **320 tests réussis**, aucun échec, aucune
annulation et aucun test ignoré, en **230,639 s**. Elle réunit les 263 cas
historiques et 57 nouveaux cas V242 :

| Domaine V242 | Tests |
| --- | ---: |
| Règles des chasses | 18 |
| Raccord campagne et sauvegarde | 7 |
| Géométrie des extensions | 6 |
| Traversée élite et transports | 8 |
| Panneau et sélection de carte | 3 |
| Présentation du combat | 9 |
| Guidage extérieur autour des bâtiments | 6 |

Le [journal complet](homeworld-v242/regression-final.log) et
[sa commande](homeworld-v242/regression-result.json) sont conservés. Deux
fichiers ont évolué pendant cette exécution : l'accord grammatical d'une
annonce du HUD et l'ajout de la reproduction exacte du retour de grotte au
test de navigation. Les deux suites concernées ont été relancées après leur
gel : **15/15 réussis**, en **13,993 s**. Ce second résultat est conservé dans
[le journal ciblé final](homeworld-v242/final-targeted-tests.log).

Le contrôle TypeScript strict porte sur **28 fichiers réels**, avec **2 325
sources de dépendances résolues** : aucun diagnostic. Il inclut les vrais
consommateurs `GameClient`, Garage, sauvegarde, les nouveaux systèmes, les
pages de recette et la fixture. Il ne constitue pas un typage global ni un
build complet du projet. Les dernières empreintes, le périmètre du lint et
ses diagnostics figurent dans
[le bilan structuré](homeworld-v242/verification-final.json).

Les premières tentatives combinées du typage et du lint ont été arrêtées
avec le code 137. Elles ne sont pas déclarées réussies. Les vérifications
finales sont exécutées avec une allocation bornée et un périmètre explicite.
Aucune règle ESLint du projet n'est désactivée pour ces changements.

La comparaison ESLint finale couvre **32 fichiers modifiés**, avec la même
configuration qu'à la base V241 : **16 erreurs préexistantes, aucune nouvelle,
aucun avertissement et aucune directive ajoutée**. La sortie absolue du lint
reste 1. `GameClient.tsx` est exclu de ce bilan : même son contenu de base,
exécuté seul avec 1 536 Mio de tas, atteint la limite mémoire (sortie 134).
Le [journal de cet arrêt](homeworld-v242/lint-large-baseline-oom.log) est
conservé. Ses changements de raccord de sauvegarde sont relus et couverts par
le contrôle TypeScript strict ciblé, sans prétendre avoir terminé son lint.

### Ce que couvrent les tests

- Coups directionnels, ligne de vue, collisions des corps, coûts, délais,
  esquive, phases et ouvertures des grandes proies.
- Géométrie identique pour les avertissements au sol et les dégâts, charge
  balayée, une seule blessure par attaque, monde extérieur suspendu.
- Trois prérequis régionaux des accès élites et éveil du world boss après
  les deux grandes proies de la même sortie.
- Trente combinaisons d'entrée élite : dix régions, à pied, en véhicule et
  en monture. Point de retour exact, touches maintenues, ressources, dépose
  locale et absence de transport extérieur fantôme.
- Réseau local de quatre types de passages, restrictions de mode réelles,
  120 destinations vérifiées dans les deux sens et dangers du biome.
- Repos indépendant dans les deux camps, relevés, géométrie des arènes et
  génération déterministe du décor avec cache borné.
- Parcours physique enregistré depuis le départ jusqu'à la grotte de la
  Première Cité : gardes, relevé, checkpoint, rejeu exact, sortie, marche
  jusqu'au hall et remise du contrat. Le retour de sécurité est refusé pour
  les récompenses V242 ; le vrai retour apporte l'honneur, huit marques et
  les matériaux prévus. Une seconde remise ne duplique rien.
- Rapports régionaux provenant des expéditions historiques, des contrats
  V68 terminés ou du nouveau contrat de galerie. Les dix accès possèdent
  ainsi une voie de déverrouillage réalisable.
- Registre de campagne normalisé, propriétaire vérifié et récompenses
  calculées depuis les commandes rejouées, dans la même mise à jour de
  sauvegarde que le règlement de sortie.
- Empreintes Canvas historiques conservées hors activation V242.

### Sondes de faisabilité

Une [sonde de combat](homeworld-v242/balance-probe.mjs), avec son
[résultat](homeworld-v242/balance-probe.json), utilise le déplacement, l'IA et
les commandes de production avec 100 santé et 100 énergie. Les six catégories
testées sont vaincues sans réserve négative. Le pilote choisit précisément son
orientation et ses esquives : ce résultat prouve une possibilité de victoire,
pas une difficulté validée par des parties humaines. Les positions initiales
sont préparées ; les victoires préalables du world boss le sont également.

Une [seconde sonde](homeworld-v242/hit-access-probe.mjs) vérifie un point
d'attaque physiquement libre, la ligne de vue et un coup effectivement appliqué
pour chacun des [340 emplacements](homeworld-v242/hit-access-probe.json).
Tous peuvent recevoir des dégâts. Ce contrôle ne prétend pas simuler une
expédition humaine complète jusqu'à chaque ennemi.

## Recette native dans le navigateur

```sh
node scripts/qa-homeworld-hunts-v242.mjs /mnt/data/qa-v242
```

URL locale : `http://127.0.0.1:4173/qa-v242/`. Le serveur de prévisualisation
sert les vraies ressources du dépôt. La fixture utilise les composants,
renderers, simulation, stockage et règlement du jeu. Ses données sont isolées
sous le préfixe `qa-homeworld-v242.`.

Les [14 observations](homeworld-v242/browser-observations.json) conservent les
attributs DOM, les textes et les métadonnées Canvas. Les actions passent par
les boutons, sélecteurs et touches visibles. Aucun état de jeu ou contenu de
sauvegarde n'a été injecté depuis la console du navigateur.

Les scènes isolées sont explicitement nommées : elles placent le chasseur au
seuil, près d'un escalier ou d'un adversaire et ne règlent pas de sortie. Le
scénario du world boss prépare les deux dominants vaincus ; il vérifie son
apparition et son combat, sans revendiquer leur défaite jouée dans le navigateur.
Le parcours du Garage utilise au contraire le véritable checkpoint et le
véritable règlement de campagne.

### Grotte et combat

E ouvre réellement la galerie haute de la Couronne Froide depuis son seuil.
Le chargement suspend la simulation jusqu'au décodage du décor et de ses
créatures. Les prédateurs acquièrent leur cible et infligent des dégâts ; une
défaite ramène au Garage dans cette scène isolée.

Dans la chambre profonde préparée, le boss, ses gardes, les barres de santé,
les lames, le plasma et l'esquive apparaissent dans la scène. Les essais ont
observé les phases 2 et 3, le couloir de charge et l'ouverture renforcée. La
capture finale ci-dessous montre un tir à 36 dégâts hors ouverture. Le carnet
sépare la victoire du relevé de chambre ; être présent ne complète pas le
contrat à la place du joueur.

![Combat dans la chambre profonde](homeworld-v242/cave-combat-final.jpg)

### Territoire élite, carte et transport

Au seuil de la Mer de Verre, le profil Blooded reçoit le refus de rang. Le
profil Élite sans contrat profond reçoit le refus correspondant. Le profil de
recette avec prérequis préparés permet une entrée réelle avec E, en glisseur.
Le lot de neuf ressources de terrain et les sprites de créatures passent à
`ready`, avec 27 adversaires présents dans la simulation locale.

F laisse le transport à **650 / 900**, tandis que le chasseur se retrouve à
**714 / 900**. L'état **99,25** et la réserve **100** du transport sont
conservés. La carte montre le corps garé, les deux camps, six secteurs, les
grandes proies, le world boss dormant et les quatre types de passages. Choisir
Mâchoire de Verre produit un trajet praticable de **15 610 unités** à pied.

![Carte locale et destinations de la Mer de Verre](homeworld-v242/elite-map.jpg)

Le glisseur de clan garde son indicateur de transport historique ; cette
recette ne lui attribue pas une nouvelle illustration. Les poses natives
disponibles du Skimmer des dunes et de Kha'Rha restent utilisées par leurs
identités respectives. Le panneau de revue 3D du glisseur est indisponible dans
la fixture partielle ; cela ne bloque pas la traversée.

### Géant et boss mondial

Le Porte-Canopée apparaît dans la jungle avec **1 000 santé**. Sa frappe inflige
27 dégâts au chasseur ; le plasma exploite ensuite une ouverture à 99 dégâts.
La pause arrête la simulation.

![Porte-Canopée dans son territoire extérieur](homeworld-v242/elite-giant.jpg)

Le Grand Veilleur du Ressac apparaît dans l'essai préparé de la Côte des
Léviathans avec **1 700 santé**. Son annonce d'éveil, sa forme corporelle, le
tir plasma et l'anneau d'attaque avec centre sûr sont visibles. Le premier tir
hors ouverture retire 36 santé ; les deux prises préalables sont clairement
des données de scénario.

![Boss mondial et annonce de son onde](homeworld-v242/world-boss.jpg)

### Départ du Garage, reprise et règlement

La recette lance une nouvelle sortie à pied depuis **Partir**. Après les
commandes de marche et la pause, le checkpoint est disponible. Un rechargement
affiche **Reprendre la traversée**, puis restaure l'activation V242, le mode à
pied et les commandes conservées. L'observation après reprise indique un
checkpoint de **68 pas** ; l'observation suivante en indique **383**. Le
chasseur a parcouru **135,625 unités**, sans découverte ni prise.

Les valeurs du HUD sont rafraîchies moins souvent que la simulation : la
première observation de pause montre encore 20 pas et l'ancien attribut du
registre, alors que le checkpoint effectivement rechargé contient 68 pas.
Cette observation n'est pas présentée comme une égalité instantanée entre
les deux vues. Le rejeu exact de la chasse et du checkpoint intérieur est
établi séparément par le test de campagne enregistré.

Le retour depuis la capitale clôt ensuite la sortie : **un retour archivé**,
aucun checkpoint en attente, aucun contrat, honneur ou trophée artificiellement
attribué. Les scènes préparées de combat précédentes n'ont pas contaminé ce
registre. La remise d'un véritable contrat souterrain est couverte par le
parcours physique de la suite campagne, décrit plus haut.

## Corrections et limites

Le retour réel de la grotte de la Première Cité révélait un raccord de
navigation traversant un assemblage. Le wrapper V242 rejoint maintenant
l'approche dégagée de chaque seuil et vérifie aussi le segment entre la
position courante et le prochain repère. La dépose devant une grotte ou un
hall garde un trajet piéton distinct ; F reste une action du joueur. Un
changement de mode dans une extension recalcule immédiatement son guidage.

Un rechargement de l'onglet a signalé un crash du renderer pendant les
vérifications. Une nouvelle ouverture a permis la suite des scénarios ; cette
première tentative n'est pas comptée comme réussie. Aucun résultat de FPS ou
de stabilité prolongée n'en est déduit.

Les territoires utilisent une organisation commune de six secteurs, adaptée
aux biomes, clans et ressources existants. Les trente contrats déclinent trois
structures d'objectifs ; ils ne représentent pas trente intrigues dialoguées
indépendantes. Les grandes proies réutilisent des archétypes et planches du
projet ; la V242 ne produit pas quarante jeux d'animations entièrement nouveaux.

Les world boss appartiennent à la campagne solo locale. Aucun serveur MMO,
horaire partagé, coopération en ligne, nouveau niveau numérique du personnage
ou validation humaine de l'équilibrage n'est déclaré. La durée maximale de
sortie active reste trente minutes ; pause, carte et chargements l'arrêtent.

Les références graphiques sont des adaptations du lore du projet, en attente
de revue humaine : aucune fidélité canonique 1:1 n'est certifiée par cette
recette. Pas de build complet Next/vinext, de typage global ni d'essai sur
appareil mobile physique. Les workflows du commit publié sont rapportés dans
la PR. Ce travail ne fusionne ni PR252 ni main et ne demande pas de déploiement
de production.
