# Predator (1987) — intégration des sprites, candidate.10

> Reçu reconstitué lors de la reprise du 7 décembre 2026 à partir des rapports historiques D inchangés. Les deux parcours finaux sont horodatés à 11:10:15Z et 11:10:28Z et portent uniquement sur le HTML `4eacbee749fa75d7c456d0b871e2c0d5ceae77415c55bdbe76e68d89c6b504cc`. Cette restauration documentaire ne constitue pas une nouvelle exécution des tests ou du navigateur, et ne valide pas un lot ultérieur.

## Résultat

Le lot D du 7 décembre 2026 reprend le dossier candidate.9 au commit `d9fb475eb9c7692170e0b2576cdb1cabb45a1491`, corrige l’intégration des images existantes et ajoute **six PNG natifs**. Le manifeste compte **192 images : 184 utilisées dans les scènes normales, cinq réservées aux secours et trois études désactivées**. Les six études archivées hors manifeste restent séparées. Les quatre atlas conservent leurs vingt cellules dessinées.

La demande portait sur l’intégration de tous les sprites, puis sur les manques du film. Le contrôle source couvre les 192 entrées, y compris les secours et les études. La revue au navigateur cible les nouveaux raccords et les anciens éléments dont la preuve visuelle était faible. **Ces contrôles ne constituent ni un parcours complet de toutes les campagnes, ni une validation artistique humaine de fidélité 1:1.**

## Corrections des sprites existants

### Briefing : objets réellement posés et accrochés

Le bureau complet contenait déjà une lampe et des bouteilles peintes ; lui superposer les nouveaux accessoires créait des doublons. Une nouvelle base de bureau vide reçoit maintenant les sprites indépendants de lampe, bouteille/verre et photographies. Le bureau est remis à l’échelle et décalé pour garder les objets lisibles à côté de Dutch. Le fond de briefing sans ventilateur peint reçoit le ventilateur indépendant, dimensionné et fixé au plafond. Le câble reste attaché à l’architecture. Le détail des photographies demeure accessible.

Les anciennes images complètes restent des secours lorsque les couches modulaires ne sont pas prêtes. Elles ne sont pas additionnées aux nouvelles couches dans le rendu normal.

### Médicomp : état fermé, matériel composé et gestes de soin

Avant le soin facultatif de P05, le panneau principal est fermé et son rabat supérieur est relevé, conformément à la référence retenue. Il ne s’agit pas d’une valise entièrement fermée. L’interaction ouvre le nécessaire : les quatre outils indépendants sont attachés à leur emplacement dans une nouvelle coque vide, puis restent présents dans le décor après le soin.

L’insert de soin montre le nécessaire pendant les premières 0,75 seconde, la pose de préparation de 0,75 à 1,5 seconde, puis l’application de 1,5 à 3 secondes. Les instruments ne sont plus de simples cartes de présentation à côté du personnage. La branche est décalée et le contact du coffret est fixé à un point de bois opaque dans son creux. Les deux états suivent ce même support. Le nécessaire complet précédent reste disponible en secours si une couche manque.

L’action conserve son usage unique, ses effets sur la santé et l’énergie et le même objectif de chapitre. Les poses de préparation et d’application restent deux images fixes ; cette transition ne prétend pas ajouter une animation articulée.

### Camp, impacts et supports

H04 montre à petite échelle les composants du camp observé : hutte, pickup sur supports, pompe, écoulement, sacoche, courroie et silhouettes distinctes. Le chef barbu est un observateur propre à la scène, également sélectionné pour l’observateur de P02 ; il n’est pas ajouté au cycle des cinq apparences d’ennemis génériques. Après l’assaut, les observateurs disparaissent et le chapeau abandonné repose sur les sacs du poste.

Les couches lointaines passent derrière les huttes et les objets de premier plan. L’épave incendiée ne recouvre plus anormalement la hutte. Les impacts ordinaires utilisent les dessins natifs de fumée, feu et étincelles, avec un secours procédural si une image n’est pas disponible. La pose projetée par une grenade passe devant ces effets. Les durées, dégâts et règles de combat sont conservés.

Deux défauts plus anciens ont été corrigés lors de la lecture des captures : la crête du tronc rejoint maintenant les pieds de Billy, et les patins du JetRanger sont attachés au plateau de l’héliport, dans A02 et H01:1, au lieu de traverser sa façade. Ces corrections concernent la composition graphique ; elles n’ajoutent pas de collision ou de surface de marche.

Le sanglier nocturne, les vautours posés puis en vol, le scorpion, les silhouettes de l’équipe de Hopper, les tenues des guérilleros, les états du filet, les sols et la végétation restent intégrés. Les oiseaux sont des vautours/urubus et le pickup entraîne une pompe à eau dans les références inspectées. La projection d’un corps et le vol des oiseaux déplacent des poses fixes ; aucun cycle dessiné supplémentaire n’est revendiqué.

## Six nouvelles images natives

| Identifiant | Rôle dans le DLC | Limite de référence |
|---|---|---|
| `command-desk-empty` | Bureau modulaire pour lampe, bouteille/verre et photos | Surface dégagée reconstruite depuis le sprite précédent |
| `briefing-modular-background` | Pièce de briefing sans ventilateur peint | Édition de couche ; architecture du candidat précédent conservée |
| `medical-kit-empty` | Coque ouverte recevant quatre outils indépendants | Logements dégagés reconstruits ; tuyau et tiges conservés |
| `camp-straw-hat-resting` | Chapeau sur les sacs après l’assaut H05/P02 | Perspective générée depuis la vue observée, sans certification métrique |
| `guerrilla-bearded-leader` | Chef nu-tête, chemise olive, foulard rouge, mains vides | Bas des jambes et bottes hors champ, reconstruits explicitement |
| `medical-kit-panel-closed` | Médicomp avant soin en P05 | Rabat supérieur relevé ; côté occulté par la main reconstruit |

