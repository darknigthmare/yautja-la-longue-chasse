# V249 — Atelier partagé, profils de films et couverture réelle des pièces

> Suite du 11 décembre 2026 : [corrections Réserve, anatomie et établi V264](reserve-anatomie-etabli-v264-20261211.md). Ce nouveau lot ajoute le corps Assassin dédié, corrige le visage Spiked, les raccords de peau et les masques, et complète les vues arrière et les choix visibles de l’établi. Les nombres et limites ci-dessous décrivent la livraison historique V249/V250.

## Objet du lot

Ce lot part de la PR 252 (`e509330c`) et traite les choix de personnalisation qui existaient déjà dans les données ou dans d'autres panneaux, mais restaient difficiles à retrouver dans la forge. Le brouillon de `HunterPieceForgeV146` accueille désormais les réglages avancés, la collection modulaire et le catalogue des références. Confirmer enregistre l'ensemble ; annuler restaure l'apparence enregistrée.

Les améliorations de présence en monde, de monture, de compagnon, d'animation et d'échelle du corps sont documentées séparément dans le rapport du lot. Cette page ne certifie pas leur rendu.

## Profils de morphologie et identité

Le catalogue actuel contenait **20 profils** : les 19 du relevé historique, puis Greyback. Il passe à **25** après le complément V250, sans changer les identifiants des six corps existants (`classic`, `elder`, `super`, `feral`, `huntress`, `young`) ni supprimer un profil de sauvegarde. Les quatre corpulences existantes restent soumises à leur matrice de compatibilité : 17 couples corps/corpulence sont autorisés.

| Nouveau profil | Corps local de départ | Référence et limite |
|---|---|---|
| `city-hunter-screen` | Classic | City Hunter est un autre individu de la même espèce. Tête, mandibules, couleur et équipement doivent disposer de pièces propres. Le corps Classic reste un point de départ. |
| `super-falconer-screen` | Super | Le profil distingue Falconer de Mr Black/Berserker. Le gabarit Super local ne constitue pas sa reproduction dédiée. |
| `super-tracker-screen` | Super | Tracker conserve une identité distincte, avec son masque et son matériel de chasse. Le corps Super reste provisoire. |
| `assassin-upgrade-screen` | Super, proxy | Upgrade/Assassin possède une modification génétique, une exopeau et une articulation de jambe qui nécessitent un corps propre. Agrandir Super ne produit pas ces formes. |
| `bone-crown-user-reference` | Corps modulaire dédié | Dessin supplémentaire fourni par l’utilisateur ; auteur et identité non confirmés. Adaptation séparée, sans race officielle inventée. |

Les anciens choix de références City Hunter, Falconer, Tracker et Assassin peuvent retrouver ce profil par leurs préfixes source exacts. La sélection conserve les équipements et l'inventaire ; les choix de corps incompatibles sont nettoyés selon les règles existantes.

Le profil **Spiked Tail** Kenner/NECA existait déjà. La photographie ensuite fournie pour « Spiked One » identifie cette référence visuelle ; elle est maintenant liée à un corps Spiked Tail dédié, détaillé dans le [rapport V250](corps-reference-v250.md). « Augmented One » n'est pas ajouté comme race ou nom officiel : l'interface nomme le profil **Assassin / Upgrade — Yautja augmenté (2018)**, en explicitant la limite d'identification. Un Yautja génétiquement modifié n'est pas confondu avec la reconstruction cybernétique Bionic.

Les **46 variantes modulaires antérieures** ont été examinées par identifiant, titre, référence et note de fidélité. Aucune n’a été renommée Spiked Tail ou Assassin/Upgrade. Trois nouveaux exports portent le total à **49** : Spiked Tail, Hornhead et Couronne osseuse. La tentative de génération d’Assassin a été refusée ; son corps propre reste absent. Les corps à pointes, les sculptures à crâne caréné et les silhouettes cybernétiques ne sont pas rebaptisés par ressemblance. `series03-spiked-skull-bust` n'est pas une entrée de ce manifeste à cette révision. Tous les corps utilisateur restent classés `generated-unvalidated` ; leur présence jouable n'est pas une certification artistique.

