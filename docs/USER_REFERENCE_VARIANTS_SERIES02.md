# Variantes utilisateur — série 02

## Résultat de cette livraison

Cette série reprend les **20 images fournies** et les ajoute au système de variantes existant. L’inventaire contient **18 concepts de personnages**, deux montures et une planche de **11 modèles de biomasks / 12 apparences**. Les deux bustes à crâne pâle sont traités comme deux vues probables du même personnage, et les deux concepts PREY comme deux identités distinctes.

Au 6 décembre 2026, la livraison comprend **17 personnages modulaires**, **255 segments anatomiques**, **235 équipements de personnages**, **18 armes de personnages**, **12 apparences couvrant les 11 modèles de biomasks autonomes**, ainsi qu’une collection Radiant de **13 équipements et 2 armes**. Les deux montures disposent de **15 PNG séparés : 2 corps, 11 équipements et 2 vues montées complètes**. Les personnages sont composés de leurs pièces exportées ; les études équipées fixes et les références originales sont conservées séparément pour comparaison.

Le catalogue complet, séries précédentes comprises, contient **46 personnages, 1 354 pièces, 114 modèles d’armes et 133 PNG d’armes**. Les 15 images de montures sont dans un catalogue distinct et ne gonflent pas le nombre de pièces portées par les chasseurs. Le corps modulaire Radiant reste manquant.

La création utilise `image_gen` intégré. Les PNG natifs, prompts et références sont conservés dans `production/user-variants-series02/`. L’exporteur de jeu réalise ensuite les découpes, les repères d’articulation et la composition des pièces demandées. Les études fixes restent distinctes des nouveaux cycles de monture décrits ci-dessous.

La continuation des gabarits et des montures comprend **30 assemblages équipés des six corps d’origine**, **96 découpes d’armure utilisées par le jeu**, **78 découpes accessoires désormais consommées par le DOM, le Canvas et Homeworld** et **60 poses de monture** réparties en dix clips, après ajout des attaques et réactions au choc. Le Falmer possède aussi six positions intermédiaires entre ses deux états historiques. Le lot de perspective ajoute **un profil monté de huit couches pour le cavalier biomécanique**. Ces sorties ont leurs catalogues séparés ; le nouveau lot n’ajoute aucun personnage, aucune monture et aucun cycle d’animation.

## Utilisation dans le jeu

1. Ouvrir la personnalisation du chasseur, puis le panneau des variantes de références.
2. Choisir un ensemble de la série 02. La sélection reprend ses 15 segments anatomiques et ses équipements par défaut.
3. Choisir une pièce pour la remplacer par une pièce compatible, ou retirer un équipement amovible. Les corps restent complets ; un masque retiré laisse la tête en place.
4. Comparer l’assemblage avec la référence utilisateur. Pour les deux cavaliers, **Étude de monture**, puis **Élément de la monture**, permet de consulter chacun des PNG séparés.
5. Équiper les armes associées depuis l’arsenal. Le choix de personnage ne débloque ni n’équipe automatiquement ces armes : les règles d’inventaire et de progression restent actives.
6. Ouvrir **Animations montées** pour comparer les deux montures avec le personnage sélectionné ou chacun des six gabarits d’origine : repos, pas, course, attaque de la monture, montée, descente, réaction au choc, pause et changement de sens.
7. Ouvrir **Animation du Falmer** sur une variante modulaire pour inspecter les huit positions du masque porté. Seuls les boutons **Équiper l’état fermé/ouvert** modifient la pièce enregistrée.

Dans la fiche d’une monture terrestre déjà disponible, **Personnaliser → Habillage de la chevauchée** permet de choisir l’un des deux ensembles animés avant le départ. La chevauchée V156 utilise ensuite sa vitesse et ses chocs réels pour piloter cet assemblage. Le choix est enregistré par la personnalisation existante de l’animal ; il ne crée pas de nouvelle espèce ni de déblocage.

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

