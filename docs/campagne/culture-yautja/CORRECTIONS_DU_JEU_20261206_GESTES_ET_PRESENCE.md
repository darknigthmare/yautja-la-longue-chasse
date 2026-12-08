# Culture yautja : gestes, présence et rangs — 6 décembre 2026

## Portée et référence

Cette passe poursuit la PR #236 à partir de `906c9baa20088103f29985ced00cda086a843984`, sur la branche `claude/bible-manquants-v204`. Elle conserve les corrections de [perception et de retour](CORRECTIONS_DU_JEU_20261205_PERCEPTION_ET_RETOURS.md) et leur [consolidation](CORRECTIONS_DU_JEU_20261205_RETOURS_ET_PREUVES.md). Les résultats de ces passes antérieures ne sont pas additionnés aux contrôles ci-dessous.

La référence est le chapitre culturel du projet, sa [fiche de relecture](RELECTURE_DES_CREATIONS.md) et la décision sur les seuils d'honneur dans la [bible de campagne](../BIBLE_DE_CAMPAGNE.md). Les nombres, les voies de rang et les scènes de maison décrits ici sont des règles locales de *La Longue Chasse*. Cette passe n'ajoute aucune nouvelle attestation extérieure et ne transforme pas ces règles en coutumes universelles des Yautja.

## 1. Une cible doit être perçue par celui qui l'attaque

Le choix entre le joueur et ses compagnons utilisait une mesure de visibilité différente de celle du combat. Un joueur proche situé derrière un garde pouvait empêcher ce garde de choisir un compagnon exposé devant lui. À l'inverse, un Yautja pouvait ignorer le joueur camouflé qu'il percevait encore au thermique.

Le choix de cible et le combat partagent maintenant la même mesure de contact : orientation, distance, visibilité, camouflage du corps concerné, thermique, couverts et obstacles solides. Un compagnon exposé ne reçoit pas le camouflage de son meneur. Les perceptions propres aux chasseurs d'Achéron utilisent leurs fonctions existantes : émissions énergétiques et vibrations, avec leurs conditions d'obstruction et de support. Aucun nouveau capteur ou seuil n'est introduit.

La réaction physique aux coups passe aussi par le solveur de collision déjà utilisé pour les déplacements. Une frappe lourde ne pousse plus une proie ou le Paria à travers une cloison ; une projection rencontre un plafond solide. La vitesse s'annule sur l'axe bloqué. Les projections libres, la retombée et le passage autorisé sous les plateformes à sens unique restent possibles.

**Code :** [consommateurs de chasse et de combat](../../../app/game/HuntCanvas.tsx). **Régressions :** [perception et recul V20](../../../tests/hunt-contact-culture-v20.test.mjs).

## 2. Le rite dépend de l'accès réel à la prise

L'analyse, le marquage et l'effacement d'une trace pouvaient aboutir de l'autre côté d'une paroi solide. Le menu pouvait également proposer un marquage malgré l'avertissement sur l'appui du chasseur.

L'analyse exige désormais une vue dégagée sur la prise. Le marquage et l'effacement appliquent les conditions physiques déjà utilisées pour le travail sur le corps : accès libre et appui stable. L'analyse reste une observation ; elle ne reçoit pas cette obligation supplémentaire d'appui. Laisser la prise sur place ou déposer un corps porté reste possible.

La même règle sert au menu, au démarrage de l'action et à chaque étape de son exécution. Si l'accès disparaît pendant le geste, son achèvement n'est pas crédité. Une opération partielle restaurée est réévaluée dans la situation actuelle. Une marque déjà terminée reste enregistrée lorsqu'une nouvelle paroi empêche ensuite d'approcher le corps.

Le texte de revendication précise que l'analyse ne transfère pas la prise. Il ne promet plus une analyse toujours possible malgré un obstacle. Ces restrictions ne produisent ni honneur, ni prélèvement, ni nouveau transfert de propriété.

**Code :** [règle du rite](../../../app/game/systems/ritesOfHuntV77.ts), [état du menu](../../../app/game/systems/huntRitesRuntimeV77.ts), [menu joué](../../../app/game/HuntRitesMenuV77.tsx). **Régressions :** [accès physique et reprise](../../../tests/rite-contact-culture-v20.test.mjs).

