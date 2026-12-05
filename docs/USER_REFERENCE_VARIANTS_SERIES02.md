# Variantes utilisateur — série 02

## Résultat de cette livraison

Cette série reprend les **20 images fournies** et les ajoute au système de variantes existant. L’inventaire contient **18 concepts de personnages**, deux montures et une planche de **11 modèles de biomasks / 12 apparences**. Les deux bustes à crâne pâle sont traités comme deux vues probables du même personnage, et les deux concepts PREY comme deux identités distinctes.

La livraison comprend **16 personnages modulaires**, **240 segments anatomiques**, **224 équipements amovibles**, **16 modèles d’armes indépendants**, **11 apparences couvrant 10 modèles de biomasks autonomes** et **2 études de montures**. Les personnages sont composés de leurs pièces exportées ; la planche équipée générée et la référence originale sont conservées séparément pour comparaison.

La création utilise `image_gen` intégré. Les PNG natifs, prompts et références sont conservés dans `production/user-variants-series02/`. L’exporteur de jeu réalise ensuite les découpes, les repères d’articulation et la composition des pièces demandées. Les images natives ne constituent pas des fichiers d’animation complets.

## Utilisation dans le jeu

1. Ouvrir la personnalisation du chasseur, puis le panneau des variantes de références.
2. Choisir un ensemble de la série 02. La sélection reprend ses 15 segments anatomiques et ses équipements par défaut.
3. Choisir une pièce pour la remplacer par une pièce compatible, ou retirer un équipement amovible. Les corps restent complets ; un masque retiré laisse la tête en place.
4. Comparer l’assemblage avec la référence utilisateur. Le bouton de monture ouvre une étude distincte pour les deux cavaliers.
5. Équiper les armes associées depuis l’arsenal. Le choix de personnage ne débloque ni n’équipe automatiquement ces armes : les règles d’inventaire et de progression restent actives.

Les sélections utilisent la sauvegarde existante, `appearance.userVariant.partOverrides`. Les nouvelles collections de masques n’ajoutent aucun faux corps au roster. Les mêmes pièces sont consommées par le portrait articulé, le monde natal et le rendu de mission. Les règles de jeunesse et les replis sur l’apparence historique en cas d’image indisponible sont conservés.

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
| `series02-rhino-rider` | Cavalier argenté à lance | 22 | 1 |
| `series02-savanna-boneblade` | Guerrier de savane à épée osseuse | 10 | 1 |

Les masques autonomes sont : Gryphon, Abductor, Guyver I/II/III, mâchoires A/B/C, Falmer fermé et ouvert, Cetanu Bio. **Les deux Falmer sont deux états statiques du même modèle ; aucune nouvelle animation d’ouverture n’est revendiquée.**

## Fidélité et reconstructions

Les noms décrivent les images et ne certifient pas une origine canonique. Les textes visibles « Kyle Brown / PREY », « ChuyCrown 2026 », « DevilGoD » et les crédits Mike Loh lisibles sur certaines parties de la planche sont conservés comme provenance. Aucun crédit n’est généralisé aux éléments non identifiés.

Les silhouettes, masques, couleurs et équipements visibles guident la génération. Les dos, jambes hors cadre, visages cachés et surfaces sous armure sont des reconstructions. La couleur grise des sculptures est conservée comme apparence de référence et ne définit pas une race canonique. Les personnages gardent le statut `generated-unvalidated` ; ni une transparence correcte ni un test fonctionnel ne certifient une fidélité artistique 1:1.

Limites spécifiques conservées :

- **Noir et rouge :** la première demande de sous-corps a été refusée. La version admise porte une sous-tenue couvrante. L’assemblage montre davantage de tissu aux bras et cuisses que la référence équipée ; ce modèle demeure provisoire sur ce point. Aucun corps d’une autre variante n’a été substitué.
- **Bleu acier à cornes :** l’armature cachée est mécanique et entièrement couverte, après un refus de la demande anatomique initiale. La référence ne documente pas ce qui se trouve sous l’armure. Les armes visibles étant tronquées, aucun fusil entier n’a été inventé.
- **Cavaliers :** les poses debout sont reconstituées. Les montures, selles et bardages sont présentés en études statiques. Les pièces de sellerie sont séparées visuellement sur les planches, sans export modulaire de monture ni montage jouable. Aucun cycle d’animation ou comportement d’IA de monture n’est ajouté.
- **Hache en croissant :** la source étant un dessin sans couleur, la palette et les matières sont reconstruites dans la direction artistique du jeu.
- **Savane :** le crâne tenu est exporté comme trophée amovible ; son placement à la ceinture permet une pose neutre à mains vides et constitue une adaptation explicite.
- **Archer :** le drapé d’épaule et la cape sont séparés du plastron, pour garder le torse visible. Certaines protections de mollets générées diffèrent des sangles de la figure équipée. Le calage de corde/flèche de son arc reste un repère de travail.
- **Biomécanique :** les dreadlocks derrière le cou éliminent une démarcation rectiligne de composition, mais réduisent les mèches visibles devant les épaules.
- **PREY masqué :** les dreadlocks sont plus longs et plus denses que la petite référence ; son visage découvert est reconstitué.
- Les poses du rig sont calculées depuis les articulations existantes. Elles ne constituent pas de nouvelles séries de frames dessinées de marche, attaque ou défaite.

## Éléments absents

Deux personnages, **le chasseur maigre aux marques rouges et deux lames** et **le chasseur au biomask argenté à yeux rouges et dreadlocks rayonnants**, restent sans kit généré : leurs demandes ont été refusées par le générateur, y compris les versions à sous-couche plus couvrante. Le masque **Predator Skull** de la planche a également été refusé. Aucun PNG, corps générique ou équipement fictif n’est enregistré à leur place.

Leurs références sont conservées et les états sont décrits dans `production/user-variants-series02/missing-assets.json`. L’absence de ces trois sorties reste distincte des limites artistiques des fichiers effectivement reçus.

## Pipeline et conservation des versions précédentes

- `scripts/build-user-variants-series02.py` construit uniquement les identifiants `series02-*`, puis ajoute ces résultats aux catalogues existants.
- Les entrées antérieures, leurs identifiants, objets et ordre sont conservés. Une baseline de conservation et sa mise à jour lors du raccord de la dernière série publiée sont enregistrées, sans réécriture de la preuve historique.
- Les nouvelles pièces d’étoffe, colliers, câbles, accents pectoraux et protections de bras utilisent des os et plans explicites. Leur retrait ne supprime pas l’anatomie ni les pièces voisines.
- Les armes utilisent les familles fonctionnelles existantes. Aucun changement de dégâts, cadence, hitbox, ressources ou déblocages n’est attribué à cette livraison de modèles visuels.
- Le petit correctif de l’exporteur historique permet des rectangles explicites quand deux silhouettes touchent dans un atlas. Aucun ancien asset n’est régénéré par cette correction.

Commandes de reprise :

```sh
python scripts/build-user-variants-series02.py --aggregate-only
python scripts/build-user-variants-series02.py --check
python scripts/build-user-variants-series02.py --only series02-prey-cloaked --no-aggregate
node --experimental-strip-types --test tests/user-hunter-variants.test.mjs tests/user-hunter-variants-series02.test.mjs
```

## Preuves

Les résultats techniques, tests et captures finaux sont conservés dans `production/user-variants-series02/runtime-support/` et les dossiers de revue associés. Les contrôles portent sur les fichiers et scénarios identifiés, pas sur l’intégralité de la campagne ou une certification artistique humaine. Le bilan final de livraison accompagne le commit publié.
