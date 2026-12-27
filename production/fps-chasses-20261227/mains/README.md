# Mains du chasseur en vue subjective

La série suit le passage du canon d’épaule à un autre équipement. Les colonnes indiquent le temps écoulé depuis la sélection. Pendant la prise, l’ancienne arme a quitté le champ et la nouvelle remonte avec ses appuis. Les captures montrent la caméra, le paysage et le biomask de la chasse dans des situations préparées. Ce sont des études de rendu, avec des valeurs de HUD choisies pour la comparaison.

| Chasseur et situation | 158 ms | 207 ms | 252 ms | 276 ms | 490 ms |
| --- | --- | --- | --- | --- | --- |
| Jungle, fusil Broken Tusk en mouvement | ![Fusil, ouverture des mains](fusil-ouverture.webp) | ![Fusil, écartement des griffes](fusil-appui.webp) | ![Fusil, prise initiale](fusil-prise.webp) | ![Fusil, fermeture des doigts](fusil-fermeture.webp) | ![Fusil, équipement tenu](fusil-garde.webp) |
| Feral, arc à l’affût | ![Arc, ouverture des mains](arc-ouverture.webp) | ![Arc, écartement des griffes](arc-appui.webp) | ![Arc, prise initiale](arc-prise.webp) | ![Arc, fermeture des doigts](arc-fermeture.webp) | ![Arc, équipement tenu](arc-garde.webp) |
| Celtic, capteur à l’affût | ![Capteur, ouverture des mains](capteur-ouverture.webp) | ![Capteur, écartement des griffes](capteur-appui.webp) | ![Capteur, prise initiale](capteur-prise.webp) | ![Capteur, fermeture des doigts](capteur-fermeture.webp) | ![Capteur, équipement tenu](capteur-garde.webp) |
| Jungle, lames de poignet en mouvement | ![Lames, ouverture des mains](lames-ouverture.webp) | ![Lames, écartement des griffes](lames-appui.webp) | ![Lames, prise initiale](lames-prise.webp) | ![Lames, fermeture des doigts](lames-fermeture.webp) | ![Lames, équipement tenu](lames-garde.webp) |

En [garde](capteur-garde.webp), le chasseur ménage l’ouverture de la main libre. Lors de la [projection du capteur](capteur-projection.webp), les griffes de cette main se replient. Le capteur reste dans la paume droite au milieu du geste.

## Portée

Les 26 fonctions de prise du catalogue règlent la flexion et son ordre. Les quatre doigts longs ont trois segments chacun, le pouce en a deux. Le dessin de garde laisse visibles l’index, le majeur et le pouce. Les deux autres griffes restent derrière les articulations. Les mains peintes directement sur une arme complète conservent leurs contacts d’origine.

Les atlas du jeu dans `public/game/assets/fps/hands-v1` et `grips-v2` fournissent les dessins des trois morphologies. Les articulations et le rythme sont des interprétations pour le jeu. Les images ne constituent pas une mesure de fidélité aux œuvres. L’arc de base conserve la résolution de son dessin d’origine.

## Reproduction

Avec les dépendances du projet et Chromium, lancer `node scripts/qa-fps-fingers-20261227.mjs` depuis la racine. Le script écrit d’abord ses résultats dans un dossier temporaire. L’option `--save` publie la série ici. La variable `CHROMIUM_PATH` permet de choisir l’exécutable.

Le [rapport](report.json) consigne les sources, les découpes utilisées, les segments peints et 84 contrôles supplémentaires de la silhouette. Toutes les 10 ms entre 116 et 316 ms, le contrôle part du bord inférieur du calque des mains et suit les pixels voisins sur quatre côtés dont l’alpha atteint 70 sur 255. Un pixel au-dessus de 127 sans liaison au bord fait échouer le contrôle. Ce test détecte une griffe détachée du bras, sans évaluer à lui seul la qualité du dessin.
