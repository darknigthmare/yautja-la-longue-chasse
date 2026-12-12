# Personnages modulaires — reprise et intégration V258

## État de la reprise

Le travail du 10 décembre 2026 reprend le chantier « Corrections personnages
modulaires 4-Old » depuis le code effectivement conservé sur `main`, commit
`c8345f74a01ef491f1145fd20d71f72c0cf04766`.

La PR [#292](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/292)
contenait le lot V253 déjà fusionné. Les numéros V254–V257 évoqués dans la
conversation précédente ne correspondent pas à des modifications publiées
retrouvées lors de cette reprise. V258 reconstruit les raccords utiles sur cette
base, conserve les apports ultérieurs de `main` et documente les travaux restant
ouverts. Les réglages de biomask par gabarit et tête déjà présents sont conservés.

## Ce qui fonctionne dans ce lot

| Élément | Comportement livré | Vérification principale |
| --- | --- | --- |
| Plastron Boar | Choix indépendant sur le torse natif ou modulaire ; retrait rétablissant la pièce précédente | Sources, sauvegarde, Canvas et DOM |
| Ordinateurs Jungle et City | Coque conservée, capot sur sa charnière, intérieur/extérieur distincts, ouverture suivant le brassard effectivement équipé | Matrices, pixels, propriétaire V134 et navigateur |
| Extérieur du capot City | Nouvelle image transparente distincte, raccordée au master ouvert | Provenance, dimensions et SHA-256 ; reconstruction artistique à valider |
| Griffe Lasershot | Neuf pièces existantes sur le poignet réel ; remplacement main/gant, disponibilité complète avant masquage | Sources, poses, retour de secours, soin avec main mécanique et DOM |
| Bouclier Feral | Références historiques repliée/déployée reliées au modèle existant avec preuve d’égalité des fichiers | Identités et SHA-256, absence de double objet |
| Dispositif médical Feral | Source sélectionnable utilisée par le véritable traitement ; main et contact résolus, pince native de secours | Simulation témoin et quatre scénarios navigateur |
| Flash Jungle | Éclair de 140 ms fixé à la bouche du canon et à son orientation courante | Tir réel, pause, changement de modèle, rendu et visions |
| Skiff de déploiement | Place passager identifiée, assise et repose-pieds adaptés sans étirer l’anatomie | 1 926 configurations et capture corrigée |
| Reprise d’images | Rechargement des URL exactes après panne, décodage vérifié, sélection conservée | HTTP 503 réel, changement de corps et annulation |
| Catalogue | Suivi de 406 références et liste complète des 243 références encore à illustrer ou relier | Export reproductible depuis les mêmes fonctions que l’atelier |

L’application des apparences utilise les propriétaires de sauvegarde existants.
Le choix d’un plastron ou d’une apparence de brassard ne crée pas d’inventaire et
ne débloque pas de matériel de campagne. Les armes produites gardent leurs
conditions d’acquisition et leurs mécanismes. Le soin conserve son coût, sa
chronologie, ses interruptions et ses effets.

## Raccords transversaux

Le rendu de chasse, l’aperçu DOM, les compositions montées et la traversée du
monde natal lisent les mêmes identités et points de raccord. Les bras restent
ceux du personnage sélectionné. Une source perdue ne peut pas faire disparaître
la main ou laisser un couvercle seul ; les anciens éléments restent disponibles
pour le retour de secours.

`hunterWristComputerBlockedV258` est partagé par chargement et rendu. Un
ordinateur City sélectionné mais inactif ne devient pas une dépendance cachée
de Boar ou d’une monture. Le modèle V134 effectivement porté et les armes qui
occupent ce poignet déterminent les sources actives. Les données de sauvegarde
gardent le choix cosmétique lorsque celui-ci est temporairement masqué.

Lasershot utilise le socket `handBack`, conserve les neuf articulations déjà
produites et masque ensemble les éléments remplacés. La main ancienne n’est
plus requise pour déclarer l’anatomie prête. Le remplaçant suit aussi les passes
de main au premier plan pendant le soin, la suspension et le portage ; aucune
main organique n’est redessinée par-dessus.

Les calques SVG des brassards et le groupe des neuf pièces Lasershot utilisent
des profondeurs CSS entières. Le Canvas garde son tri numérique précis. Le
défaut de profondeur initial, repéré en capture, est conservé dans les essais
précédents et corrigé dans les reçus finaux.

## Soin et animation

Le dispositif Feral utilise l’horloge du véritable traitement. Le joueur doit
être effectivement en train de se soigner ; le simple fait de porter cette
apparence n’affiche pas l’outil. Le pivot de prise suit la paume et le contact
suit la blessure avec une transformation rigide.

La simulation témoin reçoit les mêmes actions sans le cosmétique. Les essais
comparent santé, charges, énergie, munitions, sons et traitement. Les contrôles
navigateur couvrent Feral natif, Spiked Tail, Hornhead inversé et une source en
échec HTTP. La pause garde l’image et la simulation immobiles. Les poses et
l’utilisation du dispositif sont une adaptation du traitement du jeu, sans
revendication de reproduction d’un geste précis du film *Prey*.

Le flash Jungle ne constitue plus une image volante du projectile. Un tir
accepté crée un événement visuel transitoire de 140 ms, porté par la session du
chasseur. Il suit le canon si la visée est relâchée et conserve le même
propriétaire lorsque la scène utilise un état de rendu temporaire. Recharger une
sauvegarde ne rejoue pas le flash. Le canon City dédié reste à produire et
à raccorder.

## Transports

Le Skiff conserve son illustration et utilise le siège passager avant du côté
proche. Le contrôle agrandi a placé le bassin sur la surface du coussin,
coordonnée source `(944, 513)`. Les deux repose-pieds sont reliés visiblement
au pont. Leur déplacement maximal atteint 17,558 unités à zoom 1 dans la matrice
actuelle ; le corps et ses longueurs restent inchangés.

La matrice comprend 107 entrées d’apparence/gabarit, deux orientations, trois
vitesses et trois niveaux de zoom. L’erreur maximale pieds/bassin est de l’ordre
de `5,82e-14` unité monde ; les mains restent sous `1e-5`, seuil de convergence
du solveur existant. Ce résultat valide les contacts calculés, sans certifier
la perspective artistique de toutes les silhouettes.

La galerie initiale de 30 compositions précède la correction d’assise de dix
pixels source. Une capture détaillée actuelle et le crop source annoté
documentent la correction. Les deux états sont conservés et nommés dans le
rapport transport.

Grand Trophy Hauler, Mobile Forge et Trophy Thief Sled restent des postes à
dessiner/raccorder. Le jeu ne place plus arbitrairement un chasseur au centre de
la charge, de l’atelier ou de la cage pour suggérer un poste de conduite absent.
Leurs règles d’acquisition et leurs collisions restent celles du système actuel.

## Couverture et prochaine reprise

| Indicateur du catalogue | Nombre |
| --- | ---: |
| Références uniques | 406 |
| Références réutilisant un module local | 72 |
| Références reliées à des pièces modulaires | 6 |
| Références reliées à l’arsenal | 47 |
| Accessoires portés ou outil de soin | 5 |
| Références encore seules | 248 |
| Études fixes parmi ces dernières | 5 |
| Références sans art relié ni étude déclarée | 243 |

Ces catégories ne constituent pas toutes une partition du catalogue : les
teintes et matières interprétées restent comptées dans les lignes complètes.
Le compteur désigne la couverture du catalogue actif ; une autre archive peut
contenir une image encore non reliée. Les 72 références utilisant un module
local correspondent à 70 cibles natives distinctes. Les champs
`noteHistorique` et `integrationHistorique` conservent les textes initiaux ;
le champ `status` indique le raccord actuel.

Exécuter `node scripts/audit-modular-recovery-v258.mjs` pour renouveler :

- `production/freeroam-continuation-v258/catalogue/coverage.json` : toutes les
  lignes, les totaux et les catégories.
- `production/freeroam-continuation-v258/catalogue/catalogue-v258.csv` : tableau
  de suivi en français, avec identifiants, état et source.
- `production/freeroam-continuation-v258/catalogue/remaining-references.json` :
  les 243 identifiants à reprendre, sans déduire une absence globale d’image.

Restent explicitement ouverts : le vrai corps Assassin au lieu du proxy Super,
ses jambes digitigrades et pièces propres ; le canon City dédié ; les nouvelles
vues/poses dessinées de la nacelle Canopy ; les trois postes utilitaires ; les
deux genouillères Jungle encore archivées ; la validation artistique de chaque
masque et pièce sur chaque anatomie. Le cas historique Scout Grav Sled/Couronne
osseuse conserve sa portée imparfaite documentée : la comparaison avec HEAD
prouve qu’il ne s’agit pas d’une régression V258.

## Relecture culturelle et artistique

Référence : les identités Boar, Jungle, City, Feral et Lasershot sont celles des
manifestes conservés, avec leurs sources et leur édition. Point de vue : le
chasseur manipule son propre matériel dans la scène de jeu. Choix individuel :
le joueur choisit son équipement et se soigne après une blessure ; ce lot
n’invente pas de rite universel. Geste lisible : ouverture du capot, prise de
l’outil, contact de soin et appuis du passager. Conséquence : mêmes coûts et
règles de campagne, avec une représentation plus cohérente des pièces portées.

Les images demeurent `generated-unvalidated` et `not-certified-1-to-1`. Les
tests de source, de géométrie, de sauvegarde et de navigateur sont distingués
de la validation artistique. La face cachée City est une reconstruction
originale annoncée comme telle ; aucune certification canonique n’est ajoutée
aux anciens manifestes.

## Preuves et commandes

| Vérification finale | Résultat et portée |
| --- | --- |
| Tests Node | 180/180 réussis dans 27 fichiers ciblés ; aucun test ignoré |
| Générateur Python | 3/3 réussis : calibration Jungle, sources et idempotence |
| TypeScript | Projet `tsconfig.freeroam-v258.json` et dépendances transitives : succès |
| ESLint | 50 fichiers JS/TS modifiés, y compris HuntCanvas et GameClient entiers : aucune erreur, 3 avertissements `<img>` |
| Équipements en navigateur | 9/9 scénarios, sources finales stables, aucune erreur JavaScript ni ressource manquante inattendue |
| Soin Feral en navigateur | 4/4 scénarios, 24 phases observées, comparaison avec la simulation témoin |
| Reprise d’images en navigateur | 3/3 scénarios avec vraie panne HTTP et reprise sur URL exacte |
| Skiff | 1 926 configurations de contacts ; détail visuel courant, galerie initiale de 30 compositions conservée |

Les premiers essais de tests et de navigateur sont conservés avec leur état
réel. La première suite consolidée a révélé des dépendances de test, des
sources absentes du checkout partiel et le cas historique Scout/Couronne
osseuse documenté ; le reçu courant est `verification/node-tests.json`.
Le lancement ESLint unique a dépassé la mémoire disponible, puis les mêmes
fichiers ont été contrôlés par lots et les deux composants centraux séparément.

- [Équipements et sources](official-equipment-recovery-v258.md).
- [Soin Feral et recette navigateur](feral-medicomp-v258-qa.md).
- [Transports et comparaison historique](freeroam-driver-stations-v258.md).
- [Reprise des images](hunter-image-recovery-v258.md).
- Rapports de tests et vérification TypeScript ciblée :
  `production/freeroam-continuation-v258/verification/`.
- Empreintes finales du lot et correspondance des quatre reçus navigateur :
  `production/freeroam-continuation-v258/verification/final-source-verification.json`.
- Recettes navigateur : `scripts/qa-official-equipment-v258.mjs`,
  `scripts/qa-feral-medicomp-v258.mjs`, `scripts/qa-hunter-image-recovery-v258.mjs`
  et `scripts/qa-traversal-supports-v258.mjs`.

Les reçus finaux indiquent les sources exécutées, leur stabilité pendant la
recette et les limites d’observation. Les essais précédents sont conservés.
La vérification ciblée ne constitue pas un build Next de tout le projet,
un parcours complet de campagne ou une publication de production.
