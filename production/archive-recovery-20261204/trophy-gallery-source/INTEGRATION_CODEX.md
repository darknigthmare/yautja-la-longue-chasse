# Consignes graphiques pour Codex — Galerie des trophées

Utiliser ce pack comme une bibliothèque de sprites, pas comme une scène déjà intégrée. Auditer d'abord le chargeur de ressources, le rendu 2D, les couches de profondeur, la gestion des intérieurs et les conventions de taille du projet existant. Ne pas créer de moteur ou de sauvegarde parallèle.

## Import

Copier les dossiers de PNG dans le répertoire de ressources approprié, puis adapter le préfixe des chemins du manifeste. Conserver les identifiants d'assets stables. Vérifier les 128 chemins, garder le canal alpha, et ne pas ajouter une texture opaque derrière chaque image. Ne pas prendre les dimensions natives pour des unités du monde.

## Supports vides et trophées

Les catégories 01 à 08 contiennent 42 cabinets, niches et présentoirs vides. La catégorie 19 fournit quatre composants de fixation supplémentaires. En nouvelle partie, aucun trophée ne doit être incorporé à ces sprites : ne rendre un trophée que si l'inventaire et la sauvegarde indiquent qu'il est possédé et exposé sur ce slot.

Définir les points de fixation par modèle, après visualisation dans la scène. Le champ `trophyAttachmentAnchor` est `null` précisément parce que ces positions n'ont pas été validées dans le moteur. Mesurer la cavité réellement utilisable, ses limites, le point d'appui et la place des pinces. Ne pas centrer tous les trophées arbitrairement dans le rectangle extérieur du PNG.

Respecter la séparation entre définition d'asset et instance de jeu : un sprite de cabinet peut être référencé par plusieurs instances, chacune avec un identifiant, une position, un état de déverrouillage et éventuellement un trophée exposé. Le manifeste graphique n'est pas un fichier de sauvegarde du joueur.

## Échelle et profondeur

Attribuer des dimensions physiques par famille. Ne pas étirer une petite icône pour fabriquer un trophée monumental. Les sources sont de petite définition : signaler les modèles nécessitant une nouvelle production HD plutôt que masquer le manque de détails par un agrandissement.

Placer les cadres et socles interactifs sur le plan de gameplay. Les piliers, conduits, bannières et arches purement décoratifs peuvent occuper des plans différents. Toute parallaxe modifie les décorations, pas la position apparente d'un slot avec lequel le joueur est censé interagir. Les sprites ne contiennent pas à eux seuls une salle ou un jeu de plans d'arrière-plan complet.

## Portes et plateformes

Les modèles de portes de ce pack ne sont pas des poses alignées du même objet. Ne pas les commuter comme une animation d'ouverture : employer un modèle comme décor statique ou produire des éléments de porte rigoureusement appariés.

Les sols, marches et passerelles sont des visuels. Construire des collisions simples selon leur plan de marche réel, sans traiter automatiquement toute la transparence du PNG comme une collision et sans rendre chaque détail de métal bloquant.

## Lumières et interface

Les luminaires sont statiques. Ajouter, dans le système existant, les émissions lumineuses et animations nécessaires ; ne pas annoncer qu'une animation existe simplement parce qu'un sprite contient une tache rouge. Les glyphes sont des motifs décoratifs originaux sans signification canonique garantie.

Les quatre petites icônes sont des éléments visuels génériques. Associer les libellés et actions corrects dans l'interface existante, et conserver une version lisible au clavier et à la manette. Ne pas leur attribuer arbitrairement une action uniquement sur la base du nom d'une planche de génération.

## Validation dans le jeu

Tester les objets vides et occupés, les tailles réelles, les points de fixation, les ordres de rendu, les passages du personnage, le contraste en ambiance sombre, l'absence de fond rectangulaire, les états de sauvegarde et les images manquantes. Séparer les résultats de ces tests moteur des vérifications de fichiers déjà présentes dans `QA_ASSETS.json`.

Le pack n'autorise pas à déclarer la galerie terminée : les arrière-plans complets, animations, sons, logique d'exposition et trophées définitifs restent des composants séparés à produire ou raccorder.
