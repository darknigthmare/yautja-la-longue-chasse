# Recette navigateur — références Badlands du 9 décembre 2026

## Résultat

Le lecteur distribué a passé **76 contrôles navigateur**, avec **17 captures**, aucune erreur JavaScript, aucune réponse HTTP en échec et aucune requête vers une ressource distante. La recette finale s’est déroulée le 9 décembre 2026, de 08:17:26 à 08:18:54, heure de Paris.

- Rapport détaillé : [report.json](report.json).
- Lecteur testé : `public/game/dlc/predator-badlands/index.html`, 6 930 370 octets.
- SHA-256 : `971964bf0e214b84222da40e26238ea1581fb325b530b9237cf8087a79a525d6`.
- Test : `dlc/predator-badlands/runtime/tests/test_codex_player.py`.
- Chromium fourni par le paquet public `@sparticuz/chromium` 158.0.1, installé uniquement dans l’environnement temporaire de recette ; aucun ajout aux dépendances du projet.
- Rendu Canvas logiciel : `--no-sandbox --no-zygote --disable-gpu --disable-dev-shm-usage`. Aucune désactivation de la sécurité Web ou de l’isolation des origines dans cette recette finale.

Les parcours utilisent les vrais boutons, touches, panneaux, sauvegardes et reprises. Le paramètre documenté `?qa=1&campaign=expedition&scene=...` choisit seulement la scène initiale. La recette ne modifie pas l’état de jeu depuis `page.evaluate` et n’appelle aucun réducteur pour simuler une réussite.

## Parcours vérifiés

| Parcours | Vérifications principales | Captures |
| --- | --- | --- |
| Équipement et tunique | Transition temporisée de l’épée, bouclier, scan, pause, changement de tunique, retour aux mêmes pixels du torse | 01, 09, 10, 12, 13 |
| Codex | Recherche, catégorie, résultat vide, saisie sans déclencher de commande du jeu, pixels visibles dans chaque vignette | 02, 08 |
| Skiff | Montage par bouton, conduite, arrêt au rayon physique de 128, passage sur le plan parallèle, pause, sauvegarde/reprise avec pilote, descente distincte | 14, 15 |
| Faune | Scarabée tué par le scorpion, puis scorpion tué par le lézard, conservation des corps, deux observations enregistrées, traversée validée | 16, 17 |
| Grotte | Stalactite endommagée, avertissement et chute, collision du pilier, lame coincée/détachée/récupérée | 03, 04 |
| Épreuve | Trois parades au bon moment sur l’appareil cylindrique, sans blessure | 05 |
| Cockpit | Annonce à trois secondes, contact visible après son fondu, sélection de proie à proximité de la console, branche Bone Bison, conservation du choix après redémarrage du navigateur | 06, 11 |
| Vue étroite | Commandes tactiles simulées à 390 × 844, épée par l’arsenal, recherche du Codex, absence de débordement horizontal du document | 07, 08 |

Les captures ont été relues visuellement. Le bouclier utilise les deux lobes rouge orangé du nouveau sprite ; le skiff, le scorpion, le lézard et le cylindre affichent leurs images détourées. Le cockpit utilise le nouveau fond, avec les quatre plans resserrés sur sa bande de sol. Ses ancrages génériques flottants ont été supprimés. La capture 11 montre le contact vaisseau trois secondes après le début de l’annonce. Le skiff côtier et le vaisseau du contact sont deux images et deux fonctions distinctes.

## Vérifications complémentaires de l’équipe

L’équipe a également validé 124 tests Node : 118 contrôles de gameplay et de rôles visuels, et 6 contrôles de fermeture des entrées de build en checkout partiel. L’exporteur d’images en mode `--check`, `check_codex_assets.py` et le build en mode `--check` passent. La vérification TypeScript isolée ainsi que l’import compilé du catalogue de huit sources passent. Cinq tests d’empreinte V113 passent aussi ; ils ne constituent pas une qualification complète de ce runtime.

## Portée de la preuve

Cette recette valide le fonctionnement et la présence des raccords dans le lecteur 2D. **Elle ne certifie pas une fidélité artistique 1:1 au film.** Les créations conservent leur statut de revue artistique en attente.

- La faune déplace et incline des sprites entiers ; elle ne possède pas encore d’animation articulée membre par membre.
- Le pilote utilise le torse existant, avec les jambes occultées par le cockpit du skiff. Ce n’est pas un nouveau rig assis.
- La transition de l’épée découpe et fait pivoter son sprite existant autour d’une charnière adaptée au jeu. Elle ne prouve ni le mécanisme ni le minutage exacts de l’accessoire du film.
- Les strates de collision côtières restent de la géométrie dessinée pour le jeu. Le joueur du cockpit conserve l’échelle de sprite de la simulation, petite par rapport au grand fauteuil du décor.
- Le contact vaisseau est une animation holographique de jeu. Le signal sonore est une courte synthèse originale WebAudio, sans voix ni extrait du film ; l’écoute physique n’est pas validée par le navigateur sans périphérique sonore de cette recette.
- Le projectile de wristblade garde son rendu antérieur ; aucune nouvelle image de projectile n’a été produite dans ce lot.
- La vue mobile est une fenêtre Chromium de 390 × 844, pas un essai sur téléphone physique. Aucune manette physique ni campagne entière n’a été parcourue.

## Note sur le rendu de test

Un premier lancement avec le backend SwiftShader du paquet a échoué sur l’égalité exacte des pixels après remise de la tunique ; une autre tentative a dépassé le délai de capture. Avec le raster logiciel, le diagnostic mesure **zéro composante différente sur le rectangle de 50 × 62 pixels**, puis la recette complète passe. L’assertion historique d’égalité exacte a été conservée, sans seuil de tolérance ni modification d’état. Les seuls ajustements de tests sur l’épée attendent maintenant la fin de sa transition réelle ; l’ancien changement instantané n’existe plus.

## Reproduction

Depuis la racine du dépôt, avec Playwright Python et un exécutable Chromium disponible :

```bash
python dlc/predator-badlands/runtime/build.py
CHROMIUM_PATH=/path/to/chromium \
CHROMIUM_ARGS='--no-sandbox --no-zygote --disable-gpu --disable-dev-shm-usage' \
BADLANDS_QA_OUTPUT=/tmp/badlands-screen-review \
python dlc/predator-badlands/runtime/tests/test_codex_player.py
```

Les anciennes recettes et captures du dépôt sont conservées dans leurs répertoires d’origine.
