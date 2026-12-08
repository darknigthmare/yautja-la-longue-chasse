# Éclaireurs V1 — vol, liaison et relevés temporaires

## Portée de cette implémentation

`app/game/systems/huntScoutV1.ts` fournit le moteur de reconnaissance des trois
identités ci-dessous. Le moteur est pur : il renvoie un nouvel état et des
événements ; il n’écrit ni dans les ennemis, ni dans le stockage, ni dans React.
Le raccord à `HuntCanvas`, au rendu, aux commandes et aux checkpoints appartient
au lot d’intégration parent. Ces notes ne certifient pas ce raccord à elles seules.

| Identité | Référence | Comportement distinct |
| --- | --- | --- |
| `falconer-drone` | Dispositif mécanique de *Predators* ; représentation licenciée NECA/Hot Toys | Un éclaireur réutilisable non armé, batterie conservée après retour. |
| `witch-scout-drone-phg` | Annonce officielle IllFonic du 24 avril 2025 | Unité jetable, camouflage après déploiement, impulsions donnant des relevés temporaires ; aucune restitution de charge au rappel. |
| `clan-wing-scout-original` | Création originale du jeu | Animal ailé, observation visuelle, lien de dressage limité, fatigue et repos sur le porteur ; aucune attribution à un animal canonique de Falconer. |

Références :

