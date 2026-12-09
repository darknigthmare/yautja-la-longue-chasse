# SYS-02 R1E — Retour du cotre, journaux saturés et reprise après abordage

**Bilan ultérieur du même jour :** [continuité des coques et validation Chromium](SYS02-CONTINUITE-REPRISE-VALIDATION-R1E-20261208.md). Les contrôles navigateur y sont désormais exécutés dans un harness isolé ; les limitations historiques de cette fiche restent datées. Les vrais transferts physiques demeurent à produire.

**8 décembre 2026 — correction du prototype R1E-B/C1/D1, préparée pour la PR #278.**

Cette livraison prolonge le [pilotage et le sas tactiques](SYS02-PILOTAGE-SAS-TACTIQUE-R1E-C1-D1-20261208.md). Le cotre reste une création originale du jeu, avec une mobilisation à **180 marques**, deux places passagers prévues, une couchette médicale prévue, quatre unités cargo prévues et **aucune capacité de remorquage**. Ce lot ne modifie ni son acquisition ni ses capacités et ne crée aucun passager.

## 1. Deux impasses effectivement reproduites

Le pilote arrêtait toutes les commandes après 80 actions tactiques, le sas après 32 manœuvres, et le journal de sortie après 96 ordres. Un joueur pouvait atteindre ces limites en corrigeant plusieurs fois sa voie ou en rouvrant/refermant le sas. Même avec du carburant, il ne pouvait alors plus freiner, libérer les pinces ou confirmer le retour. Le journal demeurait lisible, mais sa sortie restait active et verrouillait la route personnelle.

Une seconde impasse croisait secours et abordage : réserver un cotre pendant un contact hostile était possible, alors que le rappel et le règlement de cet abordage se bloquaient réciproquement. Un incident pouvait aussi masquer temporairement le contact hostile déjà tiré sur la même étape.

Ces cas ont été reproduits sur les modules de production du commit `41e5e85b742b0e87c8360fab647a44618057d7d7`. Les ajouts d'arrimage, leur interface, leurs tests et la correction de plancher de coque présents ensuite jusqu'à `915558b` ont été conservés lors de la reprise.

## 2. Parcours ajouté : retour guidé, une manœuvre par action

Le poste propose un **retour guidé au hangar**. Son engagement met fin aux opérations libres sur le signal. Chaque activation du bouton exécute exactement la prochaine commande légale du moteur existant, puis utilise l'écriture de campagne existante avant d'annoncer le résultat.

| État de départ | Prochaine opération | Conséquence |
| --- | --- | --- |
| Préparation au hangar | Annuler le départ | Clôture sans vol, sans remboursement |
| Vol aller sous poussée | Réduire la poussée d'un cran | Position et carburant conservés pendant le freinage |
| Sas ouvert | Refermer les trappes | Le sas reste attaché |
| Pression équilibrée | Dépressuriser le sas fermé | Le joint demeure en place |
| Joint posé | Défaire le joint | Les deux pinces restent attachées |
| Deux pinces attachées | Libérer tribord, puis bâbord lors de l'action suivante | Départ impossible avant libération complète |
| Sas encore non analysé | Vérifier le dégagement | Respect du prérequis de reconnaissance |
| Couloir de séparation libre | Éloigner le cotre | Une unité de carburant consommée |
| Cotre prêt au retour | Engager le demi-tour | Aucune traversée instantanée du trajet |
| Trajet retour | Choisir une voie de dégagement, régler la poussée, avancer d'un secteur à chaque poussée | Une unité de carburant par secteur |
| Point de départ rejoint | Freiner, recentrer, confirmer l'arrivée | Clôture `closed-no-extraction` |

Les avaries, les impacts déjà subis, le carburant, le reçu de mobilisation et l'identité du cotre sont conservés. Une fermeture de sas ne fait pas voyager le cotre ; une poussée ne couvre qu'un secteur ; la clôture intervient seulement au point de départ. Le joint instable conserve son refus d'équilibrage et autorise la procédure inverse de dégagement.

