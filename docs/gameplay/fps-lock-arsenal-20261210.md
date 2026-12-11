# Axe de visée, ciblage et couverture de l'arsenal FPS

Base d'audit : `fac494d6`, même branche et PR 323 ; `main` reste fondée sur `47e43fe3`. Cette note complète la [bible FPS](../MODE_FPS_YAUTJA.md). Les [bilans natifs](fps-native-20261210.md) et de [la première suite](fps-followup-20261210.md) restent à leurs sources qualifiées.

État final : **334/334 tests dans 30 fichiers, build/types/lint réussis et sept rapports navigateur sans erreur ni dérive**. Le travail raccorde un axe de visée commun, une transition de ciblage issue de l'état réel et une voie de rendu fermée pour le catalogue connu. Ce lot ne constitue pas un nouveau programme de missions ou une promesse de tous les pouvoirs de la franchise.

## Bilan final et preuves

Le [dossier de production](../../production/fps-lock-arsenal-20261210/README.md) rattache les commandes, sources et recettes à ce gel. La [qualification agrégée](../../production/fps-lock-arsenal-20261210/qualification.json) conserve les sept commandes et leurs horaires ; l'[attestation des sources/assets](../../production/fps-lock-arsenal-20261210/source-attestation.json), la [revue visuelle limitée](../../production/fps-lock-arsenal-20261210/visual-review.json) et le [manifeste](../../production/fps-lock-arsenal-20261210/artifacts.json) bornent leurs preuves.

| Contrôle | Résultat et preuve |
| --- | --- |
| Régressions ciblées | **334/334, 30 fichiers, zéro test ignoré**, sortie zéro et `changedInputs:[]`. [Résultat](../../production/fps-lock-arsenal-20261210/regressions-result.json) et [commande](../../production/fps-lock-arsenal-20261210/regressions-command.txt). |
| Build source | Sortie zéro, sources stables. [Résultat](../../production/fps-lock-arsenal-20261210/source-build-result.json). |
| Types et lint | Sorties zéro : [typegen](../../production/fps-lock-arsenal-20261210/typegen-result.json), [typecheck](../../production/fps-lock-arsenal-20261210/typecheck-result.json), [lint](../../production/fps-lock-arsenal-20261210/lint-result.json). Contrôle supplémentaire des six fichiers QA : [types](../../production/fps-lock-arsenal-20261210/typecheck-final-fixtures-result.json), [lint](../../production/fps-lock-arsenal-20261210/lint-final-fixtures-result.json). |
| Chasse native | Trois contextes × six contrôles réels = **18 contrôles** : [mobile](../../production/fps-lock-arsenal-20261210/native-mobile-final/browser-report.json), [poste](../../production/fps-lock-arsenal-20261210/native-fixed-final/browser-report.json), [portrait](../../production/fps-lock-arsenal-20261210/native-portrait-final/browser-report.json). |
| Îles | **Cinq contrôles UI** : [rapport](../../production/fps-lock-arsenal-20261210/isles-final/browser-report.json). |
| Galerie mesurée | **Douze présentations**, pas douze actions : [rapport](../../production/fps-lock-arsenal-20261210/gallery-measured-final/browser-report.json). |
| Familles et modèles | **27 entrées de famille, 26 objets visibles et mine préparée refusée** : [familles](../../production/fps-lock-arsenal-20261210/gallery-families-final/browser-report.json). **235 modèles et 248 états visuels observés** : [modèles](../../production/fps-lock-arsenal-20261210/gallery-models-final/browser-report.json). |

Les sept rapports finaux ne présentent aucune erreur JavaScript/HTTP/asset ni dérive des sources/assets. Ils conservent leurs statuts techniques distincts des revues visuelles. Les trois contrôles de galerie sont des contrôles de présentation, séparés des 18 contrôles natifs et cinq contrôles UI des Îles. Le dossier contient **86 PNG bruts finaux, treize copies sélectionnées et trois planches dérivées** ; les copies, diagnostics et étapes précédentes ne sont pas ajoutés au compte des bruts.

