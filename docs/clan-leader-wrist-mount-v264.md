# V264 — Tentacule Clan Leader, montage au poignet droit

Le catalogue propose maintenant le **poignet droit** du tentacule Clan Leader. Il s’agit du même équipement `clan-leader-tentacle-neca`, avec ses sept pièces natives, ses couleurs et son profil de mêlée existants. Le choix droit est explicite, réversible et exclusif du choix gauche pour ce même objet. Le montage gauche historique et les anciennes sauvegardes conservent leur présentation.

## Source et identité

La [présentation NECA du Deluxe Clan Leader, publiée le 26 octobre 2016](https://store.necaonline.com/blogs/behind-the-scenes/closer-look-predator-deluxe-clan-leader), décrit des tentacules flexibles pouvant se fixer aux épaules ou aux poignets. Cette source documente le principe des fixations ; elle ne certifie ni les mesures du rig 2D local, ni ses surfaces cachées, ni la fidélité des illustrations produites.

Le raccord droit passe les contrôles de source, d’édition, d’identité, de SHA et de placement du raccord gauche V263 avant l’adaptation de socket. Le manifeste brut et son parseur ne sont pas élargis pour accepter des variantes arbitraires.

| Élément | Valeur conservée |
| --- | --- |
| Modèle et visual | `clan-leader-tentacle-neca` |
| Famille d’équipement | `whip` |
| Master | `/assets/produced-arsenal/clan-leader-tentacle-neca.png` |
| SHA-256 du master | `f0439f8f5891f038dddb8f77846816858c795936dd75df7174415fe6526fb2ae` |
| Dimensions natives | 1 774 × 887 pixels |
| Pivot dans le master | `(82, 580)` |
| Pièces | connecteur, racine de chaîne, segments supérieur/milieu/inférieur/distal, pointe |
| État artistique | `generated-unvalidated`, `not-certified-1-to-1` |

Aucun master, recoloriage présenté comme nouveau modèle, projectile, exemplaire d’inventaire ou déblocage n’est ajouté. Les deux fixations d’épaule restent ouvertes. Les images City/Assassin précédemment refusées n’ont pas été relancées.

## Montage anatomique et sauvegarde

Dans les conventions existantes du rig, `armFrontLower` porte le poignet gauche et `armBackLower` le poignet droit. Le retournement du personnage conserve ces identités anatomiques. Le montage droit n’est pas obtenu par un miroir propre à l’équipement : on applique une rotation rigide entre les axes des deux avant-bras, puis on reporte le décalage du connecteur autour de la main droite.

L’angle de cette adaptation vaut environ **34,2769436°**. Le pivot de rig passe de `(205, 220)` à environ `(36,9629507, 218,3629450)`. L’échelle native `longSideRigPx = 225`, le pivot source, les rectangles des sept découpes et leurs pixels restent identiques. Le miroir global utilisé quand le personnage change de sens reste celui du rig existant. Aucun os n’est allongé pour atteindre le raccord.

Le champ facultatif `appearance.clanLeaderTentacleMountV264 = "right"` représente cette décision de socket. Il n’est conservé à la normalisation que si le modèle Clan Leader et la référence officielle du poignet droit sont explicitement choisis, sans référence Clan gauche contradictoire. Une ancienne sauvegarde qui mentionnait seulement la référence droite, alors non raccordée, conserve le montage gauche qu’elle affichait déjà.

Appliquer la droite retire seulement l’éventuelle référence **Clan gauche**, et réciproquement. Les références d’autres équipements présentes dans ces emplacements ne sont pas effacées par cette exclusivité. Le retour à gauche retire le champ V264 et réutilise l’objet visuel historique exact. Un champ mal formé, une mauvaise édition ou un autre modèle ne déclenche aucun montage droit.

## Rendu livré

- **Forge et aperçu DOM** : la sélection des deux côtés reste possible même si les deux boutons désignent le même modèle physique. Le montage droit utilise `armBackLower` et le groupe de profondeur 31. L’aperçu monté conserve ce raccord au poignet.
- **Hunt Canvas** : les sept pièces utilisent le même os droit et les mêmes transformations natives. Le chemin de corps natif place l’ensemble derrière le tronc ; le chemin modulaire conserve la profondeur correspondante. Le rangement dorsal ne dessine pas un second exemplaire du montage droit.
- **Canvas de traversée** : une couche dédiée conserve le tentacule au poignet droit pendant les poses au sol et montées. Le renderer partagé V231 n’a pas besoin d’un nouveau chemin. Si une découpe n’est pas prête, le master complet est dessiné ; une chaîne partielle ne remplace jamais l’ensemble.
- **Équipement réel** : sans `whip` dans l’emport fourni au renderer, la couche V264 n’est pas dessinée. Le catalogue reste un choix d’apparence : les contrôles d’acquisition et de capacité continuent à décider si l’arme peut être équipée.

Le profil d’attaque reste celui du tentacule déjà livré : mêlée, multiplicateur de dégâts 0,72, portée 1,2, contention 1,05 seconde, traction de jeu 190 px/s et une cible. Il n’a ni `muzzle` ni attaque primaire à distance. Le test de l’origine de projectile retourne `null` pour les deux côtés et les deux sens. Le moteur générique de visée de poignet conserve son comportement antérieur ; ce lot ne crée pas une visée de tir ou une attaque propre au nouveau côté.

## Comptages du catalogue courant

| Indicateur | Avant V264 | Après ce raccord |
| --- | ---: | ---: |
| Références recensées | 408 | 408 |
| Références raccordées à l’arsenal | 69 | **70** |
| Références sans raccord | 228 | **227** |
| Études produites sans raccord | 5 | 5 |
| Références restant sans art raccordé | 223 | **222** |
| Entrées de modèles dans `PRODUCED_ARSENAL` | 236 | **236** |
| Nouvelles images / nouveaux modèles | — | **0 / 0** |
| Références d’équipement ouvertes dans le sous-audit | 48 | **47** |

Le [sous-audit des 48 références](../production/freeroam-continuation-v264/clan-leader-wrist/remaining-equipment-audit.json) conserve chaque référence, sa source et le motif de sa situation. Les 47 références encore ouvertes ne sont pas un inventaire de 47 nouveaux modèles à fabriquer : certaines décrivent des teintes, des effets, des assemblages, une absence d’équipement ou une édition distincte. Exalted ne reçoit pas une deuxième lame inventée ; Renegade Series13 et Armored Lost Series11 ne sont pas raccordés à leurs autres éditions.

## Vérifications et limites des preuves

Le [bilan des tests distincts](../production/freeroam-continuation-v264/clan-leader-wrist/unit-tests/final-reconciliation.json) compte **76 tests PASS** : 71 tests inchangés issus de six suites, puis les cinq tests de la suite historique des côtés de poignet rejouée après réparation de son environnement d’extraction. Les reprises ne sont pas additionnées au total.

| Suite | Tests distincts |
| --- | ---: |
| Catalogue V251 | 10 |
| Références V260 | 6 |
| Références V263 | 7 |
| Montage Clan Leader V264 | 7 |
| Arsenal : visée et renderers | 31 |
| Sauvegarde de l’arsenal | 10 |
| Côtés de poignet et profondeur | 5 |
| **Total** | **76** |

Les cas propres au montage couvrent huit anatomies : Classic, Elder, Super, Feral, Huntress, Young, Hornhead et Spiked Tail. Pour chacune, les tests comparent idle/marche/escalade, les deux sens et deux phases. Cela représente **96 assemblages DOM/Hunt** et la même matrice de **96 sockets dans les couches de traversée**, avec source pivot, côté anatomique, échelle, absence de miroir propre au master et absence de doublon dorsal. Les vérifications d’assets relisent les octets réels du master et de ses sept découpes. Une panne de décodage d’une découpe vérifie aussi le repli atomique vers le master complet.

La [recette navigateur complète](../production/freeroam-continuation-v264/clan-leader-wrist/browser/latest-report.json) valide **10 confirmations suivies de rechargement**, dont gauche → droite → gauche sur Classic, et **48 poses distinctes DOM/Canvas**. Ces 48 poses sont la sous-matrice à phase 0,42 des huit corps, trois poses et deux sens. L’escalade utilise également le chemin d’aperçu monté. Aucune erreur JavaScript, ressource manquante ou modification de source pendant la passe finale.

Le mannequin de gauche masque l’armure et le filet pour examiner les proportions et le raccord. **Le Canvas de traversée réel conserve son passage d’armure natif** ; il ne faut pas présenter cette seconde colonne comme une inspection entièrement nue. Pour Hornhead et Spiked Tail, la copie d’inspection enlève les pièces d’équipement modulaires. L’apparence sauvegardée, l’inventaire et l’emport témoins restent intacts en dehors du choix cosmétique confirmé.

Les [deux recaptures de cadrage](../production/freeroam-continuation-v264/clan-leader-wrist/reframed-captures/latest-report.json) remettent les titres dans le bon conteneur de recette et montrent la pointe entière de la chaîne sur Hornhead et Spiked Tail. Elles reprennent deux cas déjà comptés dans les 48. Les captures finales ont été inspectées ; cette inspection technique ne constitue pas une validation artistique humaine 1:1.

## Traçabilité des reprises

Les tentatives interrompues ou en échec sont conservées. Le premier navigateur s’arrêtait sur des objets Git historiques absents du checkout sparse, et non sur un sprite substitué. Le [reçu de récupération](../production/freeroam-continuation-v264/clan-leader-wrist/exact-source-recovery.json) documente **24 blobs historiques, 18 047 614 octets**, retrouvés dans d’autres checkouts puis vérifiés par hash Git ; les sources d’arsenal sont également vérifiées par le SHA-256 du manifeste. Aucun pixel n’a été recréé.

La suite historique `produced-arsenal-wrist-side` omettait des fonctions réelles de disponibilité d’équipement et de muzzle flash dans son environnement VM. Elle lisait aussi la profondeur d’une pièce comme si elle était celle du groupe, alors que V263 place les sept pièces dans un contexte de profondeur entier. La réparation importe les vraies fonctions et contrôle séparément profondeur du groupe, ordre des pièces, matrices, sockets et occlusions. Les assertions de rendu n’ont pas été remplacées par des stubs.

Enfin, une annotation `readonly string[]` corrige un diagnostic TypeScript sur `includes(referenceId)`. La [preuve avant/après](../production/freeroam-continuation-v264/clan-leader-wrist/type-only-reconciliation/report.json) montre un JavaScript minifié strictement identique : 2 792 octets, SHA-256 `2fe580343472312506b7c744cdc82f0fe9861c17ce10ebe6d6f6c85c94821c4e`. Les preuves de comportement antérieures restent reliées à cette modification exclusivement typée. Les deux recaptures finales utilisent déjà la source annotée.

Reproduction :

```sh
node scripts/qa-clan-leader-wrist-tests-v264.mjs
node scripts/qa-clan-leader-wrist-v264.mjs
CLAN_WRIST_QA_REFRAME_ONLY=1 node scripts/qa-clan-leader-wrist-v264.mjs
```

Le contrôle TypeScript/ESLint consolidé et la recette du Canopy V264 sont consignés dans le bilan principal [freeroam-modular-suite-v264.md](freeroam-modular-suite-v264.md).
