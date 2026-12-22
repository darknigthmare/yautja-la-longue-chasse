# Plasmacasters V2 — catalogue, bible et preuves de la reprise

**Date du relevé :** 11 décembre 2026. **État de départ :** V1 raccordée sur la
[PR 330](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/330), tête
`e5cc1c3c75936c6c0248cd5f6856dd48683c7f26`, base
`b897c8e2bb91bd59cf7956787c90b190a81ce984`. La PR est ouverte au relevé ; son
contenu n'est pas annoncé comme fusionné dans `main`.

Ce document rapproche l'implémentation, le véritable catalogue Excel du dépôt et
la bible. Il conserve les preuves V1 et leur portée. La reprise V2 raccorde deux
instances Wolf et leurs règles de tir ; **121/121 tests de la passe commune,
dont les 15 tests dédiés à la paire, et 7/7 scénarios navigateur sont réussis sur
le candidat final**.
Les résultats nouveaux sont séparés du bilan V1. **Aucune certification artistique
1:1 n'est accordée par cet avenant.**

> **Reprise sur `main`, 22 décembre 2026.** Le relevé ci-dessous et les preuves de
> `production/plasmacaster-v2/` décrivent le candidat du 11 décembre. En rejoignant
> `main`, la paire suit les contrats communs aux autres armes : grâce de lancement
> de 0,14 s liée à chaque bouche (V279), verrouillage terminé qui envoie chaque tir
> vers le point verrouillé, aucune charge quand un gadget est tenu en première
> personne. La bouche de Jungle reste celle mesurée par V258 (170, 505) ; seule celle
> de Boar vient de `muzzle-registration.json`. Dans l'aperçu DOM, le canon proche
> emploie la profondeur entière 35, dernier de ce plan et sous la tête, car CSS
> ignore les profondeurs fractionnaires. Le profil visuel de l'archipel transmet
> aussi la configuration à deux canons.

## 1. Sources de suivi utilisées

Le catalogue de personnalisation courant dans ce périmètre est
[`docs/production/Yautja_PHG_Personnalisation_Audit_Production_V138.xlsx`](production/Yautja_PHG_Personnalisation_Audit_Production_V138.xlsx).
Le suffixe V138 est historique : ce fichier contient **56 onglets avant l'ajout**,
dont les feuilles V187 à V197 et des tâches plus récentes. Un autre export portant
un titre voisin ne remplace pas ce fichier de référence.

