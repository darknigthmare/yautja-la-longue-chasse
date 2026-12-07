# SPACE-09 — Abordage furtif, sabotage et évacuation du vaisseau

**Yautja — La Longue Chasse. PR #269. Code et tests enregistrés, non fusionnés, non déployés et non certifiés par une exécution des tests.**

## Objectif

Après un combat HuntCanvas gagné sur une coque ennemie abordée, le chasseur doit pouvoir rentrer sur son propre vaisseau, ou saboter le réacteur et s'échapper sous un compte à rebours. La destruction ne vaut jamais acquisition de la coque ennemie ni prime de capture.

## Boucle de jeu ajoutée

1. **Approche** : choisir Furtif (moins de patrouilles initiales et renforts différés) ou Assaut (vagues de départ renforcées et plus rapides). Le vrai MissionDefinition utilisé par HuntCanvas reçoit des valeurs de vagues différentes ; l'option n'est pas décorative.
2. **Abordage** : combattre dans les vrais ponts V5/V8, avec les équipages et mécanismes déjà branchés sur le moteur original.
3. **Décision de fin de mission** : après une victoire en attaque uniquement, laisser le navire intact ou déclencher la surcharge du réacteur. Une défense du vaisseau personnel n'offre jamais l'option absurde de le saboter.
4. **Armement réel** : maintenir le bouton Interagir au cœur du réacteur pendant environ 2,8 secondes en furtif ou 1,9 seconde en assaut. Le minuteur ne démarre qu'après la pose de la surcharge.
5. **Évacuation jouable** : parcourir en sens inverse les compartiments du navire en 2D et atteindre sa navette au premier sas. Marcher avec Q/D, A/D, flèches ou stick gauche, sprinter avec Maj/gâchette, maintenir Interagir au contact d'un sas scellé pour forcer son panneau. Les sas restent bloquants tant que l'ouverture n'est pas validée.
   Les coursives réutilisent les vrais équipements graphiques V22 et les trophées originaux V17 déjà présents, sans nouvelle revendication 1:1 pour les vaisseaux historiques. Les seuils de navigation ne sont pas une prise de propriété.
6. **Risques** : chrono borné entre 38 et 115 secondes suivant la longueur de coque, gardes de secours, détection et alerte selon l'approche choisie, endurance de sprint, atmosphère contaminée, fuite de pression et dégâts croissants à la fin du compte à rebours. Santé nulle ou temps écoulé = perte, pas victoire.
7. **Cinématique originale** : une fois la navette atteinte vivante et avant zéro, une animation en code montre l'explosion du vaisseau ennemi et le départ de la navette. Ce n'est pas une capture de film, ni un rendu UHD certifié fidèle à 1:1.
8. **Débriefing** : nom du navire, sort de la coque (intact, détruit après extraction, perdu dans l'explosion), approche, alarmes et marks d'honneur. Le rapport est transmis une seule fois à l'autorité de route.

## Sauvegarde et économie

- Le résultat d'abordage V1 conserve ses champs historiques outcome et dishonour. Un nouveau champ optionnel aftermathV9 porte approche, sort de la coque, secondes restantes et alarmes.
- Le carnet SpaceRoutesV159 comprend le champ facultatif boardingClosuresV9, strictement validé et borné aux 32 derniers voyages. Chaque enregistrement associe le vrai tripId, contactId et shipClassId à son résultat. Un voyage ne peut pas recevoir deux clôtures.
- La résolution de route refuse les rapports de sabotage pendant une défense, un sort incohérent, une durée impossible, un champ de récompense injecté, un doublon ou un contact étranger au voyage actif.
- Détruire un navire après une fuite réussie neutralise le contact pour poursuivre la route, mais la prime de capture est nulle. Échouer la fuite conserve la défaite et la perte prévues par V1. Quitter intact conserve le circuit de récompense existant sans octroyer une nouvelle coque.
- Une sauvegarde antérieure ne possédant pas ces champs additionnels reste valide. La mécanique ne modifie ni l'inventaire, ni la propriété de vaisseau, ni les DLC de chasse.
- L'atlas interstellaire propose un onglet Journal d'abordage alimenté par les vrais rapports persistants des voyages.

## Fichiers et vérifications

- app/game/systems/shipBoardingEscapeV9.ts : horloge, réacteur à armer, portes, gardes, sprint, dégâts, alerte, extraction et variation des vagues furtif/assaut.
- app/game/ShipBoardingEscapeV9.tsx et .module.css : écran de retour 2D, commandes clavier/manette/tactiles, alertes et explosion dessinée par l'application.
- app/game/ShipBoardingV1.tsx et .module.css : approche avant combat, décision après victoire, débriefing et transfert du rapport.
- app/game/systems/shipBoardingAftermathV9.ts : reçus et lecture stricte.
- app/game/systems/spaceRoutesV159.ts, spaceTravelBoardingV1.ts : sauvegarde de la clôture, transaction et protection contre la double prime.
- app/game/InterstellarAtlasV2.tsx et GalaxyMapPanel.tsx : lecture du journal de bord.
- tests/ship-boarding-escape-v9.test.mjs, tests/space-travel-boarding-v1.test.mjs, tests/interstellar-atlas-v2.test.mjs.
- Commande de recette ciblée : npm run test:space:v9. Puis npm run typecheck, npm run lint, npm run build.

## Restant non livré

Les couloirs de fuite sont actuellement une scène latérale originale basée sur les compartiments de la coque. Ce n'est pas encore un deuxième niveau HuntCanvas vertical complet, avec escorte et nouvelles vagues de boss. Les gardes de secours utilisent des zones d'alerte et de dégâts, pas une IA USCM militaire complète. L'explosion reste une cinématique originale stylisée, et non le rendu 1:1 des vaisseaux historiques. Les véhicules propres aux films, animations d'ascenseurs/sas haut de gamme, pièces séparées, tirs et SFX multicanaux et persistance complète des dommages de coque restent à produire.

**Statut QA : modifications et tests committés dans la PR, mais aucune réussite de tests Node/TypeScript/lint/build/browser n'est attestée ici. Pas de merge ou de publication Vercel.**

## Correctif depuis SPACE-10 — le retour intact est lui aussi une vraie mission

Le scénario de **retrait sans sabotage** n'est plus une sortie instantanée du menu de décision. Après la victoire en abordage, les deux choix passent par un **trajet physique de retour à la navette**. Le retrait intact n'a ni bombe ni compte à rebours et possède sa propre cinématique de départ où la coque adverse demeure visible et entière.

L'échec d'un retour sans sabotage porte désormais le sort **lost-on-retreat**, distinct de **lost-in-blast**. Le chronomètre du sabotage reste obligatoire pour les scènes de destruction. Les deux issues sont consignées sans double attribution d'un trophée ou d'une coque ennemie.

Le retour inclut marche accroupie, gardes spécifiques (marines, synthétiques, Bad Blood), capteurs/renforts selon alerte, véritable lecture des fuites de pression des plans V5, isolation par les sas et réparations locales par les mêmes dalles de pression que HuntCanvas. Ces étapes sont détaillées dans [SPACE-10](space-10-retour-abordage-pression-equipages.md).

**Limite de production inchangée :** il ne s'agit pas encore d'une reconstitution 1:1, ni d'une extraction multietage complète utilisant tous les ascenseurs V8. Les tests V10 et la recette navigateur sont encore à faire sur un checkout capable de les exécuter.
