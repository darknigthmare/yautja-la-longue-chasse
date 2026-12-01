# Yautja : La Longue Chasse — audit de lecture et priorités

Date de consultation : 31 août 2026.

## Périmètre réel

Le site et plusieurs fichiers JavaScript effectivement livrés par le déploiement ont été consultés. Le connecteur GitHub a renvoyé une erreur 404 pour le dépôt demandé ; il n'a donc pas été possible de lire directement son arborescence ni ses tests. Cela ne prouve pas que le dépôt n'existe pas. Aucun parcours interactif complet, aucune mesure de performances et aucune inspection visuelle de chaque image n'ont été réalisés pendant cette analyse.

Les observations ci-dessous portent sur le client livré, ses branchements et ses données. Une entrée de manifeste « available », une description de comportement ou une fonction déclarée ne prouve pas que le résultat est correctement intégré et jouable. Codex doit retrouver les sources correspondantes dans sa copie locale, car celle-ci peut être plus récente que le déploiement.

## Sources du projet consultées

- [P1] Site : https://yautja-la-longue-chasse.vercel.app/
- [P2] Dépôt fourni : https://github.com/darknigthmare/yautja-la-longue-chasse — accès impossible dans cette session.
- [P3] Client applicatif livré : https://yautja-la-longue-chasse.vercel.app/_next/static/chunks/3bre3buisz4p5.js
- [P4] Commandes, missions et découpage des mondes : https://yautja-la-longue-chasse.vercel.app/_next/static/chunks/37v1tyw4q1a8g.js
- [P5] Données complémentaires livrées : https://yautja-la-longue-chasse.vercel.app/_next/static/chunks/021olpvuuzdga.js

Les noms de chunks sont des repères de cette consultation, pas des chemins source à modifier. Les identifiants d'accès temporaires du connecteur ne sont pas inclus.

## Ce qui est déjà présent dans le code ou les données

| Constat | Repères | Conséquence pour le travail Codex |
|---|---|---|
| Le projet est livré comme application Next.js ; le client présente un jeu d'action 2D. | P1, métadonnées et scripts. | Conserver la technologie au départ. Une réécriture en 3D n'est pas un préalable à un meilleur jeu. |
| Le bouton « Jouer » conduit à l'état `ship`. Un état distinct `deck` est accessible depuis cette console. | P3 : `ship`, `deck`, `onOpenDeck`, `physical-deck-screen`. | Mettre le pont physique existant au centre du parcours plutôt que construire un troisième hub. |
| Le pont expose des branchements vers navigation, armurerie, trophées, archives, personnalisation et infirmerie. | P3 : callbacks du composant chargé pour `deck`. | Réutiliser ces services ; unifier transitions, état du joueur et navigation de retour. Le contrôle effectif du pont reste à tester. |
| Le chasseur de présentation est assemblé en couches et pièces articulées. | P1 : `data-hunter-rig`, version 3, membres, filet, armure, masque, équipement, dreads. | Préserver le système modulaire. Ne pas remplacer le personnage personnalisable par une seule illustration aplatie. |
| Huit missions sont définies avec objectifs, récompenses, prérequis, boss, trophées et textes de transition. | P4 : `MISSIONS`, `MISSION_BY_ID`. | Approfondir les missions existantes avant de multiplier les planètes. |
| Les cinq dernières missions utilisent une fabrique commune d'objectifs : trois scans, six proies, deux récupérations, boss et extraction. | P4 : fabrique des missions `swamp-hydra` à `ruins-ancient-guardian`. | Risque de répétition à vérifier en jeu. Différencier les décisions et événements réels, pas seulement les descriptions et couleurs. |
| Le découpage livré des huit mondes emploie six écrans successifs et une largeur normalisée à 8 400 unités. | P4 : `WORLD_SCREENS_BY_MISSION`, `WORLD_SCREEN_WORLD_WIDTH`, `worldScreensFor`. | Ce format commun n'est pas un bug en soi. Vérifier la variété réelle des routes, boucles et séquences au lieu d'assimiler longueur et richesse. |
| Des arrière-plans, premiers plans, motifs et objets de niveau sont déjà associés aux biomes et écrans. | P4 : `backgroundPathForBiome`, couches et `features`. | Faire évoluer ces ressources vers des kits d'assemblage compatibles ; ne pas prétendre que les décors sont entièrement absents. |
| Sauvegardes locales, reprise de chasse, paramètres, améliorations d'équipement et fin de campagne sont présents dans le client. | P3 : gestion de sauvegarde, session de chasse, armurerie, `ending`. | Tester, consolider et migrer sans perdre la progression ; ne pas ajouter des systèmes parallèles. |
| Un système audio procédural et des actions de commande contextualisées sont présents. | P3 : WebAudio et effets ; P4 : `CONTROL_CONTEXTS`, `DEFAULT_CONTROL_BINDINGS`, validation des conflits. | Améliorer le ressenti et vérifier toutes les entrées. « Ajouter du son » ou « ajouter des touches » serait un diagnostic trop vague. |
| Les manifestes distinguent huit trophées de campagne et une archive de 92 représentations de franchise annoncées non jouables. | P3 : packs de trophées v15 et v16, atelier et archive. | Ne pas confondre richesse encyclopédique et contenu obtenable. Les nombres de fichiers déclarés ne sont pas une validation visuelle indépendante. |

