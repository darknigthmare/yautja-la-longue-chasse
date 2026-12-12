# Références officielles et modèles existants — V260

## Neuf références retrouvent leurs huit modèles

Le catalogue V259 comptait 243 références encore à illustrer ou à relier.
Neuf de ces lignes avaient déjà un modèle d’arsenal identifiable et utilisable,
avec un autre identifiant de source. V260 raccorde ces identités explicitement
dans `app/game/data/officialArsenalReferenceLinksV260.json` et
`app/game/hunterOfficialArsenalReferencesV260.ts`.

| Référence du catalogue | Modèle existant | Limite conservée |
| --- | --- | --- |
| Father — Yautja Sword | `father-yautja-sword-phg` | Lame et poignée issues du même master ; profil reconstruit. |
| Jotun — Shock Gauntlet, catégorie Armes | `jotun-shock-gauntlet-phg` | Forme sonique PHG ; un seul objet pour les deux fiches. |
| Jotun — Shock Gauntlet, catégorie Brassards | `jotun-shock-gauntlet-phg` | Même modèle et même propriétaire `wrist-gauntlet`. |
| Samurai — Katana du DLC | `samurai-katana-phg` | L’édition de figurine `samurai-katana-neca` reste distincte. |
| Oni — Chain Whip | `oni-chain-whip-phg` | Vue du boîtier au poignet, chaîne rentrée ; sprites déployés toujours absents. |
| Feral — Crossbolt Gun | `feral-crossbolt-gun-phg` | Modèle PHG distinct du lance-projectiles NECA ; munition indépendante non déclarée produite. |
| Valkyrie — Norse Hammer | `valkyrie-norse-hammer-phg` | Deux fiches documentaires, un seul marteau existant. |
| Golden Angel — Smart Disc | `golden-angel-smart-disc-neca` | Accessoire ouvert ; trois pièces fixes, aucune transformation inventée vers une vue fermée. |
| Lasershot — canon d’assaut et grappin | `lasershot-assault-cannon-neca` | Propriétaire de gameplay `grappling-hook` conservé, malgré le tiroir historique Plasmacaster. |

Le raccord exige, pour chaque ligne, le modèle, sa famille effective, le master,
son état, l’identifiant de référence déjà conservé dans ce master, l’URL source
enregistrée et le SHA-256 attendu. Une identité absente ou répétée, un état
différent et une empreinte divergente rendent le lien indisponible. Aucune
recherche par ressemblance de nom n’est appliquée.

Le fichier `producedArsenal.json`, les anciennes fiches de référence, leurs
identifiants et les octets des images sont conservés. Le champ facultatif
`sourceLinkV260` appartient à la vue du catalogue, pas au format de sauvegarde.
La note actuelle du raccord est affichée dans l’archive ; l’ancienne note
« à produire » reste dans les données historiques et les exports historiques.

## Choix et persistance

La sélection passe par l’action réelle `applyHunterOfficialVariantV181`, puis
par `applyHunterOfficialArsenalV251`. Elle remplit les propriétaires existants
`officialSelectionsV181` et `producedArsenalSelections`. Dans la Forge, le choix
reste un brouillon jusqu’à la confirmation habituelle. Le corps, les autres
pièces choisies, l’inventaire et l’emport sont conservés. Les règles d’acquisition
de la campagne continuent de décider si l’arme peut être équipée.

L’application d’une simple référence, sans choix de modèle, reste une action
documentaire. Elle ne choisit pas automatiquement le premier modèle de la
famille. Les références Samurai PHG et Feral PHG refusent notamment le modèle
de leur édition NECA.

## Provenance vérifiée le 10 décembre 2026

Les annonces suivantes identifient les équipements concernés. Les images du
projet restent des adaptations graphiques produites auparavant, même lorsque
l’identité de l’équipement est confirmée par une source officielle.

