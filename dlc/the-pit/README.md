# THE PIT — récupération des 18 packs

## Source et politique de version

Source retenue : `THE_PIT_DLC_V1_18_PACKS.zip`, version de contenu
`pit-dlc-v1`, 230 834 604 octets. SHA-256 :
`8cf818c10bb4049ebcf3546d985a74f080c2dc4eaa5e30a256b58af1a3991241`.

Les 238 entrées ont été comparées au dépôt à la révision
`15c78e760604a2af57b90310f29e41d69f6d9ea1` avant récupération.
`source-map.json` conserve le chemin dans l’archive, la destination, la taille,
le SHA-256 et l’identifiant Git de chaque contenu.

- 99 ressources identiques sont déjà présentes dans le dépôt. Elles sont
  référencées par leur chemin existant et ne sont pas dupliquées.
- 119 entrées manquantes ont été extraites ; 7 petits fichiers de métadonnées
  identiques ont aussi été conservés à leur emplacement de pack pour garder
  les manifests complets.
- 13 documents et aperçus livrés dans l’archive sont conservés dans
  `source-v1/` comme preuves historiques, sans devenir des écrans du jeu.
- Les 18 panoramas ajoutés représentent 49 958 547 octets. L’ensemble des
  entrées extraites représente 57 697 625 octets.

Les anciens installateurs et le moteur complet du patch V43 ne sont pas
installés. Le moteur, les personnages, les rigs, les variantes, le Hellhound,
les recettes de combat et les versions de relecture de la branche actuelle
restent les références. Les quatre JSON `assets/data/` de chaque pack sont des
sources conservées ; les anciens paramètres de combattant n’écrasent pas les
définitions actuelles.

## Contenu raccordé

Le catalogue `app/game/systems/pitDlcCatalogue.generated.json` reprend les
contenus des 18 manifests sans réécrire leurs objectifs ou leurs textes.
Il ajoute les empreintes des manifests et les tailles/empreintes des panoramas.

Les packs correspondent à Jungle Hunter, City Hunter, Scar, Celtic, Wolf,
Feral Hunter, Berserker, Falconer, Scarface, Valkyrie, Witch, Enforcer, Tracker,
Greyback, Theta, Machiko Noguchi, King of Kings Warlord et Stone Heart.

Chaque pack ajoute deux secteurs d’arène, soit 36 secteurs, et une liaison
optionnelle entre eux, soit 18 liaisons ajoutées aux 13 existantes. Les deux
secteurs utilisent des cadrages distincts du panorama original. Il s’agit d’un
fond panoramique et non d’un nouveau kit de six plans indépendants. Les règles
du sol, des murs, des impacts et du changement de secteur sont celles du moteur
actuel. Aucun objet du panorama n’est déclaré interactif.

Le filtre « Packs THE PIT » de la sélection d’arène et le panneau « Packs THE PIT
· décors et défis » dans « Options & parcours » donnent accès au contenu.
Les arènes d’un pack absent ou incomplet montrent une silhouette et ne peuvent
pas lancer un duel. Les combattants déjà inclus restent disponibles.

## Préparation et détection

Exécuter `node scripts/prepare-pit-dlc-packs.mjs` depuis la racine du dépôt.
Le préparateur vérifie les empreintes et tailles des manifests, des données
de pack et des panoramas. Il produit uniquement :

- `public/game/dlc/the-pit/status.json` ;
- `public/game/dlc/the-pit/pit-*/manifest.json`.

Ces fichiers sont reconstruits au démarrage/build. Les panoramas dans
`public/game/dlc/the-pit/pit-*/assets/stages/panorama.png`, les sources
`dlc/the-pit/packs/` et le catalogue sont versionnés. Aucun ZIP n’est servi.
Un pack manquant ne bloque pas la préparation des autres packs. Un manifest
généré périmé est supprimé si sa source ou une ressource nécessaire manque.

À l’exécution, la détection relit le statut, vérifie le SHA-256 de chaque
manifest et contrôle l’existence et, si fournie, la taille HTTP du panorama.
Le chargeur de scène vérifie ensuite le décodage et les dimensions originales.
La vérification SHA-256 intégrale des PNG se fait pendant la préparation ;
la détection navigateur ne retélécharge pas 50 Mo à chaque actualisation.
Les gardes couvrent la sélection, le lancement, la revanche, la relecture et
la simulation si un pack devient indisponible.

Les manifests source gardent les chemins historiques de leurs anciens sprites.
Le raccord utilise les ressources et résolveurs du roster actuel : ce dossier
n’est pas une réinstallation autonome du système de packs V43.

## Défis et progression

Les 54 objectifs et 54 récompenses de présentation d’origine sont conservés.
**Les 54 objectifs disposent maintenant d'une technique compatible.**
Les 53 autres conservent leurs règles actuelles par défaut.
`tracker-challenge-2`, « Le gantelet attend », sélectionne explicitement la
recette `gauntlet-counter-v43` et demande trois vrais contres suivis d'une
victoire. Les paramètres du pack sont raccordés à la résolution de contre
déjà présente dans le moteur actuel ; le moteur historique n'est pas réinstallé.
Sans ce choix, Tracker conserve son chien. Les gardes ordinaires, les tentatives
dans le vide et les touches du chien ne sont pas des contres.