Les parcours natifs montent le vrai `HuntCanvas` dans une rencontre technique authored : ennemi et peintres existants, placement/patrouille stationnaire déclarés avant montage, sans setter de santé, verrou, horloge ou résultat en cours de jeu. Ils observent recherche animée, acquisition réelle jusqu'à 1, triangle seulement à cet instant, projectile plasma effectivement payé et consommation d'une charge par chacun des deux slots. Ils ne constituent pas une progression AmengiCampaign, ClanWarOperations ou GameClient. Les Îles observent le point commun et la recherche sur leur île vide, la visée décentrée du poste et les deux accessoires réellement consommés ; **aucun verrou positif sur ennemi 3D n'est inventé dans cette recette**. Le helper d'acquisition 3D possède ses tests moteur séparés.

La galerie est un banc de rendu, sans possession ni progression de campagne : sélectionner un modèle ou demander un état ne démontre pas son utilisation. Un `default` visuel peut être étendu ; le repos réel d'un fouet utilise la vue `coiled` quand l'hôte le demande. Aucune victoire de mission complète, certification de tout le jeu ou fidélité visuelle 1:1 n'est annoncée. Le build source omet toujours le prébuild DLC/audio/biomes du checkout partiel et n'est pas une release complète. Les deux bilans antérieurs restent inchangés.

## Références et ce qu'elles permettent d'affirmer

