# Suivre la progression de La Longue Chasse

[Lire le bilan du 20 décembre 2026](BILAN.md) · [Classeur Excel](PROGRESSION.xlsx) · [Versions et preuves](references.json)

Le dossier garde sa date de création pour conserver les liens. [Relevé du 15 décembre](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/7cf808603b674328b0146d313f4cbb0ee981ba26/production/progression-20261214/). [Base de comparaison du 14 décembre](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/cde86b6f5930ccc532108f51677fa5cac17885f6/production/progression-20261214/) · [Sources examinées](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/ed0b73a12c8fdf4a1994f93acd1917c531a8ca0e). Chaque mesure a son propre dénominateur. Une moyenne ne décrit pas l’avancement du jeu.

## Nouveautés du relevé

- **Évolution** compare les résultats à la [révision de la PR 416](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/3c9430ee048d8d31615bb17f1f0901bc01040fc5). Les 52 indicateurs ont chacun leur périmètre. Une couverture de fichiers ne mesure ni la finition ni la fidélité artistique.
- **Audio** permet d’écouter les 81 sources dans `/dev`. Les 14 nouveaux rendus sont repérés par un losange. [Méthode, crédits et contrôles](../../docs/audio/SIGNAUX-20261220.md).
- **Fosse** distingue deux boss et 199 combattants standards dans les 201 packs. Cherche un nom dans les indicateurs PIT de `/dev` pour consulter les secteurs. En duel contre le jeu, les liens de défi mènent au secteur du pack installé.
- **Voyages** sépare cinq nouveaux cas automatisés et deux constats archivés de la qualification sur une partie continue.

- **Atelier visuel** dans `/dev` · cherche une fiche, puis choisis localement un WebP de l’un des cinq lots. Le comparateur reconnaît les fichiers par leur empreinte et montre la contrepartie du jeu lorsqu’elle existe. Les 281 images couvrent 271 identifiants. Les dix variantes de scènes conservent leur lot d’origine. La feuille **Visuels** signale 17 points de vigilance.
- **Revue en local** · avec le dépôt complet, lance `node art-source/review-openai-bible-v1.mjs` et ouvre `outputs/revue-bible-v1.html`. Exporte les notes avant de fermer. Le script compare le catalogue de l’atelier aux images et aux cinq manifestes. Le contrôle `node scripts/qa-dev-bible-art-20261220.mjs` utilise Chromium.
- **Retour du Temple** · le scénario tactile part d’une triade préparée sans reçu et utilise l’ancien ordre du rite. Les quinze reçus sont vérifiés avant le retour à l’observation. La campagne continue et le téléphone réel restent à contrôler.

Les 48 feuilles comprennent le détail des trajets, les échecs et les reprises, les choix de personnalisation, les animations, les emplacements audio et les preuves de sauvegarde. Dans **Progression globale**, comparer les neuf domaines. La feuille **Branches** distingue les fusions et les travaux gardés à part.

La feuille **Essais** donne les révisions et les journaux. Les feuilles **Quêtes V245** et **Régressions** distinguent une sortie jouée de l’audit des décisions. Les départs Amengi sont préparés. Le relevé du Temple utilise Chromium en mode tactile. La feuille **Tests matériels** indique les contrôles restant à faire sur un appareil physique.

## Où jouer et quoi vérifier

Dans `/dev`, ouvrir **Parcours guidés**, choisir une série et entrer dans une scène. F8 ou **Lieux** ramène à la liste. Noter le résultat puis poursuivre. Les remarques restent dans cet onglet jusqu’au rechargement. **Effacer cette série** préserve les autres. Dans **Suivi de production**, rechercher Nivalis-C en exploration ou V244 dans la rubrique Clan.