## 3. Journal et compatibilité

Le propriétaire de l'état reste `spaceRoutesV159.rescueSortieLogR1EB`, sans nouvelle sauvegarde parallèle.

- Les **96 ordres ordinaires** restent limités et sont rejoués selon leurs règles historiques. Les plafonds de 80 actions de pilotage et de 32 manœuvres de sas restent applicables aux commandes libres.
- L'ordre additionnel `safe-return-step` possède une **réserve distincte de 32 actions**. Le journal entier reste borné à **128 entrées**.
- Le plan est recalculé depuis le journal validé. Le fichier importé ne peut imposer ni commande interne, ni position, ni carburant, ni état de pression, ni réussite.
- `safeReturnSteps` est un relevé dérivé ; il n'est pas un champ accepté dans le reçu sauvegardé. Dès sa première valeur, toute reprise des commandes libres est refusée, y compris après import.
- La réserve permet de dépasser les anciens plafonds uniquement pour la prochaine opération de retour. Elle ne contourne aucun prérequis de pression, pince, carburant, vitesse ou position.
- L'historique ancien n'est ni tronqué ni compacté. Les sorties historiques sans cockpit restent sans cockpit et rentrent par leurs commandes de secteur existantes.
- Sur les distances actuellement admises, de un à huit secteurs, le retour le plus long depuis un sas ouvert demande au plus **20 manœuvres**, dans la réserve de 32. Cette borne doit être réévaluée avant d'étendre la longueur des routes ou d'ajouter un état de sas.
- Une sortie clôturée refuse toute étape supplémentaire. Un journal incohérent avant l'engagement du retour reste refusé.

Le schéma de reçu conserve sa version 1 avec un nouvel ordre explicite. Les anciens journaux restent lisibles par ce code ; une ancienne version du jeu qui ne connaît pas cet ordre ne doit pas servir à recharger une sauvegarde contenant un retour guidé.

## 4. Abordages et rapports en attente

`spaceRescueContactBlockedV1` applique le verrou avant la réservation et les manœuvres libres. Il regarde aussi le contact hostile déjà tiré sur l'étape courante, même lorsqu'un incident prioritaire masque encore son interface.

Deux issues réparent les anciens états bloqués après validation de la route, de l'accusé radio et du reçu de sortie :

1. Une préparation encore au hangar peut annuler son départ.
2. Un cotre déjà en vol peut exécuter uniquement la prochaine étape valide de retour guidé.

Cette exception concerne le **cotre de secours**. Le voyage du chasseur, son lieu, sa coque, le contact hostile et les rapports non enregistrés restent présents. Les commandes d'avance ou de demi-tour du chasseur conservent leurs verrous. Le règlement de l'abordage reste une action séparée ; rentrer le cotre ne produit aucun résultat de combat.

## 5. Raccords réels

| Fichier | Responsabilité |
| --- | --- |
| `app/game/systems/spaceRescueSafeReturnR1E.ts` | Calcul de l'unique prochaine manœuvre de retour |
| `app/game/systems/spaceRescueSortieR1EB.ts` | Autorité du journal, réserve bornée, mode de retour exclusif et rejeu |
| `app/game/systems/spaceRescuePilotR1EC.ts` | Pilotage et consommation réels, avec réserve de retour explicite |
| `app/game/systems/spaceRescueDockingR1ED.ts` | Préconditions de sas/pinces maintenues pendant le dégagement |
| `app/game/SpaceRescueSafeReturnPanelR1E.tsx` | Annonce de l'engagement et bouton de prochaine manœuvre |
| `app/game/SpaceRescueSortiePanelR1EB.tsx` | Raccord aux consoles de pilotage et d'arrimage ; commandes libres désactivées en retour |
| `app/game/systems/spaceTravelBoardingV1.ts` | Verrou hostile/rapport et exceptions prouvées |
| `app/game/GameClient.tsx` | Écriture de campagne existante avant confirmation de l'action |

