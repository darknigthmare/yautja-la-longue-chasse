# Reprise des visuels annoncés perdus — 4 décembre 2026

## Objet de cette reprise

Cette passe complète l’extraction et le raccord des dernières archives de la PR256. Elle repart du commit `c40bdb3f29091e286aed4bd9f493af529ef93307` et rapproche les annonces des conversations de production, les archives sources, les manifests et les consommateurs du jeu.

Une annonce « généré » sans fichier vérifiable ne prouve pas qu’un original est récupérable. Une absence dans le checkout partiel ne prouve pas une absence dans Git. Les contrôles de présence portent donc sur l’arbre Git complet ; les récupérations d’originaux comparent les octets et les empreintes, et les reconstitutions gardent un statut distinct.

La demande de fidélité 1:1 est appliquée comme exigence de référence : identité, matière, équipement, proportions, ancrages et détails visibles. Une restauration d’octets est vérifiable exactement. Une nouvelle image produite à partir d’une référence ne reçoit jamais automatiquement une certification artistique 1:1 ou une validation humaine.

## Originaux récupérés et raccordés

| Ensemble | Résultat de la vérification | Traitement |
|---|---|---|
| Predator 2 | La dernière archive V0.3 ne reprenait pas les 16 personnages et 12 objets SVG de V0.2. | 28 originaux récupérés à l’identique, dans un répertoire additionnel. Le moteur reste V0.3. Galerie des 46 dessins disponibles et cartes d’inventaire. |
| Killer of Killers | Les archives successives ne sont pas cumulatives. 139 candidats d’images V0.4 étaient absents sous leur ancien nom de V0.5. | Après rapprochement des noms, empreintes et sujets, 56 fichiers représentant 28 sujets distincts sont conservés dans la galerie. 83 candidats remplacés ou rapprochés de représentations courantes sont exclus par prudence. Le moteur reste V0.5. |
| Personnalisation LOT09 | Huit PNG plus récents étaient déjà publiés dans PR257. | Import exact des trois études d’armes et des cinq gabarits habillés ; conservation des 88 sélections LOT07 et des cinq sources LOT08. Aucun code de gameplay de PR257 n’est importé. |
| AVP 2004 | Les 108 fichiers de V0.5, dont 68 SVG, sont présents à l’identique. | Les 68 dessins sont rendus consultables dans le codex du lecteur. Aucun fichier n’a été régénéré. |

Les 28 SVG de Predator 2 et plusieurs anciens visuels KOK sont des pictogrammes ou des cartes légendées. Leur récupération exacte ne les transforme pas en sprites fidèles aux films. Ils restent consultables comme sources ; ils ne remplacent pas arbitrairement les personnages, les décors ou les aéronefs du jeu.

Les exclusions KOK ne sont pas toutes des remplacements explicitement documentés : certaines sont des rapprochements sémantiques conservateurs avec les décors, scènes ou événements V0.5. La matrice conserve le motif de chaque décision. Elle évite de réintroduire un ancien dessin lorsque la dernière version représente déjà son sujet autrement.

Pour KOK, les dessins V0.5 réellement adaptés au rendu sont maintenant raccordés aux rencontres nommées, aux personnages protégés, aux trois portraits de cryostase et aux arrière-plans correspondants. Les supports à quatre cases et les acteurs à six cases conservent leurs formats respectifs. Le profil de Back-Biter s’oriente vers sa cible. Les acteurs génériques et les phases aériennes gardent leur rendu existant.

L’ancienne annonce de « 52 armes KOK » ne correspond pas au contenu du lot : 52 désigne des objectifs tactiques. L’inventaire contient 24 définitions de chargement, sans groupe de 52 images d’armes. Ce chiffre n’est donc pas traité comme une perte de fichiers.

Preuves :

- [Provenance des 28 SVG Predator 2](predator-2-1990/recovered-art-v0.2.0/provenance.json).
- [Provenance KOK](killer-of-killers/recovered-art-through-v0.4.0/provenance.json) et [sélection sémantique](killer-of-killers/recovered-art-through-v0.4.0/semantic-selection.json).
- [Import natif LOT09](../production/archive-recovery-20261204/customisation-pr257-lot09.json).
- [Comparaison des dernières archives AVP et Wolf](../production/lost-assets-recovery-20261204/root-latest-byte-checks.json).
- [Rapprochement des anciennes variantes AVP et Wolf](../production/lost-assets-recovery-20261204/avp-wolf-historical-art-check.json).
- [Audit détaillé des campagnes, des branches et des limites artistiques](../production/lost-assets-recovery-20261204/campaign-films/campaign-assets-audit.md).

