# Yautja : La Longue Chasse

La [bible systémique du 7 décembre 2026](docs/campagne/approfondissement-systemique-20261207/README.md) ajoute **19 parcours de gameplay complets à concevoir/implémenter**, leurs règles transversales, scénarios QA et étapes de production. Elle est reliée à la [bible de campagne](docs/campagne/BIBLE_DE_CAMPAGNE.md) par un [avenant dédié](docs/campagne/AVENANT_CYCLES_SYSTEMIQUES_20261207.md) ; ce lot est documentaire et ne représente pas une livraison de gameplay.

Jeu d'action 2D en vue latérale, original et non commercial, inspiré de l'univers
*Predator*. Le joueur prépare son chasseur dans un vaisseau, choisit son contrat
et son arsenal, puis traque des proies sur plusieurs planètes.

## Version actuelle du code — V99

Le numéro de contenu visible est défini dans `app/game/buildInfo.ts`. La V99
ne doit pas être confondue avec les inventaires historiques V31/V59 ci-dessous.
Les fonctionnalités de campagne, du mausolée et de THE PIT ont des niveaux de
complétude différents : un catalogue ou une fiche ne constitue pas une campagne
jouable. Les validations automatisées ne remplacent pas une partie complète.

[Les Derniers Regards](docs/campagne/derniers-regards/README.md) réunit 40 enquêtes de biomasques dans huit secteurs de campagne. La première piste se trouve dans les Marches de Cendre, sur la Corniche des convoyeurs. Les témoignages recueillis se relisent dans la Chronique du clan.

La [bible du Pit](docs/the-pit/BIBLE_THE_PIT.md) relie le guide commun de combat
et ses deux extensions aux systèmes existants. Les [manquants du guide](docs/the-pit/TRACEABILITE_GUIDES_20261127.md),
le [prélude des Masques Brisés](docs/the-pit/MASQUES_BRISES_PRELUDE_V1.md)
et [l’entraînement de précision](docs/the-pit/PRECISION_V1.md) détaillent leurs parcours et leurs preuves.

Les [bibles V180–V185](docs/customisation-yautja-v185-neca-morphologie.md) et la nouvelle [passe V186 — Wasp, Armored Lost et corps comparés](docs/customisation-yautja-v186-anatomie-qa.md) regroupent **406 fiches de pièces, 19 profils morphologiques, 34 emplacements et 62 URL de référence**. Le [registre source complet](docs/customisation-yautja-v181-source-inventory.csv) distingue 21 modules locaux, 15 études de matières installées, 13 coloris simulés et **357 références dont les sprites spécifiques manquent**. Un mode **facultatif** compare à l'écran les corpulences en redimensionnant légèrement le rig V3 existant, **sans modifier le gameplay ni revendiquer un nouveau sprite 1:1**. Wasp (*Batman: Dead End*) est une figurine licenciée issue d'un fan-film ; Armored Lost est une tenue NECA alternative d'un membre de la Lost Tribe, **pas deux nouvelles races**. Les [19 profils sourcés](docs/customisation-yautja-v185-morphology-profiles.csv), les [260 tâches multi-angles](docs/customisation-yautja-v185-art-angle-backlog.csv) et les [7 parties V186](docs/customisation-yautja-v186-new-parts.csv) détaillent les futurs travaux graphiques. Les **16 ensembles documentaires** précédents restent enregistrables.

La [bible de personnalisation Yautja V180](docs/customisation-yautja-v180-bible.md) décrit les corps et corpulences, les prothèses de survivants, l'atelier sans biomask, les dreadlocks, les armures et la vue de dos. Le [registre V180](docs/customisation-yautja-v180-art-backlog.csv) suit 540 unités **encore à produire ou valider** ; la vue arrière actuelle est un schéma technique, pas une nouvelle plaque fidèle 1:1.

La [PR de fiabilisation V94](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/4)
et la [correction du catalogue de PNJ](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/3)
sont fusionnées dans `main`. Une fusion ne confirme pas à elle seule la mise
en ligne du site public.
Pour vérifier la compilation applicative, exécuter `npm run typecheck` puis
`npx next build --webpack`. Pour la chaîne de distribution complète,
utiliser `npm run build:production` avec les ressources requises disponibles.