## 3. L'honneur ouvre l'épreuve ; l'épreuve donne le rang

La bible prévoit qu'une perte d'honneur peut suspendre une épreuve inachevée, tout en conservant un rang acquis. Le choix initial d'une voie Clan Leader vérifiait le seuil, mais les commandes suivantes pouvaient continuer sous ce seuil. Les voies Adjudicator et Philosopher n'appliquaient pas leurs seuils dans le réducteur de fin de jeu.

| Épreuve locale | Honneur nécessaire | Comportement vérifié |
| --- | ---: | --- |
| Clan Leader | 12 000 | Choix, recrutement, déclaration et progression du duel restent soumis au seuil tant que le titre n'est pas acquis. |
| Adjudicator | 18 000 | Les nouvelles étapes des ruches, des fronts et de la Reine Mère sont suspendues sous le seuil. |
| Philosopher | 25 000 | La vision exige le seuil et les accomplissements prévus réellement terminés. |

Le refus conserve les étapes accomplies et leurs révisions. Quand l'honneur requis est retrouvé, la voie peut reprendre. Le panneau montre la suspension et bloque les commandes concernées ; le réducteur vérifie aussi les demandes directes. Les titres déjà obtenus restent acquis.

Le contexte de fin de jeu lit également les accomplissements réels de transmission et de longue mémoire. La simple présence d'un dossier commencé ne vaut plus réussite. Les lecteurs existants vérifient le parcours enregistré et son résultat, au lieu de déduire l'accomplissement de l'existence d'un objet de sauvegarde.

Cette passe couvre les trois voies nommées dans ce tableau. Elle ne constitue pas une certification de toutes les épreuves de rang et ne réécrit pas rétroactivement les archives ou les titres.

**Code :** [voie Clan Leader](../../../app/game/systems/clanLeaderV212.ts), [panneau Clan Leader](../../../app/game/ClanLeaderPanelV212.tsx), [épreuves de fin de jeu](../../../app/game/systems/endgameV213.ts), [contexte de campagne](../../../app/game/systems/endgameCampaignV213.ts), [panneau de fin de jeu](../../../app/game/EndgamePanelV213.tsx). **Régressions :** [Clan Leader](../../../tests/clan-leader-honor-v20.test.mjs), [Adjudicator et Philosopher](../../../tests/endgame-honor-v20.test.mjs).

## 4. Une scène partagée attend ses participants

Une scène de maison déjà commencée pouvait accepter un nouveau geste ou sa conclusion après le départ d'un invité requis. Une scène collective pouvait aussi continuer avec une seule des personnes attendues.

Chaque nouveau geste et chaque choix recontrôlent les conditions de participation de la scène existante : invité précis, nombre d'invités ou invitation. Les conditions historiques qui ont ouvert la scène — retour de chasse, rang, aménagement ou météo — ne sont pas toutes exigées à nouveau. Les gestes déjà accomplis restent conservés. Si un participant manque, le panneau explique l'attente et la commande refuse avant de modifier le progrès ou de consommer le stock.

La présence provient de la visite actuelle : invitation, arrivée ou présence effective selon l'étape attendue. Une ancienne visite en train de s'achever ne fabrique plus une invitation en attente. Les souvenirs des scènes terminées restent consultables après le départ des invités.

### La voix correspond à la personne présente

La présence d'un visiteur quelconque ne suffit plus à faire jouer tous les rôles du récit associé. Deux raccords existants sont explicitement établis : le guide pour la scène du Cercle des Feux Bas, et le conservateur pour celle des Pierres Levées. La parole en direct demande le bon invité et reprend son nom réel. Les autres rôles du corpus restent lisibles dans « Lire le récit associé ».

Après un choix effectivement accepté et sauvegardé, la réponse de l'invité présent est jouée immédiatement. Une consultation ultérieure, un rechargement ou un changement de moment présente ensuite « Souvenir de la scène », sans créer de nouveau témoin. Les identifiants techniques du corpus ne servent plus de texte ordinaire au joueur.

La conséquence de CM15 décrit les traces comparées et la leçon demandée. Elle ne promet plus une épreuve locale supplémentaire qui n'existe pas dans le jeu. Aucun personnage, rang, exercice ou récompense n'est ajouté pour justifier cette parole.

