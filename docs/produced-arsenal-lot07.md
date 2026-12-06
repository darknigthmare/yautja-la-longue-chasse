# Arsenal produit — intégration du lot 07

## Portée

Ce changement raccorde les armes produites dans les lots de personnalisation à
l’armurerie de la campagne, à la sauvegarde, au rig du personnage, au rack du
vaisseau et au combat de chasse. Il part de la consolidation
`codex/bible-consolidation-20261203`, commit
`15c78e760604a2af57b90310f29e41d69f6d9ea1` (PR #252).

Le catalogue contient **31 entrées logiques : 30 modèles d’armes et le lance-filet**,
qui conserve sa catégorie d’équipement `netgun`. Les **49 PNG natifs** enregistrés
occupent **54 883 333 octets**. Ils comprennent les vues, états, composants, supports
et effets disponibles ; chaque PNG ne constitue donc pas une arme indépendante.
Quarante fichiers sont associés aux entrées du catalogue. Neuf ressources
auxiliaires restent enregistrées pour leurs raccords propres (bouclier,
ordinateur de poignet, accessoires, effet et griffe mécanique) ; aucune arme
classée comme telle dans l’inventaire de production n’est laissée sans entrée.

Les 114 PNG du paquet artistique cumulatif et les 406 variantes déclarées sont
des périmètres différents. Ce changement n’annonce ni la production de toutes les
variantes, ni la réalisation des gabarits neutres encore manquants.

## Modèles et familles

| Famille du jeu | Entrées logiques |
| --- | --- |
| `wristblades` | Paire Alpha ; lame Stone Heart |
| `combistick` | City Hunter ; Feral Ultimate |
| `plasma-caster` | Jungle Hunter ; Boar |
| `smart-disc` | City Hunter |
| `polearm` | Lance Ahab ; staff Alpha ; grande lame Broken Tusk ; bâton Clan Leader ; bâton rituel Shaman |
| `sword` | Golden Angel ; Hornhead ; Samurai ; épée Kwei |
| `heavy-melee` | Maul Scarface ; faux double lame Snake ; hache Warrior |
| `rifle` | Broken Tusk ; Emissary #1/#2 ; Fugitive Lab Escape |
| `energy-rifle` | Engineer Gun Ahab |
| `spear-gun` | Feral ; Scarface |
| `shuriken` | Alpha ; Fugitive Lab Escape |
| `hook` | Crochet Alpha |
| `grappling-hook` | Grappin Lasershot |
| `whip` | Fouet Dek |
| `netgun` — équipement | Lance-filet City Hunter |

Les dix familles supplémentaires ont leurs propres profils dans `data.ts` et
`huntSystems.ts`. Leurs valeurs de dégâts, portée, ressources et déverrouillage
relèvent de l’équilibrage du jeu ; elles ne sont pas présentées comme des mesures
canoniques. L’arc historique reste disponible avec son rendu existant.

Les deux lames Alpha constituent une seule entrée équipée, rendue avec deux
couches. Les états du combistick City Hunter, de l’épée Kwei et du fouet Dek restent
attachés au même modèle. Les deux faces Emissary sont regroupées provisoirement ;
le manifeste conserve cette réserve de provenance. La lame Stone Heart produite
ne remplace pas artificiellement les quatre composants de sa référence.

## Sélection et sauvegarde

La section « Armes produites » de l’armurerie permet de rechercher un modèle,
filtrer sa famille, examiner ses vues et l’équiper. Les boutons de vue servent à
examiner la fiche ; le jeu choisit l’état utile à l’action. Les références sources
restent accessibles dans les détails.

`appearance.producedArsenalSelections` enregistre un ID logique par
`WeaponId | GearId`. Un remplacement de PNG par une révision validée techniquement
ne change donc pas l’identité de l’équipement sauvegardé. Une sélection dont le
modèle ne correspond pas à la famille est ignorée à la normalisation.

Le réducteur `equipProducedArsenal` vérifie les déverrouillages et la capacité de
l’armure. Il change le loadout et le modèle ensemble, sans accorder d’arme au
joueur. `GameClient` utilise le commit durable existant, ses contrôles de
propriétaire et sa réconciliation d’écriture ; aucun message de réussite n’est
publié lorsque la sauvegarde échoue.

La migration des sauvegardes conserve les familles et améliorations historiques.
Les nouvelles familles ne sont ajoutées à l’inventaire que si la progression
existante remplit déjà leurs conditions d’honneur et de mission. Les snapshots
de guerre de clan V116 conservent leurs cinq clés d’amélioration historiques :
les nouvelles clés reconnues y sont facultatives, les valeurs présentes restent
validées et les clés inconnues sont refusées. La lecture ne complète pas
silencieusement ces snapshots archivés.

## Rendu et combat

`producedArsenalRigPlacement` partage les dimensions natives, points de prise,
échelles et transformations entre `HunterRigPreview` et `HuntCanvas`. Les PNG
conservent leurs octets et leurs couleurs. Les corrections d’orientation agissent
au rendu, sans découpe ni rééchantillonnage des fichiers sources.

Les profils Fugitive, Jungle et Boar orientés vers la gauche dans leur source
utilisent une réflexion horizontale autour de leur pivot. Cette réflexion conserve
leur profil vertical. L’ensemble Boar remplace les supports historiques qu’il
contient déjà ; Jungle conserve les supports existants en attendant un calage
du support natif séparé.

La direction des armes de tir est exprimée dans le repère réel de la main avant
composition, afin de compenser la rotation déjà appliquée par le squelette.
Le tir sans visée utilise le même point de prise que la pose affichée. Les icônes
de terrain reçoivent également l’apparence sélectionnée et utilisent les PNG
existants, y compris pour les nouvelles familles.

La chasse charge seulement les modèles équipés et leurs états, paires et effets
utilisés. Les modèles sélectionnés mais absents du loadout ne sont pas chargés.
Les compagnons utilisent chacun leur propre apparence et leur banque d’images.
L’épée Kwei et le fouet Dek passent respectivement à l’état replié et enroulé lors
de l’escalade ou de l’extraction.

Les armes de mêlée utilisent les chemins de combat existants. Les armes à feu
visent depuis la main. Le fouet entrave au contact ; le grappin applique son
contrôle à la collision, puis revient sans guidage Smart Disc ni second impact.
Le fusil énergétique utilise sa charge, son énergie et ses dégâts de zone. Les
projectiles récupérables conservent leur logique de restitution de munitions.

Le système de combat propre à **The PIT** reste un chantier distinct. Ce lot
ne certifie pas de nouvelles séries d’attaques pour chacun de ses combattants.

## Sources et reproduction du manifeste

Les entrées compactes suivantes contiennent les champs utilisés par le builder
et l’empreinte des audits de production d’origine :

- `production/arsenal-lot07/inventory.json` : identités, regroupements et révisions préférées ;
- `production/arsenal-lot07/native-assets.json` : sources, dimensions, empreintes et calages ;
- `app/game/data/producedArsenal.json` : manifeste consommé par l’application ;
- `public/assets/produced-arsenal/` : 49 PNG natifs.

Depuis la racine du dépôt :

```bash
python3 scripts/build-produced-arsenal-manifest.py \
  --inventory production/arsenal-lot07/inventory.json \
  --assets production/arsenal-lot07/native-assets.json \
  --out app/game/data/producedArsenal.json
```

La reproduction depuis ces deux fichiers a été comparée octet par octet au
manifeste livré. Les audits artistiques historiques sont conservés dans le paquet
de production ; cette intégration ne les réécrit pas rétrospectivement.

Pour un prochain lot, conserver l’ID logique du modèle, déclarer séparément ses
vues et ses états, choisir explicitement la révision préférée et vérifier la
famille fonctionnelle. Une nouvelle famille exige son comportement et ses règles
de sauvegarde. Ajouter ensuite le PNG natif, son empreinte et son calage, régénérer
le manifeste et exécuter les vérifications ciblées. Le simple dépôt d’un fichier
dans le répertoire public ne le rend pas équipable.

## Vérification et limites

Les tests ciblés couvrent les 49 fichiers et leurs empreintes, les 31 modèles,
leur sélection, leur aller-retour de sauvegarde, les refus d’équipement et les
échecs d’écriture. Les tests SSR exécutent les composants réels du catalogue et
du rig. Les tests de chasse exécutent les fonctions de production avec des
contextes de simulation contrôlés ; ils ne sont pas des parcours de navigateur.

La suite finale réunissant les treize fichiers ciblés passe **151 tests sur 151**,
sans échec, annulation ni test ignoré. Les tests de visée utilisent les vrais
solveurs et les deux rendus, avec les orientations droite/gauche, différentes
poses et les tirs avec/sans visée. La revue indépendante confirme également les
axes sur 126 compositions. Ces preuves géométriques ne constituent pas une
validation artistique de l’apparence à l’écran.

Le rapport final de vérification est enregistré dans
`production/arsenal-lot07/verification.json` avec les commandes réellement
exécutées et leurs résultats. Le contrôle TypeScript global précédent a été
interrompu avec le code 137 ; le contrôle sémantique borné ne le remplace pas.
Le bundle esbuild ne vaut pas build Next de production ni build desktop.

L’essai interactif local n’a pas pu être réalisé : le navigateur disponible ne
pouvait pas accéder au serveur et sa politique de sécurité empêchait de poursuivre.
La justesse visuelle finale en mouvement, les appareils physiques et les
performances ne sont donc pas certifiés.

Tous les assets restent `generated-unvalidated` et `not-certified-1-to-1`.
Les calages sont des placements de travail. Les références Kwei et Dek reposent
sur des photographies de produits ; celles de Kwei portent la mention de
prototype non définitif. Une revue technique ne constitue pas une validation
artistique humaine ni une certification de fidélité canonique 1:1.