- [IllFonic — The Witch Predator has arrived!](https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352)
- [NECA — Camo Cloaked Falconer](https://store.necaonline.com/blogs/news/closer-look-predators-series-7-camo-cloaked-falconer-predator-action-figure)

Toutes les statistiques, commandes, durées, contraintes de liaison, règles de
visibilité et réserves présentées ci-dessous sont des adaptations propres à
*La Longue Chasse*. Elles ne mesurent pas les capacités du film ou de PHG.

## Contrat de jeu

Les coordonnées sont des centres dans le monde, en pixels, avec Y orienté vers
le bas. `world.owner` correspond à l’ancrage de portage du personnage ; la
position d’un ennemi est également son centre. Les obstacles sont des
rectangles solides, exprimés dans le même espace. L’appelant transmet les
obstacles réellement présents, en excluant les piliers déjà brisés.

`createHuntScoutV1` ne se rappelle pas à chaque changement d’arme. Une mission
conserve **un état par identité**, y compris lorsque son modèle n’est plus
l’arme active. Le constructeur initialise une nouvelle mission, ou un nouvel
équipement déjà autorisé par le propriétaire de sauvegarde. Il ne sert jamais
de repli silencieux à un checkpoint corrompu.

`commandHuntScoutV1` accepte les ordres suivants :

- **Déployer** : vérifie place, passage, santé, batterie/endurance et stock ; le
  stock jetable est débité une seule fois après acceptation.
- **Suivre** : rejoint une position devant et au-dessus du porteur.
- **Rester** : conserve la position actuelle, avec perception et consommation.
- **Sonder un point** : rejoint physiquement un point autorisé puis reste sur place.
- **Patrouiller** : rejoint le centre choisi, puis alterne entre deux extrémités
  distantes de 140 pixels au total, avec collisions et autonomie inchangées.
- **Rappeler** : retour physique pour Falconer/l’animal ; fin de service sans
  remboursement pour l’unité jetable de la Sorcière.
- **Récupérer** : ramassage à moins de 52 pixels avec ligne de vue, après chute.
  Un appareil détruit revient endommagé ; le ramassage ne soigne pas et ne
  recharge pas. Récupérer une épave jetable ne rend pas sa charge.

Le moteur ne facture pas l’énergie du joueur. Le raccord de l’arme doit débiter
son coût existant **uniquement après l’acceptation** du déploiement. L’animal
possède son endurance propre ; le profil d’arme original doit être gratuit en
énergie technologique. Les commandes refusées conservent l’état d’origine.

## Information réellement obtenue

Une impulsion contrôle, dans cet ordre, l’existence et l’état vivant de la cible,
sa portée, la ligne de vue, la liaison avec le porteur et le nombre maximal de
relevés. Elle copie l’identifiant, la position observée et deux dates de
simulation. Elle ne conserve aucune référence vers l’objet ennemi.

Lorsqu’une proie passe derrière un mur, son dernier relevé reste à la dernière
position observée jusqu’à son expiration. Le moteur ne suit pas ses coordonnées
cachées et ne sait pas immédiatement qu’elle est morte hors de vue. Une nouvelle
observation visible peut remplacer le relevé. L’interface dessine ces marqueurs
figés ; elle ne doit pas les transformer en `enemy.scanned = true` permanent.

Le brouillage empêche les nouveaux relevés des deux drones. Falconer tente un
retour après 0,75 seconde de perte de liaison. Le drone jetable s’éteint après
deux secondes sans liaison. L’animal ignore le brouillage électronique mais
reste limité par la distance de son lien de dressage. Les ordres à distance sont
refusés pendant une perte de liaison ; le retour autonome reste possible.

| Paramètre de jeu | Falconer | Sorcière | Animal original |
| --- | ---: | ---: | ---: |
| Vitesse maximale, px/s | 250 | 210 | 235 |
| Rayon de collision, px | 9 | 9 | 12 |
| Portée visuelle, px | 360 | 250 | 310 |
| Portée du lien, px | 840 | 700 | 620 |
| Intervalle des impulsions, s | 0,9 | 1,4 | 1,1 |
| Durée du relevé, s | 3 | 3,2 | 2,5 |
| Autonomie en activité, s | 36 | 14 | 30 |
| Réserve déclenchant le retour | 24 % | Sans retour | 28 % |
| Points de vie | 35 | 20 | 55 |
| Relevés simultanés maximum | 6 | 8 | 4 |
| Réserve consommable initiale | Sans objet | 2, configurable 0–6 | Sans objet |

La batterie technologique ne remonte pas au portage. L’animal vivant récupère
progressivement au portage, à raison d’une réserve complète en 18 secondes.
Toute réparation/recharge externe reste à traiter par le service de clan et
la sauvegarde qui en sont propriétaires ; le moteur de mission ne les invente pas.

## Navigation, chute et reprise

Le déplacement utilise une vitesse et une accélération bornées avec sous-pas
fixes de 1/60 s. Une commande de rappel ne change pas instantanément la position.
Le rattachement final est autorisé uniquement dans l’enveloppe de rattrapage de
14 pixels, avec ligne de vue libre.

Le graphe local de visibilité utilise au maximum les coins de seize obstacles
proches. **Tous les obstacles transmis restent vérifiés lors des traversées** :
un obstacle omis des coins de routage n’est jamais ignoré pour les collisions.
L’absence de route sûre provoque une attente puis un retour ou un atterrissage.
Ce graphe n’est pas une garantie de chemin optimal dans toutes les cartes.
Il est recalculé au besoin et au maximum toutes les 0,6 s en vol normal ; un
obstacle dynamique qui coupe le segment en cours force une nouvelle recherche.

Une réserve vide, un blocage prolongé ou la perte du porteur provoque un
atterrissage. `damageHuntScoutV1` doit être appelé par le combat sur un **contact
ennemi réellement confirmé** ; la fonction ne détecte pas les projectiles à la
place de `HuntCanvas`. À zéro PV l’éclaireur tombe verticalement jusqu’au sol ou
au dessus d’un obstacle, puis attend une récupération de proximité.

`delta = 0`, un delta négatif ou non fini n’avance rien. Un appel consomme au
maximum 0,25 seconde ; une longue suspension d’onglet ne devient pas des minutes
de vol, de repérage ou d’usure hors champ.

`isHuntScoutSnapshotV1` vérifie identité, phase, ressources bornées, compteurs,
dates et durée des observations, absence de doublons et tailles des routes.
`restoreHuntScoutV1` retourne une copie indépendante ou `null`. Il ne recharge
jamais automatiquement les stocks invalides. La sauvegarde englobante décide
ensuite comment présenter un checkpoint irrecevable.

## Vérification exécutée pour ce module

Le 8 décembre 2026 :

- `node --experimental-strip-types --test tests/hunt-scout-v1.test.mjs` :
  **17 tests réussis**, aucun échec ni test ignoré.
- ESLint ciblé sur le moteur et sa suite, `--max-warnings=0` : réussi.
- TypeScript strict ciblé sur `huntScoutV1.ts`, sans émission : réussi.
- `git diff --check` : réussi.

La suite simule de vrais déplacements autour d’un obstacle, un mur infranchissable,
les deux stocks de la Sorcière, le rappel physique, la fatigue, le brouillage,
les relevés cachés et expirés, la chute et la récupération sans réparation,
les pas temporels variables et l’aller-retour de checkpoint. Elle ne certifie
ni les sprites, ni les pixels du navigateur, ni les performances du jeu complet.

## Vue des ordres et rendu séparé

`HuntScoutOrdersV1.tsx` affiche le modèle, sa phase, la batterie ou l’endurance,
les PV et les unités jetables restantes. Ses boutons natifs transmettent les
ordres au propriétaire de la simulation. Les actions sont bloquées pendant
la pause transmise par le parent, la perte de liaison, un changement incohérent
de modèle ou les états incompatibles. Le ramassage demande une proximité réelle
avant de devenir disponible ; le moteur vérifie encore la ligne de vue.

Le bouton de la Sorcière porte le libellé **Désactiver**, distinct du rappel d’un
éclaireur réutilisable. Une épave jetable consommée n’empêche pas de déployer une
autre unité disponible ; elle ne se répare pas en réutilisant la même charge.

`huntScoutRenderingV1.ts` expose `drawHuntScoutV1(context, bank, scout)` et
`huntScoutSpriteIdV1(bank, scout)`. La première fonction se dessine après la
transformation de caméra, en coordonnées monde, et retourne si un vrai sprite
a été dessiné. Elle restaure les propriétés du contexte Canvas.

- Falconer choisit la source native droite ou gauche correspondante. Une source
  manquante n’est pas remplacée par une version miroir de l’autre orientation.
- L’animal alterne uniquement entre les images de vol effectivement chargées.
  Une pose manquante utilise un dessin disponible, sans générer artificiellement
  un nouveau battement d’aile. Le repos utilise la pose perchée si disponible.
- Le camouflage rend le vrai bitmap translucide. Les marqueurs conservent les
  positions copiées et affichent leur âge ; même après rangement du drone, leur
  disparition dépend de leur date d’expiration.

Validation additionnelle du 8 décembre 2026 :

- `tests/hunt-scout-view-v1.test.mjs` : **8 tests réussis**, aucun échec ni test ignoré.
- ESLint ciblé sur le composant, le renderer et la suite : réussi sans avertissement.
- TypeScript strict ciblé, avec les déclarations CSS de Next : réussi.

Cette suite additionnelle rend le vrai composant en SSR et enregistre les appels
Canvas du vrai renderer. Elle utilise des métadonnées et objets image synthétiques
déclarés dans le test. Elle vérifie les contrats de rendu et de commande, pas les
pixels, la présence des PNG de production ou un parcours interactif du navigateur.
Les deux suites de ce sous-lot totalisent **25 tests**.