**Code :** [participation aux scènes](../../../app/game/systems/residenceScenesV154.ts), [panneau des gestes](../../../app/game/HouseScenesPanelV154.tsx), [raccord des voix](../../../app/game/systems/houseDialogueV154.ts), [conversation et souvenir](../../../app/game/HouseSceneConversationV154.tsx). **Régressions :** [présence, stock et mémoire](../../../tests/residence-culture-v20.test.mjs).

## 5. Vérification et limites

Les commandes, les empreintes des sources vérifiées, les résultats et les captures sont réunis dans le [dossier de recette V20](../../../outputs/qa-culture-v20-20261206/validation.json). Les reproductions avant correction y sont distinguées des contrôles finaux. Les exécutions intermédiaires ne s'ajoutent pas au total final.

L'union finale comporte **249 tests distincts dans 24 fichiers : 249 réussis, aucun échec, annulation ou test ignoré**. Elle a été exécutée séquentiellement en 74,305 secondes, après le gel des corrections. Les empreintes de 3 034 sources et fichiers de contexte sont restées identiques pendant cette exécution. Le [rapport natif](../../../outputs/qa-culture-v20-20261206/native-verification.json) contient la commande exacte et la liste des suites ; la [sortie complète](../../../outputs/qa-culture-v20-20261206/native-final.log) conserve les cas exécutés.

Les quatre recettes navigateur réussissent **64 vérifications et produisent huit captures**, aux largeurs de 1 100 et 390 pixels : 18 vérifications pour les rites, 14 pour Clan Leader, 18 pour la maison et 14 pour Adjudicator/Philosopher. Il s'agit de contrôles dans ces recettes de composants, pas de 64 parcours complets de campagne. Aucun échec JavaScript ou HTTP ni débordement horizontal n'est rapporté. Le [contrôle agrégé](../../../outputs/qa-culture-v20-20261206/browser-verification.json) vérifie les empreintes de 483 sources uniques et des huit captures contre l'arbre final. Les recettes Clan Leader et maison ont été rejouées après le dernier changement du contexte de fin de jeu ; les sept sources de la recette rituelle sont restées identiques.

Le **contrôle TypeScript global réussit sans diagnostic, sortie 0**, avec `node --max-old-space-size=3072 node_modules/typescript/bin/tsc --noEmit --incremental false`, en 89,661 secondes. Les 1 745 sources et fichiers de configuration suivis restent identiques pendant son exécution. Le [rapport TypeScript](../../../outputs/qa-culture-v20-20261206/typecheck-verification.json) précise aussi le premier arrêt, dû à un fichier de configuration versionné absent du checkout partiel : ce fichier a été restauré à l'identique avant le contrôle final.

**ESLint passe sur les 26 fichiers de code, tests et scripts modifiés**, sans erreur ni avertissement ESLint. Son [rapport](../../../outputs/qa-culture-v20-20261206/lint-verification.json) et sa [sortie](../../../outputs/qa-culture-v20-20261206/lint-final.log) conservent la note informative de Babel concernant le formatage de `HuntCanvas.tsx`, dont la taille dépasse 500 Ko. La vérification des espaces est effectuée sur les fichiers publiés, avec les logs bruts exclus afin de conserver leurs octets.

Les recettes navigateur montent les composants de production avec des prérequis déclarés et exercent leurs vraies commandes. La recette des rites utilise le registre rituel et ses adaptateurs, sans monter une chasse complète ni le writer de campagne. Les recettes de rang et de maison exercent la sauvegarde du jeu ; les déplacements de campagne et les conditions initiales sont préparés. Les captures à 390 pixels proviennent d'un navigateur avec émulation tactile. Le duel Clan Leader existant reste commandé au clavier ; sa capture tactile concerne la fondation, pas un duel tactile.

Ces contrôles ne constituent pas un parcours complet de la campagne, une certification artistique générale, une mesure de performance ou un essai sur téléphone physique. Les dépendances et les formats de sauvegarde sont conservés. Aucune nouvelle illustration, animation, mission ou interprétation canonique n'est annoncée dans cette passe.