| Parcours | Action à essayer | Limite à retenir |
|---|---|---|
| Derniers Regards · mémorial | Ouvrir la chronique du clan, sélectionner le secteur d’un souvenir déjà découvert, activer **À poursuivre** ou rechercher le nom de son porteur. | Aucun nom de quête inconnue. La relecture ne change ni l’issue ni les récompenses. |
| [Mandats du clan](../../app/clan-war/rts/page.tsx) · `/clan-war/rts` | Mettre en pause, parcourir les mandats aux flèches puis préparer celui choisi. | L’aperçu conserve la partie en cours. La confirmation seule prépare la nouvelle mission. |
| Reconnaissance · carte stellaire | Ouvrir le dossier d’un monde accessible. Après une reconnaissance incomplète, comparer les voies reconnues et les régions avec retour par navette. | Une visite peut révéler une voie. Seule l’extraction ouvre la région suivante. Les détails des régions fermées restent masqués dans le dossier. |
| [Abordage du clan](../../app/game/ShipBoardingNativeHudV13.tsx) · `/dev?lieu=dev-space-boarding` | Pendant la chasse en coupe, porter une personne blessée, s’immobiliser sur le pont et la déposer. Revenir la chercher pour gagner le sas. Vérifier aussi une tentative en mouvement et une reprise. | La dépose laisse le blessé à terre. Ni soin, ni embarquement, ni récompense à distance. |
| [Temple des Trois Ombres](../../app/game/BloodedTempleV174.tsx) · campagne | Avec une triade admise, ouvrir Actions → Navigation → Dossier de campagne → Rite de la pyramide. Pendant un duel V2, attendre le signal, quitter l’onglet et revenir. Se protéger ou se déplacer avant l’impact. | Une fenêtre de six secondes actives est un réglage de jeu. Le temps hors du jeu ne s’écoule pas. L’ancien format V1 reste lisible. La validation du rite entier sur appareil physique reste ouverte. |
| [Vaisseau du clan](../../app/dev/support-facilities.ts) · `/dev?lieu=clan-voliere` | Préparer un éclaireur ailé, aller à pied à la baie de reconnaissance, acquérir et ravitailler le drone, puis compléter la mallette. | Mille marques au départ dans cet essai. Les deux postes partagent le solde. Quitter ou relancer l’essai efface ces achats. |
| Baie seule · `/dev?lieu=clan-reconnaissance` | Recommencer au poste et vérifier que le stock initial est rétabli. | Aucun droit d’accès, compagnon ou équipement de campagne n’est offert par le banc de test. |

### Enquêtes du registre terrestre

Choisir l’action en temps réel une fois la reconnaissance demandée par le registre acquise. La même campagne conserve les conditions de rang et d’accès. Aucun boss ou trophée de chasse ne fait partie de ces deux parcours.

| Contrat | Sur le terrain | Au retour |
|---|---|---|
| T-CT-09C · La base dans la mine | Examiner le conduit d’écoute en hauteur puis la vanne au sol. Copier le feuillet au terminal pendant le silence de la station ARGOS. | Rejoindre la navette et rentrer avec la preuve du Patient. |
| T-CT-15B · Les gravures | Examiner la paroi du Mustang depuis la passerelle. Lorsque Hanne Lund s’écarte, effacer les seules copies des pilleurs au sol. | L’archéologue, ses notes et la paroi sacrée sont préservées. |

Quatre essais ciblés initialisent le joueur près des points à vérifier. Deux essais supplémentaires parcourent la scène aux commandes du moteur, de l’insertion à la navette. Le téléphone physique, les personnages et le retour dans une campagne navigateur restent à vérifier. La feuille **Terre** permet de distinguer les 54 définitions de chasse ou de duel, ces deux enquêtes et quatre variantes de la chasse ultime. Le décompte conserve l’état du 3 décembre et ne certifie aucune victoire.

## Comment lire les chiffres