Le choix de technique est conservé dans les règles, états et replays. Les
options de duel et d'entraînement permettent sa pratique ; l'interface indique
la commande Technique et la nécessité d'anticiper l'attaque à courte portée.
La [note de continuation](../CONTINUATION_20261204.md) et son rapport distinguent
ce raccord des résultats historiques qui comptaient 53 défis disponibles.

Les défis de boss utilisent les techniques du joueur choisi ; un défi demandant
des touches causant des dégâts ne peut pas être lancé avec une technique de
marquage seule. Les boss restent des adversaires.

Le suivi observe chaque tick d’un duel solo neuf, avec le combattant ou le boss
et le décor requis. Il compte les impacts réellement confirmés, les dégâts
subis sur l’ensemble du match et la durée active. Entraînement, duel local,
relecture, état repris à mi-match ou ticks manquants ne créent pas de récompense.
Un même résultat ne peut être crédité deux fois. Les entrées de pratique ou de
scénario imposées ne proposent pas le panneau de lancement des défis.

La progression est stockée séparément sous
`yautja-long-hunt.the-pit.dlc-v1.<propriétaire>`, avec le propriétaire de sauvegarde
fourni par l’hôte (`bonusRecordOwnerCreatedAt`). Elle ne modifie ni la campagne,
ni les statistiques des combattants, ni le format des sauvegardes et relectures.
Retirer un pack ne retire pas les récompenses déjà obtenues. Un stockage refusé,
endommagé ou appartenant à un autre profil n’est pas écrasé.

Les titres, bannières textuelles et cadres se choisissent dans le panneau et
restent équipés pendant la session. Ils ne constituent pas de nouvelles images
de combattant ou de nouvelles animations.

## Deux packs de références complémentaires

`THE_PIT_REFERENCES_12_SPRITES_V1.zip` et `THE_PIT_LOT2_6_SPRITES_V1.zip`
ont également été ouverts et comparés au même arbre Git. Leur provenance et
la résolution de leurs 40 membres figurent dans
`reference-packs/source-map.json`.

Les six PNG du Lot 2 étaient déjà présents, octet pour octet, et raccordés aux
six identités `user-lot2-13` à `user-lot2-18`. Leurs ressources restent en place.
Le pack de douze références fournit dix PNG absents du dépôt et deux PNG déjà
présents uniquement parmi les sources artistiques. Les douze sont maintenant
résolus par des URL publiques pour le catalogue de sources ; les deux contenus
existants conservent leurs identifiants Git identiques.

`app/game/data/archiveRecoveredPitReferences20261204.json` décrit les douze
poses comme **références statiques à revoir**, avec leurs noms descriptifs et
leurs limites de reconstruction. Aucun combattant, jeu de coups, rig ou clip
d’animation n’est créé à partir de ces concepts. Les métadonnées et les images
de référence originales sont conservées. Les deux grosses galeries HTML
autonomes, qui embarquaient à nouveau tous les PNG, sont remplacées par le
catalogue de sources actuel ; leur taille et leur empreinte restent tracées.

## Vérification

Tests ciblés :

```sh
node --test tests/pit-dlc-gameplay.test.mjs tests/pit-dlc-recovery.test.mjs
node --test tests/pit-combat.test.mjs tests/pit-replay.test.mjs tests/pit-replay-storage.test.mjs tests/pit-arena-extensions.test.mjs tests/pit-selection-presentation-v1.test.mjs
node scripts/qa-pit-dlc-20261204.mjs
```

La première commande couvre provenance, installation partielle/corrompue,
détection, rendu panoramique, transitions, relectures, défis et isolation de
progression. La seconde contrôle les contrats existants de combat, relecture,
arènes et présentation de sélection. Les anciens tests V53 conservent le compte
des 13 liaisons historiques tout en acceptant les 18 ajouts distincts.

Le scénario navigateur utilise `playwright-core`. Fournir `CHROMIUM_EXECUTABLE`
si Chromium n’est pas à son emplacement par défaut. `PIT_DLC_QA_OUTPUT` permet
de changer le dossier de résultats ; sa valeur par défaut est
`outputs/qa-pit-dlc-20261204`. Le scénario compile la fixture réelle, démarre son
serveur local sur un port libre, vérifie les interactions et ferme le tout.
Le bundle de travail reste temporaire. Le rapport
`qa/browser-report-20261204.json` conserve les résultats initiaux et les
empreintes des 164 fichiers de cette première recette. La nouvelle recette
avec Tracker est consignée séparément dans
`qa/tracker-continuation-20261204/report.json`, avec ses quatre captures et
le reçu de validation. Ces preuves portent sur le panneau, le suivi de
progression et le moteur réels dans leur harnais isolé, sans prétendre à un
parcours humain complet du jeu.

Les contrôles techniques ne certifient pas une fidélité artistique ou canonique
1:1. Les documents `source-v1/VERIFICATIONS*` décrivent le travail historique
de l’archive ; ils ne sont pas les résultats de cette intégration.
