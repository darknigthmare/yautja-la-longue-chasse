# Suivre la progression de La Longue Chasse

[Lire le bilan du 14 décembre 2026](BILAN.md) · [Classeur Excel](PROGRESSION.xlsx) · [Versions et preuves](references.json)

## Où jouer et quoi vérifier

Dans `/dev`, ouvrir **Suivi de production**. Le premier menu change le périmètre des chiffres. Les filtres suivants explorent les 246 exigences R7. Sélectionner la priorité P0 et rechercher `SYS-19`, puis ouvrir `SYS19-R6-06` pour lire le critère de secours. Effacer les filtres pour retrouver les autres systèmes.

| Parcours | Action à essayer | Limite à retenir |
|---|---|---|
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

La simulation initialise la position du joueur à chaque repère. Elle utilise ensuite les commandes, les appuis, l’horloge des contrats et les phases de la navette du moteur. Le parcours continu, l’essai sur téléphone et le rendu des personnages restent à vérifier. La feuille **Terre** permet de distinguer les 54 définitions de chasse ou de duel, ces deux enquêtes et quatre variantes de la chasse ultime. Le décompte conserve l’état du 3 décembre et ne certifie aucune victoire.

## Comment lire les chiffres

- **Inventaires des 22 et 27 novembre, puis du 3 décembre**. Une mission raccordée peut demander des essais complémentaires. Le dernier relevé compte chaque fiche une seule fois, y compris les identifiants regroupés. Les 17 familles transverses sont un classement proposé pour ce bilan. Le fichier des références associe chacune à ses identifiants exacts.
- **Approfondissements R7**. Les exigences sont réparties entre 19 systèmes et trois intégrations. « À démarrer » indique l’état du chantier supplémentaire dans ce registre. Les versions jouables antérieures restent possibles. Le comparatif distingue les 22 exigences entamées sur [main](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/21b9dd018d5cc66ad6f1d2b5c580429e87647bf7) des 29 entamées sur [la branche de la PR #341](https://github.com/darknigthmare/yautja-la-longue-chasse/tree/631fafb16eeeabc5fd8926ede0f139461fa25a48).
- **Matrice des voyages**. Les 71 cas automatisés et 22 cas exécutés dans un navigateur isolé sont repris du registre. Les [sept contrôles supplémentaires](../../tests/space-route-progress-sys02.test.mjs) sont indexés par scénario et révision dans la feuille Voyages. On conserve l’état d’origine à côté du résultat. Le cas 018 vérifie un rendu serveur, le 019 vérifie une commande répétée avec reprise. Il reste quatre cas automatisés partiels, trois cas navigateur partiels et 39 autres cas sans preuve retenue.
- **Contenus et fidélité**. Une entrée de catalogue, un fichier disponible et une validation artistique mesurent des choses différentes. Les noms et marques du clan restent ceux du jeu. Les références V5 en relecture, les études graphiques et les montures animées demandent un examen de leur contexte et de leur rendu en mouvement avant toute approbation.
- **Branches**. La feuille conserve les 13 demandes de fusion ouvertes au moment du relevé, avant la publication de ce bilan. Leur contenu peut se recouper. Seule la branche de base indiquée est utilisée pour les calculs, avec le comparatif explicite de main et les preuves de test séparées.

## Reproduire le relevé

Depuis la racine du dépôt avec Node 22 et les chemins des sources présents sur disque, exécuter `node production/progression-20261214/rebuild.mjs --check`. Le contrôle recalcule le rapport, la table utilisée par `/dev` et le classeur puis compare leurs octets. Il utilise le générateur OOXML du projet, sans Excel installé ni accès réseau.

Pour un nouveau relevé, actualiser les révisions, les classements, les preuves et les règles du générateur avec les documents correspondants. Exécuter `node production/progression-20261214/rebuild.mjs --write` puis le contrôle. L’option d’écriture remplace uniquement les trois sorties. Le programme refuse les identifiants dupliqués, les fiches sans famille, les nouveaux statuts inconnus et les preuves de voyage déjà comptées. Les onglets **Branches** et **Sources** conservent les références datées. Aucun statut de la Bible ou de la matrice historique n’est réécrit.

## Vérifier le jeu

```sh
node --test tests/space-route-progress-sys02.test.mjs tests/earth-evidence-native-v1.test.mjs
node --experimental-strip-types --test --test-concurrency=1 tests/blooded-temple-v174.test.mjs tests/ship-boarding-native-{session,resume,hud}-v13.test.mjs tests/dev-travel-support-facilities.test.mjs
npm run typecheck
node scripts/qa-blooded-temple-v174.mjs
```

[Voyages, temple et portage sur la révision 281e2f25](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/49203968211/job/151367775348) · [Code des tests terrestres](../../tests/earth-evidence-native-v1.test.mjs)

Les commandes avec accolades utilisent Bash. Les parcours Chromium demandent les dépendances du projet, le navigateur Playwright et les ressources de scène. La [recette de production de la page de développement](../../.github/workflows/dev-travel.yml) prépare également les contenus additionnels et la compilation Next.
