# The Isles — impacts sur le biomask posé au sol (V5)

## Contrat et périmètre

La pièce locale réellement posée au sol peut intercepter un tir de PNJ, recevoir
un projectile de l’arsenal partagé, subir son explosion ou un coup de mêlée dans
la fenêtre active de l’arme. Tous ces chemins alimentent
`damageGroundBiomaskV4` par `damageIslesGroundBiomaskV5`. Ils diminuent l’intégrité
de la pièce existante : aucune nouvelle pièce, réparation, attribution de trophée
ou progression d’honneur n’est créée.

Le propriétaire de la session conserve l’autorité de cette collision. Les
copies des autres joueurs restent un affichage de leur état confirmé. Un contact
reçu par le réseau ne constitue jamais une commande de dommage, de récupération
ou de réparation de l’inventaire d’un autre joueur.

| Sous-système | Source et point de raccord |
| --- | --- |
| Géométrie native | `islesSceneV1.renderGroundMask` mesure le canvas privé fourni par `renderBiomaskObjectV3` |
| Lecture alpha | `measureBiomaskAlphaBoundsV4` ; alpha strictement supérieur à 16/255 |
| Volume et contacts | `islesGroundMaskGeometryV5` : création, segment balayé et distance radiale |
| État de la pièce | `islesBiomaskV1.damageIslesGroundBiomaskV5` → `damageGroundBiomaskV4` |
| PNJ Free | `stepFreeHuntV1`, même tir que celui déjà résolu par `fireIslesEnemyShotV3` |
| PNJ Reverse | Fusil debout, pistolet à terre et événements de population de la ville |
| Population vivante | `stepIslesPeopleV1` émet `groundHitV5` séparément du contact de santé |
| Armes du chasseur | `stepIslesEquipmentV268` retourne `groundBiomaskHitsV5`, séparément des cibles de corps |
| Hôte réel | `IslesModeV1.receiveGroundMaskHitV5` valide la copie courante et route résultat, sons et sauvegarde |
| Audio local | `createIslesLocalGroundMaskAudioV5`, canaux du bus effets existant |
| Audio distant | Deux événements physiques ajoutés à l’allowlist V4, avec les mêmes contrôles de fraîcheur et de propriétaire |

## Volume mesuré et indépendance de la caméra

Le rendu des Îles est un billboard natif de 384×512 pixels sur 2,4×3,2 m. Le point
de dépôt correspond au grip `(192,436)` du canvas. L’image déjà composée contient
la vraie texture du masque, son ajustement et sa rotation ; ces transformations
ne sont pas appliquées une seconde fois au contact.

L’enveloppe physique est une **convention de jeu 2,5D**, mesurée sur cette copie.
Ce n’est ni une reconstruction 3D du casque, ni un contact pixel par pixel dans
ses ouvertures. Son volume est la plus petite boîte alignée sur les axes du monde
qui contient le rectangle alpha mesuré pour toutes les rotations du billboard.
Ainsi, tourner la caméra ne rend pas le masque plus facile ou plus difficile à
toucher.

Pour le rectangle alpha `(x,y,w,h)` et le point terrain `(gx,gy,gz)` :

- Le demi-encombrement horizontal vaut `max(abs(x−192),abs(x+w−192))/160`.
  Les deux axes horizontaux utilisent cet encombrement. Le décalage de l’alpha
  par rapport au grip est conservé dans cette enveloppe.
- Le bas vaut `gy+(436−y−h)/160`, le haut `gy+(436−y)/160`.
- L’altitude est celle du terrain mémorisée au dépôt, jamais celle du joueur
  après son déplacement.
- Sans copie native disponible, alpha lisible ou pixels occupés, le résultat
  est `null`. Il n’existe pas de boîte de remplacement de la taille du canvas.

