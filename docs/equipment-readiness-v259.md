# Équipements indépendants et reprise partagée — V259

## Défaut corrigé

Dans V258, le Canvas décidait de la disponibilité de chaque assemblage, mais
l’aperçu DOM attendait toutes les sources des équipements sélectionnés.
Un ordinateur City actif dont l’extérieur manquait pouvait donc retirer aussi
un plastron Boar correctement chargé. Le contrôle V258 « City inactif » ne
couvrait pas cette situation.

V259 applique `readyOfficialEquipmentLayersV258` aux calques réellement utilisés
par chaque état. Le corps d’un brassard et son capot courant restent atomiques ;
les autres pièces ne dépendent plus de leur succès. Si seule la face extérieure
City est indisponible, le brassard fermé conserve son prédécesseur, tandis que
son état ouvert peut utiliser le master intérieur correctement décodé.

## Propriétaire du chargement

`useHunterImageRecoveryV258` conserve les images vérifiées de la sélection
courante et expose `imageFor(src)`, `invalidate(src)` et `pending`. Une reprise
des mêmes sources garde les pièces saines visibles. Un échec HTTP, de décodage
ou de dimensions invalide sa seule source. Une erreur DOM tardive retire aussi
la source du cache ; une erreur provenant d’une sélection abandonnée est ignorée.
Le chargeur natif fournit pour cela un callback optionnel `onFailed`.

La composition montée sépare ses ressources indispensables de ses équipements
optionnels. La monture et les contrats historiques Golden/Feral/grips gardent
leur validation existante. Les équipements V258, les genouillères et Lasershot
disposent de chargeurs indépendants, partagés entre les passes arrière, avant
et mains. Le bouton de reprise visible dans la passe proche répare ainsi aussi
une genouillère de la passe lointaine ; chaque passe ne garde plus un échec inaccessible dans
son propre cache.

Le contrat monté existant place `legFrontLower` dans la passe lointaine et
`legBackLower` dans la passe proche. Les noms des sources et des os ne sont
pas échangés pour imposer les noms debout aux passes de la selle.

## Genouillères et armure retirée

Les deux sources V259 participent au même contrôle par assemblage, avec un
identifiant par genou. L’indisponibilité d’un côté conserve sa pièce précédente
et laisse l’autre côté visible. Le remplacement de la genouillère native avant
masque uniquement son ancien calque `knee` lorsqu’il est prêt.

`showArmor=false` retire les genouillères et le plastron des sources et calques
actifs. La sauvegarde conserve leurs choix. Le scénario d’aperçu retire aussi
le brassard et le masque et garde les corps sélectionnés.

Les sources gardent leurs pixels et leurs couleurs. Dans la vraie Forge,
Pièces → Genouillère, les contrôles de pigments restent utilisables lorsqu’une
genouillère antérieure encore portée peut les recevoir. Le choix des sources
reste utilisable lorsque les contrôles de pigments sont désactivés.

## Vérification

Commandes ciblées :

```sh
node --experimental-strip-types --test tests/hunter-image-recovery-v258.test.mjs tests/golden-angel-mounted-preload-v252.test.mjs tests/native-image-preload-v94.test.mjs
node scripts/qa-equipment-readiness-v259.mjs
OFFICIAL_EQUIPMENT_QA_OUTPUT=production/freeroam-continuation-v259/official-equipment node scripts/qa-official-equipment-v258.mjs
```

Les tests ciblés exécutent le hook, le chargeur et le composant monté réels.
Leurs décodeurs contrôlés servent à observer les échecs et les fins de chargement
tardives ; ils ne constituent pas une preuve artistique. Les 1 680 cas de
caméra/monture du contrôle Golden restent conservés.

La recette navigateur utilise `HunterRigPreview`, `MountedHunterPreview` et
`HunterPieceForgeV146` de production. Elle dessert les images sources avec de
vrais échecs HTTP 503 contrôlés, enregistre les empreintes des modules exécutés
et conserve les tentatives dans
`production/freeroam-continuation-v259/equipment-readiness/`.