## Xeno Prime : huit états reconstitués depuis les sources natives

La livraison vérifiable contient bien les **150 sprites et six fonds** du lot initial : 156 PNG, pour 218 567 012 octets, sans manque ou modification d’empreinte. Une conversation du 6 novembre annonce ensuite huit variantes supplémentaires et un total de 158 sprites plus six fonds. Aucun nom de fichier, lien de téléchargement ou hash de ces huit sorties n’a été retrouvé.

Huit nouvelles sources ont donc été produites dans un espace distinct : six tentacules affaissés, correspondant aux bases `037`, `038`, `039`, `040`, `041` et `045` ; le constricteur `044` sectionné en conservant son pilier ; et la tête `059` en recul, en maintenant le berceau. Les bases restent intactes. La correspondance avec ces bases est déduite des descriptions et de l’inventaire, et non d’un manifeste ancien des huit sorties.

Les PNG retenus sont les sorties natives de génération. Le contrôle de transparence repose sur une composition réelle dans le navigateur, sur fonds clair, sombre et magenta. Les canaux RGB cachés sous un alpha nul ne sont pas confondus avec un halo visible. Les reprises inutiles de transparence sont exclues. Une seconde version de la tête corrige le déplacement réel du berceau observé dans la première proposition.

Les variantes `037` et `044` sont raccordées aux décors après neutralisation prévus par le Berceau enfoui. Les huit états sont consultables et reliés à leurs bases dans la bibliothèque de sources. Les autres tentacules ne remplacent pas les attaques actives ; la tête en recul n’est pas assimilée à la morsure, car le moteur n’a pas d’état de recul distinct. Une variante fixe ne constitue pas un cycle d’animation.

Preuve et empreintes : [xeno-prime.json](../production/lost-assets-recovery-20261204/xeno-prime.json).

## Badlands : vérifier les annonces au niveau de l’objet

Les **166 PNG V14**, la ceinture Njohrr `167` et le plafonnier WY `172` sont déjà publiés. Ils ne sont pas refaits. Les numéros `168`, `169`, `170`, `171` et `173` ont été annoncés ou réservés sans correspondance complète entre ID, fichier et sujet.

Le contrôle du registre a toutefois trouvé un raccord manquant pour `167` et `172` : leurs octets étaient dans Git, mais leurs fiches ne figuraient pas dans la bibliothèque V85. Ces **deux originaux V15** sont rendus consultables séparément des cinq reconstitutions. Ils ne sont pas comptés parmi les nouveaux dessins ni parmi les 92 fichiers originaux récupérés ou importés depuis une autre livraison.

Les annonces retrouvées permettent néanmoins d’identifier plusieurs sorties déclarées générées : l’afficheur noir à glyphes rouges et le socle de la salle des trophées, le 17 novembre ; la grande grille extérieure alvéolée, le 18 novembre ; une Puffer en décharge avec aiguilles et brume, ainsi que des jambières Njohrr dont une pièce sous le genou devait être corrigée. Elles sont traitées comme des sorties annoncées sans livraison vérifiable, pas comme des octets originaux retrouvés.

La reprise utilise les photographies de production de Ra Vincent pour les trois accessoires de vaisseau, la source native Puffer gonflée `108` pour l’état de décharge, et les vues du costume Njohrr publiées par Hot Toys pour les jambières. Le voyant intérieur à sept cellules et la grande grille extérieure sont deux objets différents. Les photos Hot Toys représentent un prototype sous licence ; elles restent identifiées comme telles, sans être présentées comme des photogrammes du film.

Les nouvelles propositions gardent des identifiants descriptifs datés. Elles ne s’attribuent pas les anciens numéros incertains. Elles rejoignent la bibliothèque de sources, avec leurs références et leurs réserves de fidélité ; elles ne remplacent pas les objets WY déjà présents ni les comportements de faune.