Les masques autonomes sont : Gryphon, Abductor, Guyver I/II/III, mâchoires A/B/C, Falmer fermé et ouvert, Cetanu Bio et **Predator Skull**. **Les deux Falmer conservent leurs identités et leurs PNG d’origine. Six dessins intermédiaires permettent désormais une ouverture et une fermeture visibles dans l’atelier, sur le personnage réellement sélectionné.** Les positions intermédiaires ne créent pas de nouveaux équipements sauvegardables.

### Collection Radiant indépendante

`series02-radiant-equipment` contient le biomask argenté aux yeux rouges, les dreadlocks rayonnants, le harnais pectoral, deux épaulières, deux gantelets, la ceinture, le pagne, deux genouillères et deux grèves. Le plastron utilise une source dédiée creuse, sans peau ni filet collés au centre. Les deux armes sont une lance de la famille `combistick` et une paire de lames de poignet. La seconde unité de lames, dupliquée par le générateur, est exclue.

La collection conserve la référence originale et une étude équipée fixe. Elle n’ajoute ni corps générique de remplacement, ni preset jouable Radiant. L’équipement de cette collection passe par le système des variantes utilisateur ; cette livraison n’introduit pas de sélection de ces accessoires directement sur les six corps natifs.

## Assemblages équipés des six gabarits d’origine

Les six morphologies natives — `classic`, `elder`, `super`, `feral`, `huntress`, `young` — gardent leurs corps et leurs 90 segments d’origine, sans réécriture. Pour chaque corps, les équipements sont d’abord composés dans son repère de 256 × 384 pixels. Les calques sont ensuite exportés et découpés avec leur position exacte, puis réassemblés pour comparer le résultat à l’assemblage équipé.

Les cinq styles d’armure donnent **30 masters équipés**. Les quatre plastrons et quatre épaulières permettent aussi les **16 mélanges par gabarit**, avec les couvertures scout et complète. Les **96 PNG d’armure dédiés** couvrent plastrons, épaulières, ceinture, brassard, cuissard, genouillère et les deux côtés des grèves. L’aperçu articulé, le Canvas de chasse, le monde natal et le cavalier monté les consomment avec leur placement enregistré. Les anciennes matrices restent dans la recette de production ; elles ne sont pas appliquées une seconde fois aux images découpées.

Les gantelets, boîtier et lames de poignet, ainsi que les sept éléments solides du canon d’épaule, disposent de **78 découpes accessoires et 12 vues équipées de contrôle**. Les 78 découpes sont maintenant publiées à l’identique dans `accessories-fitted/` et consommées par les aperçus DOM, leurs passes montées, le Canvas de chasse et Homeworld. Elles représentent **33 rasters distincts et zéro nouveau dessin**. `hunterNativeAccessoryData.json` conserve leur placement et la transformation déjà incluse dans le master ; le rendu retire cette transformation avant d’appliquer la pose source, pour préserver charnière du gantelet, course des lames et sept articulations du canon. Les autres modèles de gantelet, les SVG de couleurs personnalisées et les armes produites conservent leurs sources et leur identité. Les masques, dreadlocks, armes, gadgets et trophées déjà disponibles continuent d’utiliser leurs propres ressources.

Le personnage natif de `HomeworldModularHunter` utilise désormais le rig partagé lorsqu’un équipement explicite est transmis : armes, gadgets et gantelet sélectionnés deviennent visibles. Le cadre centré 2:3, la projection de la scène, les sauvegardes et les règles de possession sont conservés. Les angles physiques de dreads fournis par HomeworldHub sont transmis au même solveur. Les vues anatomiques et les PNJ sans équipement explicite gardent leur chemin léger. Les [preuves du raccord des accessoires](../production/mounted-perspective-20261206/native-accessories/README.md) distinguent cette intégration des anciens contrôles de masters.

Les **17 combinaisons morphologie/corpulence existantes** restent des aperçus V186 de mise à l’échelle 2D de l’assemblage. Les nouveaux masters portent sur les six corps natifs ; ils ne créent pas 17 anatomies supplémentaires. Voir [le rapport des masters, découpes et contrôles](../production/native-outfits-20261206/README.md) et [la comparaison corps → tenue → découpes → réassemblage](../production/native-outfits-20261206/composition-extraction-proof.png). Le [premier calage des gabarits](qa/native-equipment-20261206/README.md) reste conservé comme historique.

