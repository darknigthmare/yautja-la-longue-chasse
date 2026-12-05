# Unités V236 — livraison et limites

## Contenu livré

Cette vague ajoute **184 PNG de poses indépendantes**, issus de **23 rôles** :
quatre poses de marche vers la droite et quatre vers la gauche par rôle.
Le manifeste `app/game/data/clanWarUnitArtV236.json` contient 46 séquences
`walk`, chacune à quatre images et 8 images/seconde.

Les rôles ajoutés sont U03, U04, U06, U08, U10, U11, U12, U13, U15, U16,
U17, U18, U19, U21, U22, U23, U24, U25, U26, U27, U28, U29 et U30.
Les six rôles déjà animés en V234/V235 — U02, U05, U07, U09, U14 et U20 —
conservent leurs ressources précédentes. La couverture de marche atteint
donc **29 rôles sur 30 dans les deux orientations**.

U01 reste fourni par les poses natives existantes. Son ancien brief refusé
n’a pas été relancé dans cette vague. Aucune pose de garde, de transport ou
d’observation n’est présentée ici comme une attaque.

Le total des séquences animées disponibles dans les manifestes V234–V236 est
de 58 marches, 11 attentes animées et une attaque, celle de U09 vers la gauche
livrée précédemment. Il manque encore deux marches U01, 49 attentes animées
et 59 attaques pour couvrir chaque paire rôle/orientation de ces trois états.
Les poses natives fixes restent disponibles, mais ne sont pas comptées comme
des animations. Les 24 vues directionnelles RTS de l’autre lot V236 sont
également des poses fixes et ne sont pas comprises dans les 184 images de marche.

## Identité et asymétries contrôlées

La référence de chaque rôle est sa présentation native déjà présente dans
`public/game/clan-war/v235/units/`. Les visages, masques, couleurs et équipements
sont ceux de ces créations du projet. Les vues opposées ont été générées ;
aucun retournement horizontal automatique n’a été appliqué.

| Rôle | Repère d’identité et d’équipement contrôlé |
| --- | --- |
| U03 — Veilleurs de marais | Armure végétale verte ; lance droite, ordinateur gauche. |
| U04 — Traqueurs d’odeurs | Marche abaissée, mains libres, ordinateur gauche. |
| U06 — Marqueurs de route | Lampe gauche, poche lumineuse à la hanche droite. |
| U08 — Duelliste des braises | Deux lames au poignet droit, main gauche libre. |
| U10 — Portes-boucliers de forge | Bouclier gauche ; face intérieure et extérieure selon la vue. |
| U11 — Chasseurs au combistick | Un combistick à deux pointes tenu à droite. |
| U12 — Grimpeurs de piliers | Grappin gauche, corde lovée à la hanche droite. |
| U13 — Tireurs au speargun | Prise arrière droite, support du canon par la main gauche. |
| U15 — Poseurs de filets | Lance-filet gauche, corde lestée et ordinateur droits. |
| U16 — Piégeurs de passage | Piège gauche, bobine fixée à la hanche droite. |
| U17 — Équipe d’extraction | Brancard plié gauche, harnais attaché, main droite libre. |
| U18 — Soigneur de terrain | Injecteur gauche, ordinateur et fioles du côté droit. |
| U19 — Récupérateurs de charges | Sac dorsal et rouleau attachés, mains libres. |
| U21 — Guides de monture | Selle soutenue à gauche, corde tenue à droite. |
| U22 — Conduite de hound | Chaîne droite, ordinateur gauche ; aucun animal ajouté. |
| U23 — Gardiens de réserve | Bâton droit, optique d’observation gauche. |
| U24 — Chasseurs du givre | Fourrure claire, lance gauche, chauffage à la hanche droite. |
| U25 — Nageurs du rivage | Respirateur et tuyau, bouteille à la hanche droite, mains libres. |
| U26 — Briseurs de blocus | Masque fermé, armure lourde ; lames natives aux deux poignets. |
| U27 — Sentinelles de quarantaine | Masque vert, lanterne gauche, dispositif et fioles droits. |
| U28 — Messagers de coalition | Sacoche droite, communicateur à l’avant-bras gauche. |
| U29 — Gardiens de témoins | Bâton gauche, grand brassard angulaire droit. |
| U30 — Ancien coordinateur | Bâton gauche, communicateur droit ; cicatrices du bras droit. |

