# Vocalisations et PHG — continuation V277

Suite du chantier : [reprise V278 du 10 décembre 2026](reprise-vocalisations-phg-v278-20261210.md).

Base : `main`, commit `86fa64f75eca9a109f620591c6a9b9fdddac4679`, après fusion des PR #302 et #291. Cette continuation conserve les programmes de campagne, les captures acquises, les dispositifs physiques et l'arsenal intégré en V275/V276.

La continuation est ensuite raccordée à `0165053d205959a1992e29d0fce58ea30dd5cf54`, qui intègre la PR #305 de capture, déploiement et persistance de la Réserve. Les contrôles CI de V277 doivent porter sur cet assemblage ; les relevés locaux ci-dessous restent attachés à leur source initiale.

## Programmer et écouter avec les commandes du jeu

Dans la pause, les deux programmes possèdent maintenant des boutons « Voix précédente » et « Voix suivante ». La navigation native à la manette atteint ces boutons ; le menu déroulant reste disponible au clavier et au pointeur. Le cycle saute les captures non acquises et passe par la même écriture de campagne que les autres réglages. Un échec de sauvegarde conserve le programme confirmé.

Le bouton « Écouter la voix » déclenche une préécoute réelle. Le son utilise les canaux du jeu et les mêmes extraits que les dispositifs. Un deuxième appui arrête l'écoute ; une autre voix remplace la précédente. Le son de préécoute est centré et reste privé au menu : aucun événement de perception n'est envoyé aux proies et aucune vocalisation du visage du chasseur n'est déclenchée.

La durée de cette écoute suit une horloge de présentation pendant que la chasse est figée. Reprendre, relancer, quitter, masquer la page ou perdre le focus coupe le canal. Une indisponibilité audio ne met pas un son en attente pour le jouer plus tard. Le choix du programme et les appareils déjà déployés ne changent pas en écoutant un extrait.

Les commandes du panneau conservent une cible tactile d'au moins 44 pixels. Après récupération ou neutralisation, le focus rejoint une action du dispositif suivant ou le titre de la liste, sauf si le joueur l'a déjà déplacé ailleurs.

## Smart Disc : terminer réellement le trajet

Le retour du Smart Disc vérifie désormais le dernier segment contre les obstacles avant de rendre l'arme. Une trajectoire de retour bloquée ou expirée laisse un objet physique inoffensif au dernier point atteint. Le modèle lancé et son emplacement d'équipement sont conservés. Le disque tombe sur son support, reste sauvegardable et se récupère une seule fois en le rejoignant par un passage libre.

Un disque déposé ne reste pas affiché comme « en vol » et ne peut pas être rappelé une nouvelle fois. Le ramassage ne passe pas à travers une paroi fine. Un retour dégagé continue à rendre le disque au gant. Le sol arrête aussi un lancer dirigé vers le bas. Les variantes PHG, City et Ancient utilisent cette même règle.

Il s'agit du comportement de récupération physique de La Longue Chasse. Les délais et distances ne sont pas présentés comme des valeurs officielles de Hunting Grounds. Le rappel de sécurité du grappin câblé conserve son contrat historique.

## Ressources et preuves

La continuation The Isles teste un ordonnanceur qui rend la main au navigateur après une trame de plus de 50 ms. Les trames ordinaires conservent leur appel RAF direct. La scène, les textures, le rayon de chargement et les seuils de fraîcheur restent inchangés. Cette correction reste candidate jusqu'aux recettes isolées de réception et de jeu à deux clients ; le résultat détaillé figure dans [le suivi The Isles V277](isles-v277-20261209.md).

La liste bornée de la recette native passe de 182 à 241 fichiers. Les 59 ajouts existaient déjà dans le dépôt ; la recette précédente ne les matérialisait pas dans son checkout partiel. Aucun remplacement artistique n'est généré pour combler ce défaut de préparation.

Les preuves de cette continuation sont conservées dans `production/phg-mimicry-arsenal-20261209/v277/`. Les rapports V275/V276 restent historiques. Les essais incomplets ou échoués conservent leur état ; les résultats de cette version sont consignés séparément.

Avant publication, les tests natifs du disque et leurs régressions donnent 32/32, la préécoute 9/9 et l'ordonnanceur avec ses sondes 13/13. La recette de pause a confirmé la navigation à la manette et servi 182 ressources demandées sans absence avant interruption. Les deux premiers essais se sont arrêtés dans le contrôle temporel de la préécoute ; le troisième a perdu son renderer. Le scénario de seize contrôles et les deux scénarios réseau sont donc également exécutés sur des machines CI isolées. Ces résultats locaux ne sont pas assimilés à une validation complète du navigateur.

La première qualification CI sur `8e239752` confirme la compilation complète et les parcours natifs d'équipement. Le receveur The Isles réussit 13/13. L'interface mimicry atteint 13/16, avec 213 ressources servies, aucune absence observée et aucune erreur navigateur collectée. Son scénario de cadavre appelait le contact létal pendant la pause ; il reprend désormais la chasse par la commande tactile avant ce contact. La recette à deux clients atteignait 4/21 avant trois changements de vision coalescés dans une même image ; elle attend désormais chaque mode affiché. Ces défauts de préparation et leurs rapports d'origine sont conservés dans les sous-dossiers `ci-8e239752` et `native-mimicry-ci-8e239752`.

Les tests extrayant les callbacks de reprise et de perte de focus sont également raccordés au vrai contrôleur de préécoute et vérifient son arrêt et sa libération. Aucune assertion historique n'est supprimée. Les résultats finaux et l'inventaire officiel correspondant à la tête qualifiée sont suivis séparément dans `docs/qa/current-integration-20261208/`, sans attribuer les résultats de `8e239752` aux corrections suivantes.

Sur `23eac604`, la recette native mimicry réussit **16/16** : corps admis par le dégât létal natif, ancrage et voix choisie, neutralisation sans remboursement, capteur seul et commandes clavier/manette/tactile. Les **241 ressources ont réellement été servies**, sans absence ni erreur navigateur collectée. Le contrôle Canvas2D des effets d'armes réussit ses **36 comparaisons de pixels**, dans quatre visions et sur cinq types de projectiles ; ce sont des surfaces de calibration, pas une certification artistique de personnage. Les suites de campagne et d'abordage confirment les callbacks de reprise corrigés. Ces rapports et deux captures représentatives sont conservés dans `production/phg-mimicry-arsenal-20261209/v277/native-mimicry-ci-23eac604/`.

## Limites artistiques

La validation des commandes, de l'audio, des collisions et de la sauvegarde ne certifie pas les illustrations 1:1. Les cinq images PHG V275 gardent leur statut `generated-unvalidated` / `not-certified-1-to-1`. Les références Elder et Wrist Launcher encore partielles sont documentées dans [l'audit V276](phg-art-v276-20261209.md).
