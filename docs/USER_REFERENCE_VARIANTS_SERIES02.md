# Variantes utilisateur — série 02

## Résultat de cette livraison

Cette série reprend les **20 images fournies** et les ajoute au système de variantes existant. L’inventaire contient **18 concepts de personnages**, deux montures et une planche de **11 modèles de biomasks / 12 apparences**. Les deux bustes à crâne pâle sont traités comme deux vues probables du même personnage, et les deux concepts PREY comme deux identités distinctes.

Au 6 décembre 2026, la livraison comprend **17 personnages modulaires**, **255 segments anatomiques**, **235 équipements de personnages**, **18 armes de personnages**, **12 apparences couvrant les 11 modèles de biomasks autonomes**, ainsi qu’une collection Radiant de **13 équipements et 2 armes**. Les deux montures disposent de **15 PNG séparés : 2 corps, 11 équipements et 2 vues montées complètes**. Les personnages sont composés de leurs pièces exportées ; les études équipées fixes et les références originales sont conservées séparément pour comparaison.

Le catalogue complet, séries précédentes comprises, contient **46 personnages, 1 354 pièces, 114 modèles d’armes et 133 PNG d’armes**. Les 15 images de montures sont dans un catalogue distinct et ne gonflent pas le nombre de pièces portées par les chasseurs. Le corps modulaire Radiant reste manquant.

La création utilise `image_gen` intégré. Les PNG natifs, prompts et références sont conservés dans `production/user-variants-series02/`. L’exporteur de jeu réalise ensuite les découpes, les repères d’articulation et la composition des pièces demandées. Les images natives ne constituent pas des fichiers d’animation complets.

## Utilisation dans le jeu

1. Ouvrir la personnalisation du chasseur, puis le panneau des variantes de références.
2. Choisir un ensemble de la série 02. La sélection reprend ses 15 segments anatomiques et ses équipements par défaut.
3. Choisir une pièce pour la remplacer par une pièce compatible, ou retirer un équipement amovible. Les corps restent complets ; un masque retiré laisse la tête en place.
4. Comparer l’assemblage avec la référence utilisateur. Pour les deux cavaliers, **Étude de monture**, puis **Élément de la monture**, permet de consulter chacun des PNG séparés.
5. Équiper les armes associées depuis l’arsenal. Le choix de personnage ne débloque ni n’équipe automatiquement ces armes : les règles d’inventaire et de progression restent actives.

Les sélections utilisent la sauvegarde existante, `appearance.userVariant.partOverrides`. Les collections de masques et d’équipements indépendants ne créent pas de personnage. Les pièces Radiant se choisissent sur une variante utilisateur active ; leur étude équipée est un lien de comparaison fixe, pas un preset anatomique. Les armes associées au personnage et aux collections accessoires sélectionnées sont listées ensemble, sans doublons. Les mêmes pièces sont consommées par le portrait articulé, le monde natal et le rendu de mission. Les règles de jeunesse et les replis sur l’apparence historique en cas d’image indisponible sont conservés.

## Personnages disponibles

Chaque ligne possède 15 segments anatomiques indépendants, en plus des équipements indiqués.

| Identifiant | Ensemble | Équipements | Armes |
| --- | --- | ---: | ---: |
| `series02-biomech-rider` | Cavalier à monture biomécanique | 15 | 2 |
| `series02-black-red-blade` | Armure noire et rouge à grande lame | 15 | 2 |
| `series02-blue-horns` | Armure bleu acier à quatre cornes | 18 | 0 |
| `series02-bone-blue` | Armure d’os aux pointes bleu nuit | 14 | 2 |
| `series02-bronze-archer` | Archer vert au masque bronze | 16 | 1 |
| `series02-copper-openhelm` | Casque ouvert et armure cuivre | 13 | 0 |
| `series02-crescent-axe` | Guerrier hérissé à hache en croissant | 15 | 1 |
| `series02-cyber-ivory` | Cybernétique ivoire aux câbles rouges | 11 | 0 |
| `series02-dark-mantle` | Chasseur sombre au mantelet de lames | 12 | 1 |
| `series02-engraved-spikes` | Armure ancienne et masque gravé à pointes | 20 | 1 |
| `series02-gold-skull` | Chasseur doré au masque crânien | 14 | 1 |
| `series02-pale-carapace` | Crâne caréné pâle et armure sombre | 12 | 0 |
| `series02-prey-bladed` | Concept PREY — masque étroit et lames | 7 | 2 |
| `series02-prey-cloaked` | Concept PREY — cape et couteau | 10 | 1 |
| `series02-red-marked-blades` | Chasseur aux marques rouges et deux lames | 11 | 2 |
| `series02-rhino-rider` | Cavalier argenté à lance | 22 | 1 |
| `series02-savanna-boneblade` | Guerrier de savane à épée osseuse | 10 | 1 |

