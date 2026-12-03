# Tests Node et images des éditions biomask — 3 décembre 2026

Le run C2 47087923531 (job 144188864303, source d241fdea80dbc7bc92bf90fadd15693235d4221a) révèle trois causes de préparation distinctes.

- Deux assertions de biomask-editions trouvent absentes du checkout sparse des images pourtant référencées dans les registres et présentes dans Git : notamment les originaux Lasershot et Glypic. Le sélecteur daté lit les trois registres réels, choisit leurs 1 393 chemins uniques (1 048 de customisation et 345 historiques), puis vérifie leurs modes, tailles et empreintes Git et SHA-256. Les trois aperçus JPG restent des JPG natifs. Aucune arborescence d’assets complète n’est montée.
- Le nouveau test biomask-socket-fit importait directement un ancien module prévu pour le bundler. Son API est désormais chargée par esbuild, comme les autres recettes qui traversent des imports sans extension. Toutes les assertions de placement, empreintes, alpha, finitions et archives restent intactes.
- L’ajout earthFieldHuntsFichesV208 a introduit quatre imports runtime sans extension dans une chaîne déjà exécutée nativement par Node. Ces quatre liens utilisent maintenant .ts, conformément à allowImportingTsExtensions déjà actif. Aucun contenu de contrat, choix, objectif ou valeur de jeu ne change. Les arbres app/game et app/game/systems de C2 ne contiennent aucun couple de modules portant simultanément le même nom en .ts et .tsx.

La recette de qualification appelle, après composition des assets de customisation et avant les tests Node :

    ASSET_RACCORDS_SOURCE_COMMIT=<commit effectivement testé> node scripts/materialize-biomask-edition-inputs-20261203.mjs

Le reçu est écrit dans outputs/qa-biomask-edition-inputs-20261203/manifest.json. Il identifie le commit, l’arbre app, les trois registres et chaque fichier matériel. Le script refuse les chemins non littéraux, les liens symboliques, les blobs absents, les octets différents de HEAD et une sélection supérieure à 2 GiB. Il ne modifie aucun registre ni pixel et ne requalifie aucun masque.

Les tests du sélecteur couvrent les vrais registres, les deux premiers fichiers absents signalés et les chemins susceptibles d’élargir le sparse. Les sept tests de socket conservent leurs contrôles d’art. Les cinq études Ahab restent séparées : leur métrologie demeure HOLD, sans admission de rig ou certification artistique 1:1. L’exécution de la nouvelle recette reste à confirmer par CI ; aucun PASS local n’est revendiqué.