L’alpha est lu lors d’un changement d’identité, d’intégrité, de position physique
ou de palette de la copie. Le curseur du geste de récupération est exclu de la
clé : avant le transfert à la main, la pièce immobile ne demande pas une nouvelle
lecture complète à chaque image. La suppression de l’entité ou de son painter
libère la copie et invalide le volume. Aucun nouveau painter complet ni nouveau
décodage d’asset n’est demandé.

## Ordre des contacts

Le tir de PNJ conserve son origine, sa portée, sa précision et son unique tirage
aléatoire existants. La géométrie compare sur **le même rayon** l’entrée dans le
corps et l’entrée dans l’enveloppe du masque. Le terrain et les couverts traversés
sont vérifiés avec le DDA de `islesShotLineClearV3`. Le corps conserve une égalité
de distance. Quand la pièce intercepte la balle, le résultat de santé reste
`hit:false, contact:null` et seul `groundContactV5` porte le contact matériel.
Un échec de tir peut donc toucher la pièce, sans second tirage de «chance au sol».

Les projectiles utilisent leur rayon réel et leur segment de simulation. Le
balayage sphère/boîte traite les coins arrondis : étendre simplement chaque axe
de la boîte aurait admis des touches supplémentaires. Les contacts de corps et
de masque sont triés par distance. Le budget de pénétration et les identifiants
déjà touchés de l’arme restent actifs. En cas de masque puis de mur dans le même
pas, une bissection bornée du préfixe de terrain clair conserve le dernier point
traversable, afin que l’arme récupérable ne réapparaisse pas avant le contact.

Le splash se produit au vrai point d’impact d’un projectile qui possède déjà un
rayon d’explosion. Sa distance est calculée jusqu’au point le plus proche de
l’enveloppe, avec la décroissance et le couvert existants. Un même projectile ne
compte pas une touche directe puis une seconde touche de splash sur la pièce.
Une arme sans splash n’en reçoit pas.

La mêlée utilise sa fenêtre active, son origine, sa portée, son cône avant et
son budget de cibles. Elle vise le point le plus proche de la coque ; aucun
décalage de torse de 1 m n’est appliqué à cet objet. Une pièce hors de portée,
derrière le chasseur ou masquée par un couvert reste intacte. Les filets, pièges
de retenue et scanners sans dommage ne deviennent pas des attaques matérielles.

## Frontières d’état et de durée de vie

Le contact conserve propriétaire, identité exacte, terrain, point de dépôt,
altitude et identifiant éphémère de session. Ce dernier appartient à une WeakMap
locale et n’est ni sauvegardé ni envoyé comme autorité réseau. Une ancienne copie
après reprise est donc refusée, même si la pièce réapparaît au même point.

L’hôte vérifie encore le volume courant avant d’appliquer un reçu. Pause, fin de
partie, joueur mort, déplacement de la pièce et transfert effectif de récupération
invalident les chemins correspondants. Un impact avant le repère de pickup reste
un impact au sol ; après ce repère, il ne peut plus diminuer une pièce rangée.
Le déplacement du joueur seul ne déplace ni ne protège son masque abandonné.

Une coque à 0 % reste solide, cassée et récupérable. Les coups suivants peuvent
produire un bruit de coque sans répéter la transition de casse. Aucun retrait
d’urgence, souffle de raccord ou alarme interne de masque porté n’est déclenché.
L’export et la reprise conservent cet état ; l’atelier demeure le lieu de réparation.

## Sons et limites de fidélité

`ground-damage` utilise le cue synthétique V1 `mask-damage` et `ground-failure`
utilise `mask-ground`. L’émetteur reste au point terrain de l’événement. Les sons
locaux passent par les canaux spatiaux du moteur existant, avec au plus quatre
one-shots simultanés, les volumes et la coupure du bus effets, pause/onglet caché
immédiats et aucune file d’attente après le déverrouillage audio.