## Animations des montures et du cavalier

Le rhinocéros blindé et la monture biomécanique ont chacun **six poses de repos, six de marche, six de course, six d’attaque et six de réaction au choc**, produites avec leur équipement et une selle vide. Les sources, prompts, repères et exports sont dans [le dossier des animations](../production/mount-animations-20261206/README.md). Les [quatre nouveaux clips d’action](../production/mounted-refinement-20261206/actions/README.md) durent 600 ms chacun et ne bouclent pas. Ces 60 poses dessinées sont distinctes des 15 exports fixes historiques.

Seize mains en prise complètent le calage : une paire propre à chacun des six corps d’origine et une paire par cavalier associé. Elles s’activent en selle, gardent leurs attaches de poignet et laissent les images historiques disponibles à pied.

Chaque frame porte les repères du sol, de l’assise, des deux mains et des deux pieds. Le cavalier conserve son squelette et ses pièces modulaires ; les rotations des membres suivent ces appuis sans étirer les segments. Le rendu sépare les membres éloignés et proches autour de la monture et des pixels visibles de la selle. Les deux orientations reflètent le même assemblage enregistré.

### Profil trois quarts du cavalier biomécanique

Le catalogue `app/game/data/mountedHunterBodyProfiles.json` contient un seul profil, `biomech-mounted-three-quarter`, pour le propriétaire `series02-biomech-rider`. Ses **huit couches** couvrent tête, torse, bassin, deux épaulières, dreads, harnais pectoral et ceinture. La tête, le torse et le bassin proviennent d’un nouveau master anatomique debout ; les équipements sont ajustés sur sa version équipée au même point de vue. Les bras, jambes, mains en prise et bottes restent leurs pièces existantes. Ce profil concerne le propriétaire du cavalier ; il ne crée ni personnage supplémentaire ni nouvelle espèce de monture.

Les points d’attache proximaux du cou, des épaules et des hanches suivent la nouvelle projection. Les translations internes vers les coudes, poignets, genoux et chevilles gardent les longueurs des segments ; les mêmes contacts de selle, mains et pieds sont utilisés. L’embase du canon accompagne l’épaule. Le profil apparaît progressivement pour un poids d’assise `seatAmount` allant de **0,62 à 1**, avec le même poids lissé pour le fondu des images et le déplacement des attaches. Ce seuil concerne les images et les attaches du profil ; le geste et les rotations des membres commencent avant lui. Au sol (`seatAmount = 0`), le rendu historique reste exact.

Le profil est activé comme un ensemble complet. Une anatomie ou une pièce critique empruntée sans homologue compatible, notamment un masque Falmer, conserve l’assemblage historique entier et la sélection du joueur. Un équipement retiré reste absent ; le profil ne le remet pas. Les sources du profil encore sélectionnées sont préchargées et leurs dimensions contrôlées ; un échec présente l’état d’erreur et le bouton de reprise, sans assemblage partiel. Voir [les sources et huit découpes biomécaniques](../production/mounted-perspective-20261206/biomech/README.md) et [le contrat de rendu monté](MOUNTED_HUNTER_RUNTIME.md).

Les mouvements du cavalier restent calculés sur son rig. La montée et la descente emploient le repos de la monture ; les actions d’attaque et de choc utilisent désormais leurs propres images dessinées. Le choc V156 déclenche la première image de réaction à l’instant de l’impact, puis reprend l’allure normale. La chevauchée existante conserve ses transactions de sauvegarde, sa fatigue, ses blessures et ses règles. La continuation raccorde les gestes de montée/descente au parcours V156 : les ticks sont gelés pendant le geste et la sortie est clôturée une fois au sol. Les armes réellement équipées suivent le dos ou la hanche, avec leur état replié/enroulé quand il existe, et les mains restent sur la selle. L’option de mouvement réduit ne bloque plus la remontée dans l’atelier. L’attaque est inspectable dans l’atelier ; elle ne crée pas une nouvelle commande de dégâts ou une IA de combat dans V156. Voir [le rapport du portage et des transitions](qa/mounted-carry-transitions-20261206/README.md) et [la continuation des poses, actions et du Falmer](../production/mounted-refinement-20261206/README.md).

