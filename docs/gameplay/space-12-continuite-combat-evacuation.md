# SPACE-12 — Continuité physique entre combat d’abordage et évacuation

**Yautja — La Longue Chasse. PR #269 (branche de travail). État : développement commité et tests écrits, non fusionné, non publié, résultats CI encore non attestés.**

## Problème corrigé

Les deux parties d'un abordage avaient été reliées par l'identité de la coque et la décision de fin, mais la transition vers l'évacuation reconstruisait les **portes fermées, fuites ouvertes, santé à 100 % et endurance à 100 %**, quel que soit le déroulement réel du combat. C'était un contresens de gameplay, surtout lorsqu'un joueur avait dépensé des ressources pour colmater une conduite avant de gagner.

La mise à jour transmet un **état de scène local et validé** du vrai moteur `HuntCanvas` vers la séquence de retour du vaisseau. Elle ne modifie pas les reçus de propriété et n'ajoute aucun champ obligatoire aux anciennes sauvegardes.

## Logique réellement câblée

- Le moteur natif a un callback facultatif `onBoardingTerrainV12`, activé seulement à la victoire d'un niveau possédant un vrai plan `shipInterior`. Il transmet l'état de terrain **avant** le callback de réussite de mission.
- La valeur `openedAt` vient de `game.customTerrainV1.state` : elle contient les sas réellement ouverts et les conduites colmatées. Le snapshot élimine les clés non reconnues, les timestamps invalides et les entrées excédentaires.
- Le snapshot transmet aussi les fractions de **santé, d’endurance et d’énergie réellement restantes** au moment de la victoire (`healthRatio`, `staminaRatio`, `energyRatio`, bornées entre 0 et 1), ainsi que le booléen `cloaked`. L’écran de retour démarre sur ces valeurs, sans remise à neuf ni cellule de camouflage offerte gratuitement.
- Le module pur `shipBoardingContinuityV12.ts` rapproche les identifiants de portes, de fuites et de dalles avec les vrais primitives de terrain V5/V8. Une porte d'un autre vaisseau, une fausse fuite et une valeur illégale ne sont pas importées.
- **Retour sans sabotage** : les cloisons déjà ouvertes restent ouvertes. **Surcharge du réacteur** : l'alarme de bord peut reverrouiller une cloison de sécurité sur deux, mais conserve les réparations de conduite réellement effectuées. Cette politique reste propre aux créations originales du jeu.
- Une fuite colmatée avant le retour demeure colmatée pendant l'évacuation ; le modèle V8 peut ensuite remonter progressivement la pression. Les commandes restantes continuent de fonctionner sur les dalles et cloisons non déjà réparées/ouvertes.
- Le menu de décision après victoire présente les véritables informations du chasseur (santé/endurance) et du vaisseau (portes ouvertes et conduites réparées) avant d'opter pour un retrait ou un sabotage.
- Les anciennes missions qui ne possèdent pas de callback V12 ont des valeurs de repli explicites. Leur carnet `boardingClosuresV9` et les quatre issues V10 restent compatibles.

## Chaînage propriétaire du flux

`HuntCanvas` → `snapshotBoardingTerrainV12` → `ShipBoardingV1` (`terrainAtVictoryV12`, état local React) → `ShipBoardingEscapeV9` (`initialTerrainV12`) → `createShipEscapeV9` → `boardingTerrainContinuityV12` → mécanique physique de salle, de pression, de gardes et d'ascenseurs.

Ni l'horloge du film ni un registre d'inventaire n'ont été ajoutés à ce chemin. Ce transfert est un **état interne d'une mission en cours** : la sauvegarde de campagne continue d'appartenir au moteur V159 et au propriétaire de profil.

## QA prévue et réellement déposée

- `tests/ship-boarding-continuity-v12.test.mjs` : contrôle des clés de terrain, fuites réparées, cloisons déverrouillées, reverrouillage alterné après sabotage, fausses données, santé/endurance reportées, compatibilité d'anciens reçus et raccordement aux vrais objets du niveau.
- `npm run test:space:v12` : regroupe **17 suites de régression ciblées** SPACE-04 à SPACE-12.
- `.github/workflows/space-v11-boarding.yml` inclut maintenant la suite V12, son lint et les contrôles TypeScript, en plus des tests d'extraction V9 à V11.
- Recette encore indispensable : quitter une mission avec 27 % de santé, 46 % d'endurance, deux portes ouvertes et une fuite réparée ; choisir successivement « intact » et « sabotage » sur des rencontres différentes, vérifier chaque état ; recharger une vieille sauvegarde sans snapshot ; contrôler le comportement après pause et reprise.

**Ne pas annoncer des tests réussis :** aucune preuve d'exécution complète verte n'a été obtenue durant ce travail. Les jobs GitHub Actions peuvent être en attente ou annulés par les modifications simultanées de la branche, et Vercel renvoie une limite de builds (`build-rate-limit`).

## Manquants assumés

1. Exporter le véritable état de toutes les machines du bord, des portes secondaires, des incendies et de l'IA d'équipage du combat vers la phase de retour, au lieu du seul état de terrain validé.
2. Faire évoluer une vraie coque entière avec dégâts de structure, oxygène et pression dans toutes les zones, y compris les ascenseurs, plusieurs niveaux chargés et les sas intermédiaires.
3. Intégrer de vrais sprites modulaires UHD et des corps animés 1:1 à partir de références de films, avec contrôles de proportions, textures, animation de blessures et armures.
4. Relier les conséquences de blessure à la prise en charge médicale, au mode Hardcore, à la loyauté des compagnons et aux réparations physiques — sans modifier artificiellement la mortalité canonique.
5. Ajouter des preuves de performances et de jouabilité réelles sur mobile, manette, clavier, 1440×900 et 390×844. Aucun rendu graphique abstrait n'est à lui seul une preuve de fidélité cinématographique.

**État éditorial :** le chantier SPACE-12 est une étape de continuité gameplay testable, et non la fin de l'ensemble du mode spatial.