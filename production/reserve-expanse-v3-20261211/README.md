# Réserve — terrains étendus et déploiement stratosphérique

## Livraison

Les quatre réserves déjà présentes — **Vharuun, Avar’Kesh, Khar-Duun et Iskhel** — conservent chacune leurs sept secteurs et leurs connexions principales. Les nouvelles préparations utilisent une implantation plus vaste, identifiée séparément dans les données pour laisser intactes les sorties et coordonnées historiques. Il ne s’agit pas de 28 lieux supplémentaires.

Le pupitre emploie désormais une composition sombre en métal, des accents bronze et rouge, un panorama du monde choisi, le véritable appareil de départ et un manifeste lisible. Une préparation historique affiche une action explicite pour choisir les grands secteurs ; elle n’est pas convertie silencieusement.

## Terrain et échelle

- Largeur du sol multipliée par 2,4 dans chaque secteur. Aire du sol multipliée par 5,28 en isométrie et 4,32 dans les scènes avec profondeur latérale ; profondeur des passages de profil conservée.
- Les dimensions des personnages, failles et volumes du décor ne suivent pas ce multiplicateur. Des couverts supplémentaires, des paliers intermédiaires et des repères propres au biome occupent le terrain agrandi.
- Les passerelles intermédiaires respectent la portée calculée avec la vitesse et la gravité du contrôleur, avec 20 % de marge sur les réceptions ascendantes. Le haut de leur art reste attaché à la surface physique.
- Les arbres des jungles sont réancrés sur des appuis dégagés. Chaque secteur jungle conserve des arbres grimpables et au moins une liaison physique entre ramures.
- Les humains, Yautja, grandes créatures, montures et chiens utilisent des enveloppes de rendu distinctes partagées par le largage et le terrain. Les cadres natifs, leurs proportions et leurs pivots au sol restent la référence du rendu.
- Le vaisseau de retour passe d’une boîte de 290 × 210 à 760 × 506 unités de rendu. La coque orbitale n’est plus réduite par une hauteur maximale qui la ramenait presque à la taille d’un personnage.
- Les nouveaux points de dépose séparent les silhouettes des proies et de l’acolyte en projection isométrique. Les règles ordinaires de suivi du groupe ne sont pas modifiées.

| Réserve | Décors avant → après | Obstacles avant → après | Plateformes avant → après | Arbres grimpables avant → après | Couverts avant → après |
| --- | ---: | ---: | ---: | ---: | ---: |
| Vharuun | 50 → 128 | 14 → 65 | 9 → 23 | 32 → 49 | 59 → 102 |
| Avar’Kesh | 50 → 128 | 15 → 63 | 10 → 26 | 32 → 51 | 59 → 102 |
| Khar-Duun | 45 → 124 | 15 → 67 | 9 → 23 | 0 → 0 | 21 → 49 |
| Iskhel | 49 → 122 | 15 → 65 | 8 → 20 | 0 → 0 | 21 → 44 |

`terrain-metrics.json` fournit les dimensions, aires, densités, volumes, plateformes, seuils et habitats des **28 secteurs**, avant et après. Ces nombres expriment des coordonnées du moteur, pas des mètres canoniques.

## Déploiement

Le début établit la coque équipée en vue extérieure 2D sur une haute atmosphère, puis montre les individus du manifeste en chute libre : proies transportées, caisse du paquetage, chasseur, acolytes, monture et chien lorsqu’ils sont engagés. La séparation du groupe, les traînées, les nuages, l’ouverture des parachutes ou le freinage des nacelles précèdent la réception sur la surface jouable. Une chasse de faune locale commence aussi par le vaisseau ; aucun captif supplémentaire n’est inventé pour cette séquence.

La séquence utilise uniquement les ticks du manifeste existant. Les nouvelles durées dépendent de l’identité du terrain étendu ; les horloges historiques ne changent pas. Pause, rechargement et passage du déploiement conservent le même manifeste et la même caisse, sans seconde attribution d’inventaire. Le mouvement réduit conserve les phases et supprime les oscillations décoratives.

## Vérification

**Recette finale : réussie.** 21 contrôles navigateur, aucune erreur JavaScript, aucune ressource absente parmi 87 assets natifs servis, aucune source modifiée pendant la capture. Douze captures couvrent le menu, le vaisseau, les chutes, le freinage, la surface et la reprise en desktop 1440 × 960 et mobile 390 × 844.

- 40 contrôles historiques monde, déploiement et domaine : réussis avant les derniers ajustements locaux.
- 18 contrôles combinant les nouveaux terrains et le déploiement historique : réussis après réancrage des arbres et écartement des déposes.
- Contrôle ciblé supplémentaire des quatre habitats et du départ faune locale : réussi.
- Typecheck et ESLint ciblés des composants et systèmes modifiés : réussis.
- `qa-reserve-expanse-browser-v3.mjs` monte les vrais composants Réserve et le writer, avec des prérequis de campagne déclarés, puis lance par l’interface, laisse jouer la descente, déplace le chasseur au clavier, vérifie pause/rechargement et contrôle le passage sur mobile.

Le rapport navigateur conserve les hachages de sources et de ressources ainsi que leur origine (fichier local ou blob Git natif au HEAD testé). Une modification d’une source durant l’exécution rend le rapport invalide, même si les contrôles de comportement ont réussi. `report.json` est le résultat de la dernière exécution, à consulter pour son statut final et les captures associées.

## Limites de la preuve

Les mesures et la recette prouvent le comportement, les ancrages et la cohérence des ressources employées. Elles ne constituent pas une certification de fidélité canonique 1:1. Le décor et la coque réutilisent les illustrations déjà enregistrées dans le projet ; le ciel et les effets de mouvement sont des effets vectoriels originaux. Le navigateur couvre les composants isolés et la scène de Vharuun en deux tailles d’écran ; les quatre réserves sont vérifiées par les tests physiques de terrain. Le GameClient complet et la campagne complète ne sont pas montés dans cette recette.

## Contrôle des fixtures historiques après intégration

Six fixtures déclarent maintenant explicitement le monde historique `vharuun` au lieu de dépendre du choix de préparation courant : simulation V2, tactiques V1, canopée V1, secours V1, mouvements d’habitat V2 et composition du largage V2. Leurs coordonnées, leurs scénarios et toutes leurs assertions sont conservés. Les cinq suites géométriques ont validé 80 contrôles. La première passe groupée a révélé un cas de composition supplémentaire ; sa correction est vérifiée séparément par les 9 contrôles réussis de `historical-composition-regression.log`.

Ce dernier cas a nécessité un ajustement réel et limité de présentation : avec les grands gabarits natifs, un groupe serré pouvait laisser un espace de moins de 138 px près du bord d’un écran mobile. Le nom focal peut désormais employer un cartouche compact de 110 px avant de recourir au HUD permanent. Les vérifications conservent les contraintes de non-recouvrement, les positions des acteurs et le rejeu du prochain tick. La recette navigateur de 21 contrôles a été relancée avec succès après ce correctif ; son rapport et ses empreintes sont à jour.