- **Inventaires des 22 et 27 novembre, puis du 3 décembre**. Une mission raccordée peut demander des essais complémentaires. Le dernier relevé compte chaque fiche une seule fois, y compris les identifiants regroupés. Les 17 familles transverses sont un classement proposé pour ce bilan. Le fichier des références associe chacune à ses identifiants exacts.
- Le registre R7 recense 246 exigences supplémentaires dans 19 systèmes et trois opérations transversales. Les 29 lignes partielles restent à qualifier. Les essais ponctuels ne changent pas le classement du registre.
- Le registre de voyage compte 71 cas automatisés et 22 cas en navigateur isolé. Les preuves complémentaires sont rattachées à leur scénario et à leur révision. La feuille **Voyages** conserve l’état d’origine et met à part les contrôles partiels.
- **Contenus et fidélité**. Une entrée de catalogue, un fichier disponible et une validation artistique mesurent des choses différentes. Les noms et marques du clan restent ceux du jeu. Les références V5 en relecture, les études graphiques et les montures animées demandent un examen de leur contexte et de leur rendu en mouvement avant toute approbation.
- Les 81 propositions examinées comprennent des travaux qui se recouvrent. Les PR 414, 415 et 416 sont intégrées. Les PR 319, 323, 330 et 331 restent à examiner séparément. La colonne de suivi conserve aussi les reprises partielles.

## Ce qui a été rejoué

- La version V4 est vérifiée sur trois régions et deux voies par monde. Le scénario active les contacts puis contrôle la navette, le reçu, la cache, la voie et la relecture par le mécanisme de sauvegarde avec stockage en mémoire. Les trois parcours de référence ne sont pas ajoutés une deuxième fois. Les feuilles **Mondes** et **Trajets V4** exposent les 240 résultats, issus des lignes `PLANETARY_V4_WORLD` et du récapitulatif de la CI archivés dans `references.json`. Une nouvelle génération du classeur utilise ces observations figées.
- La feuille **Regards** distingue les 80 dénouements du cycle historique, les onze quêtes de la dernière série documentée et la lecture actuelle des archives préparées. Pour le contrôle actuel, les premières issues sont relues à 390 px, les secondes à 1 280 px. Les neuf dossiers antérieurs sont ouverts dans leur édition originale. La lecture seule ne certifie pas les manipulations sur le terrain.
- Les 24 aperçus de mandat sont distincts des missions. Le moteur conserve 16 contrats V243. Pour les huit contrats V244, les essais parcourent les deux choix de chaque mission avec des commandes simulées.
- Chaque quête V245 validée a un retour enregistré et un refus de double récompense. Les prérequis préparés sont indiqués. Des choix alternatifs peuvent rester à jouer. Une simulation du moteur ne vaut pas une partie continue au clavier.

## Reproduire le relevé

Depuis la racine du dépôt avec Node 22 et les chemins des sources présents sur disque, exécuter `node production/progression-20261214/rebuild.mjs --check`. Le contrôle recalcule le rapport, la table utilisée par `/dev` et le classeur puis compare leurs octets. Il utilise le générateur OOXML du projet, sans Excel installé ni accès réseau.

Pour un nouveau relevé, actualiser les révisions, les classements, les preuves et les règles du générateur avec les documents correspondants. Exécuter `node production/progression-20261214/rebuild.mjs --write` puis le contrôle. L’option d’écriture remplace uniquement les trois sorties. Le programme refuse les identifiants dupliqués, les fiches sans famille, les nouveaux statuts inconnus et les preuves de voyage déjà comptées. Les onglets **Branches** et **Sources** conservent les références datées. Aucun statut de la Bible ou de la matrice historique n’est réécrit.

## Vérifier le jeu

