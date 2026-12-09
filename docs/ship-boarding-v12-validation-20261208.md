# Abordage spatial V12 — escortes, blessures et reprise vérifiées

## État du lot

Branche : `feature/ship-boarding-sabotage-escape-v2-20261207`. PR : [#270](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/270), conservée en brouillon. Base du travail : `2d324134e4903ad92d9a553eda9cd7355b76c569`.

Ce lot corrige des défauts reproduits dans V6–V11 et raccorde les impacts de projectiles sur le captif original dans le véritable `HuntCanvas`. Il ne livre pas encore la même instance d'IA native pendant le retour. Les chantiers de continuité tactique, de propriété/remorquage/épaves et de cinématiques restent distincts.

## Changements observables

### Atteindre réellement les ponts et le sas

L'ancien test d'échelle prouvait seulement une montée partielle. Les six tests V11 d'origine passaient alors qu'un captif pouvait quitter l'échelle trop tôt et retomber sans jamais rejoindre la passerelle. La reproduction renforcée aboutissait à des pieds à `524,544` après huit secondes, pour un pont attendu à `414`.

Le suivi commun `shipBoardingFollowerNavigationV12.ts` termine maintenant le passage jusqu'au plan du pont. La dernière frame d'escalade est fractionnée dans le solveur natif, puis les collisions des plateformes à sens unique reprennent. La position n'est pas affectée directement à celle du joueur ou du pont. Une échelle voisine trop courte ne remplace plus l'échelle réellement choisie.

Ce suivi sert au captif et aux acolytes, en conservant leurs vitesses et distances de formation. Un saut au-dessus d'un obstacle ne déclenche plus un détour vers une autre échelle sous prétexte que les pieds du personnage sont momentanément plus hauts. Les gardes actifs et portes non ouvertes bloquent les acolytes dans les deux sens. Un blessé qui lâche une échelle tombe et se pose sur un support réel.

La navigation demeure locale : pas de graphe global entre tous les ponts, ni d'ascenseur dynamique ajouté.

### Les tirs atteignent le captif dans la chasse native

`HuntCanvas.updateProjectiles` inclut les seuls captifs réellement instanciés, vivants et encore debout, dans la recherche du premier impact d'un tir hostile. Le calcul existant choisit le premier corps ou obstacle rencontré : un mur protège, une cible sur un autre pont n'est pas touchée, et une balle ne traverse pas un premier acteur pour blesser le suivant.

`hurtBoardingCaptiveV12` conserve l'identité et la vitesse verticale. À zéro PV, le captif devient `downed` ; aucune mort, récompense ou extraction n'est produite. Le checkpoint natif, son décodage, sa restauration, le rapport de sortie et le passage au retour conservent cette blessure. Le tir du joueur garde son comportement antérieur ; aucun nouveau système de tir allié n'est ajouté.

### Portage et compatibilité des campagnes

Le chasseur ne transporte qu'un seul blessé à la fois, qu'il s'agisse d'un acolyte ou du captif. Les deux commandes partagent cette capacité ; une demande simultanée résout d'abord l'acolyte. Le portage applique les mêmes vitesses de marche et de sprint aux deux catégories, et ne rend pas les PV au blessé. Le prochain portage devient possible après l'embarquement réel de la personne portée.

La reprise contrôle l'attache produite par la simulation, les limites verticales du monde, les statuts de santé et les identités. L'enveloppe de déplacement des passagers dépend du temps de simulation écoulé, ce qui évite de refuser une sauvegarde honnête après une écriture retardée, une chute rapide ou un ancien sprint avec passager.

**Compatibilité historique :** l'ancien producteur pouvait porter simultanément un équipier et un captif, et son validateur acceptait l'archive. La fixture `tests/fixtures/ship-boarding-v10-mixed-carry.json` provient de l'exécution des vrais modules du commit de base. L'import vérifie toute l'archive, conserve l'acolyte porté, puis repose le captif à l'état blessé aux mêmes coordonnées, avec les mêmes PV, vitesses et fractions de dégâts ; seule sa prise d'échelle est relâchée. L'état réparé repasse la validation stricte. Une nouvelle capture de double portage est refusée. Le véritable `SaveGame` peut importer, normaliser, exporter et réimporter cette campagne réparée.

Le format V4 reste en version 1, sans nouveau champ. Les décès non observés et les faux sauvetages restent interdits.

### Consoles, avaries et dernier instant du désarmement

L'arrêt devant une console contraint le mouvement avant son calcul physique. Le compteur de progression et le corps ne se séparent plus pendant le maintien d'armement ou de fermeture d'une vanne. Un chasseur dont la position source est déjà au-delà de la console peut revenir à pied ; aucun repositionnement automatique vers l'arrière n'est imposé. L'armement exige la proximité réelle, le plancher et un maintien stationnaire. Une mission de sabotage non armée ne peut pas sceller le sas pour terminer ce sabotage à distance.

La vanne utilise la position qui résulte effectivement des contraintes de déplacement et des gardes. L'exposition à une brèche est comptée dans les deux sens, notamment en revenant désarmer. La frame où le désarmement se termine continue à traiter les dangers, l'horloge physique et les passagers ; elle ne confère pas d'immunité.

Les dangers V7 utilisent maintenant le rectangle entier du corps, la durée de chevauchement et la partie active du cycle. Les pieds dans un incendie sont exposés même si le centre du corps reste dehors. Un passage diagonal dont seul le rectangle englobant coupe le danger ne crée plus un contact fictif.

**Limite de précision restante :** cette intégration suit le segment linéaire entre les positions avant/après. Le solveur peut décrire plusieurs segments lorsqu'un corps rencontre un mur puis glisse ; sa trace détaillée n'est pas encore transmise au calcul d'exposition. Ce contrôle ne prouve donc pas une exposition exacte le long de toute trajectoire de collision composée.

Les consignes de sas et de propulsion distinguent désormais un sabotage réellement armé d'un départ normal ou d'un réacteur désarmé. Un retour intact n'annonce plus un compte à rebours actif.

## Vérification locale exécutée

Environnement : Node `v24.22.3`, dépendances correspondant exactement au `package-lock.json`. Le workflow GitHub conserve Node 22 ; son résultat demeure une preuve séparée.

| Contrôle | Résultat et portée |
| --- | --- |
| 13 suites ciblées d'abordage, trajet et repli natif | **177 tests réussis, 0 échec**, environ 12,8 s pour le passage final enregistré. |
| Matrice de sabotage | Un test de la suite exécute **300 parcours déterministes** ; ce nombre ne s'ajoute pas au total de 177 tests. |
| Contrôle TypeScript complet | `node --max-old-space-size=3072 node_modules/typescript/bin/tsc --noEmit` : code de sortie **0**, aucune erreur. |
| ESLint des huit modules de système modifiés | Code de sortie **0**. Il ne s'agit pas d'un lint global du dépôt. |
| `git diff --check` | Réussi. |

Le premier passage réel avait révélé une parenthèse manquante dans `boardingCrewOutcomeV6`, cinq erreurs TypeScript d'abordage et plusieurs tests qui échouaient. Ces erreurs sont corrigées ; les validations de production n'ont pas été relâchées pour contourner les tests. La fixture de plan d'insertion utilisée par le test du vrai Canvas est désormais construite dans la même VM que le code, conformément à son contrôle de prototype.

Une première compilation à la limite mémoire Node par défaut a épuisé le tas ; une autre exécution concurrente a été interrompue par l'environnement. Les contrôles finaux ci-dessus ont réellement terminé avec succès. Le workflow reçoit une limite de tas explicite et les manifestes/configurations qui manquaient à son checkout réduit.

Commande des tests :

```sh
node --experimental-strip-types --test --test-concurrency=1 \
  tests/ship-boarding-v1.test.mjs \
  tests/ship-boarding-resolution-v2.test.mjs \
  tests/ship-boarding-journal-v2.test.mjs \
  tests/ship-boarding-resume-v4.test.mjs \
  tests/ship-boarding-crew-v6.test.mjs \
  tests/ship-boarding-crew-physics-v8.test.mjs \
  tests/ship-boarding-captives-v10.test.mjs \
  tests/ship-boarding-captives-v11.test.mjs \
  tests/ship-boarding-captive-combat-v12.test.mjs \
  tests/ship-boarding-rescue-physics-v12.test.mjs \
  tests/ship-boarding-return-physics-v7.test.mjs \
  tests/space-travel-boarding-v1.test.mjs \
  tests/hunt-physical-retreat-v1.test.mjs
```

## Parcours navigateur du composant réel

Le script `scripts/qa-ship-boarding-v12.mjs` construit le vrai `ShipBoardingEscapeV2` avec son CSS, ses contrôleurs de production et le validateur de reprise. Il utilise un navigateur Chromium local distinct de toute session utilisateur. La fixture génère la Barge écorcheuse, puis place explicitement les corps près du sas pour isoler les interactions. Elle ne modifie pas les plateformes, les échelles ou les dangers du vaisseau.

Quatre scénarios clavier sont exécutés :

1. Libération T, déplacement D, pause/reprise sans touche restée enfoncée, embarquement et fermeture E, séparation D jusqu'au rappel de fin unique.
2. Commandes G et H simultanées : un seul acolyte porté, captif restant blessé, checkpoint valide.
3. Captif porté en premier : refus d'ajouter un second corps, PV toujours à zéro.
4. Refus de fermer le sas en plein saut ; avertissement visible lorsqu'un callback refuse la sauvegarde, puis disparition de cet avertissement après acceptation.

Le script contrôle aussi les textes du départ normal, les erreurs de page/console, les requêtes et les assets chargés. Il produit un `result.json`, les captures et les empreintes des fichiers source concernés. Aucun art de substitution n'est utilisé : les fichiers viennent du checkout ou de ses blobs Git exacts.

**Résultat du dernier passage : 4/4 scénarios réussis**, Chromium `158.0.8127.0`, résolution `1440 × 1000`. Aucune erreur de page/console, aucune requête échouée et aucune ressource manquante. Les **69/69 éléments image** étaient chargés à la fin ; 58 ressources exactes ont été servies depuis Git. Les quatre captures ont été inspectées et les empreintes enregistrées correspondent aux sources livrées.

```sh
CHROMIUM_EXECUTABLE=/chemin/vers/chromium \
BOARDING_QA_OUTPUT=/chemin/vers/preuves \
node scripts/qa-ship-boarding-v12.mjs
```

Sans `BOARDING_QA_OUTPUT`, le script crée un dossier temporaire et en affiche le chemin. Les preuves conservées de ce lot sont dans `production/ship-boarding-v2-20261207/qa-v12/`.

Ce parcours valide un **composant réel avec une fixture contrôlée**, pas une campagne complète dans `GameClient`. Il ne prouve ni la persistance durable du navigateur, ni les entrées manette/tactile, ni un parcours de sabotage ou d'échelles dans le navigateur. Les sprites du captif et certaines phases de départ demeurent provisoires ; aucune fidélité artistique 1:1 n'est certifiée.

## Chantiers encore ouverts

- Garder la même simulation native `HuntCanvas` entre aller, décision et retour, avec cerveaux IA, attaques engagées, projectiles, positions, couverts et propriétaire de checkpoint communs.
- Navigation globale, ascenseurs dynamiques et interaction avec portes mobiles ; prise en charge complète des trajectoires de collision dans l'exposition aux dangers.
- Honneur, doctrines de clan et pertes civiles fondés sur des événements observés, sans victimes déduites d'une explosion.
- Droits de prise, équipage, propulsion, remorquage, livraison au chantier et épaves réellement persistantes.
- Cinématiques, sprites et sons approuvés à partir des sources, puis parcours complet campagne/manette/tactile et plusieurs onglets.

Le passage local des tests ne vaut ni fusion sur `main`, ni build de production, ni déploiement Vercel. La PR demeure en brouillon jusqu'aux validations restantes.