Les observateurs reçoivent ces deux événements par le flux audio optionnel V4.
Les gardes existants de session, séquence, ancienneté, pause, identité et terrain
restent inchangés. `boot`, `failure` porté et les événements de contrôle ne sont
pas rendus publics. Un ancien client qui ne connaît pas ces deux nouveaux noms
ignore le lot audio ; l’état physique V3 reste compatible. Les sons sont des
synthèses originales du projet. Aucune fidélité sonore ou artistique 1:1 à un film
n’est attestée par ces tests.

## Périmètre restant explicite

Les morsures, les coups directs des partenaires, le duel PNJ et les pièges
Reverse possèdent actuellement un contrat direct de dommage de santé, sans
volume d’arme émis. Le `trapRadius` est un rayon de déclenchement, pas une preuve
de rayon d’explosion. Cette tranche ne fabrique pas un impact de coque à partir
de ces deltas. L’autodestruction conclut la partie sans montant de dégât matériel
établi ; elle n’est pas requalifiée en attaque d’objet.

Les tirs visant les partenaires conservent également leur contrat existant : ils
ne sont pas transformés en rayons supplémentaires vers l’inventaire du joueur.
La géométrie du corps reste le proxy V3 documenté ; cette tranche ne prétend pas
une précision anatomique nouvelle de tous les modèles.

## Vérification

Tests ciblés : `tests/isles-ground-biomask-v5.test.mjs`. Ils exécutent les modules
réels, les tirs Free/Reverse/People, le lancement et le vol des armes, la mêlée,
le reducer et les initialisateurs de l’hôte extraits par l’AST TypeScript. Les
canaux audio injectés des tests vérifient la logique de spatialisation et de
durée de vie ; ils ne constituent pas une preuve d’écoute dans un navigateur.
Le rapport Node et ses logs bruts sont conservés dans
`production/biomask-lifecycle-v5/isles-engine/` : 23 nouveaux contrôles passent ;
121 des 125 régressions passent. Les quatre échecs concernent des attentes
d’identité de mêlée pour des équipements utilitaires, reproduites à l’identique
avec le module exact de HEAD ; la preuve comparative reste dans les logs.
Le lint des 14 fichiers Isles/tests ciblés passe sans diagnostic. Un premier
passage incluant le grand hôte avait épuisé sa limite mémoire ; son log est gardé.

Le parcours Chromium final, dans
`production/biomask-lifecycle-v5/isles-ground-final/`, passe huit contrôles avec les
assets natifs et les démarrages WebAudio observés. Le premier essai conservé dans
`isles-ground/` avait trouvé un second tireur ajouté par l’alerte, ce qui invalidait
l’hypothèse de population de la recette. La recette a isolé les tireurs ; aucun
correctif produit n’a été nécessaire entre ces deux passages navigateur.

Les API QA du vrai hôte, sous le drapeau de test existant, sont
`biomaskGroundSurfaceV5()` et `biomaskGroundContactsV5()`. La première expose
alpha source et `bounds.min/max`; la seconde conserve au plus 16 reçus réellement
acceptés, avec source, type d’attaque, intégrité avant/après et événements. Il
n’existe pas de commande QA de dommage au sol direct.

Cas Free reproductible pour le navigateur : chasseur `(1121,0,785)`, orienté 0,
dépôt réel vers `(1121,0,785.3)`, bounty braconnier `n1` à `(1121,793)`, orienté π,
`fireTimer=0`, état combat, `rng=20`. La production résout un tir de 14 points ;
le rayon bas rencontrait une jambe en l’absence de pièce. La recette navigateur
doit vérifier la vraie alpha chargée, les reçus, la santé, la rotation de caméra,
la pause, la casse, la récupération et la reprise. Un résultat de fixture ou de
source ne remplace pas cette exécution visuelle.

Les recommandations de moteur et de feedback ont été consultées à la révision
épinglée `19d93f97c9c1ea0f8b306e77aa81e0d3e352d3e9` de
`gamedev-skills/awesome-gamedev-agent-skills`, fichiers
`router/references/custom-engines.md` et `skills/disciplines/game-feel/SKILL.md`.
La frontière client suit la documentation locale de Next 16.3.5
`node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-client.md`.