Les masques autonomes sont : Gryphon, Abductor, Guyver I/II/III, mâchoires A/B/C, Falmer fermé et ouvert, Cetanu Bio et **Predator Skull**. **Les deux Falmer sont deux états statiques du même modèle ; aucune nouvelle animation d’ouverture n’est revendiquée.**

### Collection Radiant indépendante

`series02-radiant-equipment` contient le biomask argenté aux yeux rouges, les dreadlocks rayonnants, le harnais pectoral, deux épaulières, deux gantelets, la ceinture, le pagne, deux genouillères et deux grèves. Le plastron utilise une source dédiée creuse, sans peau ni filet collés au centre. Les deux armes sont une lance de la famille `combistick` et une paire de lames de poignet. La seconde unité de lames, dupliquée par le générateur, est exclue.

La collection conserve la référence originale et une étude équipée fixe. Elle n’ajoute ni corps générique de remplacement, ni preset jouable Radiant. L’équipement de cette collection passe par le système des variantes utilisateur ; cette livraison n’introduit pas de sélection de ces accessoires directement sur les six corps natifs.

## Calage des gabarits d’origine

Les six morphologies natives — `classic`, `elder`, `super`, `feral`, `huntress`, `young` — utilisent désormais un calage partagé pour leurs plaques de torse, ceintures, cuissards, genouillères et brassards. Les largeurs suivent la silhouette du corps ; les genouillères sont recentrées sur la rotule visible. Les pièces attachées aux membres conservent leur longueur et suivent leur os pendant les poses.

`hunterNativeEquipmentFit.ts` est consommé par l’aperçu articulé, le Canvas de chasse et le monde natal. Les **17 combinaisons morphologie/corpulence existantes** ont été contrôlées dans l’aperçu V186, qui conserve son rôle de mise à l’échelle 2D de l’assemblage. Il ne s’agit pas de 17 nouveaux corps ni d’un nouveau remodelage en mission. Les mesures, comparaisons avant/après et limites des contrôles sont dans [le rapport des gabarits natifs](qa/native-equipment-20261206/README.md).

## Fidélité et reconstructions

Les noms décrivent les images et ne certifient pas une origine canonique. Les textes visibles « Kyle Brown / PREY », « ChuyCrown 2026 », « DevilGoD » et les crédits Mike Loh lisibles sur certaines parties de la planche sont conservés comme provenance. Aucun crédit n’est généralisé aux éléments non identifiés.

Les silhouettes, masques, couleurs et équipements visibles guident la génération. Les dos, jambes hors cadre, visages cachés et surfaces sous armure sont des reconstructions. La couleur grise des sculptures est conservée comme apparence de référence et ne définit pas une race canonique. Les personnages gardent le statut `generated-unvalidated` ; ni une transparence correcte ni un test fonctionnel ne certifient une fidélité artistique 1:1.

Limites spécifiques conservées :