Deux premières sorties sont conservées hors runtime : U15 présentait une
ambiguïté de bras dans plusieurs vues gauche ; U30 répétait sur le bras gauche
les cicatrices marquées du bras droit. Les corrections ciblées sont retenues
avec un nom distinct. Cela représente **25 sorties générées d’unités**, dont
23 retenues pour les découpes, sans effacement des deux essais écartés.

## Découpe, pivots et preuves

Les 23 planches retenues mesurent 1448 × 1086 pixels. L’extracteur repère les
groupes de pixels visibles et les séparations alpha de chaque rangée ; il
n’impose pas des colonnes fixes. Ce choix préserve notamment les pieds de
U23–U25 qui débordent légèrement des colonnes théoriques.

Chaque fichier runtime est une découpe rectangulaire exacte avec une marge
de huit pixels quand l’espace disponible le permet. Il n’y a ni resize,
recoloration, miroir, reconstruction de l’alpha ou nettoyage de contour.
Tous les échantillons RGBA de chaque découpe sont comparés au rectangle source.
Les 184 comparaisons passent ; les empreintes des pixels sont toutes distinctes.
Les fichiers contiennent des pixels visibles et transparents, leurs pivots
sont internes et aucun bord de découpe ne dépasse le seuil alpha significatif
de 16/255 utilisé par ce contrôle.

Le pivot horizontal provient de la médiane des pixels opaques du bas du torse ;
le pivot vertical suit le pixel de pied le plus bas au seuil alpha >128.
Ce sont des ancrages de dessin, pas des volumes de collision. La hauteur de
référence est la médiane des hauteurs de silhouette visibles sur les huit poses
du rôle : elle va de 429 à 484 pixels. Une arme plus haute que la tête entre
dans cette mesure ; ce n’est pas une mesure anatomique certifiée.

Reproduction depuis la racine du dépôt :

```sh
node art-source/clan-war-v236/extract-unit-poses.mjs
```

L’extracteur réutilise un PNG existant seulement si ses octets correspondent
à la découpe attendue ; il refuse d’écraser un fichier différent. Les SHA256,
rectangles sources, tailles, pivots, statistiques alpha et résultats de
comparaison sont consignés dans `unit-art-audit.json`.

Les prompts exacts et les chemins des sorties originales sont répartis dans
`unit-generation-prompts.json`, `assault-extra-unit-prompts.json` et
`rts-extra-unit-prompts.json`. Les références et les copies originales sont
empreintées. La génération a utilisé uniquement l’outil intégré `image_gen`.
Le guide local de développement et le skill imagegen ont été lus ; le guide
externe create-game-assets épinglé est resté inaccessible dans l’outil web.

## Limites artistiques explicites

L’égalité **1:1 des pixels source/découpe** est vérifiée. Elle ne constitue pas
une certification de fidélité à une œuvre officielle, ni une validation humaine
des personnages ou de leurs cycles. `humanArtValidated` et `canonCertified`
restent à `false`. Les références natives sont des créations du projet ;
elles ne prouvent pas à elles seules le canon d’un film.

Les mouvements sont des cycles courts à quatre poses par direction. Leur
continuité, le contact exact des pieds, les occultations fines des doigts et
le rendu à toutes les échelles restent soumis à une revue artistique en jeu.
Des différences de détail peuvent subsister entre poses générées. Cette vague
n’ajoute pas de réactions, morts, rechargements ou attaques manquantes, et ne
fournit pas huit directions animées pour chaque rôle RTS.

Un contrôle particulier a été fait sur le fin rouge d’aperçu de U15 corrigé.
Avec le critère RGB `R > 200, G < 45, B < 45`, les 5 989 pixels concernés de
la source ont tous un alpha de 1 à 3/255 ; aucun n’excède 16/255. Les huit
découpes ont également un maximum de 2 ou 3/255 pour ce rouge. Il s’agit donc
de très faibles franges colorées conservées, qui peuvent encore apparaître
sur un fond contrasté ou selon le lecteur, et non d’un fond opaque. Aucun
PNG n’a été retouché pour les supprimer. Les mêmes statistiques sont publiées
pour chaque source et chaque pose dans l’audit.

Ce document décrit les ressources livrées sur la branche de travail. Il ne
déclare ni déploiement en production ni validation globale du gameplay.