Les comportements visés sont : City actif indisponible, intérieur disponible
à l’ouverture, reprise sans retrait de Boar, erreur DOM après préchargement,
genou avant indisponible, armure retirée, composition montée conservée et
réparation du genou de la passe lointaine depuis le contrôle proche, puis choix des sources
et disponibilité des pigments dans la Forge.

Les 35 tests ciblés passent. Le reçu fonctionnel final du 10 décembre 2026 à
11:02:59 (Paris) compte 12 scénarios et 12 captures, avec 140 ressources servies.
La régression V258 exécutée sur le runtime V259 à 11:03:32 (Paris) compte 9 scénarios
et 9 captures, avec 96 ressources, dont Lasershot et ses neuf pièces aux
profondeurs CSS valides. Les deux reçus n'enregistrent aucune erreur JavaScript,
aucune ressource manquante inattendue et aucun changement des modules pendant
leur exécution.

Les deux tentatives finales, exécutées après la correction de découpe des mains,
sont `equipment-readiness/attempts/2026-12-10T10-02-45-431Z` et
`official-equipment/attempts/2026-12-10T10-03-15-346Z`, sous
`production/freeroam-continuation-v259/`. Leurs empreintes incluent le helper
partagé `hunterHeadArtV62.ts`, SHA-256
`ad419417211e1bcc630b349c60643583a8d0585ad173cf9c600753fe25129f15`.

La recette montée conserve le descripteur complet de `series02-rhino-rider`,
soit 30 poses et 60 sources d'animation. Une première tentative a rencontré des
PNG dématérialisés par le sparse checkout ; leurs blobs HEAD exacts ont été
restaurés. Deux autres échecs d'observation ont été corrigés dans la recette :
le genou `front` appartient à la passe lointaine montée et « Pièces » est un
onglet. La régression historique attend désormais la fin de chaque reprise,
car les assemblages ouverts sains restent visibles pendant ce chargement.
Ces corrections d'observateurs n'ont pas changé le runtime.

### Inspection de l'occlusion du genou natif

L'inspection des captures a relevé un îlot de peau et de filet recouvrant la
nouvelle genouillère native avant. Une sonde DOM a comparé les profondeurs 42
et 43 : les captures sont identiques, ce qui exclut le pied à la même profondeur
comme cause de ce défaut. Masquer le pied, le haut du bras ou l'avant-bras ne
change aucun pixel de la zone du genou. Masquer `body-hand-front` y change
1 254 pixels ; masquer `net-hand-front`, 1 642 pixels.

Le master `classic/parts/hand-front.webp` contient deux composantes séparées :
la vraie main (522 pixels alpha > 8, limites `[195,210,225,242]`) et un îlot
de jambe (583 pixels, limites `[180,221,201,281]`). Les captures comparatives,
les empreintes et les mesures sont conservées dans
`production/freeroam-continuation-v259/knee-depth-probe/diagnosis.json` et
la tentative `2026-12-10T09-55-49-150Z`. Cette preuve distingue un défaut de
découpe de la main d'un défaut d'attache ou de profondeur de la genouillère.

La correction finale conserve les sources et la profondeur des genouillères.
Le helper partagé découpe la main avant et son filet avec un rectangle mesuré
pour chaque morphologie native. Le scénario `city-closed-recovered` vérifie
les deux clips CSS sur les vrais éléments du DOM ; sa capture finale montre
la plaque dégagée et la main conservée. Le contrôle monté garde ses mains de
prise propres au solveur. Les captures finales du corps sans armure, de la
monture et de Lasershot ont aussi été inspectées ; les deux captures Forge
sont identiques octet pour octet à celles déjà inspectées avant ce correctif.
La trace de cette revue est `equipment-readiness/visual-review.json`.

Les reçus fonctionnels ne déclarent ni parcours de campagne complet ni
validation artistique 1:1.