Les corrections TypeScript stabilisent les valeurs validées avant les callbacks et réduisent explicitement les types de commandes. Elles n'assouplissent aucune validation d'import. Trois expressions JSX de la console radio, précédemment mal échappées, ont également été corrigées.

## 6. Preuves et reproductibilité

Deux nouveaux fichiers couvrent **17 scénarios** : `tests/space-rescue-safe-return-r1e.test.mjs` (10) et `tests/space-rescue-contact-lock-r1e.test.mjs` (7). Un de ces scénarios contient 24 trajets supplémentaires : les huit distances admises, chacune avec trois alignements de sas.

Le test de campagne acquiert réellement le vaisseau et recrute les trois spécialistes par les systèmes existants. Il réserve le cotre, atteint la saturation de pilotage, puis exporte et importe la campagne après chaque étape du retour. Il vérifie le débit unique, l'historique de recrutement, l'identité du vaisseau, les dégâts et l'absence de récompense ou de passager ajouté.

Les tests historiques qui construisaient une campagne volontairement invalide vérifient désormais le rejet dès l'export, puis le rejet séparé de son JSON à l'import. Les missions préalables manquantes de la fixture d'équipage sont accomplies par `applyMissionResult` ; les restrictions de campagne restent intactes.

La CI ciblée récupère les manifestes JSON réellement importés, les types et les sources de configuration nécessaires. Elle génère les types Next avant le contrôle global et emploie la limite de mémoire Node déjà utilisée dans les autres contrôles du dépôt. Les versions du lockfile sont conservées.

**Recette navigateur bloquée dans cet environnement :** le wrapper Chromium était présent sans son binaire ; le téléchargement officiel du navigateur associé à la version Playwright du projet a retourné HTTP 403. Aucun clic, contrôle tactile/manette, rendu visuel ou screenshot de ce lot n'est déclaré validé. Le rendu serveur et les tests de logique ne remplacent pas cette recette.

### Bilan local final

Code de référence : `da0aa57bfc9bf8245780668aa390f341056c493c`. [Commandes exactes, versions, empreintes des fichiers et preuve d'équivalence JSX](SYS02-REPRISE-PREUVES-20261208.json).

| Contrôle exécuté | Résultat |
| --- | --- |
| Deux groupes de tests du workflow, 14 fichiers | **132/132 réussis**, aucun échec ni test ignoré, 74,069 s |
| Nouveaux scénarios retour/reprise et contacts | **17 réussis**, inclus dans les 132 |
| Génération officielle des types Next | Réussie, code de sortie 0 |
| TypeScript global, heap 6 Gio | Réussi, code de sortie 0 |
| ESLint, 25 fichiers de production, `--max-warnings=0` | Réussi, code de sortie 0 |
| Six corrections d'apostrophes JSX | JavaScript émis et HTML SSR identiques avant/après |
| Navigateur réel | **Bloqué avant démarrage**, zéro scénario exécuté |

Les tests comportementaux et le typecheck global ont précédé uniquement les corrections d'apostrophes JSX, sans changement du JavaScript émis. Le lint a ensuite été rejoué sur les sources finales. Les vérifications locales utilisent Node 24.22.3, TypeScript 5.9.3 et Next 16.3.5 ; le workflow utilise Node 22.

La présence de ces résultats locaux ou d'un workflow n'est pas une preuve de réussite GitHub Actions. La fusion et le déploiement restent distincts de cette validation.

## 7. Périmètre restant

Le lot rend les sorties de secours reprenables et leur retour possible dans le prototype tactique. Le système de secours complet reste **PARTIEL** : navigation reliée aux coordonnées de campagne, stocks mutualisés du Clan Ship, horloge mondiale, intérieurs traversables, triage, occupants physiquement présents, manifestes de passagers/cargo, évacuation, remorquage, épaves persistantes et sprites/animations fidèles aux sources restent à produire selon la [spécification R1E](SYS02-SECOURS-REMORQUAGE-EPAVES-R1E-20261208.md).

Aucune fusion de `main`, publication Vercel, validation artistique 1:1 ou fin de chantier SYS-02 n'est établie par ce document.