Les proportions ou multiplicateurs d'échelle du jeu sont des paramètres artistiques de mise en scène. Les dimensions commerciales de figurines ne sont pas utilisées comme tailles anatomiques canoniques.

### Sources des nouveaux profils

- [Stan Winston School — construction des costumes de Predator 2](https://www.stanwinstonschool.com/blog/predator-2-making-the-predator-suits) : distinction des individus et travail sur le second costume.
- [PlayStation / IllFonic — Hunting Party](https://blog.playstation.com/2021/12/15/predator-hunting-grounds-introduces-the-hunting-party/) : Super Predators Mr Black et Falconer, corps et masques distincts.
- [20th Century Studios — Predators](https://www.20thcenturystudios.com/movies/predators) : œuvre source de Tracker ; sa fiche actuelle ne fournit pas un relevé anatomique chiffré.
- [NECA — Armored Assassin Predator](https://store.necaonline.com/products/predator-2018-deluxe-armored-assassin-predator-12-inch-action-figure) : représentation officielle sous licence de l'Assassin blindé.
- [Art of VFX — entretien avec Matt Sloan, superviseur VFX du film](https://www.artofvfx.com/the-predator-matt-sloan-overall-vfx-supervisor/) : conception de l'Assassin et particularités de ses jambes et de son armure.

## Réglages désormais accessibles dans le même brouillon

| Onglet | Fonctions disponibles |
|---|---|
| Corps et tête | Six corps, corpulence compatible, 25 profils source, peau et tête ; notes anatomiques et pièces encore nécessaires du profil choisi. |
| Visage, dos et prothèses | Mandibules, yeux, ornements, armure dorsale, sac dorsal et six sélections indépendantes de reconstruction cybernétique. |
| Variantes modulaires | Les 49 modèles, leurs équipements détachables et les mélanges déjà pris en charge par `UserHunterVariantEditor`. |
| Équipements composés | Réutilisation de l'éditeur V188 et de ses verrous de progression ; assemblages enregistrés avec l'apparence. |
| Catalogue des pièces | L'archive officielle existante et le tableau de couverture des 34 catégories, avec application des fonctions réellement prises en charge. |
| Pièces, lumières, corps, PHG, tenues, clan et forge | Fonctions antérieures conservées ; elles participent au même brouillon et au même enregistrement. |

Les extensions de visage et de reconstruction ne créent pas des sprites par sélection. Les notes d’interface gardent visible la distinction entre un réglage mémorisé et une forme articulée produite. Sous un corps modulaire, les contrôles natifs sans calque correspondant sont indisponibles ; un accès direct ouvre ses pièces ou leurs couleurs explicites. Le rendu DOM et le free roam partagent désormais ces couleurs.

### Détails restaurés dans les pièces composées

- Tri-laser : intensité, couleurs des trois points et retour à la couleur commune.
- Lames de poignet : couleurs du boîtier, des lames et du tranchant ; délai propre à chaque lame.
- Sac : coque, couvercle, sangles et intérieur ; ajout, remplacement et retrait du contenu visuel dans les compartiments compatibles, en respectant leur capacité.
- Biomask : couleur de chaque accroche ; remplacement conservant la couleur ; le plafond de quatre accroches empêche un ajout au lieu d'effacer une autre accroche.
- Ceinture : **deux objets par emplacement**, conformément au modèle existant. Modifier le premier conserve le second, son identifiant et sa couleur. Les autres emplacements restent intacts. Couleurs des objets, sangle, boucle, pagne avant et arrière.
- Dreadlocks : couleur des pointes, avec retour à la teinte des mèches.

Le contenu des sacs et de la ceinture ajouté dans cet éditeur est cosmétique. Il ne distribue pas de munitions, de consommables, d'armes ni de statistiques de combat. Les helpers de mutation préservent les identifiants des objets non modifiés et n'acceptent pas les positions ou types incompatibles.

## Inventaire complet des catégories déjà décrites

Le [CSV de couverture V249](customisation-yautja-v249-coverage.csv) contient une ligne pour chacune des **34 catégories source** du catalogue officiel. Le script `node scripts/audit-hunter-workshop-v249.mjs --check` vérifie sa concordance avec les données. Le tableau est aussi consultable dans la forge.

Le décompte actualisé par le [raccordement de l’arsenal et de cinq masques natifs V251](customisation-arsenal-v251.md) porte sur **406 références**, et non sur 406 sprites finis :

| État déclaré par le catalogue | Références |
|---|---:|
| Réutilisation d'un module existant | 72 |
| Teinte interprétée | 13 |
| Étude locale de matériau | 15 |
| Référence liée à un module articulé V250 | 6 |
| Référence liée à un modèle d’arsenal V251 | 43 |
| Référence sans module articulé ni modèle d’arsenal lié | 257 |
| Dont étude fixe restante explicitement rattachée par identifiant source | 5 |
| Référence sans module, modèle d’arsenal ni étude liée | 252 |

Les **252** dernières lignes ne prouvent pas qu'aucune image apparentée n'existe dans tous les autres fonds du projet. Elles indiquent l’absence de liaison exacte vers une étude, un module ou un modèle d’arsenal dans le catalogue examiné. Le libellé visible est « À illustrer / relier ». Une étude fixe reste une étude ; elle ne devient pas automatiquement un module équipé. De même, plusieurs références peuvent réutiliser un seul module : le nombre 72 n'est pas un nombre de corps ou de jeux de sprites distincts. Les 43 références d’arsenal correspondent à 41 modèles cosmétiques utilisant des images existantes ; leur sélection conserve l’inventaire et l’emport. Le choix explicite de la vue Emissary #2 conserve le groupe historique #1/#2. Les cinq masques supplémentaires utilisent leurs éditions natives existantes ; sur un corps modulaire, leur bouton annonce explicitement le passage au gabarit natif. Aucun ajustement à un autre crâne n’est déduit.

| Famille fonctionnelle | Catégories source couvertes | Fonction existante accessible et limite restante |
|---|---|---|
| Corps | `anatomie` | Gabarits et corpulences, profils sourcés, variantes utilisateur et études de corps. Topologies propres aux profils encore nécessaires. |
| Tête et expression | `visage`, `tete-alternative`, `mandibules` | Choix de visage, mandibules, yeux et source. Pièces directionnelles dédiées encore nécessaires pour les références non intégrées. |
| Peau | `peau-motif`, `peau-teinte`, `peinture` | Motifs, teintes et palette du corps accessibles. Les motifs de référence gardent leur statut d'interprétation ou de référence. |
| Chevelure | `predlocks`, `dreads-teinte` | Forme existante, ornements, couleur des mèches/ornements/pointes ; les formes source distinctes demandent leurs propres calques. |
| Masque | `biomask`, `masque-teinte`, `faceplates`, `masque-accessoire` | Éditions, teintes, modules existants, accroches et couleurs. Les faceplates et accessoires de référence non produits ne sont pas présentés comme équipables. |
| Armure centrale | `armure-piece`, `armure-teinte`, `plastron` | Modules et teintes existants, mélanges des pièces utilisateur. Les références non reliées restent dans l'archive. |
| Dos | `dos`, `armure-dos`, `dos-ornement` | Armure dorsale, sac, ornements de variante, sac composé et états. Les études fixes ne remplacent pas les calques articulés. |
| Bras et épaules | `bras-gauche`, `bras-droit`, `epaule-gauche`, `epaule-droite`, `gauntlet` | Pièces latéralisées des variantes, équipements déjà intégrés et choix cybernétiques. Pas de greffe générique certifiée pour chaque source. |
| Prothèses et mains | `prosthetique`, `main-alternative` | Six emplacements de reconstruction indépendants et mains des variantes. Les silhouettes cybernétiques spécifiques restent à adapter. |
| Plasmacaster | `plasmacaster` | Montage gauche/droite, articulations, segments et couleurs enregistrés ; études de sous-pièces consultables. Toutes les combinaisons ne disposent pas de calques animés dédiés. |
| Lames | `lames-poignet` | Nombre de lames, côté, finitions et décalage d'animation enregistrés ; études consultables. Les formes non produites demeurent des réglages de conception. |
| Armes et accessoires de combat | `arme`, `arme-secondaire`, `gadget`, `bouclier`, `projectile` | Archive source accessible ; arsenal existant et restrictions de progression conservés. Une sélection cosmétique ne distribue pas une arme. |
| Trophées et équipement porté | `trophee` | Modules existants, collections utilisateur, accroches, ceinture à deux objets, couleurs. Les types non dessinés restent à illustrer. |

À ce relevé s'ajoutent **49 variantes utilisateur**, **1 446 enregistrements de parties** et **deux collections d'accessoires**. Le catalogue des études de corps contient **29 images** réparties selon **sept politiques d'utilisation**. Ces inventaires se recouvrent partiellement et ne doivent pas être additionnés comme un total d'assets certifiés.

Les 34 catégories incluent tous les identifiants du catalogue source actuel. Les articulations, transitions, vues opposées, occlusions, emboîtements d'équipement et plans de perspective doivent toujours être vérifiés sur le corps effectivement rendu. L'accès à un sélecteur n'est pas une preuve de fusion 1:1.

## Vérification

Le complément V250 et les régressions de cette page sont compris dans la dernière passe commune de **85 tests réussis, zéro échec et zéro test ignoré**. Les six liaisons officielles disposent également d’une recette navigateur dédiée, sans ressource manquante. Voir le [rapport V250](corps-reference-v250.md).

- **39 tests sur 39 passent** dans la sélection V180, V185, V186, V188 et V249. Les six tests comportementaux V249 couvrent la persistance des profils, le nettoyage des incompatibilités, le comptage des catégories, les deux objets de ceinture, la capacité des sacs et la persistance des réglages fins sans modification de l'inventaire ou du chargement d'armes.
- Le test historique du masque V180 emploie désormais le helper réellement utilisé par l'aperçu ; un contrôle comportemental vérifie les masques natifs, les masques modulaires, leur retrait et la conservation de la tête découverte. Le test V186 suit le choix intentionnel des proportions du jeu et conserve la couverture de l'ancienne API de comparaison.
- Le composant de forge peut être assemblé par esbuild avec ses dépendances et feuilles de style traitées dans le contexte de test.
- ESLint ciblé sur les cinq composants et helpers modifiés ne signale aucune erreur ; trois recommandations existantes concernent l'emploi de balises `img` pour les études graphiques.
- Le contrôle TypeScript complet lancé avec le plafond mémoire Node par défaut a atteint sa limite mémoire ; la relance globale à 4 Gio a été interrompue avec le code 137. Ces lancements ne sont pas une validation TypeScript. Le rapport général du lot consigne séparément les contrôles ciblés.
- Le scénario navigateur `scripts/qa-hunter-workshop-v249.mjs` utilise les composants de production dans la campagne isolée existante. Les **dix scénarios d’interaction passent**, sans erreur JavaScript de page et sans asset demandé manquant dans la dernière passe. Les images absentes du checkout partiel ont été restaurées à l’identique depuis le commit de départ : 33 images lors de la première recette (6 368 506 octets), puis l’étude City Hunter (2 100 673 octets) pour le parcours V250, sans substitution. Le rapport est dans `production/freeroam-modular-presence-20261208/workshop/interaction-report.json` et la capture dans le même dossier.

La recette de personnalisation vérifie les interactions et la sauvegarde. Elle ne constitue ni une revue artistique humaine, ni une validation des sprites dans chaque direction, ni une preuve de fidélité 1:1.