Le [lot V98 des trois modes](docs/integration-v98.md) ajoute un poste de
commandement territorial, l'interception d'un embarquement dans Preserve Hunt
et un guidage à pied dans les étages actuels de Homeworld. Ces parcours
complètent les systèmes existants et conservent leurs conditions d'accès.

Le [lot V99](docs/integration-v99.md) poursuit ces parcours : affectation des
gardes réellement présents dans les territoires, neutralisation des dépôts et
récupération physique du ravitaillement dans Preserve Hunt, calcul et suivi
des itinéraires Homeworld. Le [classeur consolidé de suivi](docs/YAUTJA_V99_SUIVI.xlsx)
distingue les sources disponibles, les fonctions vérifiées et les chantiers
encore ouverts ; `node scripts/build-excel-followup-v99.mjs --check` vérifie sa
reproductibilité.

## Personnalisation PHG — prompts de sprites V179

La [bible détaillée PHG et NECA](docs/customization/phg-v179/README.md) contient 106 prompts PHG + 8 fiches NECA inter-médias, un manifeste source, une file de production JSONL et une procédure de validation 1:1 des futurs sprites. Ces documents sont un backlog graphique ; ils ne constituent pas des assets prêts pour la production.

La [livraison graphique V180](docs/customization/phg-v180/README.md) archive **40 PNG candidats** (5 références PHG en quatre orientations, 2 vues Scout M supplémentaires et 18 accessoires) sous forme de 11 segments reconstituables, sans import automatique de sprites non validés dans le jeu.