Le [classeur d'audit global du 9 décembre, reprise 2](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e5cc1c3c75936c6c0248cd5f6856dd48683c7f26/docs/audit-global-20261209/AUDIT_PRIORITES_YAUTJA_REPRISE2_20261209.xlsx)
a aussi été contrôlé. Ses cinq feuilles ne ferment aucune tâche spécifique aux
plasmacasters. `Actualisation!B41:F41` conserve la PR 268 et ses 63 kits articulés
comme historique, sans déduire un nouveau succès global. Ce suivi transversal ne
remplace pas les identifiants, vues et statuts artistiques du catalogue spécialisé.

L'original inspecté à la tête V1 a une taille de **491 891 octets**, le blob Git
`41f84131ab2afe54edce63ed9e37c4a43b88a7b4` et l'empreinte SHA256
`e60f2b5b27ef53fb8ef6d9a865e367976be71f2e4857fa424e5e9a4ca8adf8cd`.
[Lien immuable vers cet original](https://github.com/darknigthmare/yautja-la-longue-chasse/blob/e5cc1c3c75936c6c0248cd5f6856dd48683c7f26/docs/production/Yautja_PHG_Personnalisation_Audit_Production_V138.xlsx).

| Source exacte | Relevé conservé | Ce qu'il signifie pour ce chantier |
| --- | --- | --- |
| `V188_SousPieces!A5:F7` | Socle 1, articulations 1–3, segments 1–4 ; art `planned`. | Contrat de production et de découpage. L'existence de fonctions ou d'identifiants ne livre pas toutes les pièces dessinées. |
| `V187_Familles_x_Vues!A16:N16` | Famille « Plasmacaster / joug / bras » ; `planned`, « À produire (aucun sprite V187) ». | Les vues et leur revue restent à livrer selon le contrat V187. Un retournement miroir n'est pas une nouvelle vue dessinée. |
| `V189_Hors_PHG_Production!B143:F143` | `film-wolf`, plasmacaster, 11 vues obligatoires, `planned`. | La présence du kit Wolf V1 ne ferme pas la production des onze vues. |
| `V190_Films_Pieces!E406:I406` | `film-wolf`, `documented` : double canon et conversion en arme de poing. | Référence à conserver séparée d'une instance simple ou d'un asset de pistolet. |
| `V190_Films_Pieces!E172:I172` | `film-lt-boar`, `documented` : canon d'épaule amovible NECA. | Version de figurine identifiée ; cette mention ne démontre pas des articulations internes séparées dans le PNG courant. |
| `V190_Films_Pieces!E354:I354` | `film-chopper`, plasmacaster, `to-verify`. | Le modèle raccordé ne transforme pas le relevé de référence en validation. |
| `V195_Figurines`, ligne 63 | `neca-ult-boar`, accessoires et source NECA. | Point d'entrée pour comparer la version Ultimate Boar ; ne pas fusionner ses détails avec une autre version sans relevé. |
| [Bible de campagne — Canons plasma](campagne/BIBLE_DE_CAMPAGNE.md#canons-plasma) | PC-01 à PC-14, dont PC-06 double et PC-07 pistolet. | Les statuts de référence historiques ne sont pas des statuts d'intégration ou de validation des sprites. |
| `production/INVENTAIRE_BIBLE_20261203.xlsx`, `Transverses`, ligne 44 | `PLASMACASTER_VERROU_20261128`, `Raccordé`. | Le verrouillage possède un suivi propre. L'équilibrage multi-mission reste distinct de l'animation et de la production des vues. |

L'avenant ajouté s'appelle **`Plasmacasters_20261211`**. Les feuilles historiques
gardent leurs cellules, leur ordre, leurs formules, leurs styles et leurs
propriétés. Le suivi ajoute une date et des preuves ; il ne remplace pas les
anciens statuts par un « terminé » global.

Le [reçu de conservation du classeur](../production/plasmacaster-v2/catalogue-preservation.json)
enregistre l'empreinte avant/après, les **56 feuilles historiques identiques
octet pour octet**, leurs **22 formules conservées**, les styles historiques
inchangés et les liens natifs de l'avenant. Le fichier final est rouvert et la
feuille ajoutée est contrôlée visuellement ; les contrôles d'ordre XML et de
formules sur la zone ajoutée sont réussis. L'avenant porte le total à **57 feuilles**.

## 2. Identités et modèles réellement raccordés

Le manifeste V1 contient **42 entrées** liées à `plasma-caster` : sept modèles
nommés et trente-cinq références personnelles. La sélection conserve l'identifiant
de l'arme et ses règles de famille ; une couleur supplémentaire n'est ni une arme
supplémentaire ni une nouvelle animation. Sources :
[`producedArsenal.json`](../app/game/data/producedArsenal.json) et
[`modularWeaponKits.json`](../app/game/data/modularWeaponKits.json).

| Identité du catalogue | Identifiant du modèle | État technique V1 et limite |
| --- | --- | --- |
| Jungle Hunter, `film-jungle-hunter`, PC-01 | `jungle-plasmacaster` | Corps/fût segmentés ; support séparé. Bouche calibrée dans le PNG courant. |
| City Hunter, `film-city-hunter`, PC-02 | `city-plasma-caster` | Corps et section de bouche distincts. Relevé visuel propre à City Hunter encore nécessaire. |
| Scar, `film-scar`, PC-05 | `scar-plasma-caster-avp` | Socle, support et canon ; base liée au torse. Le kit à charnière ne fournit pas de translation de recul. |
| Celtic, `film-celtic`, PC-05 | `celtic-plasma-caster-avp` | Kit complet raccordé. Le catalogue décrit un équipement non récupéré dans la pyramide ; disponibilité à l'atelier et événement du récit restent distincts. |
| Chopper, `film-chopper`, famille AVP | `chopper-plasma-caster-avp` | Kit complet raccordé ; le relevé de référence Excel demeure `to-verify`. |
| Wolf, `film-wolf`, PC-06 | `wolf-plasma-caster-avpr` | Une instance, avec socle/bras/canon ; aucun double montage autonome livré par V1. |
| Boar NECA, `film-lt-boar` | `boar-removable-shoulder-cannon-neca` | Image monobloc, teinte générale et bouche ; aucun repli interne inventé. |

Le pistolet `wolf-plasma-pistol-avpr` possède un asset et un kit distincts. Cela
n'établit pas une transformation animée depuis deux instances de canon. Le code
de production, l'état sauvegardé, la prise en main et la transition devront être
vérifiés ensemble lors de ce futur lot.

Les trente-cinq entrées `user-*` conservent leur provenance personnelle. Elles ne
deviennent pas des modèles canoniques par leur présence dans l'atelier. Tous les
modèles produits de cette passe conservent `generated-unvalidated` et
`not-certified-1-to-1`.

## 3. Ce que V1 a effectivement livré

La [note V1](plasmacasters-articulation-v1.md) décrit les raccordements détaillés.
Le support standard conserve deux liaisons parallèles rigides. Les kits possédant
leur propre socle gardent une base attachée au torse ; l'orientation agit sur le
canon mobile. Le rendu, la lueur de charge et le départ du plasma utilisent la
pose de la même bouche. La fixation anatomique explicite ne change pas de côté
quand le personnage se retourne.

Le jeu refuse un tir durant le déploiement ou quand le segment entre l'épaule et
la bouche est obstrué, avant de débiter les ressources. La rotation progresse avec
le temps de simulation ; les valeurs de vitesse, déploiement, repli et récupération
sont des réglages de **La Longue Chasse**. Elles ne sont pas présentées comme des
mesures du film. Un recul demandé n'implique pas que chaque kit possède une
glissière : Scar V1 possède une charnière et un signal d'émission visuel.

L'atelier raccorde le choix de modèle, le côté de montage, les pigments par rôle,
la couleur du plasma et la sauvegarde. Le tri-laser garde ses propres couleurs.
Un kit complet masque le support séparé sans effacer sa sélection. Boar conserve
ses commandes de couleur disponibles et affiche honnêtement « Au repos / En
visée », avec le repli articulé indisponible. Le mélange arbitraire de segments de
plusieurs modèles reste hors du lot.

## 4. V2 : deux instances Wolf

La configuration `assembliesV188.caster.wolfPairV2.fireMode` propose `alternate`
ou `salvo`. Elle ne s'active que pour `wolf-plasma-caster-avpr` avec la famille
`plasma-caster` réellement équipée. Le mode simple reste le défaut compatible ;
la sélection d'une configuration n'accorde aucun objet ni déblocage. Les modes
alterné et salve sont des règles de **La Longue Chasse**, sans cadence ni mode de
commande canonique prétendus.

Chaque canon possède sa bouche, sa visée, son déploiement, sa charge et son retour
visuel. Les deux axes se dirigent vers **le même point réellement observé**, depuis
des origines distinctes. Cela ne crée pas une seconde cible. Le repère du corps
personnalisé est appliqué une fois ; le frame de canon déjà enregistré n'est pas
déplacé une seconde fois. Rendu DOM, crop Canvas et calcul de collision emploient
les mêmes transformations dans
[`huntCasterPairV2.ts`](../app/game/systems/huntCasterPairV2.ts).

La chauffe et la récupération appartiennent à chaque mécanisme ; l'énergie reste
commune. L'alternance peut utiliser le second canon pendant la récupération du
premier. Une salve prépare **deux tirs complets et deux coûts**. Si une bouche est
obstruée, un canon encore replié ou un mécanisme indisponible, la salve entière
est refusée avant dépense. La reprise de checkpoint conserve les chauffes et
récupérations clonées, puis retire les poses et charges transitoires ; elle ne
donne pas un tir chargé immédiat.

Le retour depuis une autre famille d'arme transmet aussi sa récupération
résiduelle aux deux canons, sans effacer leur chauffe ni raccourcir leur propre
récupération. Changer d'arme ne permet donc pas de contourner ce délai.

Le kit Wolf utilise un repli à **−180° sur le bras et +90° sur le canon**, plaçant
sa bouche vers le haut. Ce sont des réglages dans le repère du kit courant,
confrontés aux poses des répliques : ils ne mesurent pas les articulations internes
du film. Le socle reste à l'épaule. Le retour après tir reste un signal visuel ;
**aucune glissière mécanique de recul Wolf n'est livrée**.

L'orientation verticale est un contrôle partiel : elle ne valide pas à elle seule
la hauteur des bouches, la distance au dos ou le rangement complet du support.
Ces positions doivent également être comparées aux vues de référence, avec la
tête, les dreads et les épaulières dans la composition réelle.

Hors visée, les deux canons reprennent l'angle de repos du corps, comme le canon
simple. Les deux kits passent derrière le corps au repos. Le canon de l'épaule proche
rejoint son plan avant une fois dégagé, à partir de `deployment = 0.55` dans le
réglage courant. Ce seuil est une convention de rendu pour cette ressource ; il
est partagé entre DOM et Canvas. Les vues de repli finales ne montrent plus la
culasse devant le plastron. Le projectile de secours possède maintenant un cœur
clair, une traînée et un halo adouci ; cette correction de rendu conserve les
statistiques du tir.

La paire réutilise le dessin latéral disponible. Elle ne constitue pas une
nouvelle vue inverse validée. La conversion en pistolet, les nouvelles silhouettes,
les vues V187, l'interchangeabilité libre des segments et les signatures sonores
propres aux modèles restent ouvertes.

## 5. Preuves et limites

| Contrôle | Résultat daté | Portée et limite |
| --- | --- | --- |
| Recette V1 séquentielle | **109/109 tests** sur treize fichiers. | Cinématique, assemblages, bouches, simulation de tir, couleurs, sauvegarde, atelier, rendu React et raccords voisins. Voir [bilan et journaux V1](../production/plasmacaster-v1/README.md). |
| Navigateur V1 | **8/8 scénarios** ; ordinateur 1400 × 1100, mobile 390 × 844. | Établi réel et persistance, captures de l'atelier. Ce résultat ne certifie pas un parcours complet de chasse. |
| Typage local V1 | **Code 137**, typage interrompu. | Historique conservé ; le build global n'a pas été exécuté dans ce bilan. |
| TypeScript en CI à `e5cc1c3c` | Étape **« Generate Next route types and check application TypeScript » réussie** le 11/12/2026 : `next typegen` puis `tsc --noEmit`. | [Workflow 48825424758, job 150125233340](https://github.com/darknigthmare/yautja-la-longue-chasse/actions/runs/48825424758/job/150125233340). Le job a ensuite échoué sur un harness jump / WeakMap ; le succès du typage n'est pas un succès de toute la CI. |
| Passe commune V2 finale | **121/121 tests**, sortie 0, durée **39 345 ms**. | [Journal ciblé final](../production/plasmacaster-v2/targeted-tests.log). Il inclut les quinze tests de paire ci-dessous ; ils ne s'ajoutent pas à 121. |
| Suite paire Wolf V2 finale | **15/15 tests**, sortie 0, [`tests/hunt-caster-pair-v2.test.mjs`](../tests/hunt-caster-pair-v2.test.mjs). | Deux orientations, trois phases, bouche conforme au crop Canvas, secours image complète, repli et profondeur, corps personnalisé enregistré une fois, parité DOM/Canvas, alternance, salve atomique, changement d'arme, interruptions et checkpoint. |
| Navigateur V2 final | **7/7 scénarios**, le 11/12/2026, rapport à `18:30:42.818Z` ; **68 assets**, aucun manquant ni exception. | [Rapport navigateur](../production/plasmacaster-v2/browser/browser-report.json), avec 936 empreintes de sources. Atelier de production et routines natives de visée/tir/projectile/Canvas dans une scène isolée ; pas un parcours de campagne complet. |
| Producteur et audit arsenal V2 | **2/2 tests** du producteur ; `--check` réussi : **235 entrées, 255 PNG, 163 171 211 octets**. | [Tests du producteur](../production/plasmacaster-v2/producer-tests.log) et [audit des ressources](../production/plasmacaster-v2/arsenal-check.log). Reconstruction sans perte historique, bouche additive liée au PNG exact et cohérence du manifeste ; aucune validation artistique déduite. |
| Entrées de CI | **5/5 contrôles réussis**. | [Journal des entrées CI](../production/plasmacaster-v2/ci-inputs-tests.log). Couverture des déclencheurs, checkout et ressources ; ne qualifie pas toute la chaîne CI de la nouvelle tête. |
| ESLint ciblé | **10 fichiers contrôlés, sortie 0, aucun avertissement**. | Périmètre des modules ciblés, détaillé dans le [bilan V2](../production/plasmacaster-v2/README.md) ; résultat distinct de la tentative incluant `HuntCanvas`. |
| ESLint avec `HuntCanvas` | **Interrompu, code 137**. | La tentative incluant le grand module n'établit pas un succès du lint global. Les contrôles plus restreints restent des résultats distincts. |
| Revue artistique | **Non validée 1:1**. | Les références, captures, tests de transformation et chargements ne remplacent pas la comparaison humaine des formes, vues et gestes. |

Les [captures V1](../production/plasmacaster-v1/README.md) sont des images de
l'atelier du jeu. Elles gardent leurs noms, leur date et leur contexte. Elles ne
sont pas recyclées comme preuve d'un nouveau parcours ou d'une mission non
exécutée.

La suite V2 vérifie aussi la variante corporelle `ref02-heavy-twin-cannon` dans
les deux orientations : après convergence du servo, l'écart de chaque rayon à
la cible est inférieur à **0,001 pixel** dans ce scénario. Cette tolérance de test
porte sur la géométrie du moteur, pas sur la fidélité des dessins ou les dégagements
de toutes les morphologies.

### Captures du candidat V2 final

Les huit PNG du [dossier navigateur](../production/plasmacaster-v2/browser) montrent
l'atelier sur ordinateur/mobile, puis repli, visée et salve dans les deux
orientations. Les images ci-dessous montrent **les canons Wolf sur le corps de
référence du jeu** (`classic-balanced-city-reference-body.png`), avec le rendu de
chasse natif dans une scène isolée. Elles ne certifient pas un personnage Wolf
complet ou une mission de campagne.

![Canons Wolf repliés derrière le corps de référence, scène de contrôle de chasse](../production/plasmacaster-v2/browser/wolf-replie-droite.png)

![Canons Wolf déployés et en visée, bouche éloignée partiellement occultée par la tête](../production/plasmacaster-v2/browser/wolf-visee-droite.png)

![Salve des deux canons Wolf dans l'orientation opposée, deux émissions visibles](../production/plasmacaster-v2/browser/wolf-salve-gauche.png)

L'occultation partielle de la bouche éloignée en visée reste à apprécier avec les
vues propres au modèle. Les captures fixes ne valident pas à elles seules le
mouvement continu, l'échelle filmique ou le profil inversé.

## 6. Références de mouvement et prochains critères

Pour Wolf, [Hot Toys MMS443](https://www.hottoys.jp/item/view/100006517.php)
documente les deux canons aux épaules et le pistolet. Les galeries de répliques
sous licence apportent des vues de supports séparés et de positions déployées ou
repliées. Une articulation de figurine demeure une référence de figurine : elle
ne prouve pas l'architecture interne, la vitesse, le ciblage indépendant ou la
chorégraphie du montage diffusé du film.

| Référence consultée dans cette reprise | Information exploitable | Limite |
| --- | --- | --- |
| [Hot Toys Japon, MMS443](https://www.hottoys.jp/item/view/100006517.php) | Deux canons aux épaules et un pistolet ; identification de la réplique 1/6. | La fiche d'un prototype de figurine ne démontre ni ciblage indépendant ni chronologie du film. |
| [Sideshow, galerie officielle Hot Toys](https://www.sideshow.com/collectibles/aliens-vs-predator-requiem-wolf-predator-heavy-weaponry-hot-toys-903149/) | Photos examinées : deux supports distincts derrière les épaules, bouches rectangulaires chanfreinées et grand disque/capot circulaire arrière. | Une photo statique ne démontre pas la fonction mécanique de ce capot. Proportions et perspective à contrôler avant transposition au sprite. |
| [Bandai / Tamashii, Wolf](https://tamashiiweb.com/item/10657/?wovn=en) | Photos examinées : position déployée horizontale près du masque, repli vertical au haut du dos avec bouche vers le haut. | Pose de figurine, sans mesure de vitesse ni ordre de transformation. Une main visible sur une pose n'établit pas une latéralité universelle. |
| [Hollywood History Online, pistolet de Wolf](https://www.hollywoodhistoryonline.com/product/wolfs-plasmacaster-pistol/) | Description et photo d'un accessoire de production démontable ; poignée issue de l'autre montage. | Témoignage du détenteur sur cet accessoire ; aucune séquence filmique de conversion visionnée dans ce relevé. |

Le making-of [studioADI, *AVPR Designing Wolf Predator*](https://www.youtube.com/watch?v=s0oBiAfFaE8)
a été identifié mais n'a pas été visionné dans cette reprise. Il ne sert donc pas
de preuve d'amplitude, de cadence, de main ou d'ordre de montage dans ce document.

Le chapitre culturel et sa [fiche de relecture](campagne/culture-yautja/RELECTURE_DES_CREATIONS.md)
restent applicables au geste : personnage, scène, perception et code du clan.
Une pose de réplique ne doit pas introduire une règle universelle ou une main
obligatoire sans vérifier la séquence concernée.

| Suite | Critère observable avant clôture |
| --- | --- |
| Parcours complet de chasse | Prolonger la scène isolée par un trajet réel depuis l'armurerie jusqu'à une mission, puis retour/reprise. Conserver les interactions, ressources, obstacles et captures du parcours identifié. |
| Vues, taille et profondeur | Comparer chaque version aux références disponibles à la perspective et à l'échelle de jeu. Contrôler les dégagements dans les deux orientations et sur les morphologies concernées. |
| Wolf double | La mécanique de deux instances est raccordée en V2. Comparer les vues inverses, la silhouette et les occultations aux références. La convergence utilise un même point observé ; une éventuelle sélection de cibles différentes demeure à sourcer ou à déclarer comme adaptation du jeu. |
| Wolf pistolet | Vérifier les prises et la chronologie de conversion sur les séquences visées, puis tester passage entre états sans perte ou duplication d'équipement. |
| Boar | Comparer la version NECA exacte ; produire les pièces nécessaires avant d'annoncer un repli articulé. |
| Recul, servo et effets | Définir les courses réellement justifiées par modèle. Comparer charge, flash, retour et sons ; conserver les valeurs de gameplay séparées des mesures de référence. |
| Autres familles | Relevés propres à Berserker/Tracker, Greyback, PHG, 2018 et comics. Conserver les lance-carreaux et PC-12 organique dans leur famille. |

Une prochaine passe peut fermer un raccordement précis sans fermer toutes les
obligations artistiques. Chaque clôture doit citer le modèle, la vue, la commande
ou le test exécuté et la preuve correspondante.