```sh
node node_modules/playwright-core/cli.js install chromium
node --experimental-strip-types scripts/qa-last-looks-archive-20261214.mjs
node scripts/qa-clan-mandates-20261214.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/last-looks-*.test.mjs
node --test --test-concurrency=1 tests/clan-war-rts-mandate-preview.test.mjs tests/clan-war-rts-ice-missions-v243.test.mjs tests/clan-war-rts25d-v234.test.mjs
YAUTJA_PLANETARY_V4_WORLDS=all YAUTJA_PLANETARY_NATIVE_V4_REPORT=outputs/world-v4.json node --test tests/planetary-native-fauna-v4.test.mjs
node --test tests/planetary-campaign-access-v1.test.mjs tests/planetary-regions-v2.test.mjs tests/planetary-v4-integration.test.mjs
QA_AMENGI_GROUP=continuation QA_AMENGI_ONLY='P02 chain' node scripts/qa-amengi-native-v1.mjs
node --test tests/space-route-progress-sys02.test.mjs tests/earth-evidence-native-v1.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/blooded-temple-v174.test.mjs tests/ship-boarding-native-{session,resume,hud}-v13.test.mjs tests/dev-travel-support-facilities.test.mjs
HOMEWORLD_V245_PILOT=shelter HOMEWORLD_V245_ROUTES=glass-desert-q10,thermal-caves-q09 node --test --test-name-pattern='V245 pilot' tests/homeworld-quests-v245.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/field-audio.test.mjs tests/last-looks-plates.test.mjs tests/clan-war-rts-field-missions-v244.test.mjs
node scripts/qa-homeworld-quest-guidance-v245.mjs
HOMEWORLD_V245_PILOT=detour HOMEWORLD_V245_ROUTES=first8 HOMEWORLD_V245_REGION=cold-crown node --test --test-name-pattern='V245 pilot' tests/homeworld-quests-v245.test.mjs
node --experimental-strip-types scripts/qa-last-looks-plates.mjs
npm run typecheck
node scripts/qa-blooded-temple-v174.mjs
```

[Voyages, temple et portage sur la révision 281e2f25](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · [Code des tests terrestres](../../tests/earth-evidence-native-v1.test.mjs)

Les commandes avec accolades utilisent Bash. Les parcours Chromium demandent les dépendances du projet, le navigateur Playwright et les ressources de scène. La [recette de production de la page de développement](../../.github/workflows/dev-travel.yml) prépare également les contenus additionnels et la compilation Next.

[Crédits et reproduction des 26 sons de terrain](../../docs/audio/SONS-DE-TERRAIN-20261215.md)

Le test `node scripts/qa-isles-perches-lot-b-20261220.mjs` place le chasseur au pied de chaque structure, par temps clair. Les déplacements d’approche et les variantes météo restent à vérifier.

## Vérification des branches au 20 décembre

Le [relevé des 1 047 branches](BRANCHES-3c9430ee.csv) correspond à la révision [3c9430ee](https://github.com/darknigthmare/yautja-la-longue-chasse/commit/3c9430ee048d8d31615bb17f1f0901bc01040fc5), avant publication de cette passe. Il complète la sélection de PR du classeur. Il se lit en UTF-8 avec le point-virgule comme séparateur.

| Classement | Branches | Critère |
|---|---:|---|
| Référence | 1 | Branche main du relevé |
| Ancêtre de main | 67 | Le dernier commit de la branche appartient déjà à l’historique de main |
| Fusion de PR retrouvée | 7 | La révision de la branche est celle d’une PR fusionnée dont le commit de fusion figure dans main |
| PR ouverte en conflit | 4 | PR 319, 323, 330 et 331, dont deux brouillons |
| Contenu à comparer | 968 | Aucune des preuves précédentes. Ce groupe comprend aussi des archives, des vérifications et des reprises manuelles |

Les 6 486 commits accessibles depuis la révision cible ont été parcourus, parents compris, et croisés avec les 416 PR disponibles au relevé. Deux branches peuvent avoir la même révision. Une reprise sélective peut changer les identifiants de commits. Avant de supprimer une branche ou de réintroduire sa version, vérifier les différences de contenu et les usages des liens vers ses preuves. Le relevé n’entraîne aucune suppression.
