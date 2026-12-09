# Qualification V17 — atmosphère et protection du captif

## Identité et portée

Lot du 9 décembre 2026 reconstruit depuis le commit V16 `1fb989279a93e86fadc93b76b4f3b93299e5996b`, pour la PR [#270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270). Les fichiers annoncés dans l’ancien fil V17 n’ont pas été retrouvés ; aucune ancienne preuve n’est attribuée à ces nouvelles sources.

Le [rapport de livraison](../../../docs/ship-boarding-v17-validation-20261209.md) décrit le comportement et les manques. Les preuves V12 à V16 sont conservées dans leurs dossiers propres. Les cinq images et leur provenance sont documentées dans [art-v17](../art-v17/README.md).

## Tests ciblés

La passe finale [targeted-final.log](targeted-final.log) contient **22 réussites sur 22**, aucun échec, ignoré ou annulé, en 6,97 secondes sous Node 24.22.3 :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/ship-boarding-atmosphere-v17.test.mjs \
  tests/ship-boarding-protection-v17.test.mjs \
  tests/ship-boarding-hazard-resume-v17.test.mjs
```

| Groupe | Cas | Ce qui est exercé |
| --- | ---: | --- |
| Atmosphère et rendu | 5 | Pression/régions/HUD issus du même état, direction des vannes, clipping, pause et mouvements réduits, poses et repli V16, dimensions et alpha des cinq PNG |
| Protection | 13 | Trajectoires hostiles, vrais obstacles, chemins supportés, dangers actifs, visibilité, cloison opaque, suivi et reprise sans état caché |
| Archives natives | 4 | Trois types d’avarie conservés après désarmement, fractions de dégâts du chasseur/de l’équipage/du captif, comparaison de 60 pas avant/après archive V14 version 3, vanne fermée conservée pendant 90 pas |

La première passe comportait 21 tests réussis. Une revue indépendante a ensuite identifié la perception partagée à travers une cloison opaque. Le test ajouté a échoué avant correction et réussit après ajout du contact visuel nécessaire entre chasseur et captif. Le cas positif de la caisse basse vérifie 80 images de maintien à couvert avec une ligne de vue réellement libre.

La fixture de reprise termine la présentation réelle du trophée avec `stepTrophyVictory` avant les pas isolés d’atmosphère. Une première version conservait cette protection temporaire normale du joueur ; elle a été corrigée sans diminuer les assertions ni modifier les dégâts de production.

## Régression intégrée et analyse statique

La passe [integrated.log](integrated.log) réunit **354 tests réussis dans 29 fichiers**, dont les 22 cas V17, en 65,89 secondes. Aucun échec, ignoré ou annulé. Elle reprend les suites d’abordage, de collision, de liaison spatiale, de repli, ainsi que les fixtures gantelet/exploration/saut exécutées par le workflow d’abordage :

```bash
node --experimental-strip-types --test --test-concurrency=1 \
  tests/ship-boarding*.test.mjs \
  tests/platform-collision.test.mjs \
  tests/space-travel-boarding-v1.test.mjs \
  tests/hunt-physical-retreat-v1.test.mjs \
  tests/gauntlet-mission-v141.test.mjs \
  tests/hunt-exploration-save-runtime.test.mjs \
  tests/hunt-jump-assist-runtime.test.mjs
```

Le [lint final](lint-final.log) passe avec `--max-warnings=0` sur les onze fichiers TS/TSX/MJS modifiés, `HuntCanvas.tsx` compris. ESLint 9.39.4 ne relève aucune erreur ni avertissement ; Babel conserve une note informative sur la taille préexistante du Canvas, supérieure à 500 Ko. Les scripts et la fixture de la dernière passe navigateur sont inclus dans ce contrôle.

Le [typage global](typecheck.log), `NODE_OPTIONS=--max-old-space-size=4096 npm run typecheck`, termine avec le code **0**, sans diagnostic TypeScript 5.9.3. Ce contrôle utilise le `tsconfig.json` du jeu sans config allégée ajoutée pour V17. Le journal conserve l’avertissement de configuration npm de l’environnement concernant `http-proxy`, distinct du typage.

Le [contrôle d’instrumentation natif](instrumentation.log), `node scripts/qa-skinning-canopy-durable-browser-20261109.mjs --check-instrumentation`, termine avec le code 0 : succès et repli produisent chacun le résultat natif attendu après 471 images simulées. Ce contrôle n’exécute pas de navigateur et reste distinct du parcours V17 ci-dessous.

[validation.json](validation.json) conserve les commandes, les résultats, les versions, les empreintes des journaux et 51 empreintes de sources/ressources de qualification. Ces 51 fichiers sont encore identiques après la dernière passe. Le champ `checkoutCommit` du navigateur désigne le parent V16 alors présent dans HEAD ; ses 24 empreintes de fichiers décrivent les sources V17 effectivement exécutées avant leur commit.

## Parcours navigateur

Le script `scripts/qa-ship-boarding-v17.mjs` monte le host natif `ShipBoardingV1` et `HuntCanvas`, via la fixture V13. Ce parcours part en solo, sans acolyte sélectionné : les observations visuelles et de dégâts concernent le chasseur et le captif original. Les positions initiales, objectifs et tirs de contrôle sont préparés pour isoler les comportements. Les interactions d’armement, de désarmement et d’isolation passent ensuite par leurs contrôles natifs. Le rechargement du navigateur utilise l’enveloppe historique V2 ; les tests Node V3 ci-dessus exercent séparément la triade, le captif, leurs blessures et fractions de dégâts.

Le premier essai s’est interrompu pendant le maintien d’armement du réacteur, sans capture produite. [Son résultat et son journal](diagnostics/attempt-01-renderer-crash/) sont conservés. Une fermeture du renderer est observée ; sa cause n’est pas établie. Aucun fichier de jeu, texture ni règle de simulation n’a été diminué pour contourner cet arrêt. Le nouvel essai rétablit les arguments de mémoire partagée par défaut de Playwright et ouvre un navigateur neuf par scénario indépendant, comme la qualification V15.

Le [deuxième essai](diagnostics/attempt-02-save-refusal/) a réussi les trois groupes atmosphériques, puis rencontré un refus de sauvegarde dans la préparation du tir à la tête. La fixture avait déplacé le captif pendant la pause : son corps natif passait de `x=1723` à `x=1726`, tandis que sa projection de retour conservait `x=4129` au lieu de `4126`. La reprise contrôle la cohérence avant le pas suivant et refusait correctement cette archive. La fixture prépare désormais ses positions pendant la simulation puis attend un vrai pas natif avant une pause ou un checkpoint. Les validations de production restent inchangées.

Les captures d’avarie de ce deuxième essai étaient masquées par le dialogue de pause ; les prises finales sont déplacées avant l’ouverture de ce dialogue. Les neuf PNG historiques sont conservés dans le dossier du deuxième essai. Son JSON reste intact et contient les chemins absolus du dossier de sortie d’origine : les fichiers historiques se trouvent maintenant à côté de ce JSON, avec les mêmes noms.

### Passe finale réussie

Le [résultat complet](browser/result.json) et le [journal](browser/run.log) qualifient **4/4 groupes** sous Chromium **158.0.8127.0**, en rendu logiciel, à 1440 × 1100. La passe du 9 décembre 2026 dure de **09 h 35 min 21 s à 09 h 41 min 50 s, heure de Paris**. Les **24 empreintes avant/après sont identiques**. Les 180 ressources demandées sont disponibles, dont 161 restaurées depuis leurs blobs Git exacts. Aucun échec de requête, ressource manquante, exception JavaScript ou erreur de console de la page.

| Contrôle natif | Résultat observé |
| --- | --- |
| Trois méthodes de sabotage | Armement et désarmement par les vrais maintiens ; affichage et dégâts toujours actifs après désarmement |
| Pause | Temps, session, corps et projectiles observés figés |
| Reprise de la dépressurisation | Rechargement réel de l’archive V2, état identique avant reprise, dégâts continuant ensuite |
| Vannes | Isolation réelle de chacun des trois types de fuite, absence de nouveau dessin VFX et de dégâts de pression après fermeture |
| Tir au torse derrière la caisse d’origine | Projectile intercepté ; captif **60 → 60 PV** |
| Tir à la tête au-dessus de la caisse | Pose défensive dessinée, même collider ; captif **60 → 43 PV** |
| Approche de la caisse | **17,25 unités en 0,15 s**, soit **115 unités/s**, vers la droite alors que le suivi ordinaire du chasseur demanderait la gauche |
| Tir pendant cette approche | Projectile reçu avant l’arrivée au couvert ; captif **43 → 26 PV** |
| Dernier checkpoint | Archive acceptée avec les coordonnées, le déplacement et les **26 PV** exacts du captif |

Les cinq nouvelles textures ont réellement été dessinées dans le Canvas : dépressurisation **404** appels, incendie **996**, cryogénie **968**, pose défensive 01 **7**, pose défensive 02 **13**. Ces compteurs attestent le passage au rendu, sans mesurer la performance ni établir l’approbation artistique.

### Captures à revoir

Douze PNG sont conservés dans le [dossier navigateur](browser/). Les quatre images suivantes ont été inspectées visuellement et montrent la scène active sans dialogue de pause :

| Capture | Contenu visible |
| --- | --- |
| [Dépressurisation](browser/01-vacuum-open-after-disarm.png) | Chasseur dans la fuite, réacteur désarmé, exposition et direction de la vanne |
| [Incendie](browser/01-fire-open-after-disarm.png) | Flammes limitées au compartiment dangereux et avertissement correspondant |
| [Cryogénie](browser/01-coolant-open-after-disarm.png) | Brume froide dans les limites physiques de la fuite et exposition affichée |
| [Captif sous le feu](browser/05-captive-bracing-head-exposed.png) | Bras relevés, silhouette sans halo opaque, libellé de protection et tir entrant |

La capture `02-vacuum-checkpoint-restored-paused.png` montre volontairement la pause restaurée ; `02-vacuum-checkpoint-resumed.png` montre sa reprise active. Les trois captures `03-*-valve-sealed.png` documentent l’isolation. Les captures **04** et **07** interviennent après la résolution du projectile et montrent le contexte ainsi que le retour à l’escorte ; elles ne sont pas présentées comme l’instant de mise à couvert. La preuve temporelle du mouvement est `results[3].seek.before` / `.moving` dans le JSON, et la capture **05** montre effectivement la posture défensive.

Commande de reproduction de la passe logicielle :

```bash
BOARDING_QA_SOFTWARE_RENDERING=1 \
CHROMIUM_EXECUTABLE=/tmp/chromium \
BOARDING_QA_OUTPUT=production/ship-boarding-v2-20261207/qa-v17/browser \
node scripts/qa-ship-boarding-v17.mjs
```

## Limites de qualification

Les textures atmosphériques sont des échantillons composés par le moteur, pas des cycles complets dessinés image par image. Les deux poses de protection restent des corps debout légèrement repliés ; le collider de 48 × 94 unités est inchangé. Le couvert arrête une trajectoire seulement s’il l’intercepte réellement : un tir passant au-dessus de la caisse peut atteindre la tête.

Les essais déterministes et le navigateur en rendu logiciel ne constituent pas une campagne complète, un benchmark GPU ou une qualification manette/tactile. La validation artistique reste `pending-human-review` et ne se déduit pas de l’alpha, des dimensions ou des compteurs de dessin. Les ascenseurs et écoutilles mobiles, tirs de couverture complets des acolytes, animations de libération/panique/mort et séquence extérieure complète restent ouverts.

Le workflow d’abordage exécute les suites Node, le lint et le typage. Il inclut le script navigateur V17 dans son lint mais ne lance pas ce parcours local. Chaque résultat distant doit être rattaché à son SHA ; la publication en PR brouillon n’implique ni fusion ni qualification de déploiement.
