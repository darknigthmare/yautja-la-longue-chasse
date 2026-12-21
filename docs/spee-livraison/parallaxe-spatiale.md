# SPEE 13 · Lire le mouvement dans l’espace

## Repères du pilote

Dans le vide, même une translation rapide peut sembler immobile devant le ciel lointain. Depuis la passerelle ou la navette, de fins points bleu clair matérialisent la dérive. La vitesse relative au corps voisin détermine leur mouvement. Le cap de la proue peut donc différer du sens de déplacement.

| Manœuvre | Indice visible |
| --- | --- |
| Départ lent | Les points les plus proches se déplacent nettement avant ceux du fond. |
| Marche avant | Les points s’écartent de la direction de déplacement. |
| Marche arrière | Les points convergent vers cette direction apparente. |
| Translation vers la droite ou vers le haut | Le champ glisse vers la gauche ou vers le bas. |
| Accélération et freinage | Les filets s’allongent avec la vitesse et prennent une teinte ambrée à la décélération. |
| Impulsion | Les filets s’étirent davantage, y compris si le véhicule dérape. |
| Hypersaut | Le tunnel suit la trajectoire, s’inverse au retour et se fond dans les filets latéraux si le pilote regarde de côté. |
| Arrêt relatif | Les points disparaissent entièrement. |

Le centre du viseur reste dégagé. L’effet est atténué dans le cockpit. Le réglage système de réduction des animations, lu par `prefers-reduced-motion`, désactive le champ, le halo et les rayons de saut sans recharger la scène. Les instruments de vitesse, les commandes et les changements d’objectif de la caméra restent disponibles.

## Rendu

[SpaceView](../../app/game/spee/SpaceView.ts) transmet au rendu local la vitesse en mètres par seconde, avec l’est en X, le haut en Y et le sud en Z. En [vol héliocentrique](vol-heliocentrique.md), [voyageInfo](../../app/game/spee/voyage.ts) fournit le même vecteur relatif que celui qui donne la vitesse affichée. En transit interstellaire, [starInfo](../../app/game/spee/starflight.ts) donne aussi la vitesse de la traversée et le sens du retour. La base du véhicule et l’orientation de la caméra, roulis compris, transforment le mouvement vers le repère de l’œil.

[SpaceTrails](../../app/game/spee/SpaceTrails.ts) partage une géométrie de 1 152 instances entre les particules et le tunnel. Les points occupent un volume périodique dont les bords s’estompent avant le recyclage. Le shader projette chaque point à sa profondeur et calcule le déplacement apparent à partir de la vitesse de l’œil. Un glissement latéral conserve ainsi son signe pendant le passage par une vitesse longitudinale nulle.

La vitesse visuelle suit une courbe logarithmique plafonnée. Ce choix maintient une dérive perceptible à faible allure et limite le défilement aux vitesses extrêmes. Un seuil de 0,00001 m/s neutralise les résidus numériques de la conversion héliocentrique. La parallaxe est une aide de pilotage artistique. Elle ne modélise ni une densité réelle de poussière ni des obstacles physiques. Le catalogue d’étoiles, les orbites et la sauvegarde restent indépendants de cet effet.

## Vérification

Depuis la racine du dépôt, avec Node 24 et Chromium local, exécuter `SPEE_QA_CHROMIUM_PATH=/usr/bin/chromium node --test --test-isolation=none tests/spee-space-trails.test.mjs tests/spee-voyage.test.mjs`.

Les [tests de mouvement](../../tests/spee-space-trails.test.mjs) contrôlent le repos sur les 30 corps solides, les rotations du cockpit, la pause, la reprise et la stabilité entre 30 et 120 images par seconde à vitesse constante. Le contrôle WebGL compare les pixels de deux images dans les deux sens de déplacement attendus. Il couvre la dérive à 0,2 m/s, la marche avant et arrière à 8 300 m/s, les deux directions latérales, la montée et le changement de préférence de réduction des animations.

Le banc de revue isolé a cadré les deux véhicules et leurs cockpits sur le ciel local de 8 874 étoiles, en 832 × 468 et 410 × 760. En poursuite du vaisseau-mère, le même cadrage demande 13 appels de rendu à l’arrêt et 14 en mouvement. Le poste de pilotage demande 7 appels avec les animations réduites, 8 en croisière et 9 en impulsion. Ces mesures concernent la scène de contrôle hors réseau, sans terrain ni interface complète. Elles ne préjugent pas de la fréquence d’images sur un appareil donné.
