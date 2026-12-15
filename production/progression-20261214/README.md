# Suivre la progression de La Longue Chasse

[Lire le bilan du 15 décembre 2026](BILAN.md) · [Classeur Excel](PROGRESSION.xlsx) · [Versions et preuves](references.json)

Le dossier garde sa date de création pour conserver les liens. [Relevé précédent](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/549f78cad312b01ce708f0ae72c1476774f050ab/production/progression-20261214) · [Sources examinées](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/2dfb527966e075364093c325442dba25ea544fff). Dans le classeur et le tableau de bord, les dénominateurs diffèrent selon les lignes. Ne pas moyenner les taux.

## Nouveautés du relevé

Dans le panneau de suivi, comparer les sept domaines, choisir P0, P1 ou P2 et filtrer par système. Un second appui sur la priorité active ramène au registre complet. La liste détaillée comprend aussi The Isles, le Temple, les capteurs et l’atlas.

La feuille **Essais** donne la révision et le journal des 58 contrôles ajoutés, y compris les quatre échecs du monde natal et les deux voyages partiels. Les trajets Amengi isolés sont préparés avant le départ. La feuille **Temple** s’arrête au seuil de la triade en émulation tactile. Sur la carte stellaire, vérifier que les commandes de zoom et de recentrage laissent chaque couloir sélectionnable. Les colonnes de **Signaux** indiquent les rencontres communes aux trois formats. Les feuilles **Mobilier**, **Perchoirs** et **Atlas** séparent les règles de placement, les ascensions et le chargement des ressources.

## Où jouer et quoi vérifier

Dans `/dev`, ouvrir **Suivi de production**. Le premier menu change le périmètre des chiffres. Pour les voyages, ouvrir la liste des 27 scénarios restants. Dans Exploration, rechercher un monde comme Nivalis-C. Dans Clan, rechercher « générique » pour repérer les huit mandats dont la mise en scène physique reste à construire. Les filtres suivants explorent les 246 exigences R7. Sélectionner la priorité P0 et rechercher `SYS-19`, puis ouvrir `SYS19-R6-06` pour lire le critère de secours. Effacer les filtres pour retrouver les autres systèmes.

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
- **Approfondissements R7**. Les exigences sont réparties entre 19 systèmes et trois intégrations. « À démarrer » indique l’état du chantier supplémentaire dans ce registre. Les versions jouables antérieures restent possibles. Le comparatif distingue les 22 exigences entamées sur [main](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/21b9dd018d5cc66ad6f1d2b5c580429e87647bf7) des 29 entamées sur [la branche de la PR #341](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/631fafb16eeeabc5fd8926ede0f139461fa25a48).
- **Matrice des voyages**. Les 71 cas automatisés et 22 cas exécutés dans un navigateur isolé sont repris du registre. Les [26 contrôles supplémentaires](../../tests/space-route-progress-sys02.test.mjs) sont indexés par scénario et révision dans la feuille Voyages. On conserve l’état d’origine à côté du résultat. Le cas 018 vérifie un rendu serveur, le 019 vérifie une commande répétée avec reprise. Les sept cas partiels historiques, les essais incomplets 025 et 032 et les 18 cas sans preuve retenue restent ouverts.
- **Contenus et fidélité**. Une entrée de catalogue, un fichier disponible et une validation artistique mesurent des choses différentes. Les noms et marques du clan restent ceux du jeu. Les références V5 en relecture, les études graphiques et les montures animées demandent un examen de leur contexte et de leur rendu en mouvement avant toute approbation.
- **Branches**. La feuille conserve les 14 demandes de fusion ouvertes au début de cette passe, dont la version précédente de cette PR. Leur contenu peut se recouper. Seule la branche de base indiquée est utilisée pour les calculs, avec le comparatif explicite de main et les preuves de test séparées.

## Ce qui a été rejoué

- La version V4 est vérifiée sur trois régions et deux voies par monde. Le scénario active les contacts puis contrôle la navette, le reçu, la cache, la voie et la relecture par le mécanisme de sauvegarde avec stockage en mémoire. Les trois parcours de référence ne sont pas ajoutés une deuxième fois. Les feuilles **Mondes** et **Trajets V4** exposent les 240 résultats, issus des lignes `PLANETARY_V4_WORLD` et du récapitulatif de la CI archivés dans `references.json`. Une nouvelle génération du classeur utilise ces observations figées.
- La feuille **Regards** distingue les 80 dénouements du cycle historique, les onze quêtes de la dernière série documentée et la lecture actuelle des archives préparées. Pour le contrôle actuel, les premières issues sont relues à 390 px, les secondes à 1 280 px. Les neuf dossiers antérieurs sont ouverts dans leur édition originale. La lecture seule ne certifie pas les manipulations sur le terrain.
- Le test de mandat charge le composant de la route en isolation, sans les médias. Le clavier parcourt les 24 fiches sur les deux largeurs. La préparation est confirmée au toucher émulé puis à la touche Entrée. Les 16 contrats physiques spécialisés et les huit génériques sont distingués dans **Mandats**.
- La feuille **Quêtes V245** indique pour chaque quête si elle a été traversée aux commandes dans le relevé initial ou dans les essais du moteur. Les 22 trajets supplémentaires vérifient aussi la sauvegarde et le refus d’un second crédit. Le nombre de décisions auditées ne mesure pas ce taux.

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
npm run typecheck
node scripts/qa-blooded-temple-v174.mjs
```

[Voyages, temple et portage sur la révision 281e2f25](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · [Code des tests terrestres](../../tests/earth-evidence-native-v1.test.mjs)

Les commandes avec accolades utilisent Bash. Les parcours Chromium demandent les dépendances du projet, le navigateur Playwright et les ressources de scène. La [recette de production de la page de développement](../../.github/workflows/dev-travel.yml) prépare également les contenus additionnels et la compilation Next.