| Source | Nature et accès | Usage autorisé / limite |
| --- | --- | --- |
| *Predator* (1987), plans subjectifs et laser | [Galerie Blu-ray](https://www.avpgalaxy.net/predator-movies/predator/gallery/blu-ray-captures/), [capture 546](https://www.avpgalaxy.net/wordpress/wp-content/uploads/2020/11/predator1-bluray-546.jpg), [registre local des références](../../dlc/predator-1987/v0.4.0/docs/VISUAL_REFERENCE_FX_20261206B.json) | Images du film redistribuées par un site secondaire ; le registre conserve liens, empreintes et observations historiques. Les notes anciennes sur les points/faisceaux ne sont pas une nouvelle comparaison visuelle de cette passe. |
| *Predator 2* (1990), abattoir et changement de spectre | [Références culturelles](../campagne/culture-yautja/PERCEPTION_ET_FAUSSES_PISTES.md), [sources du DLC](../../dlc/predator-2-1990/v0.3.0/SOURCES.md), [fiche officielle du film](https://www.20thcenturystudios.com/movies/predator-2) | Le choix de capteur est situé dans une scène. La fiche du film n'atteste pas à elle seule une forme de viseur ou une durée d'acquisition. |
| *AVP* (2004), *AVPR* (2007) | [Sources AVP](../../dlc/avp-2004-predator/v0.5.0/docs/SOURCES_ET_FIDELITE.json), [index AVPR](../../dlc/avpr-wolf/v0.7.0-candidate.1/docs/AVPR_REFERENCE_INDEX.json) | Corpus de repérage de masques, visions et triple laser. Les liens de recherche d'images et les accessoires de collection ne sont pas des captures POV attestées. Ne pas imposer leur dessin à tous les films. |
| *AVP Classic 2000*, manuel PC | [Manuel distribué sur Steam](https://cdn.akamai.steamstatic.com/steam/apps/3730/manuals/Aliens%20Versus%20Predator%20Classic%202000%20Manual.pdf#page=7), références de version dans le [chapitre perception](../campagne/culture-yautja/PERCEPTION_ET_FAUSSES_PISTES.md) | Source de jeu sous licence pour équipement, zoom et modes ; ne prouve pas une interface de film ni nos coefficients. |
| Modèles produits du dépôt | [Registre et provenance](../../app/game/producedArsenal.ts), [manifest](../../app/game/data/producedArsenal.json) | Chaque entrée porte ses références : film, jeu, BD, produit dérivé ou création originale. Une source NECA/Hot Toys/Sideshow atteste l'accessoire montré, pas son fonctionnement cinéma. |

L'accès direct au manuel Steam et aux images AvPGalaxy a été tenté avec réseau autorisé, mais le tunnel a répondu 403. **Aucun nouveau pixel de film ni page de ce PDF n'a été consulté pendant cette passe.** Les URLs restent inspectables par un lecteur disposant de cet accès ; les observations historiques sont identifiées comme telles. Une future comparaison directe devra préciser œuvre, version et vue réellement lue.

Le corpus cinématographique du dépôt comprend les neuf œuvres déjà référencées, de *Predator* (1987) à *Killer of Killers* et *Badlands* (2025). Il n'en découle pas neuf HUD complets. Les jeux et BD sous licence restent admis selon leurs sources identifiables ; concepts abandonnés, produits dérivés et créations du jeu gardent leurs propres étiquettes.

## Axe et transition de ciblage

Le canon, sa bouche, le réticule et les motifs de ciblage doivent converger vers l'aim fourni par l'hôte. Le pivot d'attache d'un bitmap n'est pas l'axe du tube : dans la source locale du caster de 263 × 394 pixels, l'audit repère l'arrière du tube vers (60, 82), la bouche vers (234, 138) et la fixation vers (126, 330). Ces mesures de sprite servent au montage ; elles ne sont pas des dimensions canoniques d'un accessoire réel.

Le [contrat partagé](../../app/game/fps/fpsTargetingPresentationV1.ts) calcule une pose de ciblage à partir du même aim que le canon : trois points rouges en recherche/acquisition, puis triangle fermé **seulement à une progression native exactement égale à 1**. Le champ prioritaire `firePoint` est la projection du vrai point de tir natif : manuel pendant la recherche et l'acquisition, puis point verrouillé réellement engagé. Il n'y a pas d'aimantation graphique silencieuse pendant l'acquisition ; les points animés ne déplacent pas ce centre. Un `firePoint` hors écran coupe la pose sans choisir de cible voisine. Le fallback verrou/réticule ne sert qu'aux anciens appels sans ce champ. Le HUD reçoit la pose au lieu de créer un second calcul. Cette succession est une adaptation originale à comparer à des POV précis ; aucune universalité de dessin ou de cadence entre les films n'est certifiée par les sources accessibles ici.

Le système natif `stepHuntPlasmaLock` possède déjà une acquisition à **0,38 seconde de simulation**, sous ses conditions de cible active/vivante, portée, visée et ligne de vue. Cette valeur est un paramètre du jeu. La pose graphique utilise l'horloge de simulation pour son animation, sans augmenter la progression : pas de second compteur de lock ni de mémoire après perte de cible. Masque retiré, brouillage, laser inactif ou point invalide coupent la pose. Une animation de recherche reste un effet de présentation.

Les deux hôtes utilisent désormais la pose commune. Dans la chasse native, le plasma suit sa véritable acquisition jusqu'à 100 % ; le même point de tir alimente le tir, le canon et le HUD. Dans les Îles, le [helper 3D](../../app/game/isles/islesFpsPlasmaTargetingV1.ts) réutilise l'algorithme natif et ne considère que la cible réellement intersectée par le rayon, sous portée et ligne de vue. Le verrou disparaît sur obstacle, retrait du masque ou interruption ; aucune sélection d'un voisin ne remplace le rayon. Le tir utilise le résultat engagé par la simulation. Les chemins hors FPS gardent leur fonctionnement antérieur.

Le HUD affiche le stock réel de l'objet actif et réserve une bande aux alertes de l'hôte. Les trois points en mouvement suivent l'horloge native, sans toucher au centre commun ; le triangle n'est pas un effet qui précède le vrai verrou. Recherche, acquisition et verrouillage sont observés dans la recette native ; cette preuve n'est pas étendue à un combat des Îles absent de leur recette.

## Inventaire fini et lacunes concrètes à la base

Le manifest contient **235 identités de modèles, 255 assets** : **231 entrées liées à une arme et quatre liées à un accessoire**. Le catalogue natif distingue **20 armes dans `WEAPONS`**, **une mine préparée dans `PREPARED_WEAPONS`**, soit 21 `WeaponId`, et six accessoires. La mine est explicitement non équipable et sans artwork ; elle n'a aucun modèle parmi les 235 et son refus par le resolver est légitime. Les **63 kits visuels** sont un autre inventaire ; ils ne sont ni 63 armes ni 63 mécaniques. La couverture attendue doit résoudre chaque entrée vers une source, une attache, un état et un rendu identifié, ou un refus explicite. Compter une icône ou un fallback générique ne prouve pas le maniement associé.

| Famille `WeaponId` | Modèles | Point à fermer ou à vérifier dans les deux FPS |
| --- | ---: | --- |
| `wristblades` | 59 | Boîtier, sorties et état rangé/déployé propres au modèle ; axe de lame différent du pivot de montage |
| `plasma-caster` | 42 | Tube/bouche/monture et épaule ; axe vers la même visée que le ciblage |
| `sword` | 30 | Prise, lame et éventuel fourreau distincts ; saignement seulement pour le profil partagé prévu |
| `polearm` | 21 | Prises à deux mains et allonge ; lancer seulement si le profil l'autorise |
| `combistick` | 12 | Compact/déployé, lancer, absence en main et récupération selon l'état réel |
| `heavy-melee` | 10 | Prise et masse, préparation/impact/reprise ; pas un pouvoir ajouté par la silhouette |
| `rifle` | 9 | Canon et poignée natifs ; ne pas transformer une paire de pistolets en fusil générique |
| `energy-rifle` | 5 | Magasin/charge/bouche du modèle ; arme tenue distincte du canon d'épaule |
| `smart-disc` | 5 | Prise, vol/rappel et absence en main ; aucune munition recréée par le dessin |
| `shuriken` | 5 | Forme et prise propres, vol/récupération selon le mécanisme autorisé |
| `articulated-arm` | 5 | Monture indépendante et fonction de stabilisation ; pas de main tenant un accessoire d'épaule |
| `spear-gun` | 4 | Sortie et projectiles propres, sans tube inventé depuis un point de fixation |
| `whip` | 4 | Prise, état enroulé/déployé et effet de lien réellement porté |
| `wrist-gauntlet` | 4 | Gantelets de commande et Jotun sonique distincts ; action de contrôle n'est pas un coup de poing universel |
| `yautja-bow` | 3 | Corde, encoche et pince cohérentes ; arme/munition absente selon stock réel |
| `hook` | 3 | Prise/forme et contact ; distinguer un crochet de mêlée d'un grappin |
| `recon-drone` | 3 | Équipement de contrôle et dispositif monde ; aucun drone offensif inventé |
| `wrist-shield` | 3 | Montage, déploiement et vraie garde ; ne pas déduire une protection du seul dessin |
| `grappling-hook` | 2 | Sortie, lien/ancre et contraintes natives ; aucun nouvel accès aux volumes refusés |
| `wrist-cannon` | 2 | Canon de poignet et source du projectile ; pas de mélange City PHG/Assassin NECA |
| `laser-mine` — préparée | 0 | Non équipable et sans artwork natif ; refus explicite, pas de viewmodel inventé |
| Autres | 0 | Aucune famille supplémentaire déduite d'un titre, rang ou cosmétique |

Les vingt familles possédant des modèles totalisent 231 entrées ; l'identifiant de mine préparée reste à part. Les exemples regroupent des références hétérogènes : un katana Samurai PHG, une épée de figurine, un modèle Badlands et une création utilisateur ne deviennent pas la même arme canonique parce qu'ils partagent `sword`.

| Accessoire `GearId` natif | Modèle produit à la base | Manque du premier plan à la base / condition de couverture |
| --- | --- | --- |
| `netgun` | `city-net-launcher`, `net-gun-phg` | Deux sources différentes ; pose et lancement du filet, charges et capture réelles |
| `motion-sensor` | Aucune entrée produite | Source native d'accessoire à résoudre explicitement ; détection seulement selon le système existant |
| `audio-decoy` | Aucune entrée produite | Source native à résoudre ; geste de pose/lancer et leurre réellement actif |
| `snare` | Aucune entrée produite | Source native à résoudre ; placement, armement et piège dans le monde |
| `wolf-trace-syringe` | `wolf-trace-syringe` | Source de collection distincte d'un plan cinéma ; prélèvement/trace natifs, pas de diagnostic gratuit |
| `wolf-cleaner` | `wolf-cleaner` | Contenant/geste de traitement ; action réelle selon ses limites, pas de rayon destructeur inventé |

À la base, `fpsHandsV1` ne recevait qu'un `WeaponId` et écartait les entrées `binding.kind:"gear"`. Le renderer reçoit désormais un item actif arme/accessoire. Les deux emplacements d'accessoires du paquetage sont sélectionnables en FPS ; les entrées primaires utilisent le slot réellement tenu. Il n'y a pas de troisième réserve ou d'attribution gratuite. Le geste et le retour d'action dépendent de l'acceptation réelle du système ; sélectionner l'outil n'est pas une utilisation réussie.

Le défaut de compatibilité Wolf des Îles est corrigé : les profils supplémentaires sont construits pour les IDs effectivement emportés, sans changer l'ancien état à quatre accessoires. Les deux outils peuvent être portés et montrés, mais leur usage est **explicitement refusé dans les Îles**, car prélèvement et chimie 3D ne sont pas raccordés. Ce refus est affiché, sans débit de charge/cooldown ni geste accepté. La voie native conserve ses propres contextes de traitement. Le filet manuel des Îles utilise son rayon/cible réel, sans cible proche de secours.

## Résolution fermée publiée

`fpsArsenalV1` expose [`FpsActiveItemV1` et `resolveFpsArsenalItemV1`](../../app/game/fps/fpsArsenalV1.ts) : `kind:"weapon"|"gear"`, ID natif, modèle et état visuel facultatifs. Il ne lit pas les possessions, ne choisit pas le paquetage et ne crée aucune capacité. Un modèle explicite inconnu ou d'une mauvaise famille renvoie `null`, sans URL arbitraire ou arme substituée. L'hôte doit fournir un item réellement actif et autorisé.

Les **235 entrées possèdent une vue `main`**. Les **241 références `main`/`paired` correspondent à 241 masters distincts** ; tous rôles confondus, le manifest comporte **248 références vers 246 assets distincts**. Les 63 kits restent attachés aux coordonnées du master d'origine. Le resolver distingue état demandé, état résolu, états disponibles et fallback d'état : il ne présente pas un repli vers `default` comme une pose manquante nouvellement produite.

Les anciens accessoires filet, détecteur, leurre et piège possèdent des sources natives fermées ; les modèles produits assurent les deux accessoires Wolf et les variantes de filet. Le renderer couvre les vingt armes équipables, les six accessoires et les 235 identités produites, sans transformer cette bibliothèque en 235 mécaniques distinctes. Les petits outils, épées et pièces montées ont des règles de prise, d'échelle et d'attache corrigées ; leur acceptation visuelle reste bornée aux images réellement relues. Les sources conservent `generated-unvalidated` et `not-certified-1-to-1`.

La présence des **500 fichiers sources** est vérifiée par octets et SHA-256 : 255 masters, 233 pièces de kits, onze items legacy et une flèche auxiliaire. Les 63 kits concernent 62 modèles ; les autres vues utilisent leurs masters entiers. Ce contrôle ne qualifie ni une prise ni un effet : résolution, présence du fichier, chargement, montage visible et comportement restent cinq preuves distinctes.

### Calibration des canons : portée exacte

Le [dossier d'inspection](../../production/fps-lock-arsenal-20261210/caster-calibration-audit/README.md) couvre les 42 sources principales produites. Le [registre de calibration runtime](../../app/game/fps/fpsBoreCalibrationV1.ts) contient **21 axes inspectés : vingt des 42 sources produites et une source legacy séparée**. Les dix-huit propositions ont été relues indépendamment avant leur inscription par le propriétaire du renderer. Leurs repères sont des axes apparents 2D mesurés dans les PNG, avec des marges visuelles déclarées ; ils ne certifient pas un alésage interne ou des proportions cinéma.

Les **22 autres sources produites** restent sans `boreRear`/`calibrationId` individuel : onze cas à plusieurs sorties, neuf arrières non univoques ou vues très raccourcies et deux bouches masquées par un flash déjà peint. Une vue existe au catalogue, mais son orientation ne doit pas être présentée comme une calibration de tube inspectée. Les tests de framing de quelques sources prioritaires ne qualifient pas les vingt montages en toutes poses.

Les rôles fourreau, effet, projectile, support, composant et alternate ne sont pas automatiquement transformés en objets tenus. Ils comptent sept références vers sept assets distincts, dont cinq absents des vues `main`/`paired` ; leur éventuelle utilisation exige le bon contexte. Aucun `FieldToolId` n'est ajouté sans contexte d'hôte et état source correspondants.

Neuf assets du manifest ne sont liés à aucune entrée :

| Groupe | IDs | Conséquence documentaire |
| --- | --- | --- |
| Ordinateurs de poignet | `city-wrist-computer-open`, `jungle-wrist-computer-closed-r2`, `jungle-wrist-computer-open-r2` | Ne pas annoncer une transition ouvert/fermé depuis ces images tant qu'elle n'est pas enregistrée et raccordée |
| Bouclier Feral | `feral-shield-cuff-folded`, `feral-shield-deployed` | Assets disponibles au catalogue, pas états implicitement ajoutés au modèle porté |
| Camouflage/soin Feral | `feral-backpack-camo-r2`, `feral-camo-medical-device` | Pas de nouvel équipement ou geste de soin déduit de leur seule existence |
| Autres | `city-plasmacaster-blast-effect`, `lasershot-detachable-claw-neca` | Effet de tir et pièce détachable non convertis arbitrairement en arme active |

Ces neuf fichiers et les rôles exclus sont des écarts d'inventaire explicites ; ils ne sont pas cachés sous une affirmation « tout l'arsenal à l'identique ».

## Portée de la réalisation

| Sujet | État de cette édition |
| --- | --- |
| Pose partagée canon/réticule/ciblage | Raccordée aux deux hôtes et au vrai point de tir ; transition native observée, recherche/visée des Îles observées |
| Verrouillage FPS des Îles | Helper 3D partagé raccordé, rayon réel/LOS/portée ; anciens chemins hors FPS conservés |
| Résolution fermée des modèles/kits | Raccordée aux vingt armes, six accessoires, 235 entrées et états `main`/`paired` ; 500 sources vérifiées |
| Accessoires et compatibilité | Deux slots réels et inputs primaires raccordés ; Wolf Îles refusé proprement sans consommation |
| Axes plasma | 21 inspectés, dont vingt sur 42 produits ; 22 produits non calibrés individuellement |
| Références visuelles filmiques | Sources et limites d'accès ci-dessus ; aucune nouvelle comparaison 1:1 |
| Tests finaux | 334/334 dans 30 fichiers, zéro test ignoré ; premières passes distinctes |
| Build, types et lint finaux | Sorties zéro sur les sources stables, vérification finale des fichiers QA incluse |
| Recettes et captures | Sept rapports finaux, 86 PNG bruts et trois planches ; contrôles natifs/UI séparés des présentations de catalogue |
| Revue visuelle | Limitée aux images relues ; corps/montures largement hors champ en portrait, illustrations 2D et poses d'étude, aucune certification de toute la bibliothèque |

Les preuves identifient les modèles résolus, les mécaniques utilisées et les limites des fixtures. Ni 235 entrées de catalogue ni une sélection UI ne prouvent 235 comportements reproduits. Les sources des canons non univoques, les assets sans entrée et les usages Wolf refusés restent des limites explicites. Les anciennes recettes restent à leurs commits et ne sont pas relabellisées.