- **Noir et rouge :** la première demande de sous-corps a été refusée. La version admise porte une sous-tenue couvrante. L’assemblage montre davantage de tissu aux bras et cuisses que la référence équipée ; ce modèle demeure provisoire sur ce point. Aucun corps d’une autre variante n’a été substitué.
- **Bleu acier à cornes :** l’armature cachée est mécanique et entièrement couverte, après un refus de la demande anatomique initiale. La référence ne documente pas ce qui se trouve sous l’armure. Les armes visibles étant tronquées, aucun fusil entier n’a été inventé.
- **Cavaliers :** les poses debout sont reconstituées. Les montures, selles et bardages disposent maintenant de PNG indépendants inspectables. Leurs poses et perspectives diffèrent légèrement sur les planches : les pivots sont des repères locaux d’images, pas des articulations de rig monté. Aucun montage jouable, cycle d’animation ou comportement d’IA de monture n’est ajouté.
- **Marques rouges :** le corps et les équipements asymétriques ont été produits dans la continuation du 6 décembre. Le visage découvert, le dos et les surfaces masquées restent reconstruits ; la fidélité des petits détails n’est pas certifiée.
- **Radiant :** l’étude fixe reconstitue les jambes basses et des pieds bottés peu documentés par la référence. Elle ne sert pas de source anatomique. Le nouveau refus du corps sans équipement et les sorties d’accessoires effectivement reçues sont consignés séparément.
- **Predator Skull :** la vue frontale, les reliefs et la patine sont reconstruits à partir d’un dessin en trois quarts. Son alpha et son calage sont contrôlés, sa fidélité 1:1 reste à valider.
- **Hache en croissant :** la source étant un dessin sans couleur, la palette et les matières sont reconstruites dans la direction artistique du jeu.
- **Savane :** le crâne tenu est exporté comme trophée amovible ; son placement à la ceinture permet une pose neutre à mains vides et constitue une adaptation explicite.
- **Archer :** le drapé d’épaule et la cape sont séparés du plastron, pour garder le torse visible. Certaines protections de mollets générées diffèrent des sangles de la figure équipée. Le calage de corde/flèche de son arc reste un repère de travail.
- **Biomécanique :** les dreadlocks derrière le cou éliminent une démarcation rectiligne de composition, mais réduisent les mèches visibles devant les épaules.
- **PREY masqué :** les dreadlocks sont plus longs et plus denses que la petite référence ; son visage découvert est reconstitué.
- Les poses du rig sont calculées depuis les articulations existantes. Elles ne constituent pas de nouvelles séries de frames dessinées de marche, attaque ou défaite.

## Éléments absents

Le **corps modulaire du chasseur Radiant** reste absent : la demande comprenant son corps sans équipement a été refusée à nouveau pendant cette continuation. Ses 13 équipements, ses deux armes et son étude équipée fixe sont disponibles. Le chasseur aux marques rouges et le masque Predator Skull ont, eux, une sortie réelle enregistrée ; leurs anciens refus restent dans l’historique de production.

L’état courant se trouve dans `production/user-variants-series02/missing-assets.json`. Les animations de montures et du masque Falmer, les anatomies découvertes noir-rouge et mécanique bleu acier, ainsi que l’arme complète tronquée sur la référence bleu acier restent également hors des sorties achevées.

## Pipeline et conservation des versions précédentes

- `scripts/build-user-variants-series02.py` construit uniquement les identifiants `series02-*`, puis ajoute ces résultats aux catalogues existants.
- Les collections sans corps utilisent `accessory-compiled/*.json`. Le constructeur de variantes et celui d’arsenal partagent la validation des sources, PNG, alpha, empreintes, pivots, identités et liens d’armes. Une source compilée disparue entraîne un échec avant écriture.
- Les entrées antérieures, leurs identifiants, objets et ordre sont conservés. Une baseline de conservation et sa mise à jour lors du raccord de la dernière série publiée sont enregistrées, sans réécriture de la preuve historique.
- Les nouvelles pièces d’étoffe, colliers, câbles, accents pectoraux et protections de bras utilisent des os et plans explicites. Leur retrait ne supprime pas l’anatomie ni les pièces voisines.
- Les armes utilisent les familles fonctionnelles existantes. Aucun changement de dégâts, cadence, hitbox, ressources ou déblocages n’est attribué à cette livraison de modèles visuels.
- Le petit correctif de l’exporteur historique permet des rectangles explicites quand deux silhouettes touchent dans un atlas. Aucun ancien asset n’est régénéré par cette correction.

Commandes de reprise :

```sh
python scripts/build-user-variants-series02.py --aggregate-only
python scripts/build-user-variants-series02.py --check
python scripts/build-series02-radiant-equipment.py --check
python scripts/register-series02-skull.py --check
python scripts/export-user-mount-parts-series02.py --check
python scripts/build-produced-arsenal-manifest.py --check
node --experimental-strip-types --test tests/user-hunter-variants.test.mjs tests/user-hunter-variants-series02.test.mjs
```

## Preuves

Les preuves historiques des 16 premiers personnages restent dans `production/user-variants-series02/runtime-support/`. La continuation est documentée dans [le rapport du 6 décembre](../production/user-variants-series02/continuation-20261206/README.md), avec les captures du nouveau chasseur, des accessoires et des armes, les contrôles de sauvegarde et de reprise après erreur de chargement. Les composants de monture ont leur [rapport dédié](../production/user-variants-series02/mounts/PARTS.md).

Les contrôles portent sur les fichiers et scénarios identifiés, pas sur l’intégralité de la campagne ni sur une certification artistique humaine. Les sorties conservent le statut `generated-unvalidated`.
