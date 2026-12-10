# Isles PHG V284 — qualification native par scénario

Les cinq scénarios disposent chacun d’un reçu navigateur réussi sur le code de jeu du commit `38c42225bc5fe760c2e21642899b78b81ec6b9a5`. Les résultats proviennent de trois passes conservées, et non d’une unique exécution complète.

| Scénario | Passe retenue | Vérifications | Résultat |
| --- | --- | --- | --- |
| Crossbolt | browser-final-03 | 8 | PASS |
| Jotun sans masque | browser-final-04 | 6 | PASS |
| Bouclier Feral | browser-final-04 | 6 | PASS |
| Drone Witch | browser-final-04 | 8 | PASS |
| Impact City et brûlure | browser-final-05 | 6 | PASS |

Soit 34 vérifications de scénario acceptées. Chaque reçu retenu conserve des listes vides pour les erreurs HTTP, erreurs console, avertissements et sources modifiées pendant l’exécution. Les captures restent à 1100×800, DPR1.

## Identité du jeu compilé

Les trois compilations ont chacune produit 988 modules et des bundles identiques :

- JavaScript : 18 531 975 octets, SHA256 `1e5cd8395c322530e5367b8e8d83467541927df371b7b4437f94dca6f09693f8`.
- CSS : 66 948 octets, SHA256 `ac638978f7f7200d34b92ab9c20b345c1c3c8f3b256f597db1a38fc40c7f859a`.

Seul le script de recette change parmi les empreintes communes. La dernière passe ajoute l’empreinte de son inventaire d’actifs CI. Aucun fichier de production ni fixture d’entrée du jeu n’a changé.

## Corrections de la recette et échecs conservés

La première passe échouait avant l’activation Jotun : quatre pièces réellement déclarées dans `modularWeaponKits.json` n’étaient pas autorisées par le serveur de recette. Le serveur lit maintenant les parties des cinq modèles depuis le HEAD compilé, vérifie l’empreinte du manifeste et sert leurs octets Git exacts avec contrôle SHA256 et taille. Treize parties de Jotun/Feral/Witch sont concernées. L’exigence `native && missing === 0` reste intacte.

Burn final04 a vérifié cinq comportements de jeu, mais sa garde finale a détecté une requête `/audio/manifest.json` annulée. Ce reçu reste FAIL. Le code audio prévoit une annulation après huit secondes et lors de sa destruction ; le reçu initial ne permet pas de choisir rétrospectivement la cause exacte. La scène a pris 72,681 secondes entre hub et readiness ; 68 échantillons de processus montrent `git-remote-http` pendant ce chargement.

Le nouveau manifeste CI contient 29 chemins bornés : 20 actifs déclarés des cinq modèles et neuf ressources Tallgrass réellement servies. Ces neuf ajouts sont les sept icônes de rôles/HUD et les modèles natifs `lion.glb` et `cerf.glb`. L’union des cinq manifestes CI couvre les 118 actifs distincts observés dans les cinq reçus retenus, sans manque.

Avant le navigateur, la recette prépare les 29 chemins V284 et le manifeste audio depuis des blobs réguliers du HEAD, avec validation SHA Git. Elle enregistre ensuite les événements réseau sans filtrer les échecs. Burn final05 réussit ses six vérifications, y compris la même garde finale stricte. Les deux demandes du manifeste audio ont reçu HTTP200 et se sont terminées, environ 766ms et 63ms après réception de l’événement request par le pilote. Ces durées sont des observations côté pilote. Elles ne constituent pas une mesure contrôlée du navigateur ni une preuve de la cause de l’abort antérieur.

La préparation finale a lu 30 blobs avant Chromium. L’entrée native a ensuite pris 3,812 secondes. Le cache Git était alors alimenté ; cette comparaison ne constitue pas un benchmark de performance du jeu.

## Brûlure réellement observée

La reprise utilise le mode reverse Tallgrass, les humains natifs, les commandes publiques de déplacement/visée/tir et le modèle City équipé avant l’entrée. Après 16 étapes de déplacement public, un projectile a touché le sujet `h2` : sa santé est passée de 100 à 74, puis le premier tick de statut du même modèle et de la même cible l’a réduite de 74 à 72. La scène a exposé le véritable effet de brûlure prêt, puis le joueur est sorti sans altérer la sauvegarde de campagne. Aucun état de jeu n’a été déplacé ou modifié par l’API QA.

## Portée et limites

Jotun, le bouclier et le drone sont activés dans l’île native de test. Ces reçus vérifient leur coût, leur mécanisme, le signal d’effet natif, le refus de duplication et la pause/reprise. Ils n’attestent pas à eux seuls les dégâts Jotun sur ennemi, la mitigation du bouclier sous tirs hostiles ou la reconnaissance d’une équipe adverse. Le drone est également suivi dans le monde3D, avec consommation, stock inchangé après relance et fin du lien lors du retrait du masque.

Les captures conservent le rendu réel. L’onde Jotun très brève, l’échelle des sujets, le camouflage et la vision thermique limitent la revue artistique de certains effets ; `ready` ne doit pas être décrit comme une certification de fidélité visuelle. Aucune certification1:1 ni performance sur matériel cible n’est revendiquée. Le transport multijoueur n’est pas exercé.

`verification.json` relie chaque reçu, sa somme SHA256, les événements audio, les profils mémoire, la couverture des 118 actifs et les échecs conservés. Les répertoires RAM de final03/final04/final05 sont conservés jusqu’à confirmation de sauvegarde distante par le parent. Aucun navigateur ou contrôle supplémentaire n’a été lancé après le succès suffisant.
