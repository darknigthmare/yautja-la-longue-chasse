# Enfances et foyers V2 — 9 décembre 2026

## Ce qui change réellement

La première livraison utilisait une cour commune et des positions décalées selon
le gabarit. La V2 ajoute six foyers originaux, chacun avec son lieu, son relief,
un outil à préparer au bon endroit, trois gestes liés au terrain et, pour trois
lieux, un cycle observable qui conditionne le franchissement. Le personnage se
déplace physiquement entre ces appuis, avec ses vrais sprites Youngling V214.
L’illustration de fond n’est pas utilisée comme preuve de collision : supports,
passage praticable, signal et commandes lisent les mêmes règles.

| Foyer original | Lieu | Action de passage | Contrainte observable |
| --- | --- | --- | --- |
| Veilleurs de la Canopée | Passerelles de la grande racine | Fixer la corde au tronc | Le vide reste infranchissable avant la fixation |
| Gardiens des Falaises | Combe des voiles de sable | Déployer le voile | Franchir pendant l’accalmie visible |
| Garde de Basalte | Terrasses de la forge froide | Fermer la conduite de vapeur | La vapeur interdit le passage tant que la vanne reste ouverte |
| Veilleurs des Crêtes | Col des pierres suspendues | Attacher la longe au pont | Franchir lorsque les fanions retombent |
| Dépositaires du Seuil | Galerie des pierres ambrées | Prendre et allumer la lampe | Le coude obscur attend l’éclairage |
| Sentinelles des Marées | Ponton des racines immergées | Relier le ponton à la berge | Franchir lorsque les traverses émergent |

Le cycle avance par « Observer et attendre », sans blessure ni pression de temps
réel. La météo est conservée dans le journal ; recharger ne crée pas une accalmie.
Une préparation ne peut pas être accomplie à distance. Le refus d’un déplacement
indique le problème et maintient l’enfant à son dernier appui.

## Morphologie, clan et origine familiale

`HunterBodyMorphId` comporte six gabarits ; `elder`, `young` et `huntress` ne sont
pas trois espèces. `HunterMorphologyProfileIdV185` référence 25 apparences ou
individus issus de supports différents. Un modèle Bionic ou Assassin ne prouve
pas qu’une augmentation serait présente à la naissance.

Le routage ci-dessous est une **convention originale de cette campagne**, pas une
carte canonique des patries de toute l’espèce. Le sexe, le rang ou une faute
ancestrale ne donnent pas automatiquement une moralité à l’enfant.

| Référence d’apparence retenue à la création | Foyer de départ du jeu |
| --- | --- |
| Feral | Falaises |
| Berserker, Falconer, Tracker, référence Assassin | Basalte |
| Spiked Tail, Hornhead, référence Bone Crown | Crêtes |
| Alpha, Stalker, Ghost | Galerie ambrée |
| Viper, Hive Wars, Wasp | Marées |
| Jungle, City, Greyback, Dachande et autres références | Canopée |
| Gabarit Feral ou Super sans profil de référence | Falaises ou Basalte |
| Gabarit classique, chasseuse, fin ou traits anciens sans profil | Canopée |

La référence Assassin choisit ici un environnement d’entraînement, sans reproduire
une amélioration génétique sur le nouveau-né. Bionic et Stone Heart ne créent pas
une prothèse d’enfance. Les corps spécialisés de l’Alpha, Hornhead ou Spiked Tail
ne possèdent pas de nouveaux atlas Youngling individuels dans ce lot.

L’origine O1–O6 reste une seconde dimension : Varek/Dhera, le masque ancestral,
Tava/Orem avant la catastrophe, le nom contesté, les premiers signaux avant Mara,
ou la cohorte sans désastre imposé. Les deux approches de chaque origine modifient
les repères et la manière de conduire les trois gestes. Il y a 72 combinaisons
jouables vérifiées, issues de six lieux et six récits ; pas 72 niveaux autonomes.