## Fidélité et reconstructions

Les noms décrivent les images et ne certifient pas une origine canonique. Les textes visibles « Kyle Brown / PREY », « ChuyCrown 2026 », « DevilGoD » et les crédits Mike Loh lisibles sur certaines parties de la planche sont conservés comme provenance. Aucun crédit n’est généralisé aux éléments non identifiés.

Les silhouettes, masques, couleurs et équipements visibles guident la génération. Les dos, jambes hors cadre, visages cachés et surfaces sous armure sont des reconstructions. La couleur grise des sculptures est conservée comme apparence de référence et ne définit pas une race canonique. Les personnages gardent le statut `generated-unvalidated` ; ni une transparence correcte ni un test fonctionnel ne certifient une fidélité artistique 1:1.

Limites spécifiques conservées :

- **Noir et rouge :** la première demande de sous-corps a été refusée. La version admise porte une sous-tenue couvrante. L’assemblage montre davantage de tissu aux bras et cuisses que la référence équipée ; ce modèle demeure provisoire sur ce point. Aucun corps d’une autre variante n’a été substitué.
- **Bleu acier à cornes :** l’armature cachée est mécanique et entièrement couverte, après un refus de la demande anatomique initiale. La référence ne documente pas ce qui se trouve sous l’armure. Les armes visibles étant tronquées, aucun fusil entier n’a été inventé.
- **Cavaliers :** les poses debout sont reconstituées. Les 15 composants fixes gardent leurs pivots locaux et leurs différences de perspective. Les nouveaux cycles utilisent un catalogue séparé avec des contacts par frame ; leurs mouvements, leurs surfaces cachées et leurs prises sont interprétés à partir de références fixes. Le montage animé est raccordé à la chevauchée terrestre existante comme habillage choisi, sans nouvelle IA ni nouvelle espèce.
- **Perspective montée :** seul le cavalier biomécanique dispose du profil trois quarts à huit couches. Les volumes nouvellement projetés et les surfaces cachées isolées restent reconstruits. La nouvelle base anatomique du cavalier rhino a été refusée ; aucun profil rhino n’est activé. Les six corps natifs gardent leurs anatomies existantes et ne reçoivent pas de nouvelles anatomies trois quarts dans ce lot.
- **Marques rouges :** le corps et les équipements asymétriques ont été produits dans la continuation du 6 décembre. Le visage découvert, le dos et les surfaces masquées restent reconstruits ; la fidélité des petits détails n’est pas certifiée.
- **Radiant :** l’étude fixe reconstitue les jambes basses et des pieds bottés peu documentés par la référence. Elle ne sert pas de source anatomique. Le nouveau refus du corps sans équipement et les sorties d’accessoires effectivement reçues sont consignés séparément.
- **Predator Skull :** la vue frontale, les reliefs et la patine sont reconstruits à partir d’un dessin en trois quarts. Son alpha et son calage sont contrôlés, sa fidélité 1:1 reste à valider.
- **Hache en croissant :** la source étant un dessin sans couleur, la palette et les matières sont reconstruites dans la direction artistique du jeu.
- **Savane :** le crâne tenu est exporté comme trophée amovible ; son placement à la ceinture permet une pose neutre à mains vides et constitue une adaptation explicite.
- **Archer :** le drapé d’épaule et la cape sont séparés du plastron, pour garder le torse visible. Certaines protections de mollets générées diffèrent des sangles de la figure équipée. Le calage de corde/flèche de son arc reste un repère de travail.
- **Biomécanique :** les dreadlocks derrière le cou éliminent une démarcation rectiligne de composition, mais réduisent les mèches visibles devant les épaules.
- **PREY masqué :** les dreadlocks sont plus longs et plus denses que la petite référence ; son visage découvert est reconstitué.
- Les poses des personnages sont calculées depuis leurs articulations existantes. Elles ne constituent pas de nouvelles séries dessinées de marche, attaque ou défaite du chasseur. Les 60 poses dessinées des deux montures sont comptées séparément.