| Équipement | Document primaire consulté | Ce qu’il établit pour le raccord |
| --- | --- | --- |
| Father | [Annonce IllFonic](https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649) | Le DLC et l’épée Yautja ; la description donne un tranchant plasma. |
| Jotun | [Annonce IllFonic](https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412) | Le Shock Gauntlet, sa mécanique à manivelles et son émission ultrasonique. |
| Oni | [Annonce IllFonic](https://forum.predator.illfonic.com/t/oni-predator-is-here/36985) | Le Chain Whip associé à Oni. |
| Feral PHG | [Patch 3.00 IllFonic](https://predator.illfonic.com/news/patch-notes-3-00/) | Le Crossbolt Gun et ses flèches guidées ; arme, bouclier et lance sont des objets distincts. |
| Samurai PHG | [Fiche du DLC PlayStation](https://store.playstation.com/en-us/product/UP9000-CUSA15400_00-PHGD02PDLC000000) | Le Katana fait partie du DLC Samurai. |
| Valkyrie | [Patch 2.14 IllFonic](https://forum.predator.illfonic.com/t/patch-notes-2-14/18974) | L’association entre la classe Valkyrie et le Norse Hammer. |
| Golden Angel NECA | [Annonce Toy Fair NECA](https://store.necaonline.com/blogs/toy-fair/toy-fair-2018-day-2-reveals-action-figures-from-aliens-series-13-alien-vs-predator-arcade-more) | Le Smart Disc est un accessoire de cette édition Ultimate. |
| Lasershot NECA | [Annonce d’expédition NECA](https://store.necaonline.com/blogs/news/shipping-this-week-ultimate-lasershot-predator-8-cloth-new-nightmare-freddy-and-restocks-of-the-life-size-groot-flasher-gremlins-and-e-t-stunt-puppets-1) | Le grappin flexible se fixe au canon d’assaut. |

Les SHA-256 et URL des sources graphiques sont inscrits dans le manifeste V260.
Les anciens liens `necaonline.com` des fiches de produit n’étaient pas accessibles
pendant cette consultation ; les annonces du fabricant sur `store.necaonline.com`
ont permis de vérifier leurs identités. Leurs anciens chemins restent conservés
dans les manifestes d’origine.

## Comptes de ce lot

| Indicateur | V259 | V260 après ces raccords |
| --- | ---: | ---: |
| Références uniques | 407 | 407 |
| Références reliées à l’arsenal | 48 | 57 |
| Références documentaires seules | 248 | 239 |
| Études fixes parmi ces références | 5 | 5 |
| Références à illustrer ou relier | 243 | 234 |

Les neuf lignes ne constituent pas neuf nouvelles armes. Jotun possède deux
fiches vers un même gantelet et Valkyrie retrouve un marteau déjà accessible
depuis une autre fiche. Aucun modèle et aucune image ne sont comptés comme
nouvellement produits par cette continuation.

## Éléments qui restent ouverts

Exalted conserve sa référence « Dual Swords » non raccordée : le master existant
représente une seule lame maîtresse et ne peut pas attester les deux épées.
La munition Crossbolt, les images de la chaîne Oni déployée et la vue fermée
du Smart Disc Golden Angel ne deviennent pas disponibles par association.

Le support articulé City reste absent. Le master HCG de
`city-plasma-caster` et son kit ne contiennent que `housing` et
`muzzle-section`, avec deux joints fixes et `includesMount: false`.
Le socle d’exposition exclu du master n’est pas un support d’épaule.
Il faut une référence montrant les attaches au dos, la base, les articulations
et le raccord au canon avant de produire un kit City spécifique. Le support
générique actuellement dessiné ne reçoit aucune nouvelle identité canonique.

## Profondeur DOM des kits et appui du canon City

La première recette du kit Father a révélé un défaut de profondeur CSS : la
poignée restait à `49`, mais la lame recevait `49.001`, valeur refusée par le
navigateur et lue `auto` par `getComputedStyle`. Le groupe du kit n’avait lui-même
aucune profondeur. `HunterRigPreview` donne désormais à chaque kit un groupe
positionné à la profondeur entière de son équipement ; ses pièces conservent
leur ordre à l’intérieur de ce groupe. Les chemins main, canon et dos restent
aux profondeurs de leurs propriétaires. Les matrices sources ne changent pas.
Le Canvas continue à dessiner les pièces du même solveur dans leur ordre.

L’inspection visuelle de la recette suivante a retrouvé un défaut distinct sur
City : son dessous flottait au-dessus du berceau générique. Le pivot du master
`(838, 704)` était envoyé au centre de l’ancien canon `(151, 32)`, alors que le
berceau existant tourne autour de `casterYoke = (139, 50)`. La registration
partagée ajoute à City seul une translation de `(-12, +18)` dans le repère du
rig. Son pivot source se pose ainsi sur le berceau dans le DOM, le Canvas et la
projection de bouche. Cette adaptation s’applique à toutes les morphologies ;
elle conserve l’échelle de 95 unités pour 1472 pixels source, les deux pièces
fixes et la bouche du master. Le support spécifique City reste toujours absent.

Le test de contact exécute les vrais chemins DOM et Canvas sur 108 configurations :
trois morphologies, deux côtés, trois poses, trois visées et deux échelles. Il
vérifie l’appui sur l’origine du berceau, l’échelle uniforme, la direction et
la même transformation de chacune des deux pièces. Le test de tir existant
vérifie aussi les 41 canons d’épaule avec une bouche déclarée. Ces contrôles
géométriques ne certifient ni les proportions artistiques du modèle ni un
montage City conforme au film.

## Vérification

`tests/hunter-official-arsenal-references-v260.test.mjs` couvre les neuf actions,
la sauvegarde sur trois morphologies, les refus entre éditions, les verrous
d’acquisition, les sources périmées, 23 fichiers graphiques de master/pièces
et les comptes réels. Six tests passent. Les octets conservés, dimensions,
pixels visibles et transparence sont vérifiés séparément de la fidélité artistique.
Avec les tests historiques V251 et City V259, la commande ciblée passe 20 tests
sur 20. Deux tests de géométrie/tir passent séparément dans
`tests/produced-arsenal-aim.test.mjs`. Son harness charge désormais les véritables
helpers V258 de Lasershot et de flash de bouche utilisés par `HuntCanvas` ; ils
manquaient à l’extraction historique des fonctions.

La consolidation suivante a révélé deux autres fonctions omises du même
harness dans les tests de dessin du corps modulaire. L’extraction inclut
maintenant les vraies fonctions `readyHuntOfficialEquipmentV258` et
`huntLasershotHandReadyV258`, avec leurs dépendances d’équipement V258 et de
genouillères V259. Le fichier `produced-arsenal-aim.test.mjs` entier passe
ensuite **25 tests sur 25**, sans test ignoré ; son lint termine sans erreur
ni avertissement. Le premier journal consolidé à 68 réussites et deux échecs
reste conservé dans `verification/node-tests.tap`. La reprise n’a changé
aucune source du runtime : les 830 empreintes de la recette navigateur finale
restent identiques.

La recette `scripts/qa-official-arsenal-v260.mjs` utilise la vraie Forge,
son tiroir Catalogue des pièces et son bouton de confirmation. Elle inclut
le canon City V259, conserve les échecs de recette et écrit ses nouveaux reçus
dans `production/freeroam-continuation-v260/arsenal-browser/`.
Son périmètre est celui de composants réels isolés avec une sauvegarde témoin ;
il ne représente pas un parcours complet de campagne.

Le reçu final du 10 décembre 2026 à 12:25:41 UTC est
`arsenal-browser/attempts/2026-12-10T12-25-41-525Z/report.json` : **20 scénarios
sur 20**, les neuf raccords V260 et City V259 sur corps natif et Hornhead.
Chaque choix est confirmé dans la Forge puis retrouvé après rechargement ;
inventaire et emport restent identiques. Les 96 fichiers d’image chargés sont
empreintés, aucune image ne manque et aucune erreur JavaScript n’est observée.
Les 830 sources compilées restent inchangées pendant la recette.

Les sept captures sont relues dans `arsenal-browser/visual-review.json`.
Father, Oni, Golden Angel, Jotun et Feral présentent bien l’équipement choisi.
Les deux captures City montrent l’appui rétabli sur le berceau générique.
La position haute du canon, près de la tête, reste une adaptation de travail :
cette recette ne valide pas les dimensions ou la construction du support
cinématographique. Le relevé `depth-order-review.json` vérifie les profondeurs
CSS entières et l’ordre des pièces des kits réellement observés.

Les tentatives précédentes sont conservées. Celle de 12:13 concerne un sélecteur
de la fixture et son aperçu initial ; celle de 12:15 démontre la profondeur CSS
invalide. Le premier passage complet de 12:16 reste le témoin avant recalage
City : il passait les interactions, mais sa capture révélait le défaut visuel.
Seul le passage de 12:25 représente la registration finale. Les journaux des
tests, de leurs corrections de harness et du lint sont dans
`arsenal-reference-links/validation.json`. Le lint ciblé termine sans erreur,
avec un avertissement `<img>` préexistant dans l’archive.

## Relecture culturelle

Le chasseur choisit une forme d’équipement dans la Forge. Les variantes PHG et
NECA gardent leurs références et leurs états de production. La forme choisie
ne définit ni la race du porteur, ni un rite de son clan. Les coûts, effets et
restrictions de la campagne restent portés par leurs systèmes existants. Toutes
les images conservent `generated-unvalidated` et `not-certified-1-to-1`.