Les **cinq PNG natifs** sont conservés : le socle, l’afficheur, la grille, la Puffer en décharge et les jambières. La référence de la Puffer est réemployée depuis son chemin courant ; les cinq photographies publiques effectivement utilisées pour les accessoires et jambières sont conservées comme références, sans être comptées comme nouveaux sprites. Les trois aiguilles et la brume de la Puffer forment un état fixe, pas une animation de décharge.

Preuve et empreintes : [badlands.json](../production/lost-assets-recovery-20261204/badlands.json) pour les cinq reconstitutions et [badlands-v15-native.json](../production/lost-assets-recovery-20261204/badlands-v15-native.json) pour les deux originaux raccordés.

Les descriptions du « panneau de commande WY » et de l’autre pièce d’équipement Njohrr ne permettent pas encore de déterminer quel objet exact aurait été livré. Le pupitre WY `120` et la console `121` existent déjà. Leur existence ne suffit pas à affirmer qu’ils sont le panneau annoncé plus tard. Les ossements du champ de Puffer, le plafonnier ambré et d’autres compléments évoqués comme futurs ne sont pas comptés comme fichiers produits puis perdus.

Références primaires : [décors de production Ra Vincent](https://www.ravincentworkshop.com/predator-badlands/) ; [Njohrr / Hot Toys, fiche officielle du distributeur](https://www.sideshow.com/collectibles/predator-njohrr-hot-toys-915273).

## Anciens manques résolus par une livraison ou une correction ultérieure

| Famille | Vérification | Conséquence |
|---|---|---|
| NECA, lot historique de 61 | 57 originaux actifs et quatre corrections courantes : Dek, Scar, Youngblood et Hive Wars. Le résolveur réel retrouve les 61 fiches. | Aucun sprite courant de ce lot à refaire. Les trois anciens blobs absents sont remplacés explicitement. |
| THE PIT | 177 URL de pages distinctes, toutes présentes dans Git ; les 18 packs, 36 secteurs et 54 défis sont raccordés. | Les pages existantes ne sont pas régénérées. Les budgets de poses restent des plans. |
| Feral et Scar | 52 études BODY et 104 orientations natives sont présentes ; plusieurs manques plus anciens ont été raccordés en V106, V107, V109 et V112. | Les listes historiques ne sont pas appliquées sans tenir compte des livraisons suivantes. |
| Homeworld | 233 sources sélectionnées, dont 150 nouvelles récupérées dans la passe précédente. | Corrections retenues conservées ; les 30 images V236–V238 de PR255 sont identifiées sur leur propre branche. |
| Concepts humains | 100 identités et 200 PNG, dont 180 nouveaux blobs et 20 réemplois vérifiés. | Aucun manque dans cette livraison de poses fixes. |
| Trophées / supports | 128 PNG récupérés. | Aucun manque dans ce lot ; ce ne sont pas 128 trophées jouables. |
| Clans, lignées et PNJ | 55 familles couvertes, 2 354 enregistrements, aucun chemin référencé absent. | Les enregistrements ne sont pas présentés comme autant de PNG uniques. |
| Bible | 18 documents courants : 11 identiques, sept versions plus récentes conservées. Les 800 décors et 99 sprites Masques Brisés ont des livraisons ultérieures. | Les anciennes listes « manquants » ne provoquent pas de retour à une version antérieure. |
| Serment des Trois Cendres | 263 fichiers runtime, 321 fichiers source et 242 entrées réemployées : aucune différence dans les comparaisons. | Révision 3 conservée. |
| AVP Requiem / Wolf | 139 fichiers V0.7 candidate 1, tous vérifiés ; comparaison de six versions sans image historique supplémentaire perdue. | Dernière version conservée. |
| Prey | La livraison courante de PR244 reste disponible ; les 173 fichiers du lot ont été vérifiés. | Aucun nouveau dessin prétendument perdu n’est ajouté. |
| Hopper | Les 59 fichiers de V0.5 sont présents. Les 96 éléments du plan de dessin ont `runtimePath: null`. | Ce plan n’a pas d’images dans les livraisons vérifiées ; il ne prouve pas une perte de 96 sprites. |
| RTS | 490 sprites indépendants livrés dans PR254. | Leur présence sur cette branche est enregistrée ; aucune génération en double. |

Le rapprochement complet NECA explique les trois chiffres historiques **61 / 58 / 9** : 61 fichiers dans l’archive, 58 anciens blobs conservés dans Git dont un Dek historique non actif, et neuf originaux dans un seul sous-dossier de récupération. Le dernier nombre ne décrivait pas tout le dépôt.

Preuves : [NECA_RECONCILIATION.md](../production/lost-assets-recovery-20261204/NECA_RECONCILIATION.md), [audit PIT](../production/lost-assets-recovery-20261204/PIT_AUDIT.md), [comparaison Serment](../production/lost-assets-recovery-20261204/root-serment-byte-check.json).

## The Predator 2018 : refus explicites de génération

Les 51 fichiers de la dernière archive V0.5 candidate 1 sont présents à l’identique. Les dessins finaux Fugitive et Upgrade attendus n’étaient pas fournis dans cette archive ; les propositions précédentes restent artistiquement rejetées.

Deux nouvelles demandes distinctes, accompagnées de références vérifiées, ont été envoyées à l’outil d’image : une pour Fugitive et une pour Upgrade. L’outil a refusé les deux sorties avec `moderation_blocked`. **Zéro image a été produite.** Aucun fichier fictif, autre fournisseur ou relance destinée à contourner ces refus n’est utilisé. Les reçus conservent les références, les empreintes, les identifiants des demandes et le résultat exact.

Preuves : [comparaison de l’archive](../production/lost-assets-recovery-20261204/root-2018-byte-check.json), [reçus des deux tentatives](the-predator-2018/production/art/recovery-20261204/attempts.json), [état de production](the-predator-2018/production/art/recovery-20261204/README.md).

## Contrôles finaux

Le [reçu global de vérification](../production/lost-assets-recovery-20261204/verification.json) conserve les commandes, les résultats et les empreintes des fichiers réellement vérifiés.

- **124 tests réussis dans 17 fichiers**, sans échec, test ignoré ou annulation : archives, lecteurs, préparation, LOT07–09, Badlands, Xeno et transitions existantes du Berceau enfoui.
- **TypeScript global, ESLint des sources modifiées et contrôle du diff réussis**. Le contrôle TypeScript utilise la configuration complète du dépôt, sans nouvelle exclusion ; les interruptions de processus préalables et la reprise réussie restent tracées.
- **43 contrôles navigateur réussis** : 17 sur les lecteurs préparés Predator 2/KOK/AVP, 14 sur la galerie finale et 12 sur le banc Xeno relancé après les nouveaux raccords. Les 387 empreintes d’entrée film et les 30 entrées de chacun des deux bancs de galerie correspondent aux fichiers finaux ; les entrées communes ne sont pas additionnées comme des fichiers uniques.
- **156 PNG Xeno d’origine relus après matérialisation locale**, soit 150 sprites, six fonds et 218 567 012 octets : aucune différence SHA256 avec le registre natif et aucune modification des chemins historiques.

La [revue indépendante](../production/lost-assets-recovery-20261204/independent-review.json) distingue les contrôles d’octets, de liens, de sources exécutées et de conservation des versions. Ces tests ciblés ne sont ni un parcours de victoire dans toutes les campagnes, ni un nouveau build complet Next/Vinext ou un exécutable Windows distribué.

## Limites de clôture et traçabilité

Cette passe couvre les conversations retrouvées derrière les familles d’archives récupérées, leurs manifests et les branches explicitement épinglées. Elle ne prétend pas avoir lu toute conversation non retrouvée ou une référence privée non fournie.

Restent distincts des pertes de fichiers : les cycles PIT encore incomplets, les morphotypes jamais produits après refus de l’outil, les 39 brouillons de compagnons non validés, les poses de mobilité 41–50 annoncées comme futures et les 111 anciens chemins de photographies de référence. Une photographie indisponible n’est pas un sprite généré perdu ; une pose de travail disponible n’est pas une animation fidèle achevée.

Les adaptateurs ne modifient pas les fichiers des archives historiques. Les overlays n’acceptent que des images et refusent de remplacer un chemin de la dernière version. Les entrées de préparation, les adaptateurs et les overlays sont aussi inclus dans l’empreinte des sources Desktop, afin qu’un changement de ces fichiers soit pris en compte lors d’un futur packaging.

Le [manifest de reprise](../production/lost-assets-recovery-20261204/manifest.json) récapitule les résultats et leurs preuves. Les contrôles de fichiers, de comportement, d’affichage navigateur et de revue visuelle restent séparés ; aucun de ces contrôles n’est présenté comme une validation humaine de fidélité artistique.