L’[inventaire JSON](FILM_INTEGRATION_ASSETS_20261207D.json) contient les dimensions, empreintes, routes et références de ces six images. La [planche native](../../qa/film-integration-20261207D/references/six-native-assets-contact-sheet.jpg) permet de les comparer. Les PNG de production conservent les octets exacts des sorties du générateur. Aucune retouche pixel, aucun redimensionnement de production et aucun détourage externe n’ont été appliqués. La première édition du nécessaire, incomplètement vidé, a été corrigée par une seconde édition native ; seule la sortie finale est livrée comme nouveau sprite, avec les deux étapes consignées dans sa provenance.

Les 186 PNG antérieurs conservent leurs empreintes. Cinq originaux sont maintenant explicitement marqués `fallback-only` : le fond de briefing, le bureau complet, le nécessaire complet, l’ancien pickup et l’ancienne pose de rivière. Ils restent activés pour les secours et les usages de base des séquences. Les trois études désactivées restent `camp-fuel-jerrycan-red`, `dillon-wounded` et `hunter-wristbomb-open`.

## Deux manques représentés par des effets

Le viseur de Mac apparaît en P07:1 comme trois points rouges attachés à sa tête, lorsque le joueur est à proximité. Les points disparaissent lorsque Mac meurt ou que l’étape change. Leur disposition est guidée par le photogramme AVPG449. Ils n’ajoutent ni ciblage jouable ni dégâts.

L’autodestruction commence par un flash blanc froid de 0,45 seconde, à opacité décroissante, avant le panorama du champignon. La référence MovieScreencaps11951 montre cette surexposition ; aucune onde circulaire n’est inventée. L’effet suit l’horloge de la cinématique et se fige avec la pause. **Ces deux représentations sont procédurales et ne sont pas comptées comme deux PNG.**

## Validation

Le [dossier QA D](../../qa/film-integration-20261207D/README.md) et son [reçu final](../../qa/film-integration-20261207D/validation-receipt.json) relient la version contrôlée, ses empreintes, les tests, les rapports navigateur et l’audit de routes. Les preuves B et C sont conservées sans être réattribuées à cette version.

- **150 tests moteur et packaging réussis**, aucun échec ni test ignoré, avec décodage réel des images depuis `file://`.
- Deux parcours navigateur par clics et touches réels sur le dossier autonome et le lecteur installé : briefing, faune, camp avant/après, projection par grenade, outils, trois phases de soin, sols, supports, états des personnages et effets finaux. Les nombres définitifs de contrôles et captures figurent dans le reçu.
- Comparaison des sources avec le HTML livré, stabilité des empreintes pendant les parcours, suivi des exceptions JavaScript et des requêtes HTTP en échec.
- Audit exécutant les sélections et calculs de placement du moteur pour les 192 images, avec les cinq secours identifiés. Cet audit emploie un adaptateur Canvas sans pixels : il ne remplace pas la lecture des captures.
- Conservation des 186 PNG précédents et contrôle des six nouveaux fichiers contre leurs sorties natives. Conversion WebP sans perte, sans changement de dimensions, avec comparaison des pixels visibles et de chaque valeur alpha.

Le lecteur reste un dossier complet à images relatives. Pour l’installer dans le jeu principal depuis la racine du dépôt :

```sh
node scripts/prepare-archive-dlc-runtime.mjs predator-1987
```

Le catalogue passe à `0.4.0-candidate.10`. Les clés de sauvegarde, les identifiants de campagne et le pont pause/reprise/retour du Mausolée sont conservés. Une publication dans la branche de travail ne vaut pas fusion ou déploiement en production.

## Ce qui reste ouvert

Le [registre de couverture D](FILM_INTEGRATION_COVERAGE_20261207D.md) repart des 23 concepts sans asset du lot C et de l’occurrence historique manquante de `tripwire`. Les deux effets décrits ci-dessus apportent une représentation à deux de ces concepts. **21 concepts de cette liste restent sans nouvelle représentation, plus l’occurrence historique de `tripwire`.** Les trois nouveaux sujets du film sont extérieurs à cette ancienne liste de 246 alias ; ils ne changent pas rétroactivement son dénominateur.

Ces nombres décrivent un suivi incrémental, pas un inventaire exhaustif du film ni un pourcentage de fidélité. Les cinq refus de génération historiques restent consignés sans nouvel essai. Les objets insuffisamment visibles, les gestes incomplets, les tubes détachés et l’onde de choc indépendante ne sont pas présentés comme achevés. Les concepts `camp_perimeter` et `sentry_post` relèvent de la défense nocturne ; l’enrichissement du camp guérillero ne les ferme pas.

Les silhouettes de Hopper sont une adaptation sombre. Les jambes hors cadre du chef, les surfaces occultées du matériel et certaines perspectives sont reconstruites. Le contact de Billy sur le tronc reste une approximation du contour alpha à quelques pixels. Pour tous les nouveaux candidats, `humanValidated` et `canonical1to1Validated` restent à `false`.