## Éléments absents

Le **corps modulaire du chasseur Radiant** reste absent : la demande comprenant son corps sans équipement a été refusée à nouveau pendant cette continuation. Ses 13 équipements, ses deux armes et son étude équipée fixe sont disponibles. Le chasseur aux marques rouges et le masque Predator Skull ont, eux, une sortie réelle enregistrée ; leurs anciens refus restent dans l’historique de production.

L’état courant se trouve dans `production/user-variants-series02/missing-assets.json`. Les anatomies découvertes noir-rouge et mécanique bleu acier, ainsi que l’arme complète tronquée sur la référence bleu acier restent hors des sorties achevées. Les repos, marches, courses, attaques et réactions des deux montures, ainsi que l’ouverture/fermeture du Falmer, ont maintenant des sorties enregistrées. Leur fidélité artistique 1:1 reste à valider ; les phases absentes des références fixes sont interprétées.

La **nouvelle anatomie trois quarts du cavalier rhino** reste absente après le refus consigné dans [generation-event.json](../production/mounted-perspective-20261206/rhino/generation-event.json). L’art rhino existant est conservé et aucun profil incomplet n’est inscrit au catalogue. Les nouvelles anatomies trois quarts des six gabarits natifs ne sont pas produites par la publication de leurs 78 accessoires. Les manquants Radiant, noir-rouge et bleu acier restent donc ouverts.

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
node scripts/build-native-outfits.mjs
node scripts/export-native-accessories.mjs --check
python scripts/export-biomech-mounted-profile.py --check
python production/mount-animations-20261206/export.py --check
node --experimental-strip-types --test tests/hunter-native-outfits.test.mjs tests/mounted-hunter-animations.test.mjs
node --experimental-strip-types --test tests/hunter-native-accessories.test.mjs tests/mounted-body-profiles.test.mjs
```

## Preuves

Les preuves historiques des 16 premiers personnages restent dans `production/user-variants-series02/runtime-support/`. La continuation est documentée dans [le rapport du 6 décembre](../production/user-variants-series02/continuation-20261206/README.md), avec les captures du nouveau chasseur, des accessoires et des armes, les contrôles de sauvegarde et de reprise après erreur de chargement. Les composants de monture ont leur [rapport dédié](../production/user-variants-series02/mounts/PARTS.md).

La reprise demandée pour les six gabarits et les animations a ses propres preuves dans [les masters natifs](../production/native-outfits-20261206/README.md) et [les animations montées](../production/mount-animations-20261206/README.md). Les comptes et preuves de la première continuation restent historiques.

Le [lot des accessoires et de la perspective montée](../production/mounted-perspective-20261206/README.md), préparé sur `6233a9b`, conserve ses propres rapports. Sa suite finale dédupliquée compte **172 tests réussis** dans 22 fichiers ; les 51 tests du raccord des accessoires y sont inclus. Le navigateur natif contient 14 observations et 11 captures. Le profil passe neuf contrôles, 120 cas et une mesure alpha sur 2 786 pixels communs ; le parcours monté passe 47 contrôles et produit cinq GIF. Les 18 720 cas de contacts passent, ainsi que TypeScript ciblé et ESLint. Les masters biomécaniques ont leurs contrôles de découpe et d’alpha séparés. Les empreintes des rapports finaux ont été vérifiées sur les sources livrées ; les succès du lot précédent restent historiques. Voir [le bilan agrégé](../production/mounted-perspective-20261206/qa/verification.json) et [la revue visuelle](../production/mounted-perspective-20261206/qa/visual-review.json).

Les contrôles portent sur les fichiers et scénarios identifiés, pas sur l’intégralité de la campagne ni sur une certification artistique humaine. Les sorties conservent le statut `generated-unvalidated`.