Après ce premier parcours, un texte de départ rattache explicitement le foyer à
la cohorte interclans commune. Le foyer de naissance reste mémorisé : rejoindre cette formation ne constitue pas
une adoption automatique ni un changement de morphologie. La nurserie, le duel,
le voyage et les missions ultérieures
existantes poursuivent leur chemin. Ce lot ne prétend pas six variantes complètes
de toute la campagne d’enfance.

## Persistance et compatibilité

- Les nouveaux départs avec apparence reçoivent un journal V2 : origine, gabarit, corpulence,
  profil morphologique et foyer sont scellés ensemble.
- La première écriture compare l’identité au personnage de la campagne ; une
  permutation de clan étrangère est refusée.
- Le chargement rejoue le lieu mémorisé. Une apparence adulte modifiée plus tard
  ne réécrit ni le lieu où le personnage a grandi ni son atlas Youngling mémorisé.
- Les anciens journaux V1 conservent leur cour et leurs commandes. Une partie
  déjà en cours n’est pas renvoyée à la naissance.
- Choix, préparations et gestes accomplis ne peuvent pas être supprimés. Les
  boucles de marche/attente ne sont compactées que si position, météo et
  progression reviennent au même état avant le prochain jalon.
- Une écriture refusée maintient position et outil dans leur dernier état
  confirmé. Les versions futures et identités invalides sont refusées.

Les champs restent dans `prologue.checkpoint.opening.birthPreludeV1`, dont le
nom historique est préservé ; le discriminateur interne vaut désormais 1 ou 2.
Aucun doublon de statut moral, rang ou héritage n’est ajouté au personnage.

## Raccordement et vérification

Le composant reçoit `appearance={save.appearance}` depuis GameClient, en plus de
`originId` et `trainingKey`. La nouvelle scène utilise `birthClansV2.ts`,
`birthOriginsV1.ts`, `birthClanRenderingV2.ts`, le normaliseur d’ouverture existant
et le véritable propriétaire de sauvegarde `nurseryCampaign.ts`.

Tests comportementaux :

```sh
node --experimental-strip-types --test tests/birth-clans-v2.test.mjs tests/birth-origins-v1.test.mjs tests/nursery-opening.test.mjs
```

La V2 couvre les 72 parcours, les préparations hors portée, la traversée
prématurée, l’attente, les actes inventés, le changement de foyer, les anciens
journaux, 2 000 attentes et l’aller-retour par le véritable normaliseur de
sauvegarde. Les vérifications navigateur dédiées se lancent avec :

```sh
node scripts/qa-birth-clans-v2.mjs
```

Le script utilise le véritable composant et les ressources du dépôt. Son callback
de checkpoint est une fixture ; ce n’est pas un parcours complet de création
via GameClient. Les images absentes sont signalées dans le rapport, même si le
rendu géométrique de secours permet de terminer la scène.

## Sources de conception

La [bible culturelle](../campagne/culture-yautja/README.md), son chapitre
[parenté et transmission](../campagne/culture-yautja/PARENTE_ET_TRANSMISSION.md)
et la [fiche de relecture](../campagne/culture-yautja/RELECTURE_DES_CREATIONS.md)
imposent de rattacher coutume, autorité, information et conséquence à un groupe
identifié. Les clans, actions de ces exercices et correspondances de lieux sont
des créations du jeu. Les profils V185 conservent leurs références d’apparence ;
les associer à un foyer n’ajoute pas un fait officiel sur cette référence.

Les guides externes épinglés `level-design` et `custom-engines` ont été demandés
mais leur lecture a échoué dans cette session. Les critères locaux du guide
`GAMEDEV_AGENT_GUIDE.md` ont été appliqués : appuis et interactions communs à la
simulation/rendu, reprise réelle, progression non inventée et limites graphiques
séparées des tests techniques.

## Résultat de vérification de cette livraison

Les 24 contrôles naissance V2/V1, ouverture et propriétaire de campagne ont réussi.
La recette navigateur finale a terminé les six foyers avec leurs six fonds
réellement décodés, sans exception de page ; préparation clavier, attente tactile,
rechargement et écriture refusée sont couverts. Elle emploie le rendu Canvas
logiciel dans l’environnement de validation. Les preuves et limites sont dans
[le dossier QA](../qa/life-paths-v2-20261209/birth-readme.md).
