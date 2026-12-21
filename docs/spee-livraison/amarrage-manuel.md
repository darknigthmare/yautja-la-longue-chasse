# SPEE 13 · Amarrage manuel à la baie

Le vaisseau-mère conserve sa position par rapport à l’astre pendant la sortie de la navette. Le pilote peut prendre en charge le retour jusqu’au berceau. **H** conserve l’approche guidée complète.

## Premier essai après la sortie du hangar

1. Décoller en vol spatial libre. Attendre la séparation, puis appuyer sur **U · Baie**. Les dix repères du couloir s’activent. Au départ, le nez pointe à l’opposé du sas et la vitesse d’approche est négative.
2. Relâcher les commandes de translation et appuyer sur **R · Orienter**. La navette freine sa dérive en l’absence de poussée. R règle uniquement l’orientation. Pour ajuster soi-même le cap ou le tangage, utiliser les flèches ou faire glisser la vue.
3. Vérifier les écarts horizontal et vertical. Corriger la position en suivant les flèches de l’instrument de droite. Le point central représente l’axe du couloir. Les angles mesurent l’écart du nez et le roulis par rapport à la baie.
4. Maintenir **Z** sur AZERTY ou **W** sur QWERTY. La vitesse d’approche figure à gauche, suivie de la limite locale en mètres par seconde. Une valeur négative indique un recul. La dérive combine les vitesses latérale et verticale.
5. Passer le seuil puis poursuivre jusqu’à **3,25 m du centre du berceau**. Une fois la prise confirmée, les bras freinent le déplacement résiduel. Le plateau fait pivoter l’appareil, les patins descendent, les pinces se ferment et la rampe s’ouvre. Le pilote retrouve le hangar.

Pour un retour lointain, utiliser H puis reprendre la main avec U lorsque la navette a rejoint l’avant du vaisseau, à moins de 3 km du berceau et à 120 m/s ou moins. U demande une navette sur la même orbite locale que le vaisseau-mère, sans relevé spatial en cours.

## Commandes

| Commande | Fonction dans le couloir |
| --- | --- |
| Z ou W, S | Avancer vers le sas ou reculer |
| Q ou A, D | Décaler la navette à gauche ou à droite dans le repère du pont |
| Espace, C | Monter ou descendre |
| Flèches ou glissement | Corriger le cap et le tangage |
| Touches physiques `Comma`, `Period` | Commander le roulis |
| Maj | Poussée renforcée. Surveiller la limite d’entrée |
| R | Orienter le nez dans l’axe, sans corriger la position |
| V | Changer de caméra |
| X | Freiner. Relâcher les commandes de translation pour réarmer la poussée |
| U | Quitter le mode manuel. Dans le sas, reculer par le passage dégagé |
| H | Relais par le guidage complet après dégagement du sas |

Sur écran tactile, les flèches de gauche commandent les quatre translations du plan du pont. Les touches + et − règlent la hauteur. **Orienter**, **Freiner**, **Vue**, **Dégager** et **Auto** restent accessibles du côté droit.

## Géométrie et sécurité

Le [calcul de position](../../app/game/spee/space.ts) utilise les axes locaux du vaisseau-mère. L’axe Z positif entre dans le sas. La position de référence des patins est à 2,28 m au-dessus du pont. La convergence des méridiens est prise en compte pour l’orientation de la navette, y compris près des pôles.

| Point de contrôle | Distance au centre du berceau | Condition |
| --- | --- | --- |
| Plan extérieur | 56 m | Écarts maximaux de 78 cm en largeur et 46 cm en hauteur, approche sous 14,4 m/s |
| Seuil du sas | 12,55 m | Le couloir se resserre pour garder les ailes et les patins à distance des montants |
| Prise sur le berceau | 3,25 m | Écarts maximaux de 20 cm en largeur et 14 cm en hauteur, vitesse d’approche de 2 m/s au plus et dérive maximale de 0,21 m/s |

À la prise, les écarts angulaires admis sont de 2° en cap, 1,6° en tangage et 2,4° en roulis. Le [pilote de baie](../../app/game/spee/bayPilot.ts) vérifie la prochaine position par pas de 1/120 s au plus. Les [repères 3D](../../app/game/spee/BayCorridor.ts) et [l’instrument de bord](../../app/game/spee/BayHud.tsx) partagent ces seuils. Les repères passent à l’orange si une correction est nécessaire et au bleu durant le dégagement.

Une approche trop rapide ou mal alignée s’arrête avant l’entrée dans le volume protégé. Le pilote corrige lui-même la position. La sécurité utilise une enveloppe géométrique conservatrice autour de l’appareil. Le modèle maintient le vaisseau-mère en position et ne simule ni ses mouvements propres pendant l’approche ni les déformations de la coque en cas d’impact.

## Interruption et reprise

Avant la prise, **X** interrompt la poussée même si une commande reste enfoncée. Pendant la [séquence mécanique](../../app/game/spee/docking.ts), X inverse le mouvement jusqu’au même point de contact puis dégage le tunnel. Les commandes de vol libre redeviennent disponibles à la sortie.

La mission conserve le mode du couloir, la position et la vitesse de la navette. À la prise, le point de contact et les vitesses résiduelles déterminent le freinage des trois axes. La reprise vérifie ces données contre les coordonnées du vaisseau, les limites du couloir et la position attendue du berceau. Les sauvegardes antérieures sans approche manuelle restent valides.

## Contrôles hors ligne

Les [tests de baie](../../tests/spee-manual-bay.test.mjs) couvrent le retour après séparation, les corrections sans aide d’orientation, les refus au plan extérieur, le freinage prolongé, le passage au guidage, l’abandon en cours de prise, les deux pôles, l’antiméridien et Déimos. Ils contrôlent aussi les sauvegardes et la présence des repères 3D.

Depuis la racine du dépôt sous Node.js 24, exécuter les suites séparément pour limiter la mémoire occupée.

```sh
node --test --test-isolation=none tests/spee-manual-bay.test.mjs
node --test --test-isolation=none tests/spee-docking.test.mjs
node --test --test-isolation=none tests/spee-space.test.mjs
```