La [suite V181](docs/customization/phg-v181/README.md) ajoute **15 fichiers PNG candidats** (nouvelle illustration en pied Berserker féminin, un aperçu adapté au rig et 13 petites études d'équipement), archivés dans la PR sous cinq segments SHA-vérifiables. Un aperçu explicitement **non validé** est consultable dans la forge sans modification du chasseur jouable.

La [suite V182](docs/customization/phg-v182/README.md) contient une étude autonome du Shock Gauntlet de Jotun, dix PNG de concept/découpe/masques lumineux et un ZIP vérifiable. Un aperçu non jouable est affiché dans la forge PHG ; **aucune pièce n'est certifiée 1:1 ni équipée en mission**.

## Guerres territoriales — lot V96

Le mode **Guerres des clans** propose désormais 30 fronts indépendants :
16 planètes classiques (jungles, neige, mers, désert, toundra…) et 14 exotiques.
Chaque planète possède six régions, 36 territoires, des continents rapprochés
et ses propres routes. Le globe et le planisphère montrent les couleurs de
contrôle ; dix familles de textures distinguent les surfaces non jouables.
Le catalogue permet de chercher et filtrer les mondes, chacun conservant sa
partie locale. Voir [le fonctionnement, les biomes et les vérifications V96](docs/clan-war-planets-v96.md).

La refonte des côtes V97 distingue les continents physiques des six régions
administratives : grandes masses asymétriques, golfes, caps et péninsules
s'inspirent de silhouettes terrestres de Natural Earth et de références de
cartographie fictive. Les routes et les archives existantes sont conservées.
Voir [les références consultées et leur provenance](docs/planet-coastline-references-v97.md).

## Dernier lot historique détaillé — V59

Le [compte rendu V59](docs/v59-workbook-delivery.md) détaille les quatre planches
natives de Feral, le départ physique des carreaux, la compatibilité des replays,
les validations obtenues et les animations encore manquantes. Il distingue la
validation locale de la publication ; aucun achèvement global du classeur ni
aucune fidélité visuelle 1:1 ne sont certifiés.

## État historique — 12 septembre 2026 · V31

Cet état conservé ne décrit pas les effectifs et ressources des lots ultérieurs.

- **Huit chasses scénarisées** : jungle, glace, volcan, marais, désert, océan,
  monde fongique et ruines. Chacune possède une cible Apex, des objectifs, une
  extraction et six secteurs continus couvrant 8 400 pixels de monde.
- **Vaisseau modulaire V21/V22** : huit salles sur deux ponts, coursives, puits,
  portes motorisées, échelles et reliefs internes. Les parois, installations,
  armes équipées, trophées possédés et éléments d'avant-plan restent séparés.
  Le plan du vaisseau pose une balise ; il ne téléporte pas le joueur.
- **Monde natal en perspective 2.5D** : cité au sol de 5 200 × 2 600 pixels, douze quartiers irréguliers reliés par neuf rues ou rampes, treize bâtiments indépendants, portes, accessoires répartis en profondeur et personnages rendus par plaques entières. Quinze presets connus possèdent une plaque Homeworld reliée à leur identifiant exact ; ce terme ne certifie pas une fidélité officielle ou 1:1.
- **THE PIT V31** : caméra de présentation dynamique bornée, aide et laboratoire repliables, huit arènes jouables et catalogue de production honnête de cent concepts. Les quatorze combattants sur quatorze possèdent une plaque bitmap statique ; City Hunter dispose de sa pose gauche dédiée pour le côté droit de la sélection. Les 92 autres fiches d’arène ne sont pas annoncées jouables.
- **Animation V31** : seize poses statiques, zéro animation et 264 entrées d’animation encore manquantes. Une pose fixe n’est pas comptée comme un clip.
- **Pilote Oseris vertical** : douze salles reliées sur quatre niveaux, canopée, ravin, grottes, raccourcis et passages conditionnés. La cible de 48 salles et huit sous-régions reste un objectif de production.
- **Décors de biome V19 : 464 paires master/runtime disponibles sur 800**,
  soit **336 ressources restant à produire**. Le registre ne charge que les
  paires présentes. L'audit des ressources disponibles contrôle les fichiers,
  leurs empreintes, le chroma, l'alpha, les marges et la correspondance exacte
  du registre ; il ne déclare pas le catalogue complet.
- **Carte de chasse dans la pause** : position du joueur, secteurs visités,
  passages connus et pourcentage d'exploration. Les noms des secteurs inconnus
  sont masqués. La découverte est conservée après une mort et dans la reprise
  de la chasse suspendue.
- **Progression jouable** : cinq armes, quatre équipements, trois armures,
  améliorations, quatre difficultés, honneur, rangs, trophées et atelier,
  configurations d'équipement, entraînements et codex. La fin de campagne
  ouvre Elder ; les huit chasses restent rejouables avec des sceaux de maîtrise.

Le pilote Oseris possède désormais une première topologie verticale de douze
salles avec connexions, niveaux de hauteur, verrous et raccourcis. Cette base
ne constitue pas encore le niveau final de 48 salles et huit sous-régions. Les
autres chasses conservent en grande partie leurs parcours horizontaux ; leurs
boucles, alternatives et retours par capacités demandent encore une production
et des essais complets avant de revendiquer un metroidvania commercial achevé.

L'[audit du jeu selon des critères de production commerciale](docs/audit-commercial-metroidvania-2026-08-31.md)
distingue les systèmes présents, les corrections apportées, les contrôles
exécutés et les travaux encore nécessaires. Il ne constitue ni une autorisation
de commercialisation, ni une certification de plateforme.

## Jouer et développer

Node.js **22.13 ou ultérieur** est requis.

```powershell
npm.cmd ci
npm.cmd run dev
```

Ouvrir ensuite `http://localhost:3000/`. Pour lancer le serveur Next de production local après compilation :

```powershell
npm.cmd run build:production
npm.cmd run start:production
```

Les commandes historiques `npm.cmd run build` et `npm.cmd start` restent le
couple Vinext. Elles ne lancent pas le build Next. Après compilation Next,
`npm.cmd run qa:next-production` contrôle le serveur sur une adresse locale,
son JavaScript compilé et la fermeture des routes de diagnostic.

Le runtime actuel utilise React et Canvas dans le navigateur. La prise en
charge de commandes manette ne constitue pas un portage natif PC ou console.

## Commandes

Les commandes sont remappables dans les réglages ; l'aide du jeu affiche les
raccourcis actifs. Principales commandes de chasse par défaut :

| Action | Commande |
| --- | --- |
| Se déplacer | `Q/D` ou flèches gauche/droite |
| Grimper | `Z/S` ou flèches haut/bas |
| Sauter / quitter une paroi | `Espace` |
| Lames de poignet | `J` ou clic |
| Cadrer la visée | `Maj`, clic droit ou gâchette gauche |
| Sélectionner une arme | `1` / `2` ; `R` pour passer à l'autre |
| Utiliser l'arme sélectionnée | `K` ou gâchette droite |
| Porter / retirer le biomask | `M` |
| Scanner / camouflage / medicomp | `V` / `C` / `H` |
| Utiliser les équipements | `3` / `4`, ou `L3` / `R3` |
| Interagir | `E` |
| Pause et carte de chasse | `Échap` |

La manette et les contrôles tactiles sont pris en charge. Dans les menus
compatibles, la croix ou le stick déplace le focus, `A` confirme et `B` revient
en arrière. Le vaisseau se parcourt physiquement ; ses installations ouvrent
leurs interfaces. Les indications affichées dans chaque contexte font foi.

La prise d'un trophée comprend une interaction auprès de la proie abattue et
un rite à suivre. Une victoire complète inclut ensuite le retour à la navette.

## Sauvegarde, suspension et transfert

La campagne est sauvegardée localement. Les réglages affichent les erreurs de
stockage et permettent l'export JSON, l'import avec aperçu et confirmation,
et la réinitialisation. Une sauvegarde d'une version future n'est pas écrasée
silencieusement.

**Deux formats de transfert sont proposés.** L'export léger porte sur la
campagne principale et reste utile en récupération. L'archive intégrale ajoute
la chasse suspendue, le checkpoint, les états du vaisseau, THE PIT et le dernier
replay pour le même propriétaire. Son import affiche un aperçu, vérifie les
formats et propriétaires, journalise le remplacement puis écrit la campagne en
dernier. Il ne s'agit ni d'un cloud ni d'une transaction serveur globale.

En chasse, la pause propose **Suspendre et sauvegarder**. La reprise restaure
les données de cette chasse, dont les secteurs découverts. Les relais de
réapparition restent distincts de cette suspension et dépendent de la
difficulté. Exporter la campagne ne transfère pas ce point de reprise sur un
autre appareil.

## Validation

```powershell
npm.cmd run qa:release
```

Cette commande exécute le lint, TypeScript, l'audit strict de toutes les paires
V19 **disponibles**, puis la compilation et l'ensemble des tests automatisés.
Elle ne remplace pas l'audit de complétude des 800 décors.

La livraison web courante est décrite dans [le bilan V53](docs/v53-delivery.md),
avec [ses validations datées](docs/v53-validation.json). L'archive Windows
distribuée reste [la version PC V52](docs/desktop-v52-validation.md). Les chiffres et
identifiants V31 ci-dessous sont des preuves historiques, pas le statut actuel.

La qualification historique V31 du commit
`c3f39e080197e639e10e68672101ad12ee394bd9` a réussi : `qa:release`
compte **1 103 tests sur 1 103**, **464 paires** V19 disponibles, l’audit npm
signale **0 vulnérabilité** et la QA navigateur locale est **PASS**.

Le package Windows **1.0.31 / V31** est **PASS**. Son EXE, son ASAR de 2 132
entrées et son ZIP de 465 811 593 octets ont été contrôlés ; les empreintes et
horodatages figurent dans [la preuve desktop](docs/desktop-v31-qa.json). La
production Vercel `dpl_CLqvEZyH37nCWxLSnqMW5HmUNtjK` est **READY** sur
[yautja-la-longue-chasse.vercel.app](https://yautja-la-longue-chasse.vercel.app),
cible `production`, SHA Git `c3f39e0`. Les parcours publics et les réponses
HTTP sont consignés dans les preuves liées ci-dessous.

Commandes individuelles :

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run biome-decor:v19:audit-available
```

Après un commit propre, le portable Windows se construit et se qualifie avec :

```powershell
npm.cmd run package:windows
npm.cmd run qa:desktop
npm.cmd run qa:desktop:package
```

`npm.cmd test` compile le jeu puis exécute **tous les fichiers
`tests/*.test.mjs` et `tests/*.test.ts`**. Après ajout de nouveaux décors, régénérer d'abord la
projection de disponibilité avec `npm.cmd run biome-decor:v19:runtime-data`.

`npm.cmd run qa` conserve le contrôle global de production artistique, dont
`biome-decor:v19:manifests` et `biome-decor:v19:audit`. Ce contrôle exige les
**800 ressources prévues** et reste incomplet tant que les 336 manquantes ne
sont pas produites ; ses seuils n'ont pas été abaissés pour obtenir un succès.

Les tests de fonctions runtime et les rendus React statiques ne sont pas des
essais interactifs du jeu. La QA navigateur locale observée ne constitue ni un
test de manette ou de matériel cible, ni un portage natif, ni un statut de sortie
commerciale. Les limites de vérification figurent dans l'audit.

## Assets et documentation actuelle

Les sources de génération, prompts et masters sont conservés dans
`art-source/`. Les exports utilisés par le jeu sont servis depuis `public/game/`.
Les documents de production et les sources privées ne font pas partie du
paquet public. Les images du projet sont des créations originales, avec leurs
références et approximations documentées ; elles ne sont pas présentées comme
des fichiers officiels de la franchise.

- [Livraison V53 : petite Fosse, pas chassés et parcours](docs/v53-delivery.md)
- [Validations V53](docs/v53-validation.json)
- [Prompts et sélection des images OpenAI V53](docs/v53-openai-prompts.json)
- [Livraison V52 : jeunesse, animations et parcours](docs/v52-delivery.md)
- [Validations V52](docs/v52-validation.json)
- [Édition PC V52](docs/desktop-v52-validation.md)
- [Couverture réelle des animations V52](docs/art/v52/animation-coverage-audit.json)
- [Livraison de contenu V31](docs/chatgpt-v31-delivery.md)
- [Édition PC V31 qualifiée](docs/desktop-v31.md)
- [Preuve desktop V31](docs/desktop-v31-qa.json)
- [Preuve navigateur publique V31](docs/v31-public-browser-qa.json)
- [Preuve HTTP publique V31](docs/v31-public-http-qa.json)
- [Niveau du vaisseau V21](docs/ship-level-delivery-v21.md)
- [Modules et installations V22](docs/ship-interior-delivery-v22.md)
- [Lot volcan V19 et sources](docs/biome-decor-volcano-lot-01.md)
- [Audit monde, progression et exploration](docs/audit-commercial-world-2026-08-31.md)
- [Audit général de production](docs/audit-commercial-metroidvania-2026-08-31.md)

Les rapports de livraison conservent les chiffres et résultats de leur propre
révision. Les décomptes actuels figurent en tête de ce README.

## Notes historiques V3 à V7

Ces documents décrivent des étapes antérieures, pas la liste actuelle des
missions, des salles ou des assets :

- **V3** : rig articulé du chasseur, pièces d'armure, équipements et origine
  commune du canon. [Audit de modularité](docs/AUDIT-MODULARITE-V3.md).
- **V4** : première livraison des systèmes de chasse, du hub, de trois missions
  et de leurs boss. Les descriptions de six salles et de trois mondes sont
  historiques. Les itinéraires déclarés dans ce catalogue ne prouvent pas
  l'existence de verrous ou de boucles de type metroidvania.
  [Rapport V4](docs/MISE-A-JOUR-V4.md).
- **V5/V6** : plaques cinéma, catalogue étendu, carte galactique, rite de trophée
  et menus. [Plaques V5](docs/MISE-A-JOUR-V5-PLAQUES-CINEMA.md).
- **V7** : lot de trente ennemis animés avec sources, prompts et strips séparés.
  Ses nombres de vagues et de sprites chargés décrivent cette livraison ; ils
  ne résument pas les huit chasses actuelles.
  [Archive des ennemis V7](art-source/v7/enemies/README.md).

*Predator* et *Yautja* appartiennent à leurs ayants droit. Ce projet de fan non
commercial n'est ni officiel, ni affilié à 20th Century Studios ou Disney.