## Missions identifiées dans les données consultées

| Identifiant stable | Monde | Cible |
|---|---|---|
| `jungle-vey` | Oseris-IV | Commandante Vey |
| `ice-cryostalker` | Nivalis-K | Cryostalker Alpha |
| `volcano-bad-blood` | Cinder-12 | Le Bad Blood |
| `swamp-hydra` | Naraka-Delta | Hydre de vase |
| `desert-sandmaw` | Serekh-9 | Matriarche Sandmaw |
| `ocean-leviathan` | Pelagos-M | Léviathan abyssal |
| `fungal-hivemind` | Mycora-V | Cœur-Mère mycélien |
| `ruins-ancient-guardian` | Acheron-Sigma | Gardien d'obsidienne |

Ce tableau atteste des définitions, pas d'une validation des huit missions en conditions de jeu.

## Vérifications concrètes à demander à Codex

**Navigation.** Vérifier que le pont est réellement contrôlable, puis faire de ce niveau le point d'entrée normal. Garder une navigation rapide accessible qui appelle exactement les mêmes actions. Ne pas obliger le joueur à effectuer une longue promenade pour modifier un réglage.

**Rejouer une chasse.** Dans le client consulté, le bouton de relance du débriefing semble revenir directement à l'état `mission`, alors que le lancement normal passe par une initialisation de session plus complète. Vérifier si le montage du composant couvre déjà cette différence. À défaut, mutualiser l'initialisation du run, de sa sauvegarde et de ses récompenses. Ce n'est pas un bug reproduit pendant l'audit.

**Aperçu d'équipement.** Le panneau de personnalisation utilise une sélection d'armes de présentation fixe, contrairement à d'autres aperçus branchés sur le chargement du joueur. Décider explicitement entre aperçu artistique et équipement porté ; afficher cette distinction ou synchroniser le rendu. Vérifier les sources locales avant correction.

**Morphologie des trophées.** Certains identifiants génériques de partie anatomique ne correspondent pas littéralement à leur nom : mandibules de Sandmaw classées `skull`, noyau mycélien classé `skull`, crête du Léviathan classée `skull-and-spine`. Il peut s'agir d'une convention technique. Vérifier qu'elle ne produit ni mauvaise image ni rite de prélèvement incohérent ; prévoir une migration si elle change.

**Cohérence du dernier monde.** Acheron-Sigma est décrit comme une planète dans un briefing et comme une lune dans le codex. Harmoniser le référentiel. Le monde est décrit sans atmosphère : vérifier la présentation de la survie, des effets et des sons, sans ajouter obligatoirement un système de survie lourd.

**Promesses et implémentation.** Plusieurs textes promettent des comportements précis : Vey utilise des contre-mesures, le Cryostalker heurte des piliers, la Sandmaw suit les vibrations, le réseau mycélien partage des perceptions, le Gardien adapte ses réponses. Retrouver la logique exécutée et ses tests. Une chaîne de texte décrivant une phase ne suffit pas.

**Remplacements génériques.** Certains gabarits utilisent des familles d'ennemis ou de végétation partagées. Les systèmes écologiques plus récents peuvent les remplacer. Vérifier le chemin réellement exécuté avant d'annoncer une incohérence ou de supprimer une définition de secours.

## Priorité recommandée

La première livraison devrait être un parcours complet : arrivée sur le pont → préparation réelle → départ → première chasse aboutie → récupération du bon trophée → extraction → retour à bord → progression conservée. Le même standard est ensuite appliqué aux sept autres chasses. Des images supplémentaires ou un exécutable ne remplacent pas cette continuité.

## Références techniques officielles

Consultées le 31 août 2026 ; les capacités doivent être revérifiées lors de l'exécution future des prompts.

- [T1] Génération et édition d'images OpenAI : https://developers.openai.com/api/docs/guides/image-generation
- [T2] Modèle d'image cité par la documentation actuelle : https://developers.openai.com/api/docs/models/gpt-image-2
- [T3] Sécurité des clés API : https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety
- [T4] Intégration Next.js dans Tauri : https://v2.tauri.app/start/frontend/nextjs/

La version du guide T1 consultée décrit la transparence de `gpt-image-2` comme disponible en preview avec PNG ou WebP. Ce n'est pas une garantie de disponibilité dans chaque outil ou compte, ni de conformité de chaque image. Le prompt demande donc un contrôle des capacités effectives et des fichiers produits. Le guide signale également des limites de cohérence et de positionnement exact : les raccords de modules doivent être validés par l'outillage et dans le jeu.

T3 déconseille d'exposer une clé API dans le navigateur ou de la committer. T4 décrit une intégration reposant sur l'export statique de Next.js ; l'applicabilité au dépôt doit être vérifiée, plutôt que présumée.
